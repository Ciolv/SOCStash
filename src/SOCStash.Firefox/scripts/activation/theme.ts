// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

export const themeKey = "socstash.appearance";
export type Appearance = "light" | "dark" | "system";

export function appearance(value: unknown): Appearance {
  return value === "light" || value === "dark" ? value : "system";
}

export async function theme() {
  const storage =
    typeof browser === "undefined" ? undefined : browser.storage?.local;
  const value =
    (await storage?.get(themeKey))?.[themeKey] ??
    localStorage.getItem(themeKey);
  return appearance(value);
}

export async function saveTheme(value: string) {
  if (typeof browser === "undefined" || !browser.storage?.local)
    return localStorage.setItem(themeKey, value);
  await navigator.locks.request("socstashSettings", () =>
    browser.storage.local.set({ [themeKey]: value }),
  );
}
