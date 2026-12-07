// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { activate } from "./controls.js";

export { list, remove, save, translate } from "./controls.js";

export function requestAccess(pattern: string) {
  return activate(pattern);
}

export function observe(listener: {
  invokeMethodAsync(name: string): Promise<unknown>;
}) {
  if (typeof browser === "undefined") return;
  const refresh = () =>
    void listener.invokeMethodAsync("RefreshActivation").catch(() => undefined);
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && "siteActivation" in changes) refresh();
  });
  browser.permissions.onAdded.addListener(refresh);
  browser.permissions.onRemoved.addListener(refresh);
}
