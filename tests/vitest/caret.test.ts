// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

// @vitest-environment jsdom
import { expect, it } from "vitest";
import { placement } from "../../src/SOCStash.Browser.Firefox/scripts/caret.js";

it("keeps a short list below the line even when more room is above", () => {
  expect(placement(30, 180, 200, 320, 300, 128, 40)).toMatchObject({
    left: 30,
    top: 202,
  });
});

it("flips above the caret near the bottom and clamps the far edge", () => {
  expect(placement(191, 170, 190, 196, 200, 134, 60)).toMatchObject({
    left: 58,
    top: 108,
  });
});

it("constrains long lists on the larger side of a short viewport", () => {
  expect(placement(0, 40, 60, 196, 132, 188, 192)).toEqual({
    left: 4,
    top: 62,
    height: 66,
  });
  expect(placement(0, 72, 92, 196, 132, 188, 192)).toEqual({
    left: 4,
    top: 4,
    height: 66,
  });
});
