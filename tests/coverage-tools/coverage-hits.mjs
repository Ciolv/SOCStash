// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: CC0-1.0

import assert from "node:assert/strict";

// Vite's jsdom URL transform can append a second Vitest span for the same
// statement, ending on the following line. Keep its map and hits untouched.
function compareMappedStatements(unit, browser) {
  const count = Object.keys(browser).length;
  const extra = unit[count];
  if (Object.keys(unit).length !== count + 1 || !extra) return;
  const duplicate = Object.values(browser).some(
    ({ start, end }) =>
      start.line === extra.start.line &&
      start.column === extra.start.column &&
      end.column === null &&
      extra.end.column === null &&
      end.line + 1 === extra.end.line,
  );
  if (duplicate) delete unit[count];
}

export function addHits(target, source, { mapped = false } = {}) {
  for (const key of ["statementMap", "branchMap", "fnMap"]) {
    // Implicit else locations can have undefined fields omitted by JSON.
    const serializable = (value) => JSON.parse(JSON.stringify(value));
    const expected = serializable(target[key]);
    const actual = serializable(source[key]);
    if (mapped && key === "statementMap")
      compareMappedStatements(expected, actual);
    assert.deepEqual(actual, expected, `Incompatible ${key}: ${target.path}`);
  }
  for (const key of ["s", "f"]) {
    for (const [id, hits] of Object.entries(source[key]))
      target[key][id] += hits;
  }
  for (const [id, hits] of Object.entries(source.b)) {
    for (const [index, count] of hits.entries()) target.b[id][index] += count;
  }
}
