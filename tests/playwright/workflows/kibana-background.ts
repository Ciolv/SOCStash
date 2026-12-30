// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import type { Page } from "@playwright/test";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

export async function installBackground(page: Page) {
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
