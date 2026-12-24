// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import type { FeedbackOutcome } from "./firefox.js";
import { translate } from "./controls.js";
import { followFirefoxAppearance, theme } from "./theme.js";
import { hostScope, matchesDocument, patternForUrl } from "./plan.js";

followFirefoxAppearance("popup");

const enable = document.querySelector<HTMLButtonElement>("#enable")!;
const settings = document.querySelector<HTMLButtonElement>("#settings")!;
const output = document.querySelector<HTMLElement>("#outcome")!;
const site = document.querySelector<HTMLElement>("#site")!;

try {
  const appearance = await theme();
  if (appearance !== "system") {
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

function report(
  action: HTMLButtonElement,
  message: string,
  outcome: FeedbackOutcome,
) {
  if (output.previousElementSibling !== action) action.after(output);
  output.dataset.outcome = outcome;
  output.textContent = message;
}

settings.addEventListener("click", () => {
  void browser.sidebarAction.open().catch(() => {
    report(settings, labels.openSidebarFailed, "error");
  });
});

async function prepare() {
  // Opening the toolbar popup grants activeTab. Only retain the scheme and authority.
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  const pattern = patternForUrl(tab?.url);
  const scope = pattern && hostScope(pattern);
  const tabId = tab?.id;
  const url = tab?.url;
  if (!pattern || !scope || !url || tabId === undefined) {
    report(enable, labels.siteUnavailable, "notice");
    return;
  }
  const entries = await browser.runtime.sendMessage({
    type: "toolbar-inspect",
    pattern,
    tabId,
  });
  site.textContent = pattern;
  document.querySelector<HTMLElement>(".site")!.hidden = false;
  if (
    entries.some(
      (entry) =>
        entry.status === "active" && matchesDocument(entry.pattern, url),
    )
  ) {
    document.querySelector<HTMLElement>("#state")!.textContent = labels.active;
    return;
  }
  const previous = entries.find((entry) => entry.pattern === pattern);
  if (previous) report(enable, labels[previous.status], "error");
  enable.hidden = false;
  enable.disabled = false;
  enable.addEventListener("click", () => {
    enable.disabled = true;
    output.textContent = "";
    try {
      // Firefox needs both the original gesture and the popup browser to
      // anchor its prompt. The background observes the grant after close.
      void browser.permissions
        .request({ origins: [scope] })
        .catch(console.error);
      void browser.runtime
        .sendMessage({ type: "toolbar-enable", pattern, tabId })
        .catch(console.error);
      window.close();
    } catch {
      report(enable, labels.failed, "error");
      enable.disabled = false;
    }
  });
}

// Even on an unavailable site, opening the popup may be the first interaction
// after expiry. Maintenance must not delay the toolbar controls.
void browser.runtime.sendMessage({ type: "stash-sweep" }).catch(console.error);

void prepare().catch(() => {
  report(enable, labels.failed, "error");
});
