// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

export type RecoveryStorage = Pick<
  typeof browser.storage.session,
  "get" | "set" | "remove"
>;

export function createEditorRecovery(prefix: string, storage: RecoveryStorage) {
  const closing = new Map<number, Promise<void>>();
  const key = (windowId: number) => prefix + ":" + windowId;

  async function takeRecovery(windowId: number) {
    await closing.get(windowId);
    const entry = key(windowId);
    const recovery = (await storage.get(entry))[entry];
    if (recovery) await storage.remove(entry);
    return recovery;
  }

  function close(windowId: number, finish: () => Promise<unknown>) {
    const previous = closing.get(windowId);
    const done = (async () => {
      await previous;
      const notice = await finish();
      if (notice !== undefined) await storage.set({ [key(windowId)]: notice });
    })().catch(console.error);
    closing.set(windowId, done);
    void done.then(() => {
      if (closing.get(windowId) === done) closing.delete(windowId);
    });
  }

  return { close, takeRecovery };
}
