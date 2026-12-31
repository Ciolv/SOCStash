// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: CC0-1.0

import { defineConfig } from "@playwright/test";
import base from "../../playwright.config";

export default defineConfig({
  ...base,
  testDir: "../playwright/workflows",
  outputDir: "../../.playwright/results/coverage-workflows",
  webServer: { ...base.webServer!, cwd: process.cwd() },
  metadata: { collectCoverage: true },
  testMatch: [
    "capture.spec.ts",
    "detected-capture.spec.ts",
    "groups.spec.ts",
    "inline-editing.spec.ts",
    "kibana-persistence.spec.ts",
    "outcomes.spec.ts",
    "pair-editing.spec.ts",
    "popup.spec.ts",
    "preferences-transfer.spec.ts",
    "site-activation.spec.ts",
    "stash-transactions.spec.ts",
    "sub-stashes.spec.ts",
    "templates.spec.ts",
  ],
});
