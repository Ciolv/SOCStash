// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import type { Page } from "@playwright/test";
import type { FixtureStore } from "./sidebar-fixture";
import type { FirefoxApi } from "/js/activation/firefox.js";
import { expect, test } from "./coverage-fixture";

// A same-origin page provides IndexedDB without starting the sidebar during coverage collection.
async function openTransactionFixture(page: Page) {
  await page.route("**/stash-transaction-fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Transaction fixture</title>",
    }),
  );
  await page.goto("/stash-transaction-fixture");
}

test("stash transactions serialize stale edits and abort failed writes", async ({
  page,
}) => {
  await openTransactionFixture(page);
  const result = await page.evaluate(async () => {
    const { transact } = await import("/js/stashes/store.js");
    const request = indexedDB.open(
      `transaction-test-${crypto.randomUUID()}`,
      1,
    );
    request.onupgradeneeded = () =>
      request.result.createObjectStore("stashState");
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const apply = (json: string, command: string) => {
      const state = JSON.parse(json) ?? { value: "original" };
      const edit = JSON.parse(command).edit;
      if (edit.value === "fail") throw new Error("failure");
      if (edit.expectedValue !== state.value)
        return JSON.stringify({ state, changed: false, status: "Conflict" });
      return JSON.stringify({
        state: { value: edit.value },
        changed: true,
        status: "Saved",
      });
    };
    const command = (value: string) => ({
      type: "stash-edit" as const,
      id: "one",
      edit: {
        seq: 1,
        expectedKey: "key",
        expectedValue: "original",
        key: "key",
        value,
      },
    });
    const outcomes = await Promise.all([
      transact(db, apply, command("first")),
      transact(db, apply, command("second")),
    ]);
    try {
      await transact(db, apply, command("fail"));
    } catch {
      // A failed command must abort its transaction.
    }
    const read = db
      .transaction("stashState")
      .objectStore("stashState")
      .get("current");
    const saved = await new Promise<string>((resolve, reject) => {
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
    });
    db.close();
    return {
      statuses: outcomes.map((item) => item.status),
      saved: JSON.parse(saved),
    };
  });
  expect(result.statuses).toEqual(["Saved", "Conflict"]);
  expect(result.saved).toEqual({ value: "first" });
});

test("removal commits the deleted snapshot and confirmed clear rechecks and rolls back", async ({
  page,
}) => {
  await openTransactionFixture(page);
  const result = await page.evaluate(async () => {
    Reflect.set(globalThis, "browser", {
      runtime: {
        getURL: (path: string) => new URL(path, location.origin).href,
      },
    });
    const { dispatch } = (await import("/js/stashes/store.js")) as FixtureStore;
    const { state: initial } = await dispatch({ type: "stash-read" });
    const id = initial.activeId;
    const append = (key: string) =>
      dispatch({
        type: "stash-append",
        draft: { key, value: "value", sourceUrl: "fixture", pageTitle: "" },
      });
    const { state: captured } = await append("first");
    const [pair] = captured.stashes[0].pairs;
    const deletion = await dispatch({ type: "stash-delete", id, pair });
    const stale = await dispatch({ type: "stash-delete", id, pair });
    if (!deletion.removedPair) throw new Error("Missing deleted pair");
    await dispatch({ type: "stash-restore", id, pair: deletion.removedPair });

    // The confirmation holds [pair] while a second view commits a capture.
    await append("second");
    const conflict = await dispatch({ type: "stash-clear", id, pairs: [pair] });
    const { state: current } = await dispatch({ type: "stash-read" });
    const clear = {
      type: "stash-clear" as const,
      id,
      pairs: current.stashes[0].pairs,
    };
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      const write = put.call(this, value, key);
      write.addEventListener("success", () => this.transaction.abort());
      return write;
    };
    let failed = false;
    try {
      await dispatch(clear);
    } catch {
      failed = true;
    } finally {
      IDBObjectStore.prototype.put = put;
    }
    const { state: rolledBack } = await dispatch({ type: "stash-read" });
    const cleared = await dispatch(clear);
    return { deletion, stale, conflict, failed, current, rolledBack, cleared };
  });
  expect(result.deletion).toMatchObject({
    status: "Saved",
    changed: true,
    removedPair: { seq: 1, sourceUrl: "fixture" },
    state: { stashes: [{ pairs: [] }] },
  });
  expect(result.stale).toMatchObject({
    status: "Conflict",
    changed: false,
    removedPair: null,
  });
  expect(result.conflict).toMatchObject({ status: "Conflict", changed: false });
  expect(result.failed).toBe(true);
  expect(result.rolledBack).toEqual(result.current);
  expect(result.cleared).toMatchObject({
    status: "Saved",
    changed: true,
    removedPair: null,
    state: { stashes: [{ pairs: [], captureCount: 2 }] },
  });
});

