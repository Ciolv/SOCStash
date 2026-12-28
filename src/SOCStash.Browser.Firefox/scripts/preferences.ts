// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { downloadJson, readSelection } from "./file-transfer.js";
import {
  idleKey,
  resumeKey,
  type ResumeSettings,
} from "./stashes/time-settings.js";
import {
  exportFile as exportSites,
  parseFile,
  mergePatterns,
} from "./activation/allowlist.js";
import { hostScope, planActivation, type Entry } from "./activation/plan.js";
import {
  isAppearance,
  theme,
  themeKey,
  toastPosition,
  readToastPosition,
  toastPositionKey,
} from "./activation/theme.js";
import {
  matcher,
  project,
  groupReference,
  settingsDocument,
  validateSettings,
  SettingsError,
  settingsKey,
  type State,
} from "./stashes/groups.js";
import { planSettings } from "./stashes/language-transfer.js";
import { languageIds, choicesFor } from "./stashes/language-settings.js";
import { BadPool, type Decision } from "./stashes/language-pools.js";
import { utcDay } from "./stashes/statistics.js";
export { statisticsSnapshot } from "./stashes/statistics.js";
import {
  emptyInsights,
  statisticsPointer,
  withStatisticsReplacement,
  peekStoredState,
} from "./stashes/store.js";
import {
  activeLibrary,
  readOrSave,
  publish,
  type Library,
} from "./templates/library.js";
import {
  outcomeKey,
  savedOutcomes,
  type Outcome,
} from "./templates/outcomes.js";
export { translate } from "./activation/controls.js";

const documentType = "socstash-preferences";
type Inspector = {
  invokeMethodAsync(
    method: string,
    json: string,
    minutes: number,
  ): Promise<string[]>;
};

async function sites() {
  const data = await browser.storage.local.get("siteActivation");
  return (
    (data.siteActivation as { entries: Entry[] } | undefined)?.entries ?? []
  );
}

export async function download(templates: string, statistics: string) {
  const reports = await savedOutcomes();
  const data = {
    outcomes: {
      documentType: "socstash-outcome-templates",
      schemaVersion: 1,
      templates: reports.items,
    },
    bookmarkPrompt: reports.prompt,
    documentType,
    schemaVersion: 1,
    appearance: {
      theme: await theme(),
      toastPosition: await readToastPosition(),
    },
    settings: await settingsDocument(),
    sites: JSON.parse(exportSites(await sites())),
    templates: JSON.parse(templates),
    statistics: JSON.parse(statistics),
  };
  await downloadJson(
    JSON.stringify(data, null, 2),
    "socstash-preferences-v1.json",
  );
}

class Invalid extends Error {
  constructor(
    readonly field: string,
    readonly newer = false,
  ) {
    super(field);
  }
}

