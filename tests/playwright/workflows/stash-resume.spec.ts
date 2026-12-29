// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { preferences } from "./preferences";
import type { FixtureStore } from "./sidebar-fixture";
import type { FirefoxApi } from "/js/activation/firefox.js";
import { expect, test } from "./coverage-fixture";
import { openSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test("the sidebar shows a keyboard-accessible resume choice without taking focus", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 210, height: 600 });
  await page.addInitScript((strings) => {
    const replies: unknown[] = [];
    const ignore = { addListener() {} };
    Reflect.set(globalThis, "replies", replies);
    Reflect.set(globalThis, "browser", {
      i18n: {
        getMessage: (key: keyof typeof strings) => strings[key]?.message ?? "",
      },
      permissions: { onAdded: ignore, onRemoved: ignore },
      storage: { onChanged: ignore, local: { get: async () => ({}) } },
      windows: { getCurrent: async () => ({ id: 1 }) },
      runtime: {
        onMessage: ignore,
        sendMessage: async ({ type }: { type: string }) =>
          type === "activation-list" ? [] : null,
        connect: ({ name }: { name: string }) => ({
          postMessage: (reply: unknown) => replies.push(reply),
          onMessage: {
            addListener: (receive: (message: unknown) => void) => {
              if (name !== "stash-resume:1") return;
              Reflect.set(globalThis, "offer", () =>
                receive({
                  type: "resume-banner",
                  token: "test",
                  label: "Alert <img>",
                  count: 2,
                  activity: "2026-01-01T10:00:00Z",
                }),
              );
              Reflect.set(globalThis, "withdraw", () =>
                receive({ type: "resume-hide" }),
              );
            },
          },
          onDisconnect: {
            addListener: (disconnect: () => void) => {
              if (name === "stash-resume:1")
                Reflect.set(globalThis, "disconnectResume", disconnect);
            },
          },
          disconnect() {},
        }),
      },
    });
  }, messages);
  await openSidebar(page);
  const offer = () => page.evaluate(() => Reflect.get(globalThis, "offer")());
  const replies = () => page.evaluate(() => Reflect.get(globalThis, "replies"));
  const menu = page.locator("#application-menu");
  const banner = page.locator(".resume-banner");
  await menu.focus();
  await offer();
  await expect(banner).toContainText("Alert <img>");
  await expect(menu).toBeFocused();
  await expect(banner.locator("img")).toHaveCount(0);
  const activate = banner.getByRole("button", { name: "Activate" });
  await expect(activate).toHaveCSS("background-color", "rgb(220, 244, 231)");
  await expect(banner.getByRole("button", { name: "Not now" })).toHaveCSS(
    "border-top-color",
    "rgb(82, 102, 95)",
  );
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(banner).toHaveCount(0);
  expect(await replies()).toEqual([
    { type: "resume-answer", token: "test", action: "activate" },
  ]);
  await menu.focus();
  await offer();
  await expect(banner).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await expect(banner).toHaveCount(0);
  expect((await replies()).at(-1).action).toBe("dismiss");
  await page.emulateMedia({ colorScheme: "dark" });
  await offer();
  await expect(banner).toBeVisible();
  await expect(activate).toHaveCSS("background-color", "rgb(32, 63, 51)");
  await expect(banner.getByRole("button", { name: "Not now" })).toBeVisible();
  await expect(
    banner.getByRole("button", { name: "Don't ask on this site" }),
  ).toBeVisible();
  expect(await banner.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await page.evaluate(() => Reflect.get(globalThis, "disconnectResume")());
  await expect(banner).toHaveCount(0);
  await offer();
  await expect(banner).toBeVisible();
  await page.evaluate(() => Reflect.get(globalThis, "withdraw")());
  await expect(banner).toHaveCount(0);
  expect(await replies()).toHaveLength(2);
});