test("concurrent stash creations issue distinct numbers", async ({ page }) => {
  await page.route("**/stash-number-fixture", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>Numbers</title>" }),
  );
  await page.goto("/stash-number-fixture");
  const snapshot = await page.evaluate(async () => {
    Reflect.set(globalThis, "browser", {
      runtime: {
        getURL: (path: string) => new URL(path, location.origin).href,
      },
    });
    const { dispatch } = (await import("/js/stashes/store.js")) as FixtureStore;
    await dispatch({ type: "stash-read" });
    await Promise.all([
      dispatch({ type: "stash-create" }),
      dispatch({ type: "stash-create" }),
    ]);
    const { state } = await dispatch({ type: "stash-read" });
    return state;
  });
  expect(snapshot).toMatchObject({
    lastIssuedNumber: 3,
    stashes: [{ number: 1 }, { number: 2 }, { number: 3 }],
  });
});

test("dispatch retries runtime initialization and leaves state unchanged when authorization is denied", async ({
  page,
}) => {
  await page.route("**/stash-runtime-fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Runtime recovery</title>",
    }),
  );
  await page.route("**/unavailable-runtime.js", (route) => route.abort());
  await page.goto("/stash-runtime-fixture");

  const outcome = await page.evaluate(async () => {
    let runtimePath = "/unavailable-runtime.js";
    Reflect.set(globalThis, "browser", {
      runtime: { getURL: () => new URL(runtimePath, location.origin).href },
    });
    const { dispatch } = (await import("/js/stashes/store.js")) as FixtureStore;
    const read = { type: "stash-read" } as const;
    const firstLoadFailed = await dispatch(read).then(
      () => false,
      () => true,
    );
    runtimePath = "/_framework/dotnet.js";
    const before = await dispatch(read);
    const denied = await dispatch(
      { type: "stash-create" },
      async () => false,
    ).then(
      () => "",
      (error: Error) => error.message,
    );
    const after = await dispatch(read);
    return {
      firstLoadFailed,
      denied,
      before: before.state,
      after: after.state,
    };
  });
  expect(outcome.firstLoadFailed).toBe(true);
  expect(outcome.denied).toBe("Capture is not authorized.");
  expect(outcome.before).toMatchObject({ lastIssuedNumber: 1 });
  expect(outcome.after).toEqual(outcome.before);
});

