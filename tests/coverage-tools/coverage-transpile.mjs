// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: CC0-1.0

import ts from "typescript";

export const scriptRoot = "src/SOCStash.Browser.Firefox/scripts";
export const scriptPattern = /\/src\/SOCStash\.Browser\.Firefox\/scripts\/.*\.ts$/u;
export const instrumentedRoot = ".playwright/coverage-scripts";

export function transpileForCoverage(source, fileName) {
  const { outputText, sourceMapText } = ts.transpileModule(source, {
    fileName,
    compilerOptions: {
      target: ts.ScriptTarget.ES2024,
      module: ts.ModuleKind.ES2022,
      strict: true,
      sourceMap: true,
      inlineSources: true,
    },
  });
  return {
    code: outputText.replace(/\n\/\/# sourceMappingURL=.*$/u, ""),
    map: JSON.parse(sourceMapText),
  };
}
