// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { followFirefoxAppearance } from "./theme.js";

followFirefoxAppearance("sidebar");

// Blazor cannot translate the recovery controls if the runtime fails to start.
if (typeof browser !== "undefined" && browser.i18n) {
  const panel = document.querySelector("#blazor-error-ui")!;
  for (const [selector, key] of [
    [".failure", "startupError"],
    [".reload", "startupReload"],
    [".dismiss", "startupDismiss"],
  ] as const) {
    const message = browser.i18n.getMessage(key);
    if (!message) continue;
    const control = panel.querySelector(selector)!;
    if (selector === ".dismiss") control.setAttribute("aria-label", message);
    else control.textContent = message;
  }
}
