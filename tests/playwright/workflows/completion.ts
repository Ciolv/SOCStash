// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { expect, type Locator } from "@playwright/test";

// Measure the line from native textarea metrics, independently of the popup's caret mirror.
// The short examples fit on one line. The wrapped examples end on the last scrolled line.
export async function expectBesideCaret(
  field: Locator,
  list: Locator,
  mode: "single" | "wrapped" | "above" = "single",
) {
  await expect(field).toBeFocused();
  await expect(list).toBeVisible();
  const wrapped = mode !== "single";
  const measureLine = () =>
    field.evaluate((input: HTMLTextAreaElement, wrapped) => {
      const rect = input.getBoundingClientRect();
      const css = getComputedStyle(input);
      const height = parseFloat(css.lineHeight);
      const top = rect.top + input.clientTop;
      const bottom =
        top +
        (wrapped
          ? input.scrollHeight - input.scrollTop - parseFloat(css.paddingBottom)
          : parseFloat(css.paddingTop) + height);
      const canvas = document.createElement("canvas").getContext("2d")!;
      canvas.font = css.fontSize + " " + css.fontFamily;
      return {
        top: bottom - height,
        bottom,
        left:
          rect.left +
          input.clientLeft +
          parseFloat(css.paddingLeft) +
          canvas.measureText(input.value.slice(0, input.selectionStart)).width,
        scroll: input.scrollTop,
        width: document.documentElement.clientWidth,
        height: document.documentElement.clientHeight,
      };
    }, wrapped);
  await expect
    .poll(
      async () => {
        // The editor can move while the sidebar finishes laying out.
        const line = await measureLine();
        if (wrapped && line.scroll <= 0) return false;
        const box = await list.boundingBox();
        if (
          !box ||
          box.x < 0 ||
          box.y < 0 ||
          box.x + box.width > line.width + 1 ||
          box.y + box.height > line.height + 1
        )
          return false;
        const below = box.y - line.bottom;
        const above = line.top - (box.y + box.height);
        if (mode === "above") return above >= -2 && above <= 10;
        if (wrapped) return Math.min(Math.abs(above), Math.abs(below)) <= 10;
        const x = Math.min(line.left, line.width - box.width);
        return Math.abs(x - box.x) <= 12 && below >= -2 && below <= 10;
      },
      {
        message:
          "Suggestion list should hug the caret line and stay within the viewport",
      },
    )
    .toBe(true);
}

export async function controlOffset(field: Locator, control: Locator) {
  const box = await field.boundingBox();
  const next = await control.boundingBox();
  return next!.y - box!.y;
}
