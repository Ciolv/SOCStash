// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { idleKey, validIdleMinutes } from "./time-settings.js";
import { createOperationQueue } from "../operation-queue.js";
import { writer } from "../transfer-lock.js";
import type { FirefoxApi } from "../activation/firefox.js";
import type { dispatch, StashRequest } from "./store.js";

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

  async function minutes() {
    const value = (await storage.get(idleKey))[idleKey];
    return validIdleMinutes(value) ? value : undefined;
  }

  async function execute(
    command: Parameters<typeof dispatch>[0],
    authorize?: () => Promise<boolean>,
  ) {
    const result = await apply(command, authorize, await minutes());
    if (result.changed) notify();
    return result;
  }

  return {
    // Keep active-stash selection serialized through the final authorization check.
    inspect<T>(
      authorize: () => Promise<boolean>,
      read: (state: unknown) => Promise<T>,
    ) {
      return enqueue(async () => {
        const { state } = await apply(
          { type: "stash-peek" },
          authorize,
          await minutes(),
        );
        return read(state);
      });
    },
    run(
      command: Parameters<typeof dispatch>[0],
      authorize?: () => Promise<boolean>,
    ) {
      return enqueue(() => execute(command, authorize));
    },
    // Reserve the capture target before loading Core. Dispatch rechecks access after preparation.
    capture(
      prepare: () => Promise<{
        command: StashRequest;
        authorize: () => Promise<boolean>;
      }>,
    ) {
      return enqueue(async () => {
        const { command, authorize } = await prepare();
        return execute(command, authorize);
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