test("the sidebar restores a muted host and persists a disabled switch", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 196, height: 700 });
  await page.addInitScript((strings) => {
    const saved = {
      resumeSettings: { enabled: true, minutes: 10, hosts: ["host.test"] },
    };
    const callbacks = new Set<(changes: object, area: string) => void>();
    const ignore = { addListener: () => undefined };
    Reflect.set(globalThis, "browser", {
      i18n: {
        getMessage: (key: keyof typeof strings) => strings[key]?.message ?? "",
      },
      permissions: { onAdded: ignore, onRemoved: ignore },
      storage: {
        onChanged: {
          addListener: (callback: (changes: object, area: string) => void) =>
            callbacks.add(callback),
        },
        local: {
          get: async () => saved,
          set: async (changes: object) => {
            Object.assign(saved, changes);
            callbacks.forEach((callback) => callback(changes, "local"));
          },
        },
      },
      runtime: {
        onMessage: ignore,
        sendMessage: async ({ type }: { type: string }) =>
          type === "activation-list" ? [] : null,
      },
    });
    Reflect.set(globalThis, "settings", saved);
  }, messages);
  await openSidebar(page);
  await preferences(page, "resume");
  const restore = page.getByRole("button", { name: "Ask again on host.test" });
  await expect(restore).toHaveCSS("border-top-style", "solid");
  await expect(restore.locator("svg")).toBeVisible();
  await restore.click();
  await expect(restore).toHaveCount(0);
  await expect(page.locator(".toast .transfer-notice")).toHaveText(
    messages.resumeSaved.message,
  );
  await page.getByLabel("Offer to activate").uncheck();
  await page.locator("#resume-minutes").fill("25");
  await page.getByRole("button", { name: "Save resume settings" }).click();
  await expect
    .poll(() =>
      page.evaluate(() => Reflect.get(globalThis, "settings").resumeSettings),
    )
    .toEqual({ enabled: false, minutes: 25, hosts: [] });
});

test("Kibana resume identifies one filtered alert and rechecks acceptance in IndexedDB", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.route("**/resume-fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Resume fixture</title>",
    }),
  );
  await page.goto("/resume-fixture");
  const result = await page.evaluate(async () => {
    Reflect.set(globalThis, "browser", {
      runtime: {
        getURL: (path: string) => new URL(path, location.origin).href,
      },
    });
    const { dispatch, peekStoredState } =
      (await import("/js/stashes/store.js")) as FixtureStore;
    const alerts = "https://one.test/app/security/alerts?flyoutV2=";
    const record = (letter: string) =>
      alerts +
      `!((documentId:${letter.repeat(64)},indexName:.ds-.alerts-security.alerts-test-001,kind:document))`;
    const first = record("a");
    const second = record("b");
    const { state: initial } = await dispatch({
      type: "stash-create",
      creationUrl: first,
    });
    await dispatch({ type: "stash-create", creationUrl: second });
    await dispatch({ type: "stash-create" });
    const before = await peekStoredState();
    const filtered = first + "&filter=open";
    const { offer } = await dispatch({
      type: "stash-offer",
      creationUrl: filtered,
    });
    const id = initial.activeId;
    await dispatch({ type: "stash-resume", creationUrl: second, id });
    const unchanged = (await peekStoredState()) === before;
    await dispatch({ type: "stash-resume", creationUrl: filtered, id });
    return {
      matched: offer?.id === id && !!offer?.key,
      unchanged,
      accepted: JSON.parse(await peekStoredState()).activeId === id,
    };
  });
  expect(result).toEqual({ matched: true, unchanged: true, accepted: true });
});

