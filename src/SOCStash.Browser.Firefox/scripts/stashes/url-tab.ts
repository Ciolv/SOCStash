// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import type { FirefoxApi, Tab } from "../activation/firefox.js";
import type { UrlEdit } from "./store.js";
import { sanitizeStashUrl, type SanitizedUrl } from "./url.js";

export type UrlTab = SanitizedUrl & { tabId: number; windowId: number };
export type UrlTabRequest =
  | { type: "alert-source-open"; url: string; windowId: number }
  | { type: "stash-url-observe"; windowId: number }
  | { type: "stash-url-create"; observation: UrlTab | null }
  | {
      type: "stash-url-set-tab";
      id: string;
      urlEdit: UrlEdit;
      observation: UrlTab;
    }
  | {
      type: "stash-url-open";
      id: string;
      url: string;
      windowId: number;
    };

// Only use a stable title from the same authorized tab. Navigation can briefly leave the old title visible.
export function stableTitle(first: Tab, current: Tab) {
  return first.status !== "loading" &&
    current.status !== "loading" &&
    first.title === current.title
    ? current.title
    : undefined;
}

export function createUrlTabReader(
  tabs: FirefoxApi["tabs"],
  hasSiteGrant: (url: string) => Promise<boolean>,
) {
  async function observe(windowId: number, includeTitle = false) {
    try {
      const [tab] = await tabs.query({ active: true, windowId });
      if (
        tab?.id === undefined ||
        (tab.windowId !== undefined && tab.windowId !== windowId) ||
        !tab.url ||
        !(await hasSiteGrant(tab.url))
      )
        return null;
      const [current] = await tabs.query({ active: true, windowId });
      if (
        current?.id !== tab.id ||
        (current.windowId !== undefined && current.windowId !== windowId) ||
        current.url !== tab.url
      )
        return null;
      const sanitized = sanitizeStashUrl(tab.url);
      return (
        sanitized && {
          ...sanitized,
          tabId: tab.id,
          windowId,
          ...(includeTitle && { tabTitle: stableTitle(tab, current) }),
        }
      );
    } catch {
      return null;
    }
  }

  async function recheck(observation: UrlTab | null) {
    if (!observation) return null;
    const current = await observe(observation.windowId, true);
    return current?.tabId === observation.tabId &&
      current.url === observation.url
      ? current
      : null;
  }

  return { observe, recheck };
}
