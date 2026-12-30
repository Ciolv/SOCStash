// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { base, commit } from "../../scripts/quality-base.mjs";
import { runJscpd } from "jscpd";

console.log(`Checking src against ${base} (${commit})`);
const result = runJscpd(
  [
    "src",
    "--format",
    "csharp,typescript,css,razor",
    "--ignore",
    "**/bin/**,**/obj/**,**/node_modules/**,**/generated/**,**/*.g.cs,**/*.generated.cs",
    "--min-tokens",
    "50",
    "--min-lines",
    "8",
    "--skip-comments",
    "--fail-on-empty",
    "--baseline-from-ref",
    commit,
    "--fail-on-new-clones=0",
  ],
  { stdio: "inherit" },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
