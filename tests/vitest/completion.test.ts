// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { attachCompletion } from "../../src/SOCStash.Browser.Firefox/scripts/completion.js";
import { anchor } from "../../src/SOCStash.Browser.Firefox/scripts/caret.js";

vi.mock("../../src/SOCStash.Browser.Firefox/scripts/caret.js", () => ({
  anchor: vi.fn(),
}));

it("keeps composition free of suggestions and rejects a replaced choice on Enter", () => {
  const field = document.createElement("textarea");
  field.setAttribute("aria-controls", "choices");
  const list = document.createElement("div");
  list.id = "choices";
  document.body.replaceChildren(field, list, document.createElement("span"));
  const suggest = vi.fn(() => ["example"]);
  const insert = vi.fn();
  const dispose = vi.fn();
  vi.mocked(anchor).mockReturnValue(dispose);
  attachCompletion(
    field,
    suggest,
    (value) => value,
    (a, b) => a === b,
    insert,
  );
  field.focus();
  field.value = "ex";
  const type = (isComposing = false) =>
    field.dispatchEvent(
      new InputEvent("input", { isComposing, inputType: "insertText" }),
    );
  type(true);
  expect(suggest).not.toHaveBeenCalled();
  type();
  expect(list.textContent).toBe("example");
  field.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
  expect(field.getAttribute("aria-activedescendant")).toBe("choices-0");
  suggest.mockReturnValue(["external"]);
  field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
  expect(insert).not.toHaveBeenCalled();
  expect(list.hidden).toBe(true);
  expect(dispose).toHaveBeenCalledOnce();
  type();
  field.blur();
  expect(dispose).toHaveBeenCalledTimes(2);
  expect(field.hasAttribute("aria-activedescendant")).toBe(false);
  expect(list.textContent).toBe("");
  document.body.replaceChildren();
});
