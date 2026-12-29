// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import type { BrowserContext } from "@playwright/test";
import type {
  CapturedPair,
  StashRequest,
} from "../../../src/SOCStash.Browser.Firefox/scripts/stashes/store.js";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

export const sidebarWidth = 196;

export type Snapshot = {
  activeId: string;
  stashes: {
    id: string;
    number: number;
    fallbackNumber: number;
    name: string | null;
    creationUrl: string | null;
    creationUrlSource: string | null;
    captureCount: number;
    evidenceRevision: number;
    subStashes: { id: string }[];
    pairs: CapturedPair[];
    notes?: { source: string; references: { seq: number | null }[] };
    bookmarks: { url: string; name: string | null }[];
  }[];
};

// Background fixtures use the real Core dispatcher. Its opaque reply contains a workspace snapshot.
type Store = typeof import("/js/stashes/store.js");
export type FixtureStore = Omit<Store, "dispatch"> & {
  dispatch: (
    ...args: Parameters<Store["dispatch"]>
  ) => Promise<Awaited<ReturnType<Store["dispatch"]>> & { state: Snapshot }>;
};

export async function sidebarFixture(
  context: BrowserContext,
  missingLabels: (keyof typeof messages)[] = [],
  groups: { id: string; pattern: string; alias?: string }[] = [],
) {
  // Give the real background dispatch its own Wasm runtime and IndexedDB, separate from the Blazor views.
  const background = await context.newPage();
  await background.route("**/pair-removal-adapter", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Removal adapter fixture</title>",
    }),
  );
  await background.goto("/pair-removal-adapter");
  await background.evaluate(() => {
    Object.assign(globalThis, {
      browser: {
        runtime: {
          getURL: (path: string) => new URL(path, location.origin).href,
        },
        storage: {
          local: {
            get: async () => Reflect.get(globalThis, "savedSettings") ?? {},
          },
        },
      },
      changedChannel: new BroadcastChannel("pair-removal"),
    });
  });
  // A real storage.local publication is visible to background reads before the change notice.
  await context.exposeBinding(
    "publishSidebarSettings",
    (_source, values: object) =>
      background.evaluate(
        (saved) => Reflect.set(globalThis, "savedSettings", saved),
        values,
      ),
  );
  const send = (request: StashRequest) =>
    background.evaluate(async (command) => {
      const { dispatch } = await import("/js/stashes/store.js");
      const { writer } = await import("/js/transfer-lock.js");
      const reply = await writer(() => dispatch(command));
      if (reply.changed)
        Reflect.get(globalThis, "changedChannel").postMessage({
          type: "stash-changed",
        });
      return reply as {
        state: Snapshot;
        status?: string;
        creationUrl?: string;
      };
    }, request);

  await context.exposeBinding(
    "sendStashCommand",
    async (_source, request: StashRequest | { type: "activation-list" }) => {
      if (request.type === "activation-list") return [];
      const reply = await send(request);
      return request.type === "stash-url-read" ? reply.creationUrl : reply;
    },
  );
  await context.addInitScript(
    ({ strings, missingLabels, groups }) => {
      const listeners = new Set<(message: { type: string }) => void>();
      const channel = new BroadcastChannel("pair-removal");
      channel.onmessage = ({ data }) =>
        listeners.forEach((listener) => listener(data));
      Object.assign(globalThis, {
        browser: {
          i18n: {
            getMessage: (key: keyof typeof strings) =>
              missingLabels.includes(key) ? "" : (strings[key]?.message ?? ""),
          },
          storage: {
            onChanged: { addListener() {} },
            local: groups.length
              ? {
                  get: async () => ({
                    ...JSON.parse(localStorage.getItem("saved") ?? "{}"),
                    socstashSettings: {
                      version: 1,
                      groups,
                      mode: "horizontal-tabs",
                      selected: "",
                    },
                  }),
                  set: async (values: object) => {
                    const current = JSON.parse(
                      localStorage.getItem("saved") ?? "{}",
                    );
                    const saved = { ...current, ...values };
                    localStorage.setItem("saved", JSON.stringify(saved));
                    await Reflect.get(
                      globalThis,
                      "publishSidebarSettings",
                    )(saved);
                    if ("statisticsSnapshot" in values)
                      listeners.forEach((f) => f({ type: "stash-changed" }));
                  },
                }
              : undefined,
          },
          permissions: {
            onAdded: { addListener() {} },
            onRemoved: { addListener() {} },
          },
          runtime: {
            onMessage: {
              addListener: (listener: (message: { type: string }) => void) =>
                listeners.add(listener),
              removeListener: (listener: (message: { type: string }) => void) =>
                listeners.delete(listener),
            },
            sendMessage: Reflect.get(globalThis, "sendStashCommand"),
          },
        },
      });
    },
    { strings: messages, missingLabels, groups },
  );

  return {
    send,
    capture: (key: string, sourceUrl = "original") =>
      send({
        type: "stash-append",
        draft: { key, value: "fixture-value", sourceUrl, pageTitle: "Fixture" },
      }),
    open: async (height = 640) => {
      const page = await context.newPage();
      await page.setViewportSize({ width: sidebarWidth, height });
      await openStashSidebar(page);
      return page;
    },
  };
}

export async function observeClipboard(
  context: BrowserContext,
  rejectWrite = () => false,
) {
  const copies: string[] = [];
  await context.exposeBinding("writePairFixture", (_source, text: string) => {
    copies.push(text);
    if (rejectWrite()) throw new Error("Fixture clipboard denied the write");
  });
  await context.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: Reflect.get(globalThis, "writePairFixture") },
    });
    document.addEventListener("copy", (event) => {
      if (event.isTrusted) {
        document.documentElement.dataset.nativeCopies = String(
          Number(document.documentElement.dataset.nativeCopies ?? "0") + 1,
        );
      }
    });
  });
  return copies;
}
