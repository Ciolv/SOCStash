// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import type { Page } from "@playwright/test";
import { expect, loadScript, test } from "./coverage-fixture";
import { openStashSidebar } from "./stash-sidebar";
import { installTemplateBrowser } from "./template-browser";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

const detail = (name: string, type: string, value: string) =>
  '<table><tr><td><span data-test-subj="securitySolutionFlyoutTableFieldNameCellIcon">' +
  '<svg width="16" height="16" role="img" aria-label="' +
  type +
  '"><title>' +
  type +
  "</title></svg></span>" +
  '<div data-test-subj="securitySolutionFlyoutTableFieldNameCellText">' +
  name +
  "</div></td>" +
  '<td><div data-test-subj="event-field-' +
  name +
  '">' +
  value +
  "</div></td></tr></table>";

async function installBackground(page: Page) {
  await page.evaluate(async (strings) => {
    // Firefox keeps MessageSender.url at injection time, while getFrame reads the current history entry.
    const sender = {
      url: location.href,
      documentId: "doc",
      frameId: 0,
      tab: { id: 1 },
    };
    const event = { addListener() {} };
    type Receive = (
      message: unknown,
      source: typeof sender,
    ) => Promise<unknown> | undefined;
    let receive: Receive;
    const pattern = "http://127.0.0.1/*";
    Reflect.set(globalThis, "browser", {
      i18n: {
        getMessage: (key: keyof typeof strings) => strings[key]?.message ?? "",
      },
      commands: { onCommand: event, onChanged: event },
      windows: {
        getCurrent: async () => ({
          id: 1,
          focused: !Reflect.get(globalThis, "backgroundWindow"),
        }),
      },
      tabs: {
        onActivated: event,
        onRemoved: event,
        get: async () => ({ active: true, windowId: 1, url: location.href }),
      },
      webNavigation: {
        onBeforeNavigate: event,
        getFrame: async () => ({
          documentId: sender.documentId,
          url: location.href,
        }),
      },
      permissions: {
        onAdded: event,
        onRemoved: event,
        contains: async ({ origins }: { origins: string[] }) =>
          origins.every((origin) => origin === pattern),
      },
      storage: {
        onChanged: event,
        local: {
          get: async () => ({
            siteActivation: { entries: [{ pattern }] },
            socstashSettings: {
              groups: [
                { id: "broad", pattern },
                { id: "g", pattern: "http://127.0.0.1/app/*" },
              ],
            },
          }),
        },
      },
      runtime: {
        getURL: (path: string) => new URL(path, location.origin).href,
        onConnect: event,
        onStartup: event,
        onInstalled: event,
        onMessage: {
          addListener: (listener: Receive) => {
            receive = listener;
          },
        },
        sendMessage: async (message: unknown) => receive(message, sender),
        connect: () => ({
          onDisconnect: event,
          onMessage: {
            addListener: (ready: (message: unknown) => void) => {
              Reflect.set(globalThis, "captureControl", ready);
              ready({ type: "capture-ready", url: location.href });
            },
          },
        }),
      },
    });
    Reflect.set(globalThis, "fromSidebar", (message: unknown) =>
      receive(message, {
        ...sender,
        url: new URL("/index.html", location.origin).href,
      }),
    );
    await import("/js/activation/background.js");
  }, messages);
}

