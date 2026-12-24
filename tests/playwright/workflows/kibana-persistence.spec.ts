// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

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

test("Kibana captures persist after same-document navigation in Firefox", async ({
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
      tabs: { onActivated: event, onRemoved: event },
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
          get: async () => ({ siteActivation: { entries: [{ pattern }] } }),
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
              ready({ type: "capture-ready", url: location.href });
            },
          },
        }),
      },
    });
    await import("/js/activation/background.js");
    history.pushState(
      null,
      "",
      "/app/security/alerts?flyout=" + "a".repeat(9000) + "#details",
    );
  }, messages);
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

  await page.evaluate(() => {
    history.replaceState(null, "", "#timeline");
    document.body.innerHTML =
      '<dl data-test-subj="discoverCellDescriptionList"><dt>user</dt><dd>sample</dd></dl>';
  });
  await page.keyboard.press("Control+Shift+Space");
  await page.getByRole("button", { name: "user: sample" }).press("Enter");
  await expect(page.getByRole("status")).toContainText(/saved user: sample/i);
  const timelineUrl = page.url();
  await page.evaluate(
    (html) => {
      history.replaceState(null, "", "#selection");
      document.body.innerHTML = html;
      document
        .getSelection()!
        .selectAllChildren(
          document.querySelector('[data-test-subj="event-field-count"]')!,
        );
    },
    detail("count", "Number", "42"),
  );
  await page.keyboard.press("Control+Shift+x");
  const field = page.getByRole("textbox", { name: "Field name" });
  await field.fill("count");
  await field.press("Enter");
  await expect(field).toHaveCount(0);

  const state = await page.evaluate(async () => {
    const { peekStoredState } = await import("/js/stashes/store.js");
    const { exchange } = await import("/js/templates/library.js");
    await exchange({
      revision: 0,
      items: [
        {
          name: "Typed",
          languageId: "kql",
          body: "id:{{event.id}} count:{{count}}",
        },
      ],
    });
    return JSON.parse(await peekStoredState());
  });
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
      key: "count",
      value: "42",
      sourceUrl: page.url(),
      declaredType: { raw: "Number", category: "number" },
    },
  ]);

  await installTemplateBrowser(page.context(), state);
  await openStashSidebar(page);
  await page.locator(".template-copy").click();
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem("copied")))
    .toBe('id:"007" count:42');
});
