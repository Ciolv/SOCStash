// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

(() => {
  // Capture is a later slice. This connection owns the current document's activation lifetime.
  const key = "socstashActivation";
  const scope = globalThis as typeof globalThis & Record<string, unknown>;
  if (scope[key]) return;
  const connection = browser.runtime.connect({ name: "site-instrumentation" });
  scope[key] = connection;
  connection.onDisconnect.addListener(() => {
    if (scope[key] === connection) delete scope[key];
  });
})();