export function parsePreferences(raw: string) {
  const data = JSON.parse(raw);
  if (data?.documentType !== documentType) throw new Invalid("/documentType");
  if (data.schemaVersion !== 1)
    throw new Invalid(
      "/schemaVersion",
      Number.isInteger(data.schemaVersion) && data.schemaVersion > 1,
    );
  for (const key of ["appearance", "settings", "sites", "templates"])
    if (!data[key]) throw new Invalid("/" + key);
  if (
    Object.keys(data).some(
      (key) =>
        ![
          "documentType",
          "schemaVersion",
          "appearance",
          "settings",
          "sites",
          "templates",
          "outcomes",
          "bookmarkPrompt",
          "statistics",
        ].includes(key),
    )
  )
    throw new Invalid("/");
  if ("bookmarkPrompt" in data && typeof data.bookmarkPrompt !== "boolean")
    throw new Invalid("/bookmarkPrompt");
  if ("statistics" in data && !data.statistics)
    throw new Invalid("/statistics");
  if ("outcomes" in data && !data.outcomes) throw new Invalid("/outcomes");
  if (!isAppearance(data.appearance.theme))
    throw new Invalid("/appearance/theme");
  if (
    Object.keys(data.appearance).some(
      (key) => key !== "theme" && key !== "toastPosition",
    )
  )
    throw new Invalid("/appearance");
  const position: unknown = data.appearance.toastPosition;
  const corner = position === undefined ? undefined : toastPosition(position);
  if (corner !== position) throw new Invalid("/appearance/toastPosition");
  const settings = validateSettings(data.settings);
  for (const [index, group] of settings.groups.entries())
    if (group.poolId === "")
      throw new Invalid("/settings/groups/" + index + "/poolId");
  for (const key of ["pools", "idleMinutes", "resume"])
    if (!(key in settings)) throw new Invalid("/settings/" + key);
  const file = parseFile(JSON.stringify(data.sites));
  if ("error" in file)
    throw new Invalid(
      "/sites" + (file.location ?? ""),
      file.error === "sitesNewer",
    );
  return {
    theme: data.appearance.theme as string,
    toastPosition: corner,
    settings,
    sites: file.entries,
    templates: JSON.stringify(data.templates),
    outcomes: JSON.stringify(data.outcomes) as string | undefined,
    // Core needs the original JSON to reject duplicate statistics properties.
    statistics: "statistics" in data ? raw : undefined,
    prompt: data.bookmarkPrompt as boolean | undefined,
  };
}

type Incoming = ReturnType<typeof parsePreferences>;

async function snapshot(input: Incoming, inspector: Inspector) {
  const settings = await settingsDocument();
  const entries = await sites();
  const merged = mergePatterns(entries, input.sites);
  const active: string[] = [];
  for (const entry of merged.entries) {
    const scope = hostScope(entry.pattern);
    if (
      scope &&
      planActivation(
        entry,
        await browser.permissions.contains({ origins: [scope] }),
      ) === "active"
    )
      active.push(entry.pattern);
  }
  const address = await activeLibrary();
  const { library } = await readOrSave(address);
  const raw = await peekStoredState();
  const expired = await inspector.invokeMethodAsync(
    "Expired",
    raw,
    input.settings.idleMinutes as number,
  );
  const state: State & { insights?: unknown } = JSON.parse(raw) ?? {
    stashes: [],
    activeId: "",
  };
  return {
    settings,
    today: utcDay(),
    statisticsPointer: await statisticsPointer(),
    entries,
    merged,
    active,
    library,
    address,
    reports: await savedOutcomes(),
    state,
    expired,
    theme: await theme(),
    toastPosition: await readToastPosition(),
    ids: [...languageIds()],
  };
}
type Base = Awaited<ReturnType<typeof snapshot>>;
type Pending = {
  input: Incoming;
  base: Base;
  decisions: Map<string, Decision>;
  groupIds: Map<string, string>;
};
let pending: Pending | undefined;