test("New stash names a verified case once and preserves the name on another case tab", async ({
  page,
}) => {
  const root =
    "/s/demo/app/security/cases/11111111-2222-4333-a444-555555555555";
  await page.route("**/cases/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Web - 42 - Cases - Security - Kibana</title>",
    }),
  );
  await page.goto(root + "?tabId=activity");
  await installBackground(page);
  const result = await page.evaluate(async () => {
    const send = Reflect.get(globalThis, "fromSidebar");
    Reflect.set(browser.tabs, "query", async () => [
      { id: 1, windowId: 1, url: location.href, title: document.title },
    ]);
    const create = async () => {
      const observation = await send({
        type: "stash-url-observe",
        windowId: 1,
      });
      return send({ type: "stash-url-create", observation });
    };
    const first = await create();
    history.pushState(null, "", "?tabId=attachments");
    document.title = "Renamed in Kibana - Cases - Security - Kibana";
    const second = await create();
    const { peekStoredState } = await import("/js/stashes/store.js");
    return { first, second, saved: JSON.parse(await peekStoredState()) };
  });
  expect(result.first).toMatchObject({
    status: "Created",
    stashName: "Web - 42",
  });
  expect(result.second).toMatchObject({
    status: "Reused",
    stashName: "Web - 42",
  });
  expect(result.saved.stashes).toHaveLength(1);
  expect(result.saved.stashes[0]).toMatchObject({
    name: "Web - 42",
    creationUrl: new URL(root, page.url()).href,
  });
  expect(JSON.stringify(result.saved)).not.toContain(" - Cases - ");
});

