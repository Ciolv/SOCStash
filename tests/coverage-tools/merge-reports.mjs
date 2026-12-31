// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: CC0-1.0

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFile, glob, readFile } from "node:fs/promises";
import { createCoverageMap } from "@vitest/istanbul-lib-coverage";
import { createAsync, createContext } from "@vitest/istanbul-lib-report";
import { createSourceMapStore } from "@vitest/istanbul-lib-source-maps";
import { scriptPattern } from "./coverage-transpile.mjs";

const reportDir = "coverage";
const results = ".playwright/results/coverage-workflows";
const readCoverage = async (path) => JSON.parse(await readFile(path, "utf8"));
const vitest = createCoverageMap(
  await readCoverage(`${reportDir}/coverage-final.json`),
);
function addHits(target, source) {
  for (const key of ["statementMap", "branchMap", "fnMap"]) {
    // Implicit else locations can have undefined fields omitted by JSON.
    const serializable = (value) => JSON.parse(JSON.stringify(value));
    assert.deepEqual(
      serializable(source[key]),
      serializable(target[key]),
      `Incompatible ${key}: ${target.path}`,
    );
  }
  for (const key of ["s", "f"]) {
    for (const [id, hits] of Object.entries(source[key]))
      target[key][id] += hits;
  }
  for (const [id, hits] of Object.entries(source.b)) {
    for (const [index, count] of hits.entries()) target.b[id][index] += count;
  }
}

const browserFiles = new Map();
for await (const path of glob(`${results}/**/browser-coverage.json`)) {
  for (const [file, coverage] of Object.entries(await readCoverage(path))) {
    const prior = browserFiles.get(file);
    if (prior) addHits(prior, coverage);
    else browserFiles.set(file, coverage);
  }
}
const browser = createCoverageMap(Object.fromEntries(browserFiles));
assert(browser.files().length > 0, "Firefox coverage is missing");
const mappedBrowser = await createSourceMapStore().transformCoverage(browser);
assert(
  mappedBrowser.files().length > 0,
  "Firefox coverage did not map to TypeScript",
);

const unitFiles = new Map();
for (const path of vitest.files()) {
  const normalized = path.replaceAll("\\", "/");
  assert(scriptPattern.test(normalized), `Unexpected coverage source: ${path}`);
  unitFiles.set(normalized, vitest.fileCoverageFor(path));
}
for (const path of mappedBrowser.files()) {
  const unit = unitFiles.get(path.replaceAll("\\", "/"));
  assert(unit, `Firefox source has no matching Vitest coverage map: ${path}`);
  addHits(unit, mappedBrowser.fileCoverageFor(path));
}

const context = createContext({ dir: reportDir, coverageMap: vitest });
for (const format of ["lcovonly", "text-summary"]) {
  const report = await createAsync(format, { projectRoot: process.cwd() });
  report.execute(context);
}

// Node collects the CLI subprocesses too. These sources are disjoint from the TypeScript report.
const quality = execFileSync(
  process.execPath,
  [
    "--experimental-test-coverage",
    "--test-reporter=lcov",
    "--test-coverage-include=scripts/*.mjs",
    "--test",
    "tests/quality/quality-git.test.mjs",
  ],
  { encoding: "utf8" },
).replaceAll("\\", "/");
for (const name of ["quality-git", "quality-base", "check-quality"]) {
  const file = `scripts/${name}.mjs`;
  assert(quality.includes(`SF:${file}`), `Missing Node coverage for ${file}`);
}
await appendFile(`${reportDir}/lcov.info`, quality);
