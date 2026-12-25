// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import {
  attachNotebook,
  positionNotebook,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/notebook.js";

it("keeps context menu and keyboard history tied to notebook bindings", () => {
  const field = document.createElement("textarea");
  const invokeMethod = vi.fn();
  attachNotebook(field, { invokeMethod });
  const undo = new InputEvent("beforeinput", {
    inputType: "historyUndo",
    cancelable: true,
  });
  field.dispatchEvent(undo);
  expect(undo.defaultPrevented).toBe(true);
  expect(invokeMethod).toHaveBeenLastCalledWith("History", false);
  const redo = new KeyboardEvent("keydown", {
    key: "Z",
    shiftKey: true,
    metaKey: true,
    cancelable: true,
  });
  field.dispatchEvent(redo);
  expect(redo.defaultPrevented).toBe(true);
  expect(invokeMethod).toHaveBeenLastCalledWith("History", true);
});

it("preserves UTF-16 caret offsets on paste and leaves composing text alone", () => {
  const field = document.createElement("textarea");
  const invokeMethod = vi.fn();
  attachNotebook(field, { invokeMethod });
  field.value = "🔎 host";
  expect(positionNotebook(field, 3)).toEqual([3, 3]);
  field.dispatchEvent(new InputEvent("input", { isComposing: true }));
  expect(invokeMethod).not.toHaveBeenCalled();
  field.dispatchEvent(
    new InputEvent("input", { inputType: "insertFromPaste" }),
  );
  expect(invokeMethod).toHaveBeenCalledWith("Input", "🔎 host", 3, true);
});