test("Kibana captures persist across navigation and supply typed values to all three query languages", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.route("**/app/discover", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: detail("event.id", "String", "007"),
    }),
  );
  await page.goto("/app/discover#start");
  await installBackground(page);
  await page.evaluate(() => {
    history.pushState(
      null,
      "",
      "/app/security/alerts?flyout=" + "a".repeat(9000) + "#details",
    );
  });
  await loadScript(page, "capture/detection.js");
  await loadScript(page, "activation/instrumentation.js");
  await loadScript(page, "activation/url-gate.js");
  const firstUrl = page.url();
  await page.keyboard.down("Control");
  await page.getByText("007").click();
  await page.keyboard.up("Control");
  await expect(page.getByRole("status")).toContainText(
    /saved event\.id: 007/i,
    {
      timeout: 20000,
    },
  );

  await page.evaluate(
    (html) => {
      history.replaceState(null, "", "#timeline");
      document.body.innerHTML =
        '<dl data-test-subj="discoverCellDescriptionList"><dt>user</dt><dd>sample</dd></dl>' +
        html;
    },
    detail("ok", "Boolean", "false"),
  );
  await page.keyboard.press("Control+Shift+Space");
  await page.getByRole("button", { name: "user: sample" }).press("Enter");
  await expect(page.getByRole("status")).toContainText(/saved user: sample/i);
  await page.keyboard.press("Control+Shift+Space");
  await page.getByRole("button", { name: "ok: false" }).press("Enter");
  await expect(page.getByRole("status")).toContainText(/saved ok: false/i);
  const timelineUrl = page.url();

  // A case and its alert flyout open in the same document. Simulate fresh
  // authorization of each route while keeping the original Firefox sender.
  await page.evaluate(() => {
    history.pushState(
      null,
      "",
      "/app/security/cases/18f35590-208b-4ee2-9751-aea84f7343df/?tabId=attachments",
    );
    document.body.innerHTML =
      '<div data-test-subj="case-view-alerts"><div role="grid" data-test-subj="euiDataGridBody">' +
      '<div role="columnheader" data-gridcell-column-id="kibana.alert.rule.name">' +
      '<span class="euiDataGridHeaderCell__content">Rule</span></div>' +
      '<div role="row"><div role="gridcell" data-gridcell-column-id="kibana.alert.rule.name">' +
      '<div data-datagrid-cellcontent="true"><a href="#rule">Demo rule</a></div></div></div></div></div>';
    Reflect.get(
      globalThis,
      "captureControl",
    )({ type: "capture-ready", url: location.href });
  });
  const attachmentsUrl = page.url();
  await page.keyboard.down("Control");
  await page.getByText("Demo rule").click();
  await page.keyboard.up("Control");
  await expect(page.getByRole("status")).toContainText(
    /saved Rule: Demo rule/i,
  );
  expect(page.url()).toBe(attachmentsUrl);

  await page.evaluate(
    (html) => {
      history.pushState(
        null,
        "",
        "?tabId=attachments&flyoutV2=%21%28%28kind%3Adocument%29%29",
      );
      document.body.innerHTML = html;
      Reflect.get(
        globalThis,
        "captureControl",
      )({ type: "capture-ready", url: location.href });
    },
    detail("host.name", "String", "web-01"),
  );
  const flyoutUrl = page.url();
  await page.keyboard.press("Control+Shift+Space");
  await page.getByRole("button", { name: "host.name: web-01" }).press("Enter");
  await expect(page.getByRole("status")).toContainText(
    /saved host.name: web-01/i,
  );

  await page.evaluate(
    (html) => {
      history.replaceState(null, "", "#selection");
      document.body.innerHTML = html;
      document
        .getSelection()!
        .selectAllChildren(
          document.querySelector('[data-test-subj="event-field-delta"]')!,
        );
    },
    detail("delta", "Number", "-42"),
  );
  await page.keyboard.press("Control+Shift+x");
  const field = page.locator("html > div:focus");
  await expect(field).toHaveCount(1);
  await page.keyboard.insertText("delta");
  await page.keyboard.press("Enter");
  await expect(field).toHaveCount(0);

  const state = await page.evaluate(async () => {
    const { peekStoredState } = await import("/js/stashes/store.js");
    const { exchange } = await import("/js/templates/library.js");
    await exchange({
      revision: 0,
      items: [
        {
          name: "KQL case",
          bodies: [
            {
              languageId: "kql",
              body: "event.id:{{event.id}} and delta:{{delta}} and ok:{{ok}}",
            },
          ],
        },
        {
          name: "Lucene case",
          bodies: [
            {
              languageId: "lucene",
              body: "event.id:{{event.id}} AND delta:{{delta}} AND ok:{{ok}}",
            },
          ],
        },
        {
          name: "ES|QL case",
          bodies: [
            {
              languageId: "esql",
              body: "FROM logs-* | WHERE event.id == {{event.id}} AND delta == {{delta}} AND ok == {{ok}}",
            },
          ],
        },
      ],
    });
    return JSON.parse(await peekStoredState());
  });
  expect(state.insights.counts).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ group: "g", key: "event.id" }),
      expect.objectContaining({ group: "g", key: "delta" }),
    ]),
  );
  expect(state.stashes[0].pairs).toMatchObject([
    {
      key: "event.id",
      value: "007",
      sourceUrl: firstUrl,
      declaredType: { raw: "String", category: "text" },
    },
    {
      key: "user",
      value: "sample",
      sourceUrl: timelineUrl,
      declaredType: { raw: null, category: "unknown" },
    },
    {
      key: "ok",
      value: "false",
      sourceUrl: timelineUrl,
      declaredType: { raw: "Boolean", category: "boolean" },
    },
    {
      key: "Rule",
      value: "Demo rule",
      sourceUrl: attachmentsUrl,
      declaredType: { raw: null, category: "unknown" },
    },
    {
      key: "host.name",
      value: "web-01",
      sourceUrl: flyoutUrl,
      declaredType: { raw: "String", category: "text" },
    },
    {
      key: "delta",
      value: "-42",
      sourceUrl: page.url(),
      declaredType: { raw: "Number", category: "number" },
    },
  ]);

  await installTemplateBrowser(page.context(), state);
  await openStashSidebar(page);
  for (const [name, expected] of [
    ["KQL case", 'event.id:"007" and delta:-42 and ok:false'],
    ["Lucene case", 'event.id:"007" AND delta:\\-42 AND ok:false'],
    [
      "ES|QL case",
      'FROM logs-* | WHERE event.id == "007" AND delta == -42 AND ok == false',
    ],
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect
      .poll(() => page.evaluate(() => sessionStorage.getItem("copied")))
      .toBe(expected);
  }
});