test("expiry and active replacement roll back together and retry only once", async ({
  page,
}) => {
  await page.route("**/retention-transaction", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Retention</title>",
    }),
  );
  await page.goto("/retention-transaction");
  const result = await page.evaluate(async () => {
    Reflect.set(globalThis, "browser", {
      runtime: {
        getURL: (path: string) => new URL(path, location.origin).href,
      },
    });
    const { dispatch, transact } =
      (await import("/js/stashes/store.js")) as FixtureStore;
    const { state: initial } = await dispatch({
      type: "stash-append",
      draft: { key: "key", value: "old", sourceUrl: "fixture", pageTitle: "" },
    });
    const request = indexedDB.open("socstash-stashes", 1);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const [active] = initial.stashes;
    const aged = {
      ...initial,
      stashes: [{ ...active, lastActivityAt: "2000-01-01T00:00:00Z" }],
    };
    await transact(db, () => JSON.stringify({ state: aged, changed: true }), {
      type: "stash-read",
    });

    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      const write = put.call(this, value, key);
      write.addEventListener("success", () => this.transaction.abort());
      return write;
    };
    let failed = false;
    try {
      await dispatch({ type: "stash-read" });
    } catch {
      failed = true;
    } finally {
      IDBObjectStore.prototype.put = put;
    }
    const original = await transact(
      db,
      (json: string) =>
        JSON.stringify({ state: JSON.parse(json), changed: false }),
      { type: "stash-read" },
    );
    db.close();

    const results = await Promise.all([
      dispatch({ type: "stash-select", id: active.id }),
      dispatch({
        type: "stash-append",
        draft: {
          key: "key",
          value: "kept",
          sourceUrl: "fixture",
          pageTitle: "",
        },
      }),
    ]);
    const { state } = await dispatch({ type: "stash-read" });
    return { failed, aged, original: original.state, results, state };
  });

  expect(result.failed).toBe(true);
  expect(result.original).toEqual(result.aged);
  expect(result.results[0].status).toBe("Missing");
  expect(result.results.filter((reply) => reply.initialized)).toHaveLength(1);
  expect(result.state).toMatchObject({
    lastIssuedNumber: 2,
    stashes: [
      { id: result.state.activeId, number: 2, pairs: [{ value: "kept" }] },
    ],
  });
});

test("a shortcut write abort leaves the active stash unchanged and later capture uses the committed stash", async ({
  page,
}) => {
  await page.route("**/shortcut-transaction", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Shortcut</title>",
    }),
  );
  await page.goto("/shortcut-transaction");
  const result = await page.evaluate(async () => {
    const tab = { id: 1, windowId: 1, url: "https://fixture.test/" };
    const api = {
      sidebarAction: { open: async () => {} },
      tabs: { query: async () => [tab] },
      webNavigation: {
        getFrame: async () => ({ documentId: "fixture", url: tab.url }),
      },
      runtime: {
        getURL: (path: string) => new URL(path, location.origin).href,
        sendMessage: async () => {},
      },
      i18n: {
        getMessage: (key: string) =>
          ({ stashLabel: "Stash {0}", stashCreated: "Created {0}" })[key] ??
          key,
      },
    };
    Reflect.set(globalThis, "browser", api);
    const { dispatch } = (await import("/js/stashes/store.js")) as FixtureStore;
    const { createStashRetention } = await import("/js/stashes/retention.js");
    const { createStashShortcut, shortcutName } =
      await import("/js/stashes/shortcut.js");
    const retention = createStashRetention(
      { get: async () => ({}), set: async () => {} },
      dispatch,
      () => undefined,
    );
    const notices: string[] = [];
    const shortcut = createStashShortcut(
      api as unknown as FirefoxApi,
      {
        hasCaptureGrant: async () => true,
        request: async () => [],
        capture: async (_sender, apply) => apply(async () => true),
      },
      retention,
      (_id: string, text: string) => notices.push(text),
    );

    const capture = (key: string) =>
      dispatch({
        type: "stash-append",
        draft: { key, value: "kept", sourceUrl: tab.url, pageTitle: "" },
      });
    const { state: previous } = await capture("before");
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      const request = put.call(this, value, key);
      request.addEventListener("success", () => this.transaction.abort());
      return request;
    };
    try {
      await shortcut.invoke(shortcutName, tab);
    } finally {
      IDBObjectStore.prototype.put = put;
    }
    const { state: failed } = await dispatch({ type: "stash-peek" });
    await shortcut.invoke(shortcutName, tab);
    const { state } = await capture("after");
    return { previous, failed, state, notices };
  });
  expect(result.failed).toEqual(result.previous);
  expect(result.notices).toEqual(["stashFailed", "Created Stash 2"]);
  expect(result.state).toMatchObject({
    lastIssuedNumber: 2,
    stashes: [
      { id: result.previous.activeId, number: 1, pairs: [{ key: "before" }] },
      { id: result.state.activeId, number: 2, pairs: [{ key: "after" }] },
    ],
  });
});

