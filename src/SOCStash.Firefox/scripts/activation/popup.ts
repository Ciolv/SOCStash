// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { activate, translate } from "./controls.js";
import { theme } from "./theme.js";
import { patternForUrl } from "./plan.js";

const enable = document.querySelector<HTMLButtonElement>("#enable")!;
const settings = document.querySelector<HTMLButtonElement>("#settings")!;
const output = document.querySelector<HTMLElement>("#outcome")!;
const site = document.querySelector<HTMLElement>("#site")!;

try {
  const appearance = await theme();
  if (appearance === "light" || appearance === "dark") {
    document.querySelector("main")!.dataset.theme = appearance;
  }
} catch {
  // The shared stylesheet follows the system if storage is unavailable.
}

document.documentElement.lang = browser.i18n
  .getMessage("@@ui_locale")
  .replace("_", "-");
const labels = await translate([
  "extensionName",
  "enableOnSite",
  "openSidebar",
  "openSidebarFailed",
  "siteUnavailable",
  "active",
  "denied",
  "unsupported",
  "revoked",
  "failed",
]);
document.title = labels.extensionName;
document.querySelector("#product")!.textContent = labels.extensionName;
enable.textContent = labels.enableOnSite;
settings.textContent = labels.openSidebar;
settings.hidden = false;
settings.addEventListener("click", () => {
  void browser.sidebarAction.open().catch(() => {
    output.textContent = labels.openSidebarFailed;
  });
});

async function prepare() {
  // Opening the toolbar popup grants activeTab. Only retain the scheme and authority.
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  const pattern = patternForUrl(tab?.url);
  if (!pattern) {
    output.textContent = labels.siteUnavailable;
    return;
  }
  site.textContent = pattern;
  document.querySelector<HTMLElement>(".site")!.hidden = false;
  enable.hidden = false;
  enable.disabled = false;
  enable.addEventListener("click", async () => {
    enable.disabled = true;
    output.textContent = "";
    try {
      const entries = await activate(pattern);
      const status = entries.find((entry) => entry.pattern === pattern)?.status;
      output.textContent = labels[status ?? "failed"];
    } catch {
      output.textContent = labels.failed;
    } finally {
      enable.disabled = false;
    }
  });
}

// Even on an unavailable site, opening the popup may be the first interaction
// after expiry. Maintenance must not delay the toolbar controls.
void browser.runtime.sendMessage({ type: "stash-sweep" }).catch(console.error);

void prepare().catch(() => {
  output.textContent = labels.failed;
});
