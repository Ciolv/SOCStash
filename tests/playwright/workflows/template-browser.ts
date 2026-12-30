// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import type { BrowserContext } from "@playwright/test";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

export async function installTemplateBrowser(
  context: BrowserContext,
  state: { stashes: { id: string; languageOverrideId?: string | null }[] },
  members: string[] = [],
  groups: { id: string; pattern: string }[] = [],
) {
  await context.addInitScript(
    ({ strings, state, members, groups }) => {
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
      const saved: Record<string, unknown> = {};
      Reflect.set(globalThis, "browser", {
        i18n: {
          getMessage: (key: keyof typeof strings) =>
            strings[key]?.message ?? "",
        },
        storage: {
          onChanged: listeners,
          local: {
            set: async (data: object) => {
              Object.assign(saved, data);
            },
            get: async () => ({
              ...saved,
              socstashSettings: {
                version: 1,
                groups,
                mode: "horizontal-tabs",
                selected: "",
                pools: members.length
                  ? [
                      {
                        id: "elastic",
                        name: "Elastic",
                        members,
                        defaultId: null,
                      },
                    ]
                  : [],
              },
            }),
          },
        },
        permissions: { onAdded: listeners, onRemoved: listeners },
        windows: { getCurrent: async () => ({ id: 1 }) },
        runtime: {
          onMessage: listeners,
          sendMessage: async ({
            type,
            id,
            language,
          }: {
            type: string;
            id: string;
            language: { id: string | null };
          }) => {
            if (type === "stash-language") {
              const stash = state.stashes.find((item) => item.id === id);
              if (!stash) return { status: "Failed" };
              stash.languageOverrideId = language.id;
              return { status: "Saved" };
            }
            if (type === "activation-list") return [];
            if (type === "stash-read") return { state };
            return null;
          },
        },
      });
    },
    { strings: messages, state, members, groups },
  );
}
