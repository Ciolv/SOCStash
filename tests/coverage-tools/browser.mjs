// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: CC0-1.0

import { copyFile, glob, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { createInstrumenter } from "@vitest/istanbul-lib-instrument";
import {
  instrumentedRoot,
  scriptRoot,
  transpileForCoverage,
} from "./coverage-transpile.mjs";

const instrumenter = createInstrumenter({
  autoWrap: false,
  coverageGlobalScope: "globalThis",
  coverageGlobalScopeFunc: false,
  ignoreLines: true,
});

await rm(instrumentedRoot, { recursive: true, force: true });
for await (const source of glob(`${scriptRoot}/**/*.ts`)) {
  const file = resolve(source).replaceAll("\\", "/");
  const { code, map } = transpileForCoverage(
    await readFile(source, "utf8"),
    file,
  );
  const output = join(
    instrumentedRoot,
    relative(scriptRoot, source).replace(/\.ts$/u, ".js"),
  );
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, instrumenter.instrumentSync(code, file, map));
}
const validator = "activation/validate-allowlist.js";
await copyFile(join(scriptRoot, validator), join(instrumentedRoot, validator));
