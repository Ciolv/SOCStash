// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { writer } from "../transfer-lock.js";
import type { FirefoxApi } from "../activation/firefox.js";
import type { dispatch } from "./store.js";

export type RetentionRequest = { type: "stash-retention"; minutes: number };
const settingKey = "stashIdleMinutes";

function validMinutes(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 1440
  );
}

export function createStashRetention(
  storage: FirefoxApi["storage"]["local"],
  apply: typeof dispatch,
  notify: () => void,
) {
  let queue: Promise<unknown> = Promise.resolve();

  function enqueue<T>(operation: () => Promise<T>) {
    const result = queue.then(() => writer(operation));
    queue = result.catch(() => undefined);
    return result;
  }

  return {
    run(
      command: Parameters<typeof dispatch>[0],
      authorize?: () => Promise<boolean>,
    ) {
      return enqueue(async () => {
        const value = (await storage.get(settingKey))[settingKey];
        const result = await apply(
          command,
          authorize,
          validMinutes(value) ? value : undefined,
        );
        if (result.changed) notify();
        return result;
      });
    },
    save(minutes: number) {
      return enqueue(async () => {
        if (!validMinutes(minutes))
          throw new Error("Cannot save stash retention setting.");

        await storage.set({ [settingKey]: minutes });
        try {
          return await apply({ type: "stash-sweep" }, undefined, minutes);
        } finally {
          // A successful settings write remains authoritative if maintenance fails.
          notify();
        }
      });
    },
  };
}
