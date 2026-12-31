// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import childProcess from "node:child_process";
import { syncBuiltinESMExports } from "node:module";

// Only preloaded in the CLI subprocess. Keep Git reads real and record npm and .NET calls.
childProcess.spawnSync = (command, args) => {
  console.log(JSON.stringify([command, ...args]));
  return { status: 0 };
};
syncBuiltinESMExports();
