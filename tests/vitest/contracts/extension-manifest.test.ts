// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

// @vitest-environment jsdom
import { readFileSync, statSync } from "node:fs";
import { expect, test } from "vitest";
import manifest from "../../../src/SOCStash.Browser.Firefox/wwwroot/manifest.json";

const root = "src/SOCStash.Browser.Firefox";
const pages = {
  "activation-background.html": "js/activation/background.js",
  "index.html": "js/activation/startup.js",
  "popup.html": "js/activation/popup.js",
};

function checkManifest(candidate: typeof manifest) {
  const {
    name,
    version,
    icons,
    action,
    sidebar_action,
    background,
    commands,
    browser_specific_settings,
    ...policy
  } = candidate;
  expect(policy).toStrictEqual({
    manifest_version: 3,
    default_locale: "en",
    permissions: [
      "activeTab",
      "browserSettings",
      "clipboardWrite",
      "scripting",
      "storage",
      "webNavigation",
    ],
    optional_permissions: ["downloads"],
    optional_host_permissions: ["http://*/*", "https://*/*"],
    content_security_policy: {
      extension_pages:
        "script-src 'self' 'wasm-unsafe-eval'; object-src 'none'",
    },
  });
  expect(browser_specific_settings.gecko.id).toBe("socstash@ciolv");
  expect(version).toMatch(/^\d+(?:\.\d+){0,3}$/);
  expect(background).toStrictEqual({ page: "activation-background.html" });
  expect(action.default_popup).toBe("popup.html");
  expect(sidebar_action.default_panel).toBe("index.html");
  expect(Object.keys(commands)).toEqual(["stash-new"]);
  expect(Object.keys(icons).length).toBeGreaterThan(0);
  for (const path of [
    ...Object.values(icons),
    action.default_icon,
    sidebar_action.default_icon,
  ])
    resource(path);
  const messages = JSON.parse(
    readFileSync(root + "/wwwroot/_locales/en/messages.json", "utf8"),
  );
  for (const label of [
    name,
    action.default_title,
    sidebar_action.default_title,
    commands["stash-new"].description,
  ]) {
    const key = /^__MSG_(\w+)__$/.exec(label)?.[1];
    expect(key && messages[key]?.message, label).toMatch(/\S/);
  }
}

test("the Firefox manifest keeps grants, CSP and injection surfaces explicit", () => {
  checkManifest(manifest);
});

test.each([
  { permissions: [...manifest.permissions, "tabs"] },
  { host_permissions: ["<all_urls>"] },
  {
    content_scripts: [
      { matches: ["<all_urls>"], js: ["js/capture/detection.js"] },
    ],
  },
  { web_accessible_resources: ["*"] },
])("rejects unreviewed manifest access %j", (change) => {
  expect(() => checkManifest({ ...manifest, ...change })).toThrow();
});

function resource(reference: string) {
  const [path] = reference.split("#");
  if (
    !/^[\w.-]+(?:\/[\w.-]+)*$/.test(path) ||
    path.split("/").some((part) => part === ".." || part === ".")
  )
    throw Error(reference);
  if (path === "_framework/blazor.webassembly.js") return;
  const source = path.startsWith("js/")
    ? "scripts/" + path.slice(3).replace(/\.js$/, ".ts")
    : "wwwroot/" + path;
  if (!statSync(root + "/" + source, { throwIfNoEntry: false })?.isFile())
    throw Error("Missing extension resource " + reference);
}

function checkPage(html: string, entry: string) {
  const page = new DOMParser().parseFromString(html, "text/html");
  expect(
    page.querySelector('script[type="module"]')?.getAttribute("src"),
  ).toEqual(entry);
  for (const element of page.querySelectorAll("[src],link[href],use[href]")) {
    resource(element.getAttribute("src") ?? element.getAttribute("href") ?? "");
  }
}

for (const [page, entry] of Object.entries(pages)) {
  test(page + " loads the expected adapter and local resources", () => {
    checkPage(readFileSync(root + "/wwwroot/" + page, "utf8"), entry);
  });
}

test.each([
  "../manifest.json",
  "https://example.org/a.js",
  "css/missing.css",
  "js/activation/missing.js",
])("rejects resource %s", (path) => {
  expect(() =>
    checkPage(
      '<script type="module" src="js/activation/background.js"></script><link href="' +
        path +
        '">',
      pages["activation-background.html"],
    ),
  ).toThrow(path);
});
