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

// Extension panels can inherit the OS scheme even when Firefox overrides website colors.
// Keep this fallback separate from the user's saved SOCStash choice.
export function followFirefoxAppearance() {
  if (typeof browser === "undefined") return;
  const setting = browser.browserSettings?.overrideContentColorScheme;
  if (!setting) return;
  let changed = false;
  function apply({ value }: { value: string }) {
    const root = document.documentElement;
    if (value === "light" || value === "dark")
      root.dataset.firefoxTheme = value;
    else delete root.dataset.firefoxTheme;
  }
  setting.onChange.addListener((update) => {
    changed = true;
    apply(update);
  });
  void setting.get({}).then(
    (initial) => {
      if (!changed) apply(initial);
    },
    () => {
      // Keep native light/dark resolution when the preference cannot be read.
    },
  );
}