test("Kibana case views share an owner and resume choice without losing field sources", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.route("**/resume-fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Case fixture</title>",
    }),
  );
  await page.goto("/resume-fixture");
  const result = await page.evaluate(async () => {
    Reflect.set(globalThis, "browser", {
      runtime: {
        getURL: (path: string) => new URL(path, location.origin).href,
      },
    });
    const { dispatch, peekStoredState } =
      (await import("/js/stashes/store.js")) as FixtureStore;
    const cases = "https://one.test/s/lab/app/security/cases/";
    const root = cases + "11111111-2222-4333-a444-555555555555";
    const other = cases + "21111111-2222-4333-a444-555555555555";
    const activity = root + "?timeline=sample&flyoutV2=detail";
    const attachment = root + "/?tabId=attachments#row";
    const create = (creationUrl: string) =>
      dispatch({ type: "stash-create", creationUrl });
    const first = await create(activity);
    const id = first.state.activeId;
    await dispatch({
      type: "stash-append-detected",
      detectedDraft: {
        key: "host.name",
        value: "web-01",
        pageTitle: "Case",
        rawType: "Keyword",
        sourceUrl: attachment,
      },
    });
    const reused = await create(attachment);
    const second = await create(other);
    const claim = await dispatch({
      type: "stash-url-edit",
      id: second.state.activeId,
      urlEdit: {
        expectedUrl: other,
        expectedSource: "observed",
        url: attachment,
      },
    });
    const edit = await dispatch({
      type: "stash-url-edit",
      id,
      urlEdit: {
        expectedUrl: root,
        expectedSource: "observed",
        url: root + "/activity#latest",
      },
    });
    const offer = (creationUrl: string) =>
      dispatch({ type: "stash-offer", creationUrl });
    const { offer: fromActivity } = await offer(activity);
    const { offer: fromAttachment } = await offer(attachment);
    const rejected = await dispatch({
      type: "stash-resume",
      id,
      creationUrl: other,
    });
    await dispatch({ type: "stash-resume", id, creationUrl: attachment });
    const saved = JSON.parse(await peekStoredState());
    return {
      created: first.state.stashes[0].creationUrl === root,
      reused: reused.status,
      conflict: claim.status,
      edited: edit.status,
      matches:
        fromActivity?.id === id && fromAttachment?.key === fromActivity?.key,
      rejected: rejected.status,
      accepted: saved.activeId === id && saved.stashes.length === 2,
      preserved:
        saved.stashes[0].creationUrl === root &&
        saved.stashes[0].creationUrlSource === "user" &&
        saved.stashes[0].pairs[0].sourceUrl === attachment,
    };
  });
  expect(result).toEqual({
    created: true,
    reused: "Reused",
    conflict: "Owned",
    edited: "Saved",
    matches: true,
    rejected: "Missing",
    accepted: true,
    preserved: true,
  });
});

