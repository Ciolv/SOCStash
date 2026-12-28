// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import type { createCoordinator } from "../activation/coordinator.js";
import type { FirefoxApi, Sender } from "../activation/firefox.js";
import type { createStashRetention } from "../stashes/retention.js";
import {
  backgroundMatcher,
  project,
  readSettings,
  type State,
} from "../stashes/groups.js";
import { suggestKeys } from "../stashes/store.js";

export type FieldRequest = {
  type: "field-suggestions";
  sourceUrl: string;
  prefix: string;
};

type Workspace = Omit<State, "stashes"> & {
  stashes: { id: string; pairs: { key: string }[] }[];
};

export async function fieldSuggestions(
  api: FirefoxApi,
  coordinator: ReturnType<typeof createCoordinator>,
  retention: ReturnType<typeof createStashRetention>,
  sender: Sender,
  message: FieldRequest,
): Promise<string[]> {
  const tabId = sender.tab?.id;
  const { prefix, sourceUrl } = message;
  if (
    tabId === undefined ||
    sender.id !== api.runtime.id ||
    typeof prefix !== "string" ||
    !prefix.trim() ||
    prefix.length > 128 ||
    typeof sourceUrl !== "string"
  )
    return [];

  return coordinator
    .capturePage(sender, sourceUrl, async (url, authorize) => {
      const settings = await readSettings();
      const match = await backgroundMatcher(settings.groups);
      const group = match(url);
      if (!group) return [];

      const current = async () => {
        const [tab, window, latest] = await Promise.all([
          api.tabs.get(tabId),
          api.windows.getCurrent(),
          readSettings(),
        ]);
        return (
          tab.active === true &&
          tab.url === url &&
          window.id === tab.windowId &&
          window.focused === true &&
          JSON.stringify(settings.groups) === JSON.stringify(latest.groups) &&
          (await authorize())
        );
      };

      return retention.inspect(current, async (raw) => {
        const state = raw as Workspace;
        const view = project(settings, state, match);
        const owner = view.groups.find(
          (g) =>
            g.id === group.id &&
            g.pattern &&
            g.members.includes(state.activeId),
        );
        if (!owner) return [];
        const members = new Set(owner.members);
        const keys = state.stashes.flatMap((stash) =>
          members.has(stash.id) ? stash.pairs.map((pair) => pair.key) : [],
        );
        const results = await suggestKeys(keys, prefix);
        return (await current()) ? results : [];
      });
    })
    .catch(() => []);
}
