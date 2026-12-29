// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import type { EntryView } from "./firefox.js";
import { expand, hostScope } from "./plan.js";

export function translate<K extends string>(
  keys: readonly K[],
): Promise<Record<K, string>>;
export async function translate(keys: readonly string[]) {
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

export const save = activate;

export function remove(pattern: string) {
  return browser.runtime.sendMessage({ type: "activation-remove", pattern });
}

export async function activate(pattern: string) {
  const origins = expand(pattern).map(hostScope);
  if (!origins.length) throw new Error("Invalid activation pattern.");
  if (!origins.every((origin): origin is string => !!origin))
    return browser.runtime.sendMessage({ type: "activation-save", pattern });
  // Start the optional host request inside the click, not after reading the active tab or settings.
  const token = crypto.randomUUID();
  const began = browser.runtime.sendMessage({
    type: "activation-begin",
    pattern,
    token,
  });
  let granted: boolean;
  try {
    const permission = browser.permissions.request({ origins });
    [, granted] = await Promise.all([began, permission]);
  } catch (error) {
    await browser.runtime.sendMessage({
      type: "activation-cancel",
      pattern,
      token,
    });
    throw error;
  }
  return browser.runtime.sendMessage({
    type: "activation-save",
    pattern,
    granted,
    token,
  });
}
