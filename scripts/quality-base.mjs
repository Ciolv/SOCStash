// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { git } from "./quality-git.mjs";

export const base = process.env.SOCSTASH_BASE || "origin/main";
export const commit = git("merge-base", "HEAD", "--", base).trim();
