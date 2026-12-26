// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { writer } from "../transfer-lock.js";
export {
  translate,
  writePairText,
  exportFile,
  setIndeterminate,
  restoreTemplateFocus,
} from "./library.js";

export const outcomeKey = "outcomeLibrary";
export type Outcome = { name: string; body: string; groups: string[] };
export type Outcomes = {
  revision: number;
  items: Outcome[];
  prompt: boolean;
};

export async function savedOutcomes(): Promise<Outcomes> {
  const saved =
    typeof browser === "undefined"
      ? undefined
      : (await browser.storage?.local?.get(outcomeKey))?.[outcomeKey];
  return (saved as Outcomes) ?? { revision: 0, items: [], prompt: true };
}

export function changeOutcomes(
  revision: number,
  items: Outcome[] | null,
  prompt: boolean | null,
) {
  return writer(() =>
    navigator.locks.request(outcomeKey, async () => {
      const saved = await savedOutcomes();
      if (revision !== saved.revision) return null;
      const updated = {
        revision: revision + 1,
        items: items ?? saved.items,
        prompt: prompt ?? saved.prompt,
      };
      await browser.storage.local.set({ [outcomeKey]: updated });
      return updated;
    }),
  );
}

export async function currentLink() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url) return null;
  const title =
    "title" in tab && typeof tab.title === "string" ? tab.title : "";
  return { url: tab.url, name: title.replaceAll(/\s+/gu, " ").trim() || null };
}

export async function openLink(url: string) {
  const target = new URL(url);
  if (
    !["https:", "http:"].includes(target.protocol) ||
    target.username ||
    target.password
  )
    throw new Error("Invalid bookmark");
  const { id } = await browser.windows.getCurrent();
  if (id === undefined) throw new Error("Missing window");
  await browser.tabs.create({ windowId: id, active: true, url });
}

export async function readOutcomes(input: HTMLInputElement) {
  const file = input.files?.[0];
  input.value = "";
  return file
    ? new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer())
    : null;
}

type Listener = { invokeMethodAsync(name: string): Promise<void> };
const watchers = new Map<number, () => void>();
let sequence = 0;
export function observeOutcomes(listener: Listener) {
  const id = ++sequence;
  if (typeof browser !== "undefined" && browser.storage?.onChanged) {
    const changed = (changes: Record<string, unknown>, area: string) => {
      if (area === "local" && outcomeKey in changes)
        void listener
          .invokeMethodAsync("ReloadOutcomes")
          .catch(() => undefined);
    };
    browser.storage.onChanged.addListener(changed);
    watchers.set(id, () => browser.storage.onChanged.removeListener?.(changed));
  }
  return id;
}
export function unobserveOutcomes(id: number) {
  watchers.get(id)?.();
  watchers.delete(id);
}
