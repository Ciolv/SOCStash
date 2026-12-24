// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { expect, it } from "vitest";
import "../../src/SOCStash.Browser.Firefox/scripts/capture/detection";

const { resolveAssociations, detectCandidates } = (
  globalThis as typeof globalThis & {
    socstashDetection: {
      resolveAssociations: (
        values: { label: string; value: string; priority: number }[],
      ) => unknown[];
      detectCandidates: (root: Document) => { key: string; text: string }[];
    };
  }
).socstashDetection;

it("selects explicit associations in priority order", () => {
  expect(
    resolveAssociations([
      { label: "aria", value: "field", priority: 2 },
      { label: "nested", value: "field", priority: 1 },
      { label: "for", value: "field", priority: 0 },
    ]),
  ).toEqual([{ label: "for", value: "field", priority: 0 }]);
});

it("discards associations ambiguous at either end", () => {
  expect(
    resolveAssociations([
      { label: "a", value: "one", priority: 0 },
      { label: "b", value: "one", priority: 0 },
      { label: "c", value: "two", priority: 0 },
      { label: "c", value: "three", priority: 0 },
      { label: "d", value: "four", priority: 0 },
    ]),
  ).toEqual([{ label: "d", value: "four", priority: 0 }]);
});

it("detects only visible explicit pairs and reads current displayed values", async () => {
  const { vi } = await import("vitest");
  class Element {
    parentElement: Element | null = null;
    innerText = "";
    attrs: Record<string, string> = {};
    hidden = false;
    getAttribute(name: string) {
      return this.attrs[name] ?? null;
    }
    getBoundingClientRect() {
      return this.hidden
        ? { width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0 }
        : { width: 10, height: 10, top: 1, left: 1, right: 11, bottom: 11 };
    }
  }
  class Input extends Element {
    value = "current";
    type = "text";
  }
  class Label extends Element {
    control: Element | null = null;
    htmlFor = "";
  }
  class Textarea extends Element {
    value = "";
  }
  class Select extends Element {
    selectedOptions: { label: string }[] = [];
  }
  vi.stubGlobal("HTMLElement", Element);
  vi.stubGlobal("HTMLInputElement", Input);
  vi.stubGlobal("HTMLLabelElement", Label);
  vi.stubGlobal("HTMLTextAreaElement", Textarea);
  vi.stubGlobal("HTMLSelectElement", Select);
  vi.stubGlobal("NodeFilter", { SHOW_ELEMENT: 1 });
  vi.stubGlobal("innerWidth", 800);
  vi.stubGlobal("innerHeight", 600);
  vi.stubGlobal("getComputedStyle", () => ({
    visibility: "visible",
    display: "block",
    opacity: "1",
  }));
  const input = new Input();
  const label = new Label();
  label.innerText = "Source IP";
  label.htmlFor = "field";
  label.control = input;
  const nodes = [label, input];
  const root = {
    documentElement: new Element(),
    createTreeWalker: () => {
      let index = 0;
      return { nextNode: () => nodes[index++] ?? null };
    },
    getElementById: () => null,
  };
  try {
    expect(
      detectCandidates(root as unknown as Document).map(({ key, text }) => [
        key,
        text,
      ]),
    ).toEqual([["Source IP", "current"]]);
    input.value = "updated";
    expect(detectCandidates(root as unknown as Document)[0].text).toBe(
      "updated",
    );
    input.hidden = true;
    expect(detectCandidates(root as unknown as Document)).toEqual([]);
    input.hidden = false;
    input.type = "password";
    expect(detectCandidates(root as unknown as Document)).toEqual([]);
    input.type = "text";
    input.value = "  ";
    expect(detectCandidates(root as unknown as Document)).toEqual([]);
  } finally {
    vi.unstubAllGlobals();
  }
});
