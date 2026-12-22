// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

// Ordinary writers can run concurrently. A complete import needs an exclusive
// interval from its final snapshot through publication across extension contexts.
export async function writer<T>(operation: () => Promise<T>): Promise<T> {
  const locks = globalThis.navigator?.locks;
  return locks
    ? locks.request("preferences", { mode: "shared" }, operation)
    : operation();
}