test("whole-stash deletion is atomic and never retargets a stale confirmation", async ({
  page,
}) => {
  await page.route("**/stash-deletion-transaction", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Deletion</title>",
    }),
  );
  await page.goto("/stash-deletion-transaction");
  const result = await page.evaluate(async () => {
    Reflect.set(globalThis, "browser", {
      runtime: {
        getURL: (path: string) => new URL(path, location.origin).href,
      },
    });
    const { dispatch, transact } =
      (await import("/js/stashes/store.js")) as FixtureStore;
    const { state: initial } = await dispatch({ type: "stash-read" });
    const id = initial.activeId;
    const command = {
      type: "stash-delete-whole" as const,
      id,
      deletion: { name: null, pinned: false, pairs: [], active: true },
    };
    const capture = (key: string) =>
      dispatch({
        type: "stash-append",
        draft: { key, value: "kept", sourceUrl: "fixture", pageTitle: "" },
      });

    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      const write = put.call(this, value, key);
      write.addEventListener("success", () => this.transaction.abort());
      return write;
    };
    let failed = false;
    try {
      await dispatch(command);
    } catch {
      failed = true;
    } finally {
      IDBObjectStore.prototype.put = put;
    }
    const { state: rolledBack } = await dispatch({ type: "stash-read" });

    const { state: captured } = await capture("before-delete");
    const conflict = await dispatch(command);
    const confirmed = {
      ...command,
      deletion: { ...command.deletion, pairs: captured.stashes[0].pairs },
    };
    const outcomes = await Promise.all([
      dispatch(confirmed),
      dispatch(confirmed),
    ]);
    const { state: afterCapture } = await capture("after-delete");

    const request = indexedDB.open("socstash-stashes", 1);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const [active] = afterCapture.stashes;
    const aged = {
      ...afterCapture,
      stashes: [{ ...active, lastActivityAt: "2000-01-01T00:00:00Z" }],
    };
    await transact(db, () => JSON.stringify({ state: aged, changed: true }), {
      type: "stash-read",
    });
    db.close();
    const expired = await dispatch({
      ...confirmed,
      id: active.id,
      deletion: { ...confirmed.deletion, pairs: active.pairs },
    });
    const { state: finalState } = await dispatch({ type: "stash-read" });
    return {
      initial,
      failed,
      rolledBack,
      conflict,
      outcomes,
      afterCapture,
      expired,
      finalState,
    };
  });

  expect(result.failed).toBe(true);
  expect(result.rolledBack).toEqual(result.initial);
  expect(result.conflict).toMatchObject({ status: "Conflict", changed: false });
  expect(result.outcomes.map((outcome) => outcome.status).sort()).toEqual([
    "Missing",
    "Saved",
  ]);
  expect(result.outcomes.filter((outcome) => outcome.initialized)).toHaveLength(
    1,
  );
  expect(result.afterCapture).toMatchObject({
    lastIssuedNumber: 2,
    stashes: [
      {
        id: result.afterCapture.activeId,
        number: 2,
        fallbackNumber: 1,
        pairs: [{ key: "after-delete" }],
      },
    ],
  });
  expect(result.expired).toMatchObject({
    status: "Missing",
    initialized: true,
  });
  expect(result.finalState).toMatchObject({
    lastIssuedNumber: 3,
    stashes: [
      {
        id: result.finalState.activeId,
        number: 3,
        fallbackNumber: 1,
        pairs: [],
      },
    ],
  });
});

