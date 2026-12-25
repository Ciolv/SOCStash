// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expect, it } from "vitest";
import Ajv2020 from "ajv/dist/2020";
import preferencesSchema from "../../src/SOCStash.Browser.Firefox/wwwroot/preferences-v1.schema.json";
import outcomes from "../../src/SOCStash.Browser.Firefox/wwwroot/outcome-templates-v1.schema.json";
import single from "../../src/SOCStash.Browser.Firefox/wwwroot/query-templates-v1.schema.json";
import multi from "../../src/SOCStash.Browser.Firefox/wwwroot/query-templates-v2.schema.json";
import { appearance } from "../../src/SOCStash.Browser.Firefox/scripts/activation/theme";
import {
  parsePreferences,
  review,
} from "../../src/SOCStash.Browser.Firefox/scripts/preferences";
import { parseFile } from "../../src/SOCStash.Browser.Firefox/scripts/activation/allowlist";
import { validateSettings } from "../../src/SOCStash.Browser.Firefox/scripts/stashes/groups";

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

it("embeds either version of the template document unchanged", () => {
  const valid = new Ajv2020()
    .addSchema(single, "query-templates-v1.schema.json")
    .addSchema(multi, "query-templates-v2.schema.json")
    .compile(preferencesSchema.properties.templates);
  const name = "Host";
  const kql = { languageId: "kql", body: "host: {{ip}}" };
  const bodies = [kql, { languageId: "lucene", body: "host:{{ip}}" }];
  const first = { ...file.templates, templates: [{ name, ...kql }] };
  const second = {
    ...file.templates,
    schemaVersion: 2,
    templates: [{ name, bodies }],
  };
  for (const templates of [first, second]) {
    expect(valid(templates)).toBe(true);
    const parsed = parsePreferences(JSON.stringify({ ...file, templates }));
    expect(JSON.parse(parsed.templates)).toEqual(templates);
  }
  expect(valid({ ...first, schemaVersion: 2 })).toBe(false);
  expect(valid({ ...second, schemaVersion: 1 })).toBe(false);
  expect(valid({ ...second, templates: [{ name, bodies: [] }] })).toBe(false);
  expect(
    valid({ ...second, templates: [{ name, bodies, resolved: "private" }] }),
  ).toBe(false);
});

it.each(["system", "light", "dark"])(
  "accepts the same %s theme from storage and an imported preference",
  (theme) => {
    const raw = JSON.stringify({ ...file, appearance: { theme } });
    expect(appearance(theme)).toBe(theme);
    expect(parsePreferences(raw).theme).toBe(theme);
  },
);

it.each(["top-left", "top-right", "bottom-left", "bottom-right"])(
  "accepts the %s notification corner in transfers",
  (position) => {
    const raw = JSON.stringify({
      ...file,
      appearance: { theme: "system", toastPosition: position },
    });
    expect(parsePreferences(raw).toastPosition).toBe(position);
  },
);

it("accepts missing corners in older files but rejects malformed transfers", () => {
  expect(parsePreferences(JSON.stringify(file)).toastPosition).toBeUndefined();
  const raw = JSON.stringify({
    ...file,
    appearance: { theme: "light", toastPosition: "center" },
  });
  expect(() => parsePreferences(raw)).toThrow("/appearance/toastPosition");
});

it("defaults broken storage to system while rejecting invalid imports", () => {
  const raw = JSON.stringify({ ...file, appearance: { theme: ["dark"] } });
  expect(appearance(["dark"])).toBe("system");
  expect(() => parsePreferences(raw)).toThrow("/appearance/theme");
});

it("keeps complete files separate from the standalone documents", () => {
  const raw = JSON.stringify(file);
  expect(parsePreferences(raw).settings).toEqual(settings);
  expect(parseFile(raw)).toHaveProperty("error");
  expect(() => validateSettings(file)).toThrow();
});

it.each([
  [{ schemaVersion: 2 }, "/schemaVersion"],
  [{ bookmarkPrompt: "false" }, "/bookmarkPrompt"],
  [{ outcomes: null }, "/outcomes"],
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

it.each([
  ["lab", "Other", "lab (1, 3)"],
  ["other", " LAB ", "LAB (1, 3)"],
])(
  "reports duplicate pools for ID %s and name %s",
  async (id, name, poolConflict) => {
    const pool = { id: "lab", name: "Lab", members: ["kql"], defaultId: "kql" };
    const pools = [
      pool,
      { ...pool, id: "ops", name: "Ops" },
      { ...pool, id, name },
    ];
    const raw = JSON.stringify({ ...file, settings: { ...settings, pools } });
    const input = {
      files: [new File([raw], "preferences.json")],
    } as unknown as HTMLInputElement;
    const result = await review(input, { invokeMethodAsync: async () => [] });
    expect(result).toEqual({ field: "/settings/pools", poolConflict });
  },
);

it("keeps bookmark naming preferences and group restrictions in complete exports", () => {
  const valid = new Ajv2020().compile(outcomes);
  const template = { name: "Report", body: "{{notes}}", groups: ["lab.test"] };
  const doc = {
    documentType: "socstash-outcome-templates",
    schemaVersion: 1,
    templates: [template],
  };
  expect(valid(doc)).toBe(true);
  expect(
    valid({ ...doc, templates: [{ ...template, notes: "private" }] }),
  ).toBe(false);
  const parsed = parsePreferences(
    JSON.stringify({ ...file, outcomes: doc, bookmarkPrompt: false }),
  );
  expect(parsed.prompt).toBe(false);
  expect(JSON.parse(parsed.outcomes!)).toEqual(doc);
});