test("only captured case alert details contribute verified rules and automatic fields", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const url = "/app/security/cases/18f35590-208b-4ee2-9751-aea84f7343df";
  await page.route("**/app/security/cases/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body:
        '<div data-test-subj="case-view-alerts"><div role="grid" data-test-subj="euiDataGridBody">' +
        '<div role="columnheader" data-gridcell-column-id="kibana.alert.rule.name">' +
        '<span class="euiDataGridHeaderCell__content">Rule</span></div>' +
        '<div role="row"><div role="gridcell" data-gridcell-column-id="kibana.alert.rule.name">' +
        '<div data-datagrid-cellcontent="true"><a href="#rule">Uncaptured rule</a></div></div></div></div></div>' +
        '<label>host<input value="generic"></label>' +
        '<section id="detail" role="dialog" hidden>' +
        '<span data-test-subj="securitySolutionFlyoutAlertTitleText">Demo rule</span>' +
        detail("host", "String", "one") +
        "<div hidden>" +
        detail("host", "String", "hidden") +
        "</div>" +
        '<div style="margin-top:140vh">' +
        detail("host", "String", "two") +
        "</div></section>",
    }),
  );
  await page.goto(url + "/?tabId=attachments");
  await installBackground(page);
  await page.evaluate(async () => {
    const { dispatch } = await import("/js/stashes/store.js");
    await dispatch({ type: "stash-create", creationUrl: location.href });
    await dispatch({
      type: "stash-insights",
      insight: {
        action: "policy",
        group: "g",
        policy: {
          group: "g",
          enabled: true,
          exclude: [],
          always: ["host"],
          auto: ["host", "Rule"],
        },
      },
    });
    Reflect.set(globalThis, "backgroundWindow", true);
  });
  await loadScript(page, "capture/detection.js");
  await loadScript(page, "activation/instrumentation.js");
  await loadScript(page, "activation/url-gate.js");
  const refresh = async (background: boolean) =>
    page.evaluate(async (background) => {
      Reflect.set(globalThis, "backgroundWindow", background);
      Reflect.get(globalThis, "captureControl")({ type: "refresh-fields" });
      const { peekStoredState } = await import("/js/stashes/store.js");
      return JSON.parse(await peekStoredState());
    }, background);
  const read = () =>
    page.evaluate(async () => {
      const { peekStoredState } = await import("/js/stashes/store.js");
      return JSON.parse(await peekStoredState());
    });
  await refresh(true);
  await expect(page.getByRole("status")).not.toContainText(
    /automatically captured/i,
  );
  expect((await read()).stashes[0].pairs).toEqual([]);
  // Observe the actual scan. A grid alone must send neither rules nor eligible field values.
  await page.evaluate(() => {
    const detector = Reflect.get(globalThis, "socstashDetection");
    const automatic = detector.automaticFields;
    detector.automaticFields = (items: { text: string }[]) => {
      Reflect.set(
        globalThis,
        "scannedFields",
        items.map((item) => item.text),
      );
      return automatic(items);
    };
  });
  const scanned = () =>
    page.evaluate(() => Reflect.get(globalThis, "scannedFields"));
  await refresh(false);
  await expect.poll(scanned).toContain("Uncaptured rule");
  const gridOnly = (await read()).stashes[0];
  expect(gridOnly.pairs).toEqual([]);
  expect(gridOnly.signals?.alerts ?? []).toEqual([]);
  const id = "a".repeat(64);
  const flyout = encodeURIComponent(
    `!((documentId:${id},indexName:.alerts-01,kind:document))`,
  );
  await page.evaluate((flyout) => {
    history.pushState(null, "", "?tabId=attachments&flyoutV2=" + flyout);
    document.getElementById("detail")!.removeAttribute("hidden");
    Reflect.get(
      globalThis,
      "captureControl",
    )({ type: "capture-ready", url: location.href });
  }, flyout);
  // Match the background's capture-ready and refresh-fields messages after route authorization.
  await refresh(false);
  await expect(page.getByRole("status")).toContainText(
    /automatically captured 1/i,
    { timeout: 10000 },
  );
  const first = await read();
  expect(first.stashes[0].signals.alerts).toEqual(["Demo rule"]);
  expect(first.stashes[0].subStashes).toMatchObject([
    { alert: { id, index: ".alerts-01", rule: "Demo rule" } },
  ]);
  const section = first.stashes[0].subStashes[0].id;
  expect(first.stashes[0].pairs[0].trace.members).toEqual([section]);
  expect(first.stashes[0].pairs).toMatchObject([{ key: "host", value: "one" }]);
  expect(first.insights.counts).toMatchObject([
    { group: "g", key: "host", automatic: true, alert: "Demo rule", total: 1 },
  ]);
  await page.keyboard.down("Control");
  await expect(
    page.locator("div[aria-hidden=true] div[style*=dashed]").first(),
  ).toBeVisible();
  await page.keyboard.up("Control");
  await page.getByText("two", { exact: true }).scrollIntoViewIfNeeded();
  await expect
    .poll(async () => (await read()).stashes[0].pairs)
    .toHaveLength(2);
  expect((await read()).stashes[0].pairs[1].value).toBe("two");
  await page.evaluate(async () => {
    const { dispatch, peekStoredState } = await import("/js/stashes/store.js");
    const stash = JSON.parse(await peekStoredState()).stashes[0];
    await dispatch({
      type: "stash-delete",
      id: stash.id,
      pair: stash.pairs[1],
    });
    document.querySelectorAll(
      '[data-test-subj="event-field-host"]',
    )[0].textContent = "three";
    window.scrollTo(0, 0);
  });
  await expect
    .poll(async () =>
      (await read()).stashes[0].pairs.map((p: { value: string }) => p.value),
    )
    .toEqual(["one", "three"]);

  await page.evaluate(() => {
    document.getElementById("detail")!.remove();
    document.querySelector('[href="#rule"]')!.textContent = "Next rule";
  });
  await expect.poll(scanned).toContain("Next rule");
  const closed = (await read()).stashes[0];
  expect(closed.signals.alerts).toEqual(["Demo rule"]);
  expect(closed.pairs).toHaveLength(2);
});

