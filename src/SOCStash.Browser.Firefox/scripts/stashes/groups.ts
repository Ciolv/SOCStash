// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { downloadJson } from "../file-transfer.js";
import {
  idleKey,
  resumeKey,
  validIdleMinutes,
  validResumeMinutes,
  defaultResumeSettings,
  type ResumeSettings,
} from "./time-settings.js";
import { parsePools, type Pool } from "./language-pools.js";
import { languageView } from "./language-settings.js";
import { orderPatterns } from "./resolution.js";
import { backgroundOrder } from "./store.js";
import { expand, matchesDocument } from "../activation/plan.js";

export type Group = {
  id: string;
  pattern: string;
  alias?: string;
  poolId?: string;
};
export type Settings = {
  version: 1;
  pools?: Pool[];
  follow?: string;
  idleMinutes?: unknown;
  resume?: unknown;
  groups: Group[];
  mode: string;
  selected: string;
  [key: string]: unknown;
};
type Source = {
  id: string;
  creationUrl?: string | null;
  captureCount?: number;
  languageOverrideId?: string | null;
  name?: string | null;
  number?: number;
  fallbackNumber?: number;
};
export type State = {
  activeId: string;
  stashes: Source[];
  groupRevision?: number;
};
export const settingsKey = "socstashSettings";
const defaultMode = "horizontal-tabs";
const modes = [defaultMode, "vertical-tabs", "all"];
const fallback = "ungrouped";

function orderedEntries(groups: Group[], order = orderPatterns) {
  const entries = groups.flatMap((group) =>
    expand(group.pattern).map((pattern) => ({ pattern, group })),
  );
  if (groups.length < 2) return entries;
  return Array.from(order(entries.map((entry) => entry.pattern)), (index) => {
    const entry = entries[index];
    if (!entry) throw new RangeError("Invalid group order index");
    return entry;
  });
}

export function matcher(groups: Group[], order = orderPatterns) {
  const entries = orderedEntries(groups, order);
  return (url?: string | null) =>
    url
      ? entries.find((entry) => matchesDocument(entry.pattern, url))?.group
      : undefined;
}

// Background capture has a standalone runtime. Load it before projecting any stash state.
export async function backgroundMatcher(groups: Group[]) {
  return matcher(
    groups,
    groups.length < 2 ? undefined : await backgroundOrder(),
  );
}

export function groupReference(group: Group) {
  return group.alias ? group.alias + " (" + group.pattern + ")" : group.pattern;
}

export function groupLabel(groups: Group[], group: Group) {
  if (!group.alias) return group.pattern;
  return groups.some(
    (other) => other.id !== group.id && other.alias === group.alias,
  )
    ? groupReference(group)
    : group.alias;
}

class Invalid extends Error {
  constructor(
    readonly key: string,
    readonly conflict = "",
  ) {
    super(key + " " + conflict);
  }
}

export function saveGroup(
  groups: Group[],
  id: string,
  pattern: string,
  alias: string,
) {
  const entries = expand(pattern);
  const prior = groups.find((g) => g.id === id);
  if (!entries[0] || (id && !prior)) throw new Invalid("groupInvalid");
  if (/[\r\n\u2028\u2029]/.test(alias) || Array.from(alias.trim()).length > 64)
    throw new Invalid("groupAliasInvalid");
  const conflict = groups.find(
    (g) =>
      g.id !== id && expand(g.pattern).some((entry) => entries.includes(entry)),
  );
  if (conflict) throw new Invalid("groupConflict", groupReference(conflict));
  const saved = {
    ...prior,
    id: id || crypto.randomUUID(),
    pattern: entries.length === 1 ? entries[0] : pattern.trim().toLowerCase(),
    alias: alias.trim() || undefined,
  };
  if (prior) groups[groups.indexOf(prior)] = saved;
  else groups.push(saved);
  return saved;
}

