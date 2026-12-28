// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import type { createCoordinator } from "../activation/coordinator.js";
import type { FirefoxApi, Sender } from "../activation/firefox.js";
import type { createStashRetention } from "../stashes/retention.js";
import { backgroundMatcher, readSettings } from "../stashes/groups.js";

export type CapturePlan = {
  token: string | null;
  highlight: string[];
  automatic: string[];
  added: number;
};

export type Observation = {
  type: "observe-fields";
  url: string;
  token?: string;
  alerts?: string[];
  fields?: {
    key: string;
    alert?: string;
    value: string;
    pageTitle: string;
    rawType: string | null;
  }[];
};

export async function captureGroup(url: string) {
  const { groups } = await readSettings();
  const match = await backgroundMatcher(groups);
  return { action: "capture", group: match(url)?.id ?? "" };
}

export async function observeFields(
  api: FirefoxApi,
  coordinator: ReturnType<typeof createCoordinator>,
  retention: ReturnType<typeof createStashRetention>,
  sender: Sender,
  message: Observation,
) {
  const tabId = sender.tab?.id;
  if (tabId === undefined) return;
  return coordinator.capturePage(
    sender,
    message.url,
    async (url, authorize) => {
      const result = await retention.capture(async () => {
        const { group } = await captureGroup(url);

        const current = async () => {
          const [tab, window, match] = await Promise.all([
            api.tabs.get(tabId),
            api.windows.getCurrent(),
            captureGroup(url),
          ]);
          return (
            tab.active === true &&
            tab.url === url &&
            window.id === tab.windowId &&
            window.focused === true &&
            match.group === group &&
            (await authorize())
          );
        };
        return {
          command: {
            type: "stash-insights",
            creationUrl: url,
            insight: {
              action: message.token ? "observe" : "plan",
              group,
              token: message.token,
              alerts: message.alerts?.slice(0, 500),
              fields: message.fields
                ?.slice(0, 500)
                .map((field) => ({ ...field, sourceUrl: url })),
            },
          },
          authorize: current,
        };
      });
      return result.plan;
    },
  );
}
