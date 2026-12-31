// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { isAbsolute } from "node:path";

// npm puts dependency binaries first on PATH. Only use a system installation
// or a location explicitly selected by the developer or runner.
const defaults =
  process.platform === "win32"
    ? ["C:\\Program Files\\Git\\cmd\\git.exe"]
    : ["/usr/bin/git", "/usr/local/bin/git", "/opt/homebrew/bin/git"];

const candidates =
  process.env.SOCSTASH_GIT === undefined
    ? defaults
    : [process.env.SOCSTASH_GIT];
// On Windows a rooted path without a drive still depends on the current drive.
const executable = candidates.find(
  (path) =>
    isAbsolute(path) &&
    (process.platform !== "win32" || /^[A-Za-z]:[\\/]/.test(path)) &&
    statSync(path, { throwIfNoEntry: false })?.isFile(),
);
if (!executable)
  throw new Error(
    "Set SOCSTASH_GIT to the absolute path of a trusted Git executable.",
  );

export function git(...args) {
  return execFileSync(executable, args, { encoding: "utf8" });
}
