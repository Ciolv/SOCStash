// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import assert from "node:assert/strict";
import test from "node:test";
import postcss from "postcss";
import stylelint from "stylelint";
import { config, tokenErrors, stylesheets } from "./rules.mjs";

for (const [rule, code] of [
  ["property-no-unknown", "a { colro: inherit }"],
  ["declaration-property-value-no-unknown", "a { display: grdi }"],
  ["declaration-block-no-duplicate-properties", "a { gap: 1rem; gap: 2rem }"],
  [
    "declaration-block-no-duplicate-custom-properties",
    "a { --ink: 1; --ink: 2 }",
  ],
  ["no-duplicate-selectors", "a { display: block } a { padding: 0 }"],
  ["color-no-hex", "button { color: #222 }"],
  ["color-named", "button { background: red }"],
  ["function-disallowed-list", "a { border: 1px solid oklch(70% 0.1 15) }"],
  ["declaration-no-important", "a { margin: 0 !important }"],
]) {
  test(rule, async () => {
    const { results } = await stylelint.lint({ code, config });
    assert.ok(results[0].warnings.some((w) => w.rule === rule));
  });
}

test("resolve tokens across linked sheets only, including nested fallbacks", () => {
  const page =
    '<link href="theme.css" rel="stylesheet"><!-- <link rel="stylesheet" href="other.css"> -->';
  assert.deepEqual(stylesheets(page), ["theme.css"]);
  const theme = postcss.parse(":root { --ink: CanvasText }");
  const controls = postcss.parse(`
    .panel {
      color: var(--ink);
      opacity: var(--dynamic, 0);
      border-color: var(--dynamic, var(--missing));
      content: "var(--literal)";
    }
  `);
  assert.deepEqual(
    tokenErrors([theme, controls]).map((e) => e.token),
    ["--missing"],
  );
  assert.deepEqual(
    tokenErrors([controls]).map((e) => e.token),
    ["--ink", "--missing"],
  );
});
