// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "vitest";

const components = import.meta.glob<string>(
  "/src/SOCStash.Browser.*/**/*.razor",
  { eager: true, query: "?raw", import: "default" },
);

// Check literal attributes only. Computed classes and styles need browser coverage.
const markup = Object.entries(components).map(([file, source]) => ({
  file,
  text:
    source
      .replace(/@\*[\s\S]*?\*@|<!--[\s\S]*?-->/g, "")
      .match(/<[a-zA-Z](?:[^<>"']|"[^"]*"|'[^']*')*>/g)
      ?.join("\n") ?? "",
}));

test.each([
  ["action-menu", "ActionMenu"],
  ["evidence-options", "EvidenceChoices"],
  ["field-summary", "FieldSummary"],
  ["delete-actions", "DeleteActions"],
])("%s belongs to %s", (token, component) => {
  const owners = markup.filter(({ text, file }) => {
    const matches = Array.from(
      text.matchAll(/\sclass\s*=\s*(["'])(.*?)\1/gs),
    ).filter(([, , value]) => value.split(/\s+/).includes(token));
    // Bound the legacy wrappers for referenced fields, duplicate edits and stash deletion.
    if (
      token === "delete-actions" &&
      file === "/src/SOCStash.Browser.Firefox/Stashes/StashPanel.razor"
    ) {
      expect(matches.length, file).toBeLessThanOrEqual(3);
      return false;
    }
    return matches.length > 0;
  });
  expect(owners.map(({ file }) => file)).toEqual([
    `/src/SOCStash.Browser.Common/${component}.razor`,
  ]);
});

test("Razor components leave presentation in shared stylesheets", () => {
  const inline = markup.filter(({ text }) =>
    /<style\b|\sstyle\s*=\s*["']/i.test(text),
  );
  expect(inline.map(({ file }) => file)).toEqual([]);
});