test("manual click and selection share a verified alert, while a case comment stays ungrouped", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const id = "a".repeat(64);
  const url = "/app/security/cases/18f35590-208b-4ee2-9751-aea84f7343df";
  const table = [
    detail("_id", "String", id),
    detail("host.name", "String", "web-01"),
    detail("user.name", "String", "alice"),
  ]
    .join("")
    .replaceAll("</table><table>", "");
  await page.route("**/app/security/cases/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body:
        '<p id="comment">unrelated</p><div role="dialog">' +
        '<h3 data-test-subj="securitySolutionFlyoutAlertTitleText">Failed login</h3>' +
        table +
        "</div>",
    }),
  );
  await page.goto(url);
  await installBackground(page);
  await page.evaluate(async () => {
    const { dispatch } = await import("/js/stashes/store.js");
    await dispatch({ type: "stash-create", creationUrl: location.href });
  });
  await loadScript(page, "capture/detection.js");
  await loadScript(page, "activation/instrumentation.js");
  await loadScript(page, "activation/url-gate.js");
  await page.keyboard.press("Control+Shift+Space");
  await page.getByRole("button", { name: "host.name: web-01" }).press("Enter");
  await expect(page.getByRole("status")).toContainText(
    /saved host.name: web-01/i,
  );
  for (const [selector, key] of [
    ['[data-test-subj="event-field-user.name"]', "user.name"],
    ["#comment", "comment"],
  ]) {
    await page
      .locator(selector)
      .evaluate((node) => document.getSelection()!.selectAllChildren(node));
    await page.keyboard.press("Control+Shift+x");
    const field = page.locator("html > div:focus");
    await expect(field).toHaveCount(1);
    await page.keyboard.insertText(key);
    await page.keyboard.press("Enter");
    await expect(field).toHaveCount(0);
  }
  const stash = await page.evaluate(async () => {
    const { peekStoredState } = await import("/js/stashes/store.js");
    return JSON.parse(await peekStoredState()).stashes[0];
  });
  expect(stash.subStashes).toMatchObject([
    { alert: { id, rule: "Failed login", host: "web-01" } },
  ]);
  const section = stash.subStashes[0].id;
  expect(stash.pairs).toMatchObject([
    { key: "host.name", trace: { members: [section] } },
    { key: "user.name", trace: { members: [section] } },
    { key: "comment", value: "unrelated" },
  ]);
  expect(stash.pairs[2].trace?.members ?? []).toEqual([]);
});

