// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { activate } from "./controls.js";
import { patternForUrl } from "./plan.js";

const enable = document.querySelector<HTMLButtonElement>("#enable")!;
const settings = document.querySelector<HTMLButtonElement>("#settings")!;
const output = document.querySelector<HTMLElement>("#outcome")!;
const site = document.querySelector<HTMLElement>("#site")!;
const label = (key: string) => browser.i18n.getMessage(key);

document.documentElement.lang = browser.i18n.getMessage("@@ui_locale");
document.title = label("extensionName");
enable.textContent = label("enableOnSite");
settings.textContent = label("openSidebar");
settings.addEventListener(
  "click",
  () => void browser.sidebarAction.open().catch(showFailure),
);

function showFailure() {
  output.textContent = label("failed");
}

async function prepare() {
  // Opening the toolbar popup grants activeTab. Only retain the scheme and authority.
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  const pattern = patternForUrl(tab?.url);
  if (!pattern) {
    output.textContent = label("siteUnavailable");
    return;
  }
  site.textContent = pattern;
  enable.disabled = false;
  enable.addEventListener("click", async () => {
    enable.disabled = true;
    try {
      const entries = await activate(pattern);
      output.textContent = label(
        entries.find((entry) => entry.pattern === pattern)?.status ?? "failed",
      );
    } catch {
      showFailure();
    } finally {
      enable.disabled = false;
    }
  });
}

void prepare().catch(showFailure);