export function suggestions(
  groups: Group[],
  stashes: Source[],
  chosen: string[] = [],
) {
  const hosts = new Set(
    stashes.flatMap((s) => URL.parse(s.creationUrl ?? "")?.hostname ?? []),
  );
  const proposals = Array.from(hosts).flatMap((pattern) => {
    const trial = [...groups];
    try {
      saveGroup(trial, "", pattern, "");
      return trial.slice(groups.length);
    } catch {
      return [];
    }
  });
  const selected = new Set(chosen);
  // Rank all alternatives once. Removing unchecked groups preserves the remaining order.
  const entries = orderedEntries([...groups, ...proposals]).map(
    (entry, rank) => ({ ...entry, rank }),
  );
  const planned = new Set([
    ...groups,
    ...proposals.filter((g) => selected.has(g.pattern)),
  ]);
  const active = entries.filter((entry) => planned.has(entry.group));
  const unchecked = Map.groupBy(
    entries.filter((entry) => !planned.has(entry.group)),
    (entry) => entry.group.pattern,
  );
  const counts = new Map<Group, number>();
  const count = (group: Group) =>
    counts.set(group, (counts.get(group) ?? 0) + 1);
  for (const { creationUrl } of stashes) {
    if (!creationUrl) continue;
    const current = active.find((entry) =>
      matchesDocument(entry.pattern, creationUrl),
    );
    if (current) count(current.group);
    // Only the host and its ancestors can claim this stash if added to the selection.
    const host = URL.parse(creationUrl)?.hostname;
    if (!host) continue;
    const labels = host.split(".");
    while (labels.length) {
      const proposed = unchecked
        .get(labels.join("."))
        ?.find(
          (entry) =>
            (!current || entry.rank < current.rank) &&
            matchesDocument(entry.pattern, creationUrl),
        );
      labels.shift();
      if (proposed) count(proposed.group);
    }
  }
  return proposals.map((group) => ({
    pattern: group.pattern,
    count: counts.get(group) ?? 0,
  }));
}

export function project(
  settings: Settings,
  state: State,
  match = matcher(settings.groups),
) {
  const { groups, mode } = settings;
  const view = [...groups, { id: fallback, pattern: "" }].map((g) => ({
    ...g,
    label: groupLabel(groups, g),
    members: [] as string[],
  }));
  const lookup = new Map(view.map((g) => [g.id, g]));
  for (const stash of state.stashes) {
    const owner = match(stash.creationUrl)?.id ?? fallback;
    lookup.get(owner)?.members.push(stash.id);
  }
  const active =
    view.find((g) => g.members.includes(state.activeId))?.id ?? fallback;
  const selected = lookup.get(settings.selected)?.members.length
    ? settings.selected
    : active;
  return { groups: view, mode, selected, active };
}

export async function readSettings(): Promise<Settings> {
  const data = await browser.storage?.local?.get(settingsKey);
  return (
    (data?.[settingsKey] as Settings | undefined) ?? {
      version: 1,
      groups: [],
      mode: defaultMode,
      selected: "",
    }
  );
}

export async function updateSettings(
  edit: (settings: Settings) => void,
): Promise<Settings> {
  return navigator.locks.request(settingsKey, async () => {
    const settings = await readSettings();
    edit(settings);
    await browser.storage.local.set({ [settingsKey]: settings });
    return settings;
  });
}

async function persistSelection(
  snapshot: Settings,
  selected: string,
  marker: string,
) {
  if (
    !snapshot.selected ||
    (snapshot.selected === selected && snapshot.follow === marker)
  )
    return;
  await navigator.locks.request(settingsKey, async () => {
    const latest = await readSettings();
    if (
      latest.selected !== snapshot.selected ||
      latest.follow !== snapshot.follow ||
      JSON.stringify(latest.groups) !== JSON.stringify(snapshot.groups)
    )
      return;
    await browser.storage.local.set({
      [settingsKey]: { ...latest, selected, follow: marker },
    });
  });
}

// Record a deliberate selection against the active investigation. A capture
// while all views were closed must still reveal the destination on reopen.
export async function projectGroups(state: State) {
  const { settings, notices, failed, match } = await languageView(
    await readSettings(),
    state,
  );
  const view = project(settings, state, match);
  const current = state.stashes.find((s) => s.id === state.activeId);
  const revision = state.groupRevision ?? 0;
  const captures = current?.captureCount ?? 0;
  // No prefix on legacy selections until the first activation or undo.
  const prefix = revision ? revision + ":" : "";
  const marker = prefix + state.activeId + "/" + captures + "/" + view.active;
  if (settings.follow && settings.follow !== marker)
    view.selected = view.active;

  const [owner, count] = settings.follow?.split("/") ?? [];
  const savedRevision = owner?.includes(":") ? Number(owner.split(":")[0]) : 0;
  const newer =
    savedRevision > revision ||
    (savedRevision === revision &&
      owner === prefix + state.activeId &&
      Number(count) > captures);
  if (current && !newer) {
    // A settings failure must not block the investigation. Retry on refresh.
    await persistSelection(settings, view.selected, marker).catch(
      () => undefined,
    );
  }
  return { ...view, marker, pools: settings.pools, notices, failed };
}

