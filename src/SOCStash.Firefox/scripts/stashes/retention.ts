// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { idleKey, validIdleMinutes } from "./time-settings.js";
import { createOperationQueue } from "../operation-queue.js";
import { writer } from "../transfer-lock.js";
import type { FirefoxApi } from "../activation/firefox.js";
import type { dispatch } from "./store.js";

export type RetentionRequest = { type: "stash-retention"; minutes: number };

export function createStashRetention(
  storage: FirefoxApi["storage"]["local"],
  apply: typeof dispatch,
  notify: () => void,
) {
  const serialize = createOperationQueue();

  function enqueue<T>(operation: () => Promise<T>) {
    return serialize(() => writer(operation));
  }

  return {
    run(
      command: Parameters<typeof dispatch>[0],
      authorize?: () => Promise<boolean>,
    ) {
      return enqueue(async () => {
        const value = (await storage.get(idleKey))[idleKey];
        const result = await apply(
          command,
          authorize,
          validIdleMinutes(value) ? value : undefined,
        );
        if (result.changed) notify();
        return result;
      });
    },
    save(minutes: number) {
      return enqueue(async () => {
        if (!validIdleMinutes(minutes))
          throw new Error("Cannot save stash retention setting.");

        await storage.set({ [idleKey]: minutes });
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
