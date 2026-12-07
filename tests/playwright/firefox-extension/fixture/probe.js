// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

const origin = "http://127.0.0.1/*";
const fixture = "http://127.0.0.1:8765";
const localhost = "http://localhost:8765";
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
    const tab = await browser.tabs.create({
      active: false,
      url: "about:blank",
    });
    ids.push(tab.id);
    const url = new URL(path, fixture).href;
    const loaded = new Promise((resolve) => {
      function onCompleted(event) {
        if (
          event.tabId === tab.id &&
          event.frameId === 0 &&
          event.url.split("#")[0] === url.split("#")[0]
        ) {
          browser.webNavigation.onCompleted.removeListener(onCompleted);
          resolve();
        }
      }
      browser.webNavigation.onCompleted.addListener(onCompleted);
    });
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
    report.exact = paths.every((path) => {
      const expected = Number(allowedPaths.includes(path));
      return (
        report.existing[path] === expected && report.fresh[path] === expected
      );
    });
    return report;
  } finally {
    const registered = await browser.scripting.getRegisteredContentScripts({
      ids: [id],
    });
    if (registered.length !== 0) {
      await browser.scripting.unregisterContentScripts({ ids: [id] });
    }
    if (ids.length > 0) {
      await browser.tabs.remove(ids);
    }
  }
}

document.querySelector("#run").addEventListener("click", async (event) => {
  event.currentTarget.disabled = true;
  try {
    const origins = [origin, "http://*.localhost/*"];
    const granted = await browser.permissions.request({ origins });
    if (!granted || !(await browser.permissions.contains({ origins }))) {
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
    const cases = [
      ["literal-case", "/Alpha", ["/Alpha", "/alpha", "/Alpha/"], ["/Alpha"]],
      ["escaped-path", "/a%2Fb", ["/a%2Fb", "/a%2fb", "/a/b"], ["/a%2Fb"]],
      [
        "path-wildcards",
        "/a*b*c*",
        ["/axbyc", "/abc", "/axby"],
        ["/axbyc", "/abc"],
      ],
      [
        "exact-query",
        "/allowed?mode=allow",
        ["/allowed?mode=allow", "/allowed?mode=deny", "/allowed"],
        ["/allowed?mode=allow"],
      ],
      [
        "query-wildcard",
        "/allowed?mode=*",
        ["/allowed?mode=allow", "/allowed?Mode=allow", "/allowed"],
        ["/allowed?mode=allow"],
      ],
      [
        "fragment-ignored",
        "/allowed",
        ["/allowed#yes", "/allowed#no", "/other#yes"],
        ["/allowed#yes", "/allowed#no"],
      ],
    ];
    const matrix = [];
    for (const [id, pattern, paths, allowed] of cases) {
      matrix.push(
        await runCase(id, "http://127.0.0.1" + pattern, paths, allowed),
      );
    }
    matrix.push(
      await runCase(
        "host-exact",
        "http://localhost/allowed",
        [
          localhost + "/allowed",
          fixture + "/allowed",
          "http://sub.localhost:8765/allowed",
        ],
        [localhost + "/allowed"],
      ),
    );
    matrix.push(
      await runCase(
        "host-wildcard",
        "http://*.localhost/allowed",
        [
          localhost + "/allowed",
          fixture + "/allowed",
          "http://sub.localhost:8765/allowed",
        ],
        [localhost + "/allowed", "http://sub.localhost:8765/allowed"],
      ),
    );
    result.textContent = JSON.stringify(
      { granted, path, query, matrix },
      null,
      2,
    );
  } catch (error) {
    result.textContent = String(error);
  }
});