export function observeGroups(refresh: () => void, signal: AbortSignal) {
  // GroupSession moves focus. Native scrolling can then push the selected tab out of the viewport.
  document.addEventListener(
    "keydown",
    (event) => {
      if (!(event.target instanceof HTMLButtonElement)) return;
      const tabs = event.target.closest(".group-tabs");
      if (!tabs) return;
      const layout = tabs.parentElement?.classList;
      const vertical = layout?.contains("vertical-tabs");
      if (!vertical && !layout?.contains("horizontal-tabs")) return;
      const arrows = vertical
        ? ["ArrowUp", "ArrowDown"]
        : ["ArrowLeft", "ArrowRight"];
      if (
        event.key === "Home" ||
        event.key === "End" ||
        arrows.includes(event.key)
      )
        event.preventDefault();
    },
    { signal },
  );
  // Measure only the sidebar. A column fits as many rotated labels as its
  // height permits, then another column grows into the half-width budget.
  const layout = () => {
    const tabs = document.querySelector<HTMLElement>(
      ".vertical-tabs .group-tabs",
    );
    if (!tabs || !tabs.parentElement) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const parent = tabs.parentElement;
    const style = getComputedStyle(parent);
    const available =
      parent.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight);
    // Each 10rem row or 4rem column consumes a quarter-rem gap. Padding
    // on both sides costs one additional gap after the last track.
    const fit = (pixels: number, track: number) =>
      Math.max(1, Math.floor((pixels / rem - 0.25) / (track + 0.25)));
    const count = Math.max(1, tabs.childElementCount);
    const capacity = fit(tabs.clientHeight, 10);
    const budget = fit(available / 2, 4);
    const rows = Math.min(count, Math.max(capacity, Math.ceil(count / budget)));
    tabs.style.setProperty("--rows", String(rows));
    tabs.style.setProperty("--columns", String(Math.ceil(count / rows)));
  };
  if (typeof ResizeObserver !== "undefined" && document.body) {
    const resize = new ResizeObserver(layout);
    resize.observe(document.body);
    window.addEventListener("resize", layout, { signal });
    const changes = new MutationObserver(layout);
    changes.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });
    signal.addEventListener("abort", () => {
      resize.disconnect();
      changes.disconnect();
    });
  }
  const changed = (changes: Record<string, unknown>, area: string) => {
    if (area === "local" && settingsKey in changes) refresh();
  };
  browser.storage?.onChanged?.addListener(changed);
  signal.addEventListener("abort", () =>
    browser.storage?.onChanged?.removeListener?.(changed),
  );
}

type Command = {
  action: string;
  id: string;
  pattern: string;
  alias: string;
  patterns: string[];
  marker: string;
  poolId: string;
};
export async function changeGroup(command: Command) {
  try {
    await updateSettings((settings) => {
      const { id, pattern, alias, action, patterns, marker } = command;
      if (action === "save") {
        if (
          command.poolId &&
          !settings.pools?.some((pool) => pool.id === command.poolId)
        )
          throw new Invalid("poolInvalidChoice");
        saveGroup(settings.groups, id, pattern, alias);
        const group = id
          ? settings.groups.find((g) => g.id === id)!
          : settings.groups.at(-1)!;
        if (command.poolId) group.poolId = command.poolId;
        else delete group.poolId;
      } else if (action === "remove")
        settings.groups = settings.groups.filter((g) => g.id !== id);
      else if (action === "mode" && modes.includes(id)) settings.mode = id;
      else if (action === "select") {
        settings.selected = id;
        settings.follow = marker;
      } else if (action === "create") {
        for (const host of patterns) saveGroup(settings.groups, "", host, "");
      } else throw new Invalid("groupInvalid");
    });
    return null;
  } catch (error) {
    if (error instanceof Invalid)
      return { key: error.key, conflict: error.conflict };
    throw error;
  }
}

export class SettingsError extends Error {
  constructor(
    readonly location: string,
    readonly newer = false,
  ) {
    super("groupInvalid " + location);
  }
}

