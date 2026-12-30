// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, firefox, test } from "@playwright/test";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";

const profileDir = ".playwright/firefox-profile";

test("SOCStash is enabled after reopening the Firefox profile", async ({
  headless,
}) => {
  if (!existsSync(profileDir)) {
    throw new Error(
      "Create the dedicated Firefox profile with npm run test:firefox:profile and install the SOCStash XPI.",
    );
  }

  const context = await firefox.launchPersistentContext(profileDir, {
    headless,
  });
  await context.close();

  // Read Firefox's add-on state after shutdown so it reflects the reopened profile.
  const profile: {
    addons: Array<{
      type: string;
      id: string;
      active: boolean;
    }>;
  } = JSON.parse(await readFile(`${profileDir}/extensions.json`, "utf8"));
  const enabled = profile.addons
    .filter((addon) => addon.type === "extension" && addon.active)
    .map((addon) => addon.id);

  expect(
    enabled,
    "Install and enable a signed SOCStash development or production XPI.",
  ).toContainEqual(expect.stringMatching(/^socstash(-dev)?@ciolv$/));
});
