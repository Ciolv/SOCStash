// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import type { EntryView } from "./firefox.js";
import { parsePattern } from "./plan.js";

export async function translate(keys: string[]) {
  const entries = keys.map(
    (key) =>
      [
        key,
        typeof browser === "undefined" ? "" : browser.i18n.getMessage(key),
      ] as const,
  );
  if (entries.every(([, message]) => message.trim())) {
    return Object.fromEntries(entries);
  }
  const response = await fetch(
    new URL("../../_locales/en/messages.json", import.meta.url),
  );
  const messages = (await response.json()) as Record<
    string,
    { message: string }
  >;
  return Object.fromEntries(
    entries.map(([key, message]) => [
      key,
      message.trim() ? message : (messages[key]?.message ?? key),
    ]),
  );
}

export function list(): Promise<EntryView[]> {
  if (typeof browser === "undefined") return Promise.resolve([]);
  return browser.runtime.sendMessage({ type: "activation-list" });
}

export function save(pattern: string) {
  return browser.runtime.sendMessage({ type: "activation-save", pattern });
}

export function remove(pattern: string) {
  return browser.runtime.sendMessage({ type: "activation-remove", pattern });
}

export async function activate(pattern: string) {
  if (!parsePattern(pattern)?.exact) return save(pattern);
  // Start the optional host request inside the click, not after reading the active tab or settings.
  const token = crypto.randomUUID();
  const began = browser.runtime.sendMessage({
    type: "activation-begin",
    pattern,
    token,
  });
  const permission = browser.permissions.request({ origins: [pattern] });
  const [, granted] = await Promise.all([began, permission]);
  return browser.runtime.sendMessage({
    type: "activation-save",
    pattern,
    granted,
    token,
  });
}
