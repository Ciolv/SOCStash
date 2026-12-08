// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "@playwright/test";

test("stash transactions serialize stale edits and abort failed writes", async ({
  page,
}) => {
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const { transact } = await import("/js/stashes/store.js");
    const request = indexedDB.open(
      `transaction-test-${crypto.randomUUID()}`,
      1,
    );
    request.onupgradeneeded = () =>
      request.result.createObjectStore("stashState");
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const apply = (json: string, command: string) => {
      const state = JSON.parse(json) ?? { value: "original" };
      const edit = JSON.parse(command).edit;
      if (edit.value === "fail") throw new Error("failure");
      if (edit.expectedValue !== state.value)
        return JSON.stringify({ state, changed: false, status: "Conflict" });
      return JSON.stringify({
        state: { value: edit.value },
        changed: true,
        status: "Saved",
      });
    };
    const command = (value: string) => ({
      type: "stash-edit" as const,
      id: "one",
      edit: {
        seq: 1,
        expectedKey: "key",
        expectedValue: "original",
        key: "key",
        value,
      },
    });
    const outcomes = await Promise.all([
      transact(db, apply, command("first")),
      transact(db, apply, command("second")),
    ]);
    try {
      await transact(db, apply, command("fail"));
    } catch {
      // A failed command must abort its transaction.
    }
    const read = db
      .transaction("stashState")
      .objectStore("stashState")
      .get("current");
    const saved = await new Promise<string>((resolve, reject) => {
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
    });
    db.close();
    return {
      statuses: outcomes.map((item) => item.status),
      saved: JSON.parse(saved),
    };
  });
  expect(result.statuses).toEqual(["Saved", "Conflict"]);
  expect(result.saved).toEqual({ value: "first" });
});
