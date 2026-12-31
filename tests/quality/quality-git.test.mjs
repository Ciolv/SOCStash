// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { git } from "../../scripts/quality-git.mjs";

const check = (env) =>
  spawnSync(process.execPath, ["scripts/quality-base.mjs"], {
    env: { ...process.env, SOCSTASH_BASE: "HEAD", ...env },
    encoding: "utf8",
  });

test("resolve the merge base without searching PATH for Git", (t) => {
  const shadow = mkdtempSync(join(tmpdir(), "socstash-path-"));
  t.after(() => rmSync(shadow, { recursive: true, force: true }));
  const name = process.platform === "win32" ? "git.exe" : "git";
  writeFileSync(join(shadow, name), "#!/bin/sh\nexit 49\n", { mode: 0o755 });
  const result = check({ PATH: shadow });
  assert.equal(result.status, 0, result.stderr);
});

test("reject a tracked suite missing from the working tree without PATH", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "socstash-empty-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const result = spawnSync(
    process.execPath,
    [join(import.meta.dirname, "../../scripts/check-quality.mjs"), "css"],
    {
      cwd,
      env: {
        ...process.env,
        SOCSTASH_BASE: "HEAD",
        GIT_DIR: git("rev-parse", "--absolute-git-dir").trim(),
        GIT_WORK_TREE: cwd,
        PATH: cwd,
      },
      encoding: "utf8",
    },
  );
  assert.notEqual(result.status, 0);
  assert.match(
    result.stderr,
    /Required suite missing: tools\/css\/package\.json/,
  );
});

test("do not fall back to PATH for an invalid explicit Git location", () => {
  for (const path of [
    "git",
    "./git",
    join(import.meta.dirname, "missing-git"),
  ]) {
    const result = check({ SOCSTASH_GIT: path });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /SOCSTASH_GIT/);
  }
});

const npm = [process.execPath, "npm-cli.js"];
const docs = ["dotnet", "run", "--file", "scripts/CheckDocumentation.cs"];
const commands = {
  setup: [
    [...npm, "ci", "--ignore-scripts", "--prefix", "tools/duplication"],
    [...npm, "ci", "--ignore-scripts", "--prefix", "tools/css"],
  ],
  css: [[...npm, "--prefix", "tools/css", "run", "check"]],
  unit: [[...npm, "run", "test:unit"]],
  contracts: [
    [...npm, "run", "test:unit", "--", "tests/vitest/contracts"],
    ["dotnet", "test", "--project", "tests/SOCStash.Sidebar.Tests"],
  ],
  docs: [[...docs, "--", "--self-test"], docs],
};

for (const [suite, expected] of Object.entries(commands)) {
  test(`quality runner selects the expected commands for ${suite}`, () => {
    const result = spawnSync(
      process.execPath,
      [
        "--import",
        "./tests/quality/record-commands.mjs",
        "scripts/check-quality.mjs",
        suite,
      ],
      {
        env: {
          ...process.env,
          SOCSTASH_BASE: "HEAD",
          npm_execpath: "npm-cli.js",
        },
        encoding: "utf8",
      },
    );
    assert.equal(result.status, 0, result.stderr);
    const calls = result.stdout
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    assert.deepEqual(calls, expected);
  });
}
