// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const lines = (render) =>
  Array.from({ length: 14 }, (_, i) => render(i)).join("\n");

test("compare a working tree with its Git base, including unchanged originals", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "socstash-clones-"));
  t.after(() => rmSync(cwd, { force: true, recursive: true }));
  const env = { ...process.env, SOCSTASH_BASE: "HEAD" };
  for (const key of Object.keys(env))
    if (key.startsWith("GIT_")) delete env[key];
  const git = (...args) => execFileSync("git", args, { cwd, env });
  const put = (path, text) => writeFileSync(join(cwd, path), text);
  const check = () =>
    spawnSync(process.execPath, [join(import.meta.dirname, "check.mjs")], {
      cwd,
      env,
      encoding: "utf8",
    });
  git("init", "--quiet");
  mkdirSync(join(cwd, "src/obj"), { recursive: true });
  const cases = {
    cs: lines((i) => `items.Add(Compute(${i}, value));`),
    ts: lines((i) => `const row${i} = createItem(seed, ${i});`),
    css: lines((i) => `.item-${i} { padding: ${i}px; display: block; }`),
    razor: lines((i) => `<button value="${i}">@Model.Label</button>`),
  };
  for (const [ext, text] of Object.entries(cases))
    put(`src/original.${ext}`, text);
  const legacy = lines((i) => `targets.Record(First(a), Second(b), ${i});`);
  put("src/legacy.cs", legacy);
  put("src/other.cs", legacy);
  git("add", "src");
  git(
    "-c",
    "user.name=Test",
    "-c",
    "user.email=test@example.com",
    "commit",
    "-qm",
    "base",
  );
  put("src/obj/generated.ts", cases.ts);
  const existing = check();
  assert.equal(existing.status, 0, existing.stderr + existing.stdout);
  assert.match(existing.stdout, /legacy.cs/);
  put("src/legacy.cs", "// no longer duplicated");
  for (const [ext, text] of Object.entries(cases)) {
    const path = `src/copy.${ext}`;
    put(path, text);
    const copy = check();
    assert.equal(copy.status, 1, copy.stderr + copy.stdout);
    assert.ok(copy.stdout.includes(path.slice(4)), copy.stdout);
    put(path, "");
  }
  env.SOCSTASH_BASE = "missing-ref";
  assert.notEqual(check().status, 0);
});
