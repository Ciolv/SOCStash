// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test as base, type Page } from "@playwright/test";
import { instrumentedRoot } from "../../coverage-tools/coverage-transpile.mjs";

export { expect } from "@playwright/test";

export const test = base.extend({
  context: async ({ context }, use, info) => {
    if (!info.project.metadata.collectCoverage) {
      await use(context);
      return;
    }

    await context.route(
      (url) => /^\/js\/[\w/-]+\.js$/u.test(url.pathname),
      (route) => {
        const path = new URL(route.request().url()).pathname.slice(
          "/js/".length,
        );
        return route.fulfill({ path: join(instrumentedRoot, path) });
      },
    );
    await use(context);
    if (info.status !== "passed") return;
    // A sidebar and its background adapter can run in separate documents.
    let recorded = 0;
    for (const page of context.pages()) {
      const coverage = await page.evaluate(() =>
        Reflect.get(globalThis, "__coverage__"),
      );
      if (!coverage || Object.keys(coverage).length === 0) continue;
      const directory = info.outputPath(`page-${++recorded}`);
      await mkdir(directory, { recursive: true });
      await writeFile(
        join(directory, "browser-coverage.json"),
        JSON.stringify(coverage),
      );
    }
    if (!recorded)
      throw new Error("No production coverage collected from Firefox");
  },
});

export function loadScript(page: Page, file: string) {
  const root = test.info().project.metadata.collectCoverage
    ? instrumentedRoot
    : "src/SOCStash.Browser.Firefox/wwwroot/js";
  return page.addScriptTag({ path: join(root, file) });
}
