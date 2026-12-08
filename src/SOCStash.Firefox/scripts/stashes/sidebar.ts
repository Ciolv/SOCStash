// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

export { translate } from "../activation/controls.js";

type Subscriber = { invokeMethodAsync(name: string): Promise<unknown> };

let refresh: ((message: { type: string }) => void) | undefined;

export function observe(listener: Subscriber) {
  if (typeof browser !== "undefined") {
    unobserve();
    refresh = (message) => {
      if (message.type === "stash-changed") {
        void listener
          .invokeMethodAsync("RefreshStashes")
          .catch(() => undefined);
      }
    };
    browser.runtime.onMessage.addListener(refresh);
  }
}

export function unobserve() {
  if (refresh) {
    browser.runtime.onMessage.removeListener(refresh);
    refresh = undefined;
  }
}

export function read() {
  if (typeof browser === "undefined") {
    return null;
  }

  return browser.runtime.sendMessage({ type: "stash-read" });
}

export function create() {
  return browser.runtime.sendMessage({ type: "stash-create" });
}

export function select(id: string) {
  return browser.runtime.sendMessage({ type: "stash-select", id });
}
