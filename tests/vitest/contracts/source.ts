// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

export const host = "src/SOCStash.Browser.Firefox";
export const sources = import.meta.glob<string>(
  ["/src/SOCStash.Browser.Firefox/**/*.{cs,razor}", "!**/{obj,bin}/**"],
  { eager: true, query: "?raw", import: "default" },
);

// Count top-level arguments in ordinary C# calls. Ignore commas inside strings,
// arrays, nested calls and object initializers. This is not a full C# parser.
export function argumentsOf(text: string, start: number) {
  const args: string[] = [];
  let depth = 0;
  let from = start;
  for (const match of text
    .slice(start)
    .matchAll(/"(?:[^"\\]|\\.)*"|[(){}[\],]/g)) {
    const token = match[0];
    if (token.startsWith('"')) continue;
    if (depth === 0 && (token === "," || token === ")")) {
      const argument = text.slice(from, start + match.index).trim();
      if (argument) args.push(argument);
      if (token === ")") return args;
      from = start + match.index + 1;
    } else if (token !== ",") depth += "({[".includes(token) ? 1 : -1;
  }
  throw Error("unterminated interop call");
}