test("same-rule case alerts use their IDs as metadata and share evidence across flyout changes", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const url = "/app/security/cases/18f35590-208b-4ee2-9751-aea84f7343df";
  const first = "a".repeat(64);
  const second = "1" + "b".repeat(63);
  const table = [
    detail("_id", "String", first),
    detail("_index", "String", ".alerts-01"),
    detail("_version", "Number", "1"),
    detail("event.dataset", "String", "sample_web_logs"),
  ]
    .join("")
    .replaceAll("</table><table>", "");
  await page.route("**/app/security/cases/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body:
        '<section role="dialog"><h3 data-test-subj="securitySolutionFlyoutAlertTitleText">Test Alert</h3>' +
        table +
        "</section>",
    }),
  );
  const view = (id: string) =>
    url +
    "/?tabId=attachments&flyoutV2=" +
    encodeURIComponent(
      "!((documentId:" + id + ",indexName:.alerts-01,kind:document))",
    );
  await page.goto(view(first));
  await installBackground(page);
  const configure = (auto: string[]) =>
    page.evaluate(async (auto) => {
      const { dispatch } = await import("/js/stashes/store.js");
      await dispatch({
        type: "stash-insights",
        insight: {
          action: "policy",
          group: "g",
          policy: { group: "g", enabled: true, exclude: [], always: [], auto },
        },
      });
    }, auto);
  const read = () =>
    page.evaluate(async () => {
      const { peekStoredState } = await import("/js/stashes/store.js");
      return JSON.parse(await peekStoredState());
    });
  await page.evaluate(async () => {
    const { dispatch } = await import("/js/stashes/store.js");
    await dispatch({ type: "stash-create", creationUrl: location.href });
  });
  await configure(["event.dataset", "_version"]);
  await loadScript(page, "capture/detection.js");
  await loadScript(page, "activation/instrumentation.js");
  await loadScript(page, "activation/url-gate.js");
  await page.evaluate(() => {
    Reflect.get(globalThis, "captureControl")({ type: "refresh-fields" });
  });
  await expect
    .poll(async () => (await read()).stashes[0].pairs)
    .toHaveLength(2);
  await page.evaluate(
    ({ next, second }) => {
      history.pushState(null, "", next);
      document.querySelector(
        '[data-test-subj="event-field-_id"]',
      )!.textContent = second;
      document.querySelector(
        '[data-test-subj="event-field-_version"]',
      )!.textContent = "2";
      const notify = Reflect.get(globalThis, "captureControl");
      notify({ type: "capture-ready", url: location.href });
      notify({ type: "refresh-fields" });
    },
    { next: view("'" + second + "'"), second },
  );
  await expect
    .poll(async () => (await read()).stashes[0].pairs)
    .toHaveLength(3);
  const saved = await read();
  const stash = saved.stashes[0];
  expect(stash.subStashes).toMatchObject([
    { alert: { id: first, rule: "Test Alert" } },
    { alert: { id: second, rule: "Test Alert" } },
  ]);
  const [a, b] = stash.subStashes;
  expect(stash.pairs).toMatchObject([
    { key: "_version", value: "1", trace: { members: [a.id] } },
    {
      key: "event.dataset",
      value: "sample_web_logs",
      trace: { members: [a.id, b.id] },
    },
    { key: "_version", value: "2", trace: { members: [b.id] } },
  ]);
  expect(saved.insights.counts).toMatchObject([
    { key: "_version", automatic: true, total: 2 },
    { key: "event.dataset", automatic: true, total: 1 },
  ]);
  await configure(["_id"]);
  await page.evaluate(() =>
    Reflect.get(globalThis, "captureControl")({ type: "refresh-fields" }),
  );
  await expect
    .poll(async () => (await read()).stashes[0].pairs)
    .toHaveLength(4);
  const explicit = await read();
  expect(explicit.stashes[0].pairs[3]).toMatchObject({
    key: "_id",
    value: second,
    trace: { members: [b.id] },
  });
  expect(explicit.insights.counts[2]).toMatchObject({
    key: "_id",
    automatic: true,
    total: 1,
  });
});
