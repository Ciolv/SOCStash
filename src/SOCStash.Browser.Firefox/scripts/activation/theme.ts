// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

export const themeKey = "socstash.appearance";
export type Appearance = "light" | "dark" | "system";

export function isAppearance(value: unknown): value is Appearance {
  return value === "light" || value === "dark" || value === "system";
}

export function appearance(value: unknown): Appearance {
  return isAppearance(value) ? value : "system";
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
export function followFirefoxAppearance(surface: "sidebar" | "popup") {
  if (typeof browser === "undefined") return;
  const setting = browser.browserSettings?.overrideContentColorScheme;
  if (!setting) return;
  let revision = 0;
  let reading = false;
  function apply({ value }: { value: string }) {
    const root = document.documentElement;
    if (appearance(value) !== "system") {
      if (root.dataset.firefoxTheme !== value)
        root.dataset.firefoxTheme = value;
    } else delete root.dataset.firefoxTheme;
  }
  setting.onChange.addListener((update) => {
    revision++;
    apply(update);
  });

  const refresh = async () => {
    if (reading) return;
    reading = true;
    const before = revision;
    try {
      const current = await setting.get({});
      if (revision === before) apply(current);
    } catch {
      // Keep the last known scheme until Firefox can be read again.
    } finally {
      reading = false;
    }
  };
  void refresh();
  if (surface !== "sidebar") return;

  // Firefox Settings can change the override without firing onChange or a
  // sidebar media query event. Only recheck while System is in use.
  function refreshIfVisible() {
    if (!document.hidden && document.querySelector('main[data-theme="system"]'))
      void refresh();
  }
  document.addEventListener("visibilitychange", refreshIfVisible);
  window.setInterval(refreshIfVisible, 500);
}