function plan({ input, base, decisions, groupIds }: Pending) {
  const { result, review } = planSettings(
    base.settings,
    input.settings,
    decisions,
    base.ids,
    groupIds,
  );
  const before = base.settings.resume as ResumeSettings;
  const after = input.settings.resume as ResumeSettings;
  const hosts = [...new Set([...before.hosts, ...after.hosts])];
  const { idleMinutes, ...settings } = result;
  delete settings.resume;
  const match = matcher(settings.groups);
  const choices = choicesFor(settings, match);
  const lost = base.state.stashes
    .filter(
      (s) =>
        s.languageOverrideId &&
        !choices(s.creationUrl).includes(s.languageOverrideId),
    )
    .map((s) =>
      [s.name || s.fallbackNumber || s.number, s.languageOverrideId].join(
        " · ",
      ),
    );
  const added = base.merged.entries.slice(base.entries.length);
  const remaining = {
    ...base.state,
    stashes: base.state.stashes.filter((s) => !base.expired.includes(s.id)),
  };
  const selected = project(settings, remaining, match).selected;
  const previous = project(base.settings, base.state).selected;
  const name = (id: string) => {
    const group = settings.groups.find((g) => g.id === id);
    return group ? groupReference(group) : "";
  };
  const preview = {
    ...review,
    selectedGroup: name(selected),
    previousGroup: name(previous),
    lost,
    expired: base.expired.length,
    destructive:
      base.expired.length > 0 &&
      Number(idleMinutes) < Number(base.settings.idleMinutes),
    current: base.settings,
    incoming: input.settings,
    theme: input.theme,
    previous: base.theme,
    previousCorner: base.toastPosition,
    corner: input.toastPosition ?? base.toastPosition,
    counts: base.merged.counts,
    sites: added.map(({ pattern }) => ({
      pattern,
      active: base.active.includes(pattern),
    })),
    templates: input.templates,
    items: base.library.items,
    outcomes: input.outcomes,
    reports: base.reports.items,
    groupIds: Object.fromEntries(groupIds),
    insights: base.state.insights ?? emptyInsights,
    statistics: input.statistics,
    prompt: input.prompt,
    previousPrompt: base.reports.prompt,
  };
  return {
    preview,
    values: {
      [settingsKey]: settings,
      [toastPositionKey]: preview.corner,
      [themeKey]: input.theme,
      [idleKey]: idleMinutes,
      [resumeKey]: { ...after, hosts },
      siteActivation: { entries: base.merged.entries },
    },
  };
}

export function cancel() {
  pending = undefined;
}

export async function review(file: HTMLInputElement, inspector: Inspector) {
  cancel();
  try {
    const raw = await readSelection(file, "strict");
    if (raw === null) return null;
    const input = parsePreferences(raw);
    pending = {
      input,
      base: await snapshot(input, inspector),
      decisions: new Map(),
      groupIds: new Map(),
    };
    return plan(pending).preview;
  } catch (error) {
    cancel();
    if (error instanceof Invalid)
      return { field: error.field, newer: error.newer };
    if (error instanceof SettingsError)
      return { field: "/settings" + error.location, newer: error.newer };
    if (error instanceof BadPool)
      return {
        field: "/settings/pools",
        poolConflict: error.message || undefined,
      };
    if (error instanceof SyntaxError || error instanceof TypeError)
      return { field: "/" };
    throw error;
  }
}

export function decide(id: string, value: Decision) {
  if (!pending) throw new Error();
  pending.decisions.set(id, value);
  return plan(pending).preview;
}

async function commit(
  inspector: Inspector,
  items: Library["items"],
  ack: boolean,
  reports?: Outcome[],
  counts?: unknown[] | null,
) {
  if (!pending) throw new Error();
  const { base, input } = pending;
  const current = await snapshot(input, inspector);
  if (JSON.stringify(current) !== JSON.stringify(base)) {
    pending = {
      base: current,
      input,
      decisions: new Map(),
      groupIds: new Map(),
    };
    return plan(pending).preview;
  }
  const { preview, values } = plan(pending);
  if (!preview.complete || (preview.destructive && !ack)) return preview;
  const save = (pointer: Record<string, string>) =>
    publish(
      base.address,
      { revision: base.library.revision + 1, items },
      {
        ...pointer,
        ...values,
        [outcomeKey]: {
          revision: base.reports.revision + 1,
          items: reports ?? base.reports.items,
          prompt: input.prompt ?? base.reports.prompt,
        },
      },
    );
  if (input.statistics !== undefined) {
    if (!ack || !Array.isArray(counts)) return preview;
    await withStatisticsReplacement(counts, save);
  } else await save({});
  cancel();
  return null;
}

export function confirm(
  inspector: Inspector,
  items: Library["items"],
  ack: boolean,
  reports?: Outcome[],
  counts?: unknown[] | null,
) {
  return navigator.locks.request(settingsKey, () =>
    navigator.locks.request(resumeKey, () =>
      navigator.locks.request("preferences", () =>
        commit(inspector, items, ack, reports, counts),
      ),
    ),
  );
}