test("creation URL claims commit once and an aborted claim preserves the active pointer", async ({
  page,
}) => {
  await page.route("**/stash-url-transaction", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>URL transaction</title>",
    }),
  );
  await page.goto("/stash-url-transaction");
  const result = await page.evaluate(async () => {
    Reflect.set(globalThis, "browser", {
      runtime: {
        getURL: (path: string) => new URL(path, location.origin).href,
      },
    });
    const { dispatch } = (await import("/js/stashes/store.js")) as FixtureStore;
    const command = {
      type: "stash-create" as const,
      creationUrl: "https://example.test/record#one",
    };
    const claims = await Promise.all([dispatch(command), dispatch(command)]);
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      const write = put.call(this, value, key);
      write.addEventListener("success", () => this.transaction.abort());
      return write;
    };
    let aborted = false;
    try {
      await dispatch({
        ...command,
        creationUrl: "https://example.test/record#two",
      });
    } catch {
      aborted = true;
    } finally {
      IDBObjectStore.prototype.put = put;
    }
    const { state } = await dispatch({ type: "stash-read" });
    return { claims: claims.map((item) => item.status), aborted, state };
  });
  expect(result.claims.sort()).toEqual(["Created", "Reused"]);
  expect(result.aborted).toBe(true);
  expect(result.state.stashes).toHaveLength(1);
  expect(result.state.activeId).toBe(result.state.stashes[0].id);
  expect(result.state.stashes[0].creationUrlSource).toBe("observed");
});

test("localized fallback survives a rename, another read and a cleared name", async ({
  page,
}) => {
  await page.route("**/stash-label-fixture", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>Labels</title>" }),
  );
  await page.goto("/stash-label-fixture");
  const result = await page.evaluate(async () => {
    Reflect.set(globalThis, "browser", {
      runtime: {
        getURL: (path: string) => new URL(path, location.origin).href,
      },
      i18n: { getMessage: () => "Fall {0}" },
    });
    const { dispatch } = (await import("/js/stashes/store.js")) as FixtureStore;
    const { state: initial } = await dispatch({ type: "stash-read" });
    await dispatch({ type: "stash-create" });
    const rename = (expectedName: string | null, name: string) =>
      dispatch({
        type: "stash-rename",
        id: initial.activeId,
        rename: { expectedName, name },
      });
    await rename(null, "Fall 2");
    const { state } = await dispatch({ type: "stash-read" });
    await rename("Fall 2", "");
    const capture = await dispatch({
      type: "stash-append",
      draft: {
        key: "key",
        value: "value",
        sourceUrl: "fixture",
        pageTitle: "",
      },
    });
    return [
      state.stashes[0].name,
      state.stashes[1].fallbackNumber,
      capture.stashNumber,
    ];
  });
  expect(result).toEqual(["Fall 2", 3, 3]);
});

test("statistics publish atomically and survive read-only reviews and aborts", async ({
  page,
}) => {
  await page.route("**/statistics-fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Statistics</title>",
    }),
  );
  await page.goto("/statistics-fixture");
  const result = await page.evaluate(async () => {
    let saved: Record<string, string> = {};
    Reflect.set(globalThis, "browser", {
      storage: { local: { get: async () => saved } },
    });
    const { transact, withStatisticsReplacement, peekStoredState } =
      await import("/js/stashes/store.js");
    const peek = async () => JSON.parse(await peekStoredState());
    const snapshots = [];
    await withStatisticsReplacement(["first"], async (pointer) => {
      snapshots.push(await peek());
      saved = pointer;
    });
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("socstash-stashes");
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    let aborted = false;
    try {
      await transact(
        db,
        () => {
          throw new Error("test");
        },
        { type: "stash-read" },
      );
    } catch {
      aborted = true;
    }
    snapshots.push(await peek(), await peek());
    let failed = false;
    try {
      await withStatisticsReplacement(["unpublished"], async () => {
        snapshots.push(await peek());
        throw new Error("test");
      });
    } catch {
      failed = true;
    }
    snapshots.push(await peek());
    await transact(
      db,
      (raw) => {
        const state = JSON.parse(raw);
        state.insights.enabled = false;
        state.insights.policies = ["keep"];
        state.stashes = ["untouched"];
        return JSON.stringify({ state, changed: true });
      },
      { type: "stash-read" },
    );
    db.close();
    await withStatisticsReplacement(["next"], async (pointer) => {
      saved = pointer;
    });
    await withStatisticsReplacement([], async (pointer) => {
      snapshots.push(await peek());
      saved = pointer;
    });
    snapshots.push(await peek());
    return { aborted, failed, snapshots, saved };
  });
  expect(result.aborted).toBe(true);
  expect(result.failed).toBe(true);
  expect(result.saved).toEqual({
    statisticsSnapshot: expect.stringMatching(/^[\da-f-]{36}$/),
  });
  const first = expect.objectContaining({
    stashes: [],
    insights: { enabled: true, policies: [], counts: ["first"] },
  });
  const existing = (counts: string[]) =>
    expect.objectContaining({
      stashes: ["untouched"],
      insights: { enabled: false, policies: ["keep"], counts },
    });
  expect(result.snapshots).toEqual([
    null,
    first,
    first,
    first,
    first,
    existing(["next"]),
    existing([]),
  ]);
});

