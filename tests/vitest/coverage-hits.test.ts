// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "vitest";
import { addHits } from "../coverage-tools/coverage-hits.mjs";

const statement = (line: number, end: number) => ({
  start: { line, column: 19 },
  end: { line: end, column: null },
});

function report() {
  return {
    path: "controls.ts",
    statementMap: { 0: statement(21, 22) },
    s: { 0: 2 },
    branchMap: {},
    fnMap: {},
    b: {},
    f: {},
  };
}

function withExtraStatement(line = 21) {
  return {
    ...report(),
    statementMap: { 0: statement(21, 22), 1: statement(line, 23) },
    s: { 0: 3, 1: 7 },
  };
}

test("a trailing jsdom URL mapping keeps its own Vitest count", () => {
  const unit = withExtraStatement();
  addHits(unit, report(), { mapped: true });
  expect(unit.s).toEqual({ 0: 5, 1: 7 });
  expect(unit.statementMap).toEqual(withExtraStatement().statementMap);
});

test("incompatible statements fail before hits change", () => {
  const unit = withExtraStatement();
  expect(() => addHits(unit, report())).toThrow(/statementMap/);
  const shifted = report();
  shifted.statementMap[0] = statement(21, 23);
  expect(() => addHits(unit, shifted, { mapped: true })).toThrow(
    /statementMap/,
  );
  expect(() =>
    addHits(withExtraStatement(22), report(), { mapped: true }),
  ).toThrow(/statementMap/);
  expect(unit.s).toEqual({ 0: 3, 1: 7 });
});
