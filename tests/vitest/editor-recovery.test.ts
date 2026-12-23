// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, it } from "vitest";
import { createEditorRecovery } from "../../src/SOCStash.Browser.Firefox/scripts/stashes/editor-recovery.js";

it("orders recoveries within a window while other windows can reopen", async () => {
  const values = new Map<string, unknown>();
  const { close, takeRecovery } = createEditorRecovery("test", {
    get: async (key) => ({ [key]: values.get(key) }),
    set: async (entries) => {
      Object.entries(entries).forEach(([key, value]) => values.set(key, value));
    },
    remove: async (key) => {
      values.delete(key);
    },
  });
  const first = Promise.withResolvers<string>();
  close(1, () => first.promise);
  close(1, async () => "second");
  close(2, async () => "independent");

  const reopened = takeRecovery(1);
  expect(await takeRecovery(2)).toBe("independent");
  expect(values.size).toBe(0);
  first.resolve("first");
  expect(await reopened).toBe("second");
  expect(await takeRecovery(1)).toBeUndefined();
});
