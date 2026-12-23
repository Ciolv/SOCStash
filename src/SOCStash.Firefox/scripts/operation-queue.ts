// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

// Each caller sees its own result. A rejected operation must not block later work.
export function createOperationQueue() {
  let tail: Promise<unknown> = Promise.resolve();
  return function enqueue<T>(operation: () => Promise<T>) {
    const result = tail.then(operation);
    tail = result.catch(() => undefined);
    return result;
  };
}
