// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

const origin = "http://127.0.0.1/*";
const fixture = "http://127.0.0.1:8765";
const result = document.querySelector("#result");
const observations = [];
browser.runtime.onMessage.addListener((message, sender) => {
  if (message.type === "fixture-document-entry") {
    observations.push({ tabId: sender.tab.id, url: sender.url });
  }
});

async function openFixtures(paths, ids) {
  const tabs = [];
  for (const path of paths) {
    const tab = await browser.tabs.create({ active: false });
    ids.push(tab.id);
    const loaded = new Promise((resolve) => {
      function onUpdate(tabId, change) {
        if (tabId === tab.id && change.status === "complete") {
          browser.tabs.onUpdated.removeListener(onUpdate);
          resolve();
        }
      }
      browser.tabs.onUpdated.addListener(onUpdate);
    });
    const url = fixture + path;
    await browser.tabs.update(tab.id, { url });
    await loaded;
    tabs.push({ id: tab.id, path, url });
  }
  return tabs;
}

async function runCase(id, pattern, paths, allowedPaths) {
  const ids = [];
  try {
    const existing = await openFixtures(paths, ids);
    await browser.scripting.registerContentScripts([
      {
        id,
        matches: [pattern],
        js: ["entry.js"],
        persistAcrossSessions: false,
        runAt: "document_start",
      },
    ]);
    for (const tab of existing.filter(({ path }) =>
      allowedPaths.includes(path),
    )) {
      await browser.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["entry.js"],
      });
    }
    const fresh = await openFixtures(paths, ids);
    // Let entry messages already queued by the completed documents arrive before scoring silence.
    await new Promise((resolve) => setTimeout(resolve, 750));
    const counts = (tabs) =>
      Object.fromEntries(
        tabs.map(({ id: tabId, path, url }) => [
          path,
          observations.filter(
            (entry) => entry.tabId === tabId && entry.url === url,
          ).length,
        ]),
      );
    const report = {
      id,
      pattern,
      existing: counts(existing),
      fresh: counts(fresh),
    };
    for (const path of allowedPaths) {
      if (report.existing[path] !== 1 || report.fresh[path] !== 1) {
        throw new Error(
          `Missing or duplicated positive control: ${id} ${path}`,
        );
      }
    }
    return report;
  } finally {
    const registered = await browser.scripting.getRegisteredContentScripts({
      ids: [id],
    });
    if (registered.length !== 0) {
      await browser.scripting.unregisterContentScripts({ ids: [id] });
    }
    await browser.tabs.remove(ids);
  }
}

document.querySelector("#run").addEventListener("click", async (event) => {
  event.currentTarget.disabled = true;
  try {
    const granted = await browser.permissions.request({ origins: [origin] });
    if (
      !granted ||
      !(await browser.permissions.contains({ origins: [origin] }))
    ) {
      throw new Error("Fixture host access was not granted.");
    }
    const path = await runCase(
      "path",
      "http://127.0.0.1/allowed*",
      ["/allowed", "/other"],
      ["/allowed"],
    );
    const query = await runCase(
      "query-fallback",
      origin,
      ["/allowed?mode=allow", "/allowed?mode=deny", "/other"],
      ["/allowed?mode=allow"],
    );
    result.textContent = JSON.stringify({ granted, path, query }, null, 2);
  } catch (error) {
    result.textContent = String(error);
  }
});
