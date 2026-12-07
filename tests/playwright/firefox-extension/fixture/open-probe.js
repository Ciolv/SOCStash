// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

browser.runtime.onInstalled.addListener(() =>
  browser.runtime.openOptionsPage(),
);
browser.runtime.onStartup.addListener(() => browser.runtime.openOptionsPage());
