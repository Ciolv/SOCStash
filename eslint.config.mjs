// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: CC0-1.0

import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["src/SOCStash.Browser.Firefox/wwwroot/js/"]),
  {
    files: [
      "src/SOCStash.Browser.Firefox/scripts/**/*.ts",
      "playwright*.config.ts",
      "tests/playwright/**/*.ts",
      "vitest.config.mts",
      "tests/vitest/**/*.ts",
    ],
    extends: [js.configs.recommended, tseslint.configs.recommended],
  },
  {
    files: ["src/SOCStash.Browser.Firefox/scripts/**/*.ts"],
    languageOptions: {
      parserOptions: {
        project: "./src/SOCStash.Browser.Firefox/tsconfig.json",
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
    },
  },
]);
