// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { expect, it } from "vitest";
import {
  importSettings,
  reviewSettings,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/language-transfer";

const settings = { version: 1, mode: "all", selected: "", groups: [] };
const group = { id: "first", pattern: "one.test" };
function review(text: string) {
  return reviewSettings({
    files: [{ text: async () => text }],
  } as unknown as HTMLInputElement);
}

it.each([
  [{ version: 0 }, "/version"],
  [{ version: "2" }, "/version"],
  [{ mode: "wrong" }, "/mode"],
  [{ selected: null }, "/selected"],
  [{ groups: null }, "/groups"],
  [{ groups: [group, group] }, "/groups/1/id"],
  [{ groups: [{ ...group, alias: "a\nb" }] }, "/groups/0/alias"],
  [{ groups: [group, { ...group, id: "other" }] }, "/groups/1/pattern"],
  [{ groups: [null] }, "/groups/0"],
  [{ idleMinutes: 0 }, "/idleMinutes"],
  [
    {
      resume: {
        enabled: true,
        minutes: 1,
        hosts: ["one.test", "invalid/path"],
      },
    },
    "/resume/hosts/1",
  ],
  [{ pools: [null] }, "/pools"],
] as const)("identifies the invalid field in %j", async (patch, location) => {
  expect(await review(JSON.stringify({ ...settings, ...patch }))).toMatchObject(
    { error: "groupInvalid", location },
  );
  await expect(importSettings()).rejects.toThrow("Missing file");
});

it("distinguishes a newer version before validating its structure", async () => {
  expect(await review('{"version":2,"future":true}')).toMatchObject({
    error: "groupFileNewer",
  });
  expect(await review("{")).toMatchObject({ error: "groupInvalid" });
});
