// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import {
  project,
  readSettings,
  settingsKey,
  type Settings,
  type State,
} from "./groups.js";
import { languageView } from "./language-settings.js";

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
