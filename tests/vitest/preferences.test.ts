// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expect, it } from "vitest";
import { parsePreferences } from "../../src/SOCStash.Firefox/scripts/preferences";
import { parseFile } from "../../src/SOCStash.Firefox/scripts/activation/allowlist";
import { validateSettings } from "../../src/SOCStash.Firefox/scripts/stashes/groups";

const settings = {
  version: 1,
  mode: "all",
  selected: "",
  groups: [],
  pools: [],
  idleMinutes: 180,
  resume: { enabled: true, minutes: 10, hosts: [] },
};
const file = {
  documentType: "socstash-preferences",
  schemaVersion: 1,
  appearance: { theme: "system" },
  settings,
  sites: { schemaVersion: 1, entries: [] },
  templates: {
    documentType: "socstash-query-templates",
    schemaVersion: 1,
    templates: [],
  },
};

it("keeps complete files separate from the standalone documents", () => {
  const raw = JSON.stringify(file);
  expect(parsePreferences(raw).settings).toEqual(settings);
  expect(parseFile(raw)).toHaveProperty("error");
  expect(() => validateSettings(file)).toThrow();
});

it.each([
  [{ schemaVersion: 2 }, "/schemaVersion"],
  [{ appearance: { theme: "auto" } }, "/appearance/theme"],
  [{ settings: { ...settings, resume: undefined } }, "/settings/resume"],
  [{ settings: { ...settings, pools: undefined } }, "/settings/pools"],
  [{ settings: { ...settings, idleMinutes: 0 } }, "/idleMinutes"],
  [{ sites: { schemaVersion: 2 } }, "/sites"],
  [{ templates: null }, "/templates"],
  [{ stashes: [] }, "/"],
] as const)(
  "rejects an incomplete or unsupported document %j",
  (patch, field) => {
    expect(() =>
      parsePreferences(JSON.stringify({ ...file, ...patch })),
    ).toThrow(field);
  },
);
