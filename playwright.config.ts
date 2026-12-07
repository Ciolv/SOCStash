// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: CC0-1.0

import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:5255";

export default defineConfig({
  testDir: "./tests/playwright/workflows",
  outputDir: "./.playwright/results/workflows",
  use: { browserName: "firefox", baseURL },
  webServer: {
    command: `dotnet run --project src/SOCStash.Firefox/SOCStash.Firefox.csproj --no-launch-profile -- --urls ${baseURL}`,
    url: baseURL,
    timeout: 120_000,
  },
});
