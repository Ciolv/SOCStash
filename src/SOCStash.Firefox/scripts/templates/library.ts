// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

export { translate } from "../activation/controls.js";
export { writePairText } from "../stashes/sidebar.js";

type Source = { name: string; languageId: string; body: string };
type Library = { revision: number; items: Source[] };
const key = "socstash-query-templates";
let channel: BroadcastChannel | undefined;

export function observe(listener: {
  invokeMethodAsync(name: string): Promise<void>;
}) {
  unobserve();
  channel = new BroadcastChannel(key);
  channel.onmessage = () =>
    void listener.invokeMethodAsync("ReloadTemplates").catch(() => undefined);
}

export function unobserve() {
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
export async function exchange(next?: Library) {
  const db = await open();
  try {
    const result = await new Promise<{ saved: boolean; library: Library }>(
      (resolve, reject) => {
        const tx = db.transaction("sources", next ? "readwrite" : "readonly");
        const store = tx.objectStore("sources");
        const request = store.get(key);
        let library: Library;
        let saved = false;
        request.onsuccess = () => {
          library = (request.result as Library | undefined) ?? {
            revision: 0,
            items: [],
          };
          if (next && next.revision === library.revision) {
            library = { revision: library.revision + 1, items: next.items };
            store.put(library, key);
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

export async function exportFile(json: string, confirmSave: boolean) {
  const url = URL.createObjectURL(
    new Blob([json], { type: "application/json" }),
  );
  const filename = "socstash-query-templates.json";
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
