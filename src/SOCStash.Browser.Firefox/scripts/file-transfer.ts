// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

export async function readSelection(
  input: HTMLInputElement,
  decoding: "strict" | "replace",
) {
  const file = input.files?.[0];
  if (!file) return null;
  // Reset before the asynchronous read so the same file can be selected again after a failure.
  input.value = "";
  return decoding === "strict"
    ? new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer())
    : file.text();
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

// Only a confirmed download can report success before a destructive command.
export async function downloadJson(
  json: string,
  filename: string,
  { confirmSave = false, releaseAfter = 60000 } = {},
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
    setTimeout(() => URL.revokeObjectURL(url), releaseAfter);
  }
}
