// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: CC0-1.0

import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/playwright/firefox-extension",
  outputDir: "./.playwright/results/firefox-extension",
  workers: 1,
});
