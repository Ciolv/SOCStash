// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { attachCompletion } from "../../src/SOCStash.Browser.Firefox/scripts/completion.js";
import { anchor } from "../../src/SOCStash.Browser.Firefox/scripts/caret.js";

vi.mock("../../src/SOCStash.Browser.Firefox/scripts/caret.js", () => ({
  anchor: vi.fn(),
}));

function setup() {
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
  const press = (key: string) =>
    field.dispatchEvent(
      new KeyboardEvent("keydown", { key, cancelable: true }),
    );
  return { field, list, suggest, insert, dispose, type, press };
}

it("shares one active choice between mouse movement and keyboard navigation", () => {
  const { field, list, suggest, insert, type, press } = setup();
  suggest.mockReturnValue(["one", "two", "three"]);
  type();
  expect(press("Enter")).toBe(true);
  expect(insert).not.toHaveBeenCalled();
  const hover = () =>
    list.children[1].dispatchEvent(
      new PointerEvent("pointermove", { pointerType: "mouse" }),
    );
  hover();
  expect(field.getAttribute("aria-activedescendant")).toBe("choices-1");
  press("ArrowDown");
  expect(field.getAttribute("aria-activedescendant")).toBe("choices-2");
  hover();
  expect(list.querySelectorAll('[aria-selected="true"]')).toHaveLength(1);
  expect(list.children[1].getAttribute("aria-selected")).toBe("true");
  expect(press("Enter")).toBe(false);
  expect(insert).toHaveBeenCalledWith("two", "ex", 2);
  expect(list.hidden).toBe(true);
  expect(field.hasAttribute("aria-activedescendant")).toBe(false);
  document.body.replaceChildren();
});

it("keeps composition free of suggestions and rejects a replaced choice on Enter", () => {
  const { field, list, suggest, insert, dispose, type, press } = setup();
  type(true);
  expect(suggest).not.toHaveBeenCalled();
  type();
  expect(list.textContent).toBe("example");
  press("ArrowUp");
  expect(field.getAttribute("aria-activedescendant")).toBe("choices-0");
  suggest.mockReturnValue(["external"]);
  press("Enter");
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
