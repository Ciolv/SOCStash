// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { git } from "./quality-git.mjs";
import { commit } from "./quality-base.mjs";

function run(command, ...args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function npm(...args) {
  run(process.execPath, process.env.npm_execpath, ...args);
}

function available(path) {
  if (existsSync(path)) return true;
  for (const ref of ["HEAD", commit]) {
    const tracked = git("ls-tree", "--name-only", ref, "--", path);
    if (tracked.length)
      throw new Error(`Required suite missing: ${path} (tracked in ${ref}).`);
  }
  console.log(`Skipping optional suite absent in this checkout (${path}).`);
  return false;
}

switch (process.argv[2]) {
  case "setup":
    npm("ci", "--ignore-scripts", "--prefix", "tools/duplication");
    if (available("tools/css/package.json"))
      npm("ci", "--ignore-scripts", "--prefix", "tools/css");
    break;
  case "css":
    if (available("tools/css/package.json"))
      npm("--prefix", "tools/css", "run", "check");
    break;
  case "unit":
    available("tests/vitest/contracts");
    npm("run", "test:unit");
    break;
  case "contracts":
    if (available("tests/vitest/contracts"))
      npm("run", "test:unit", "--", "tests/vitest/contracts");
    run("dotnet", "test", "--project", "tests/SOCStash.Sidebar.Tests");
    break;
  case "docs":
    if (available("scripts/CheckDocumentation.cs")) {
      run(
        "dotnet",
        "run",
        "--file",
        "scripts/CheckDocumentation.cs",
        "--",
        "--self-test",
      );
      run("dotnet", "run", "--file", "scripts/CheckDocumentation.cs");
    } else {
      npm("run", "check:specs");
    }
    break;
  default:
    throw new Error("Run a check script from package.json.");
}
