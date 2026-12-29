// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { execFileSync } from "node:child_process";

export const base = process.env.SOCSTASH_BASE || "origin/main";
export const commit = execFileSync("git", ["merge-base", "HEAD", "--", base], {
  encoding: "utf8",
}).trim();
