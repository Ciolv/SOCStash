// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import type { BrowserContext } from "@playwright/test";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

export async function installTemplateBrowser(
  context: BrowserContext,
  state: unknown,
) {
  await context.addInitScript(
    ({ strings, state }) => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text: string) => {
            if (sessionStorage.getItem("reject")) throw new Error("Rejected");
            sessionStorage.setItem("copied", text);
          },
        },
      });
      const listeners = {
        addListener: () => undefined,
        removeListener: () => undefined,
      };
      Reflect.set(globalThis, "browser", {
        i18n: {
          getMessage: (key: keyof typeof strings) =>
            strings[key]?.message ?? "",
        },
        storage: { onChanged: listeners, local: { get: async () => ({}) } },
        permissions: { onAdded: listeners, onRemoved: listeners },
        windows: { getCurrent: async () => ({ id: 1 }) },
        runtime: {
          onMessage: listeners,
          sendMessage: async ({ type }: { type: string }) => {
            if (type === "activation-list") return [];
            if (type === "stash-read") return { state };
            return null;
          },
        },
      });
    },
    { strings: messages, state },
  );
}
