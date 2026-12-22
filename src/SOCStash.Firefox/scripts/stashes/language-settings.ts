// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import {
  groupFor,
  groupLabel,
  readSettings,
  settingsKey,
  updateSettings,
  type Settings,
  type State,
} from "./groups.js";
import { cleanPools, editPools, type Pool } from "./language-pools.js";

let registered: string[] = [];
export function setRegistry(ids: string[]) {
  registered = ids;
}

export function changePool(
  original: Pool | null,
  next: Pool | null,
  expectedGroups: string[],
) {
  return updateSettings((settings) => {
    if (original && !next) {
      const current = settings.groups
        .filter((g) => g.poolId === original.id)
        .map((g) => g.id);
      if (
        current.length !== expectedGroups.length ||
        current.some((id) => !expectedGroups.includes(id))
      )
        throw new Error("Group assignments changed");
    }
    editPools(settings, original, next, registered);
  });
}

function choices(settings: Settings, url?: string | null) {
  const poolId = groupFor(settings.groups, url)?.poolId;
  const pools = settings.pools ?? [];
  const assigned = pools.find((pool) => pool.id === poolId);
  return [
    ...new Set(assigned?.members ?? pools.flatMap((pool) => pool.members)),
  ].filter((id) => registered.includes(id));
}

export async function changeLanguage(
  id: string,
  expectedUrl: string | null,
  expectedOverride: string | null,
  language: string | null,
) {
  return navigator.locks.request(settingsKey, async () => {
    const eligible = choices(await readSettings(), expectedUrl);
    if (language !== null && !eligible.includes(language)) return false;
    const result = (await browser.runtime.sendMessage({
      type: "stash-language",
      id,
      language: { expectedUrl, expectedOverride, id: language, eligible },
    })) as { status?: string } | undefined;
    return result?.status === "Saved";
  });
}

function repair(settings: Settings) {
  const { pools, notices } = cleanPools(settings.pools ?? [], registered);
  const missing = settings.groups.filter(
    (group) => group.poolId && !pools.some((pool) => pool.id === group.poolId),
  );
  for (const group of missing) {
    notices.push({
      key: "poolMissing",
      args: [groupLabel(settings.groups, group)],
    });
    delete group.poolId;
  }
  return { settings: { ...settings, pools }, notices };
}

// Keep failed invalidations ineffective until the original value has been removed.
const retryKey = "socstashPendingLanguageClears";
let unsaved = new Map<string, string>();

async function pendingClears() {
  const local = browser.storage?.local;
  const entries = (await local?.get(retryKey))?.[retryKey];
  const pending = new Map<string, string>();
  if (Array.isArray(entries)) {
    for (const pair of entries) {
      if (
        Array.isArray(pair) &&
        pair.length === 2 &&
        typeof pair[0] === "string" &&
        typeof pair[1] === "string"
      )
        pending.set(pair[0], pair[1]);
    }
  }
  return pending;
}

export async function languageView(current: Settings, state: State) {
  let { settings, notices } = repair(structuredClone(current));
  if (notices.length) {
    try {
      await updateSettings((latest) => {
        const plan = repair(latest);
        latest.pools = plan.settings.pools;
        settings = plan.settings;
        notices = plan.notices;
      });
    } catch {
      if (notices.some((notice) => notice.key !== "poolMissing"))
        return {
          settings: { ...settings, pools: [] },
          notices: [],
          failed: true,
        };
      notices = [{ key: "poolFailed", args: [] }];
    }
  }

  const reconcile = async () => {
    const saved = await pendingClears();
    const invalidated = new Map([...saved, ...unsaved]);
    const remaining = new Map<string, string>();
    for (const stash of state.stashes) {
      const value = stash.languageOverrideId;
      if (
        !value ||
        (invalidated.get(stash.id) !== value &&
          choices(settings, stash.creationUrl).includes(value))
      )
        continue;
      stash.languageOverrideId = null;
      const cleared = await changeLanguage(
        stash.id,
        stash.creationUrl ?? null,
        value,
        null,
      ).catch(() => false);
      if (cleared) {
        notices.push({
          key: "poolOverrideRemoved",
          args: [
            stash.name || String(stash.fallbackNumber ?? stash.number),
            value,
          ],
        });
      } else {
        remaining.set(stash.id, value);
        notices.push({ key: "poolFailed", args: [] });
      }
    }
    await savePending(saved, remaining);
  };
  if (navigator.locks) await navigator.locks.request(retryKey, reconcile);
  else await reconcile();
  return { settings, notices, failed: false };
}

async function savePending(
  saved: Map<string, string>,
  remaining: Map<string, string>,
) {
  unsaved = new Map();
  if (
    saved.size === remaining.size &&
    [...remaining].every(([id, value]) => saved.get(id) === value)
  )
    return;
  try {
    await browser.storage.local.set({ [retryKey]: [...remaining] });
  } catch {
    // The failed stash write already produced a notice. Retain the retry in this view.
    unsaved = remaining;
  }
}

export function languageIds() {
  return registered;
}