test("Kibana cases offer an unanswered investigation again when switching back to a different case view", async ({
  page,
  context,
}) => {
  test.setTimeout(60_000);
  await context.route("**/app/security/cases/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>Case</title>" }),
  );
  const first = "/app/security/cases/11111111-2222-4333-a444-555555555555";
  const second = "/app/security/cases/21111111-2222-4333-a444-555555555555";
  await page.goto(first);

  // The first page hosts the background adapter. Only Firefox events, grants
  // and the sidebar port are simulated. Offers and answers go through Core.
  await page.evaluate(async () => {
    const signal = () => {
      let listener: (event: unknown) => unknown;
      return {
        addListener: (receive: typeof listener) => {
          listener = receive;
        },
        fire: (event: unknown) => {
          listener(event);
          return queue(async () => {});
        },
      };
    };
    const storage = { get: async () => ({}), set: async () => {} };
    const activated = signal();
    const navigated = signal();
    const answer = signal();
    let active = 1;
    const urls = new Map<number, string>([[1, location.href]]);
    const api = {
      runtime: {
        getURL: (path: string) => new URL(path, location.origin).href,
      },
      storage: { local: storage, session: storage },
      i18n: { getMessage: () => "Stash {0}" },
      tabs: {
        onActivated: activated,
        onRemoved: signal(),
        get: async (id: number) => ({
          windowId: 1,
          active: id === active,
          url: urls.get(id),
        }),
      },
      webNavigation: {
        onHistoryStateUpdated: navigated,
        getFrame: async ({ tabId }: { tabId: number }) => ({
          documentId: "case-" + tabId,
          url: urls.get(tabId),
        }),
      },
    };
    Reflect.set(globalThis, "browser", api);
    const { dispatch, peekStoredState } =
      (await import("/js/stashes/store.js")) as FixtureStore;
    const { createStashRetention } = await import("/js/stashes/retention.js");
    const { observeResume } = await import("/js/stashes/resume.js");
    const retention = createStashRetention(storage, dispatch, () => undefined);
    const { createOperationQueue } = await import("/js/operation-queue.js");
    const queue = createOperationQueue();
    const resume = observeResume(
      api as unknown as FirefoxApi,
      async () => true,
      retention,
      queue,
    );
    let banner: { token: string; label: string } | undefined;
    resume.connect(
      {
        onMessage: answer,
        onDisconnect: signal(),
        postMessage(message: { type: string; token: string; label: string }) {
          banner = message.type === "resume-banner" ? message : undefined;
        },
      } as unknown as Parameters<typeof resume.connect>[0],
      1,
    );
    Reflect.set(
      globalThis,
      "caseEvent",
      async (event: string, tabId: number, url: string) => {
        urls.set(tabId, url);
        if (event === "navigate") {
          await navigated.fire({
            tabId,
            frameId: 0,
            documentId: "case-" + tabId,
            url,
          });
        } else {
          active = tabId;
          await activated.fire({ tabId, windowId: 1 });
          if (event === "create")
            await retention.run({ type: "stash-create", creationUrl: url });
        }
        return banner?.label;
      },
    );
    Reflect.set(globalThis, "repeatHistory", async () => {
      const current = banner?.token;
      history.replaceState(null, "", location.href);
      await navigated.fire({
        tabId: active,
        frameId: 0,
        documentId: "case-" + active,
        url: location.href,
      });
      return !!current && current === banner?.token;
    });
    Reflect.set(globalThis, "acceptCase", async () => {
      await answer.fire({
        type: "resume-answer",
        token: banner?.token,
        action: "activate",
      });
      banner = undefined;
      await resume.refresh();
      const saved = JSON.parse(await peekStoredState());
      return saved.stashes.find(
        (stash: { id: string }) => stash.id === saved.activeId,
      ).creationUrl;
    });
  });
  const other = await context.newPage();
  const visit = async (
    tabId: number,
    event: "activate" | "navigate" | "create",
    view?: string,
  ) => {
    const tab = tabId === 1 ? page : other;
    if (event === "navigate") {
      await tab.evaluate((view) => {
        history.pushState(
          null,
          "",
          location.pathname.replace(/\/$/u, "") + "/?tabId=" + view,
        );
      }, view);
    } else await tab.bringToFront();
    return page.evaluate(
      ({ event, tabId, url }) =>
        Reflect.get(globalThis, "caseEvent")(event, tabId, url),
      { event, tabId, url: tab.url() },
    );
  };
  await visit(1, "create");
  await other.goto(second);
  await visit(2, "create");
  expect(await visit(1, "activate")).toBe("Stash 1");
  for (const view of ["attachments", "similar_cases"]) {
    expect(await visit(1, "navigate", view)).toBeUndefined();
    expect(await visit(2, "activate")).toBeUndefined();
    expect(await visit(2, "navigate", view)).toBeUndefined();
    expect(await visit(1, "activate"), view).toBe("Stash 1");
    expect(
      await page.evaluate(() => Reflect.get(globalThis, "repeatHistory")()),
    ).toBe(true);
  }
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "acceptCase")()),
  ).toBe(new URL(first, page.url()).href);
  expect(await visit(2, "activate")).toBe("Stash 2");
});
