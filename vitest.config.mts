// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: CC0-1.0

import { defineConfig } from "vitest/config";
import {
  scriptPattern,
  transpileForCoverage,
} from "./tests/coverage-tools/coverage-transpile.mjs";

export default defineConfig({
  // Match Firefox's test build so Istanbul assigns the same counters to both runs.
  oxc: { exclude: scriptPattern },
  plugins: [
    {
      name: "socstash-coverage-transpile",
      enforce: "pre",
      transform(source, id) {
        const file = id.split("?")[0];
        if (scriptPattern.test(file)) return transpileForCoverage(source, file);
        return undefined;
      },
    },
  ],
  test: {
    environment: "node",
    include: ["tests/vitest/**/*.test.ts"],
    passWithNoTests: true,
    coverage: {
      provider: "istanbul",
      reporter: ["text", "json", "lcovonly"],
      include: ["src/SOCStash.Browser.Firefox/scripts/**/*.ts"],
    },
  },
});
