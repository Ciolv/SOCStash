// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { idleKey, resumeKey } from "./time-settings.js";
import { expand } from "../activation/plan.js";
import {
  groupReference,
  readSettings,
  settingsKey,
  SettingsError,
  validateSettings,
  type Settings,
} from "./groups.js";
import { languageIds } from "./language-settings.js";
import {
  BadPool,
  cleanPools,
  mergePools,
  type Decision,
} from "./language-pools.js";

export function planSettings(
  local: Settings,
  incoming: Settings,
  decisions: Map<string, Decision>,
  ids: string[],
) {
  const clean = cleanPools(incoming.pools ?? [], ids);
  const plan = mergePools(local.pools ?? [], clean.pools, decisions);
  const groups = [...local.groups];
  const rows = plan.rows.map((row) => ({
    ...row,
    affected: local.groups
      .filter(
        (g) =>
          g.poolId &&
          (g.poolId === row.existing?.id || g.poolId === row.collision?.id),
      )
      .map(groupReference),
  }));
  let selected = incoming.selected;
  const patterns = incoming.groups.map((group) => {
    const entries = expand(group.pattern);
    const existing = groups.find((g) =>
      expand(g.pattern).some((p) => entries.includes(p)),
    );
    const id = groups.some((g) => g.id === group.id)
      ? crypto.randomUUID()
      : group.id;
    const poolId = group.poolId ? plan.mapping.get(group.poolId) : undefined;
    const merged = existing ?? { ...group, id, poolId };
    if (!existing) groups.push(merged);
    if (group.id === incoming.selected) selected = merged.id;
    const pool = plan.pools.find((p) => p.id === merged.poolId)?.name;
    return {
      pattern: groupReference(merged),
      unchanged: !!existing,
      pool,
      missing: !existing && group.poolId !== undefined && !poolId,
    };
  });
  const result = { ...local, ...incoming, groups, selected, pools: plan.pools };
  delete result.follow;
  return {
    result,
    review: {
      patterns,
      rows,
      notices: clean.notices,
      complete: plan.complete,
      mode: incoming.mode,
      idleMinutes: incoming.idleMinutes,
    },
  };
}

async function snapshot() {
  const settings = await readSettings();
  const idle = (await browser.storage.local.get(idleKey))[idleKey];
  const resume = (await browser.storage.local.get(resumeKey))[resumeKey];
  const ids = languageIds();
  return {
    settings,
    ids,
    stamp: JSON.stringify([settings, idle, resume, ids]),
  };
}

type Pending = {
  source: Settings;
  base: Awaited<ReturnType<typeof snapshot>>;
  decisions: Map<string, Decision>;
};
let pending: Pending | undefined;

function build({ source, base, decisions }: Pending) {
  return planSettings(base.settings, source, decisions, base.ids);
}

export async function reviewSettings(input: HTMLInputElement) {
  pending = undefined;
  const file = input.files?.[0];
  if (!file) return null;
  input.value = "";
  try {
    const source = validateSettings(JSON.parse(await file.text()));
    pending = { source, base: await snapshot(), decisions: new Map() };
    return build(pending).review;
  } catch (error) {
    pending = undefined;
    if (error instanceof SettingsError)
      return {
        patterns: [],
        error: error.newer ? "groupFileNewer" : "groupInvalid",
        location: error.location,
      };
    if (error instanceof BadPool)
      return {
        patterns: [],
        error: error.message || "groupInvalid",
        location: "/pools",
      };
    return { patterns: [], error: "groupInvalid" };
  }
}

export function decidePool(id: string, decision: Decision) {
  if (!pending) throw new Error("Missing file");
  pending.decisions.set(id, decision);
  return build(pending).review;
}

export async function importSettings() {
  const data = pending;
  if (!data) throw new Error("Missing file");
  return navigator.locks.request(settingsKey, async () => {
    const now = await snapshot();
    if (data.base.stamp !== now.stamp) {
      data.base = now;
      data.decisions.clear();
      return build(data).review;
    }
    const plan = build(data);
    if (!plan.review.complete) return plan.review;
    const { idleMinutes, resume, ...settings } = plan.result;
    await browser.storage.local.set({
      [settingsKey]: settings,
      ...(idleMinutes ? { [idleKey]: idleMinutes } : {}),
      ...(resume ? { [resumeKey]: resume } : {}),
    });
    pending = undefined;
    return null;
  });
}