function validateGroups(groups: Group[] | undefined) {
  if (!Array.isArray(groups)) throw new SettingsError("/groups");
  const checked: Group[] = [];
  for (const [index, group] of groups.entries()) {
    const path = "/groups/" + index;
    if (
      !group ||
      Object.keys(group).some(
        (k) => !["id", "pattern", "alias", "poolId"].includes(k),
      )
    )
      throw new SettingsError(path);
    if (
      typeof group.id !== "string" ||
      !/^[a-zA-Z0-9-]+$/.test(group.id) ||
      group.id === fallback ||
      checked.some((g) => g.id === group.id)
    )
      throw new SettingsError(path + "/id");
    if (typeof group.pattern !== "string")
      throw new SettingsError(path + "/pattern");
    if (group.alias !== undefined && typeof group.alias !== "string")
      throw new SettingsError(path + "/alias");
    let saved: Group;
    try {
      saved = saveGroup(checked, "", group.pattern, group.alias ?? "");
    } catch (error) {
      if (!(error instanceof Invalid)) throw error;
      throw new SettingsError(
        path + (error.key === "groupAliasInvalid" ? "/alias" : "/pattern"),
      );
    }
    saved.id = group.id;
    if (group.poolId !== undefined)
      saved.poolId = typeof group.poolId === "string" ? group.poolId : "";
  }
  return checked;
}

function validateResume(value: unknown) {
  if (value === undefined) return;
  const resume = value as ResumeSettings;
  if (
    !resume ||
    Object.keys(resume).some(
      (k) => !["enabled", "minutes", "hosts"].includes(k),
    )
  )
    throw new SettingsError("/resume");
  if (typeof resume.enabled !== "boolean")
    throw new SettingsError("/resume/enabled");
  if (!validResumeMinutes(resume.minutes))
    throw new SettingsError("/resume/minutes");
  if (!Array.isArray(resume.hosts)) throw new SettingsError("/resume/hosts");
  const index = resume.hosts.findIndex(
    (host) =>
      typeof host !== "string" ||
      URL.parse("https://" + host)?.hostname !== host,
  );
  if (index >= 0) throw new SettingsError("/resume/hosts/" + index);
}

function checkVersion(value: unknown) {
  const data = value as Partial<Settings>;
  if (!data || typeof data !== "object" || Array.isArray(data))
    throw new SettingsError("");
  const version: unknown = data.version;
  if (version !== 1)
    throw new SettingsError(
      "/version",
      typeof version === "number" && Number.isInteger(version) && version > 1,
    );
  return data;
}

export function validateSettings(value: unknown) {
  const data = checkVersion(value) as Settings;
  const fields = [
    "version",
    "mode",
    "groups",
    "pools",
    "selected",
    "idleMinutes",
    "resume",
  ];
  if (Object.keys(data).some((k) => !fields.includes(k)))
    throw new SettingsError("");
  if (!modes.includes(data.mode)) throw new SettingsError("/mode");
  if (typeof data.selected !== "string") throw new SettingsError("/selected");
  const groups = validateGroups(data.groups);
  const idle = data.idleMinutes;
  if (idle !== undefined && !validIdleMinutes(idle))
    throw new SettingsError("/idleMinutes");
  validateResume(data.resume);
  return {
    ...data,
    groups,
    ...(data.pools === undefined ? {} : { pools: parsePools(data.pools) }),
  };
}

export async function settingsDocument() {
  const data = await readSettings();
  delete data.follow;
  data.idleMinutes = (await browser.storage.local.get(idleKey))[idleKey] ?? 180;
  data.resume =
    (await browser.storage.local.get(resumeKey))[resumeKey] ??
    defaultResumeSettings();
  return validateSettings({ ...data, pools: data.pools ?? [] });
}

export function groupDocument(settings: Partial<Settings>) {
  const groups = validateGroups(settings.groups);
  const referenced = new Set(groups.map((group) => group.poolId));
  const pools = parsePools(settings.pools).filter((pool) =>
    referenced.has(pool.id),
  );
  return { version: 1 as const, groups, pools };
}

export function readGroupDocument(value: unknown) {
  const data = checkVersion(value);
  // Previously exported settings files include layout and profile preferences.
  // Validate those files before restricting the merge to their group data.
  if ("mode" in data || "selected" in data)
    return groupDocument(validateSettings(data));
  if (
    Object.keys(data).some(
      (key) => !["version", "groups", "pools"].includes(key),
    )
  )
    throw new SettingsError("");
  if (!Array.isArray(data.pools)) throw new SettingsError("/pools");
  return groupDocument(data);
}

export async function downloadGroups() {
  const data = groupDocument(await readSettings());
  await downloadJson(JSON.stringify(data, null, 2), "socstash-groups-v1.json", {
    releaseAfter: 1000,
  });
}

export function focusGroup(id: string, scroll: boolean) {
  const node = document.getElementById(id);
  if (scroll && node && node.parentElement) {
    const list = node.parentElement;
    list.scrollTop +=
      node.getBoundingClientRect().top - list.getBoundingClientRect().top;
  } else node?.focus();
}