test("field suggestions expose only live active-group keys to the current document", async ({
  page,
}) => {
  await page.route("**/key-fixture", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>Keys</title>" }),
  );
  await page.goto("/key-fixture");
  const results = await page.evaluate(async () => {
    const sourceUrl = "https://alerts.example/view";
    const tab = { id: 1, windowId: 1, url: sourceUrl, active: true };
    const settings = {
      groups: [
        { id: "broad", pattern: "https://alerts.example/*" },
        { id: "alerts", pattern: "https://alerts.example/view*" },
      ],
    };
    const api = {
      storage: {
        local: {
          get: async () => ({
            socstashSettings: settings,
            siteActivation: {
              entries: [{ pattern: "https://alerts.example/*" }],
            },
          }),
        },
      },
      permissions: { contains: async () => true },
      tabs: { get: async () => tab },
      windows: { getCurrent: async () => ({ id: 1, focused: true }) },
      runtime: {
        id: "unit",
        getURL: (path: string) => new URL(path, location.origin).href,
      },
      webNavigation: {
        getFrame: async () => ({ documentId: "doc", url: sourceUrl }),
      },
    };
    Reflect.set(globalThis, "browser", api);
    const { dispatch, transact } =
      (await import("/js/stashes/store.js")) as FixtureStore;
    const { createStashRetention } = await import("/js/stashes/retention.js");
    const { createCoordinator } = await import("/js/activation/coordinator.js");
    const { fieldSuggestions } =
      await import("/js/capture/field-suggestions.js");
    const adapter = api as unknown as FirefoxApi;
    const coordinator = createCoordinator(adapter);
    const retention = createStashRetention(
      adapter.storage.local,
      dispatch,
      () => undefined,
    );
    const lookup = () =>
      fieldSuggestions(
        adapter,
        coordinator,
        retention,
        { tab, frameId: 0, documentId: "doc", url: sourceUrl, id: "unit" },
        { type: "field-suggestions", sourceUrl, prefix: "host" },
      );
    const add = async (url: string, key: string) => {
      await dispatch({ type: "stash-create", creationUrl: url });
      await dispatch({
        type: "stash-append",
        draft: {
          key,
          value: "host.secret",
          sourceUrl: url,
          pageTitle: "Private",
        },
      });
    };
    const { captureGroup } = await import("/js/capture/insights.js");
    const insight = await captureGroup(sourceUrl);
    await add(sourceUrl + "/1", "host.expired");
    await add(sourceUrl + "/2", "host.peer");
    await add("https://alerts.example/other", "host.broad");
    await add("https://other.example/", "host.unrelated");
    const unrelated = await lookup();
    await add(sourceUrl, "host");
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("socstash-stashes");
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    await transact(
      db,
      (raw) => {
        const state = JSON.parse(raw);
        state.stashes[0].lastActivityAt = "2000-01-01T00:00:00Z";
        return JSON.stringify({ state, changed: true });
      },
      { type: "stash-read" },
    );
    db.close();
    const keys = await lookup();
    settings.groups = [];
    return { insight, unrelated, keys, noGroup: await lookup() };
  });
  expect(results).toEqual({
    insight: { action: "capture", group: "alerts" },
    unrelated: [],
    keys: ["host", "host.peer"],
    noGroup: [],
  });
});
