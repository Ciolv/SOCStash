// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { writer } from "../transfer-lock.js";
export { translate } from "../activation/controls.js";
export { writePairText, updateInsights } from "../stashes/sidebar.js";

type Body = { languageId: string; body: string };
type Source = { localId?: string; name: string; bodies: Body[] };
type Stored = {
  revision: number;
  items: (Source | ({ name: string } & Body))[];
};

// Keep the existing revision until a successful compare-and-replace.
function normalize({ revision, items }: Stored): Library {
  return {
    revision,
    items: items.map((item) =>
      "bodies" in item
        ? item
        : {
            name: item.name,
            bodies: [{ languageId: item.languageId, body: item.body }],
          },
    ),
  };
}

export type Library = { revision: number; items: Source[] };
const key = "socstash-query-templates";
let channel: BroadcastChannel | undefined;

export function observe(listener: {
  invokeMethodAsync(name: string): Promise<void>;
}) {
  unobserve();
  channel = new BroadcastChannel(key);
  if (typeof browser !== "undefined")
    browser.storage?.onChanged?.addListener(libraryChanged);
  channel.onmessage = () =>
    void listener.invokeMethodAsync("ReloadTemplates").catch(() => undefined);
}

export function unobserve() {
  if (typeof browser !== "undefined")
    browser.storage?.onChanged?.removeListener?.(libraryChanged);
  channel?.close();
  channel = undefined;
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(key, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("sources");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

// Read, compare and replace inside one transaction across all open sidebars.
const pointer = "templateLibrary";
export async function activeLibrary() {
  const saved =
    typeof browser === "undefined"
      ? undefined
      : (await browser.storage?.local?.get(pointer))?.[pointer];
  return typeof saved === "string" ? saved : key;
}

export async function exchange(next?: Library) {
  return writer(async () => readOrSave(await activeLibrary(), next));
}

export async function readOrSave(address: string, next?: Library) {
  const db = await open();
  try {
    const result = await new Promise<{ saved: boolean; library: Library }>(
      (resolve, reject) => {
        const tx = db.transaction("sources", next ? "readwrite" : "readonly");
        const store = tx.objectStore("sources");
        const request = store.get(address);
        let library: Library;
        let saved = false;
        request.onsuccess = () => {
          library = normalize(
            (request.result as Stored | undefined) ?? {
              revision: 0,
              items: [],
            },
          );
          if (next && next.revision === library.revision) {
            library = normalize({
              revision: library.revision + 1,
              items: next.items,
            });
            store.put(library, address);
            saved = true;
          }
        };
        tx.onabort = () => reject(tx.error);
        tx.oncomplete = () => resolve({ saved, library });
      },
    );
    if (result.saved) channel?.postMessage(result.library.revision);
    return result;
  } finally {
    db.close();
  }
}

export function setIndeterminate(input: HTMLInputElement, mixed: boolean) {
  input.indeterminate = mixed;
}

export function restoreTemplateFocus(create: HTMLButtonElement, name: string) {
  // Save has left the DOM. Respect any focus change during the write.
  if (!create || document.activeElement !== document.body) return;
  const edits = create
    .closest("fieldset")
    ?.querySelectorAll<HTMLButtonElement>("[data-edit-template]");
  const edit = Array.from(edits ?? []).find(
    (button) => button.dataset.editTemplate === name,
  );
  (edit ?? create).focus();
}

export function modal(dialog: HTMLDialogElement) {
  if (!dialog.open) dialog.showModal();
}

type Delta = { id: number; state?: { current: string } };
type Downloads = {
  download(options: {
    filename: string;
    url: string;
    saveAs: boolean;
  }): Promise<number>;
  search(query: { id: number }): Promise<{ state: string }[]>;
  onChanged: {
    addListener(cb: (change: Delta) => void): void;
    removeListener(cb: (change: Delta) => void): void;
  };
};

async function completed(api: Downloads, id: number): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const check = (state?: string) => {
      if (state === "complete" || state === "interrupted") {
        api.onChanged.removeListener(changed);
        resolve(state === "complete");
      }
    };
    const changed = (delta: Delta) => {
      if (delta.id === id) check(delta.state?.current);
    };
    api.onChanged.addListener(changed);
    // A small download may finish before the listener is attached.
    void api
      .search({ id })
      .then((items) => check(items[0]?.state ?? "interrupted"))
      .catch((error) => {
        api.onChanged.removeListener(changed);
        reject(error);
      });
  });
}

export async function exportFile(
  json: string,
  confirmSave: boolean,
  filename = "socstash-query-templates.json",
) {
  const url = URL.createObjectURL(
    new Blob([json], { type: "application/json" }),
  );

  try {
    if (!confirmSave) {
      const link = document.createElement("a");
      link.download = filename;
      link.href = url;
      link.click();
      return false;
    }
    const api = browser as unknown as {
      permissions: {
        request(options: { permissions: string[] }): Promise<boolean>;
      };
      downloads: Downloads;
    };
    if (!(await api.permissions.request({ permissions: ["downloads"] })))
      return false;
    const id = await api.downloads.download({ url, filename, saveAs: true });
    return await completed(api.downloads, id);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}

// Stage outside the live library. Only the single storage write below makes
// the new sources reachable. The caller holds the exclusive preferences lock.
async function stage(address: string, library?: Library) {
  const db = await open();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("sources", "readwrite");
      const store = tx.objectStore("sources");
      if (library) store.add(library, address);
      else store.delete(address);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function publish(
  address: string,
  library: Library,
  values: Record<string, unknown>,
) {
  const next = crypto.randomUUID();
  await stage(next, library);
  try {
    await browser.storage.local.set({ ...values, [pointer]: next });
  } catch (error) {
    await stage(next).catch(() => undefined);
    throw error;
  }
  // Cleanup is independent of the already committed configuration.
  await stage(address).catch(() => undefined);
}
function libraryChanged(changes: Record<string, unknown>, area: string) {
  if (area === "local" && pointer in changes)
    channel?.dispatchEvent(new MessageEvent("message"));
}
