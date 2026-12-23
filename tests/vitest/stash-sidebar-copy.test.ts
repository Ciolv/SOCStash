// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

// @vitest-environment jsdom

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  observe,
  unobserve,
  writePairText,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/sidebar.js";

const stashId = "fixture-stash";
const text = "007\t{field}\nsecond line";
const subscriber = { invokeMethodAsync: vi.fn().mockResolvedValue(undefined) };

beforeEach(() => {
  vi.useFakeTimers();
  subscriber.invokeMethodAsync.mockReset().mockResolvedValue(undefined);
  document.body.innerHTML = `
    <button data-copy-all-stash="${stashId}">Copy all pairs</button>
    <ol><li tabindex="0" data-copy-stash="${stashId}" data-copy-sequence="7">
      <span data-copy-field="key">event.id</span>
      <span data-copy-field="value"></span>
      <button>Delete pair</button>
    </li></ol>`;
  value().textContent = text;
});

afterEach(() => {
  unobserve();
  document.getSelection()!.removeAllRanges();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const row = () => document.querySelector<HTMLElement>("li")!;
const key = () => row().querySelector<HTMLElement>('[data-copy-field="key"]')!;
const value = () =>
  row().querySelector<HTMLElement>('[data-copy-field="value"]')!;

function click(target: HTMLElement, options: MouseEventInit = {}) {
  target.dispatchEvent(
    new MouseEvent("click", { bubbles: true, detail: 1, ...options }),
  );
}

function pressCopy(options: KeyboardEventInit = {}, target = row()) {
  const event = new KeyboardEvent("keydown", {
    bubbles: true,
    cancelable: true,
    key: "c",
    ctrlKey: true,
    ...options,
  });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

function selectValue() {
  const range = document.createRange();
  range.selectNodeContents(value());
  const selection = document.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  expect(selection.toString()).toBe(text);
}

it("dispatches bulk copy immediately and cancels older pending pair clicks", () => {
  vi.spyOn(navigator, "platform", "get").mockReturnValue("Linux");
  observe(subscriber);
  const bulk = document.querySelector<HTMLButtonElement>(
    "[data-copy-all-stash]",
  )!;
  click(key());
  click(value());
  vi.advanceTimersByTime(499);

  bulk.click();
  expect(subscriber.invokeMethodAsync).toHaveBeenCalledExactlyOnceWith(
    "CopyAllPairs",
    stashId,
  );
  vi.advanceTimersByTime(500);
  expect(subscriber.invokeMethodAsync).toHaveBeenCalledOnce();

  click(value());
  vi.advanceTimersByTime(500);
  expect(subscriber.invokeMethodAsync).toHaveBeenLastCalledWith(
    "CopyClickedPair",
    stashId,
    7,
    "event.id",
    text,
    "value",
  );
  row().focus();
  expect(pressCopy()).toBe(true);
  expect(subscriber.invokeMethodAsync).toHaveBeenLastCalledWith(
    "CopyPair",
    stashId,
    7,
  );
});

it.each([
  ["Linux x86_64", "Control+C", { ctrlKey: true }],
  ["MacIntel", "Meta+C", { ctrlKey: false, metaKey: true }],
])(
  "uses the native shortcut on %s and leaves selection copy alone",
  (platform, shortcut, modifiers) => {
    vi.spyOn(navigator, "platform", "get").mockReturnValue(platform);
    expect(observe(subscriber)).toBe(`Delete ${shortcut}`);
    row().focus();
    expect(pressCopy(modifiers)).toBe(true);
    expect(subscriber.invokeMethodAsync).toHaveBeenCalledExactlyOnceWith(
      "CopyPair",
      stashId,
      7,
    );
    expect(pressCopy({ ...modifiers, repeat: true })).toBe(true);
    selectValue();
    expect(pressCopy(modifiers)).toBe(false);
    expect(subscriber.invokeMethodAsync).toHaveBeenCalledOnce();
  },
);

it("does not intercept unrelated shortcuts or events outside a focused pair", () => {
  vi.spyOn(navigator, "platform", "get").mockReturnValue("Linux");
  observe(subscriber);
  expect(pressCopy()).toBe(false);
  row().focus();
  for (const options of [
    { isComposing: true },
    { altKey: true },
    { shiftKey: true },
    { key: "Delete" },
    { ctrlKey: false },
    { metaKey: true },
  ]) {
    expect(pressCopy(options)).toBe(false);
  }
  const button = row().querySelector("button")!;
  button.focus();
  expect(pressCopy({}, button)).toBe(false);
  expect(subscriber.invokeMethodAsync).not.toHaveBeenCalled();
});

it("sends the clicked field and snapshot after 500 ms", async () => {
  observe(subscriber);
  click(key());
  await vi.advanceTimersByTimeAsync(499);
  expect(subscriber.invokeMethodAsync).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  click(value());
  await vi.advanceTimersByTimeAsync(500);
  expect(subscriber.invokeMethodAsync.mock.calls).toEqual([
    ["CopyClickedPair", stashId, 7, "event.id", text, "key"],
    ["CopyClickedPair", stashId, 7, "event.id", text, "value"],
  ]);
});

it("cancels the pending click on a second primary press and ignores its repeat click", async () => {
  observe(subscriber);
  click(key());
  await vi.advanceTimersByTimeAsync(499);
  key().dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
  await vi.advanceTimersByTimeAsync(500);
  expect(subscriber.invokeMethodAsync).not.toHaveBeenCalled();
  click(key(), { detail: 2 });
  click(key(), { button: 2 });
  click(row().querySelector("button")!);
  selectValue();
  click(value());
  await vi.advanceTimersByTimeAsync(500);
  expect(subscriber.invokeMethodAsync).not.toHaveBeenCalled();
});

it.each([
  ["removed key", () => key().remove()],
  ["removed value", () => value().remove()],
  [
    "changed key",
    () => {
      key().textContent = "changed";
    },
  ],
  [
    "changed value",
    () => {
      value().textContent = "changed";
    },
  ],
  ["new text selection", selectValue],
  ["disposed observation", unobserve],
] as const)(
  "discards a pending pointer copy after %s",
  async (_reason, invalidate) => {
    observe(subscriber);
    click(key());
    invalidate();
    await vi.advanceTimersByTimeAsync(500);
    expect(subscriber.invokeMethodAsync).not.toHaveBeenCalled();
  },
);

it("refreshes only for stash notifications and unsubscribes from the same handler", async () => {
  const runtimeMessages = { addListener: vi.fn(), removeListener: vi.fn() };
  vi.stubGlobal("browser", { runtime: { onMessage: runtimeMessages } });
  observe(subscriber);
  const [handler] = runtimeMessages.addListener.mock.calls[0];
  handler({ type: "activation-changed" });
  expect(subscriber.invokeMethodAsync).not.toHaveBeenCalled();
  subscriber.invokeMethodAsync.mockRejectedValueOnce(new Error("view closed"));
  handler({ type: "stash-changed" });
  await vi.advanceTimersByTimeAsync(0);
  expect(subscriber.invokeMethodAsync).toHaveBeenCalledExactlyOnceWith(
    "RefreshStashes",
  );
  unobserve();
  expect(runtimeMessages.removeListener).toHaveBeenCalledExactlyOnceWith(
    handler,
  );
});

it("writes plain text through the clipboard API and propagates a rejected write", async () => {
  const writeText = vi
    .fn()
    .mockResolvedValueOnce(undefined)
    .mockRejectedValueOnce(new Error("Denied"));
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  await writePairText(text);
  await expect(writePairText(text)).rejects.toThrow("Denied");
  expect(writeText.mock.calls).toEqual([[text], [text]]);
});

it("reevaluates retention on wake without taking over native text copy", () => {
  vi.spyOn(navigator, "platform", "get").mockReturnValue("Linux");
  observe(subscriber);
  globalThis.dispatchEvent(new Event("focus"));
  expect(subscriber.invokeMethodAsync).toHaveBeenLastCalledWith(
    "RefreshStashes",
  );
  subscriber.invokeMethodAsync.mockClear();

  row().focus();
  selectValue();
  expect(pressCopy()).toBe(false);
  expect(subscriber.invokeMethodAsync).not.toHaveBeenCalled();
});
