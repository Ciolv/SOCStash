// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import postcss from "postcss";
import stylelint from "stylelint";
import { config, stylesheets, tokenErrors } from "./rules.mjs";

const root = resolve(
  import.meta.dirname,
  "../../src/SOCStash.Browser.Firefox/wwwroot",
);
const files = globSync("**/*.css", { cwd: root });
const result = await stylelint.lint({
  files,
  cwd: root,
  config,
  formatter: "string",
});
if (result.report) console.error(result.report);
if (result.errored) process.exitCode = 1;

const unlinked = new Set(files.map((file) => resolve(root, file)));
for (const page of globSync("*.html", { cwd: root })) {
  const links = stylesheets(readFileSync(resolve(root, page), "utf8"));
  const sheets = links.map((link) => {
    const from = resolve(root, link);
    unlinked.delete(from);
    return postcss.parse(readFileSync(from, "utf8"), { from });
  });
  for (const { token, decl } of tokenErrors(sheets)) {
    console.error(
      `${decl.source.input.file}:${decl.source.start.line}: unknown ${token} on ${page}`,
    );
    process.exitCode = 1;
  }
}
for (const file of unlinked) {
  console.error(`${file}: not linked by any extension page`);
  process.exitCode = 1;
}
