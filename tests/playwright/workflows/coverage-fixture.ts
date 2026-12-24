// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test as base, type Page } from "@playwright/test";
import { instrumentedRoot } from "../../coverage-tools/coverage-transpile.mjs";

export { expect } from "@playwright/test";

export const test = base.extend({
  page: async ({ page }, use, info) => {
    if (!info.project.metadata.collectCoverage) {
      await use(page);
      return;
    }

    await page.route(
      (url) => /^\/js\/[\w/-]+\.js$/u.test(url.pathname),
      (route) => {
        const path = new URL(route.request().url()).pathname.slice(
          "/js/".length,
        );
        return route.fulfill({ path: join(instrumentedRoot, path) });
      },
    );
    await use(page);
    if (info.status !== "passed") return;
    const coverage = await page.evaluate(() =>
      Reflect.get(globalThis, "__coverage__"),
    );
    if (!coverage || Object.keys(coverage).length === 0) {
      throw new Error("No production coverage collected from Firefox");
    }
    await writeFile(
      info.outputPath("browser-coverage.json"),
      JSON.stringify(coverage),
    );
  },
});

export function loadScript(page: Page, file: string) {
  const root = test.info().project.metadata.collectCoverage
    ? instrumentedRoot
    : "src/SOCStash.Browser.Firefox/wwwroot/js";
  return page.addScriptTag({ path: join(root, file) });
}
