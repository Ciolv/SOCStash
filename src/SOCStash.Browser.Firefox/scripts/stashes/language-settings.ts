// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import {
  matcher,
  groupReference,
  readSettings,
  settingsKey,
  updateSettings,
  type Settings,
  type State,
} from "./groups.js";
import { cleanPools, editPools, type Pool } from "./language-pools.js";
import { languageChoices } from "./resolution.js";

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

// Build one lookup for this snapshot, only if a stash actually has an override.
export function choicesFor(
  settings: Settings,
  match = matcher(settings.groups),
) {
  let table: Map<string, string[]>;
  return (url?: string | null) => {
    table ??= languageChoices(settings.pools ?? []);
    const poolId = match(url)?.poolId;
    const eligible = table.get(poolId ?? "") ?? table.get("");
    if (!eligible) throw new Error("Missing language choices");
    return eligible;
  };
}

export async function changeLanguage(
  id: string,
  expectedUrl: string | null,
  expectedOverride: string | null,
  language: string | null,
) {
  return navigator.locks.request(settingsKey, async () => {
    const eligible =
      language === null ? [] : choicesFor(await readSettings())(expectedUrl);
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
      args: [groupReference(group)],
    });
    delete group.poolId;
  }
  return { settings: { ...settings, pools }, notices };
}

// Keep failed invalidations ineffective until the original value has been removed.
const retryKey = "socstashPendingLanguageClears";
let unsaved: Map<string, string> | undefined;

// This runs in the extension sidebar, never in the captured page.
function fallbackSnapshot(): unknown {
  try {
    const raw = globalThis.localStorage?.getItem(retryKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function pendingClears() {
  const snapshot = fallbackSnapshot();
  const recovering = Array.isArray(snapshot);
  const local = browser.storage?.local;
  const entries = recovering
    ? snapshot
    : (await local?.get(retryKey))?.[retryKey];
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
  return { saved: pending, recovering };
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

  const match = matcher(settings.groups);
  const reconcile = async () => {
    const { saved, recovering } = await pendingClears();
    const invalidated = unsaved ?? saved;
    const remaining = new Map<string, string>();
    const choices = choicesFor(settings, match);
    for (const stash of state.stashes) {
      const value = stash.languageOverrideId;
      if (
        !value ||
        (invalidated.get(stash.id) !== value &&
          choices(stash.creationUrl).includes(value))
      )
        continue;
      stash.languageOverrideId = null;
      const cleared = await changeLanguage(
        stash.id,
        stash.creationUrl ?? null,
        value,
        null,
      ).catch(() => false);
      if (!cleared) remaining.set(stash.id, value);
      notices.push({
        key: cleared ? "poolOverrideRemoved" : "poolOverrideFailed",
        args: [
          stash.name ||
            String(stash.fallbackNumber ?? stash.number ?? stash.id),
          value,
        ],
      });
    }
    await savePending(saved, remaining, recovering);
  };
  if (navigator.locks) await navigator.locks.request(retryKey, reconcile);
  else await reconcile();
  return { settings, notices, failed: false, match };
}

async function savePending(
  saved: Map<string, string>,
  remaining: Map<string, string>,
  recovering: boolean,
) {
  unsaved = undefined;
  if (
    !recovering &&
    saved.size === remaining.size &&
    [...remaining].every(([id, value]) => saved.get(id) === value)
  )
    return;
  try {
    await browser.storage.local.set({ [retryKey]: [...remaining] });
  } catch {
    saveFallback(remaining);
    return;
  }
  if (recovering) {
    try {
      globalThis.localStorage.removeItem(retryKey);
    } catch {
      saveFallback(remaining);
    }
  }
}

function saveFallback(remaining: Map<string, string>) {
  try {
    // Even an empty snapshot supersedes stale retries in extension storage.
    globalThis.localStorage.setItem(retryKey, JSON.stringify([...remaining]));
  } catch {
    unsaved = remaining;
  }
}

export function languageIds() {
  return registered;
}
