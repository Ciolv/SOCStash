// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import ts from "typescript";
import { expect, test } from "vitest";
import { argumentsOf, host, sources } from "./source";

const messages: Record<string, { message: string }> = JSON.parse(
  ts.sys.readFile(host + "/wwwroot/_locales/en/messages.json")!,
);
const scripts = import.meta.glob<string>(
  "/src/SOCStash.Browser.Firefox/scripts/**/*.ts",
  {
    eager: true,
    import: "default",
    query: "?raw",
  },
);

function verify(key: string, supplied: number | undefined, site: string) {
  const entry = messages[key];
  if (!entry) throw Error(`${site}: unknown message ${key}`);
  if (supplied === undefined) return;
  const slots = [...entry.message.matchAll(/(?<!\{)\{(\d+)\}/g)].map((m) =>
    Number(m[1]),
  );
  const required = Math.max(-1, ...slots) + 1;
  if (required !== supplied)
    throw Error(
      `${site}: ${key} requires ${required} argument(s), supplied ${supplied}`,
    );
}

test("message references and argument counts fail independently", () => {
  expect(() => verify("missing-key", undefined, "fixture")).toThrow(
    "unknown message",
  );
  expect(() => verify("stashLabel", 0, "fixture")).toThrow("requires 1");
  verify("stashLabel", 1, "fixture");
});

test("literal C# formatter calls supply the required arguments", () => {
  const common = import.meta.glob<string>(
    "/src/SOCStash.Browser.Common/*.razor",
    {
      eager: true,
      import: "default",
      query: "?raw",
    },
  );
  const calls = /\b(?:Format|T|F)\(\s*(?="\w+")/g;
  const composite =
    /string\.Format\(\s*(?:[\w.]+CurrentCulture,\s*)?(?:Label|L|T|Labels)[([]"(\w+)"[)\]]/g;
  for (const [file, text] of Object.entries({ ...common, ...sources })) {
    for (const match of text.matchAll(calls)) {
      if (file.endsWith("/TemplateLibrary.razor")) continue; // Its T accessor returns raw format strings.
      const args = argumentsOf(text, match.index + match[0].length);
      const key = args[0]?.match(/^"(\w+)"$/)?.[1];
      if (key) verify(key, args.length - 1, file);
    }
    for (const match of text.matchAll(composite)) {
      const args = argumentsOf(text, match.index + match[0].length);
      verify(match[1]!, args.length, file);
    }
  }
});

test("extension scripts reference known messages and popup labels are loaded", () => {
  for (const [file, text] of Object.entries(scripts)) {
    const script = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
    const popup = file.endsWith("/activation/popup.ts");
    const keys = new Set<string>();
    function visit(node: ts.Node) {
      if (ts.isCallExpression(node)) {
        const call = node.expression.getText(script);
        const first = node.arguments[0];
        if (
          first &&
          (call.endsWith(".getMessage") ||
            (call === "label" &&
              file.endsWith("/activation/instrumentation.ts")))
        ) {
          const values = ts.isConditionalExpression(first)
            ? [first.whenTrue, first.whenFalse]
            : [first];
          for (const value of values) {
            if (ts.isStringLiteral(value) && !value.text.startsWith("@@"))
              verify(value.text, undefined, file);
          }
        }
        if (
          call === "translate" &&
          first &&
          ts.isArrayLiteralExpression(first)
        ) {
          for (const key of first.elements)
            if (ts.isStringLiteral(key)) {
              verify(key.text, undefined, file);
              keys.add(key.text);
            }
        }
      }
      if (
        popup &&
        ts.isPropertyAccessExpression(node) &&
        node.expression.getText(script) === "labels"
      )
        expect(keys.has(node.name.text), node.getText(script)).toBe(true);
      ts.forEachChild(node, visit);
    }
    visit(script);
  }
});

test("report keys without a matching source token for review", () => {
  const controls = import.meta.glob<string>(
    "/src/SOCStash.Browser.Common/*.{cs,razor}",
    {
      eager: true,
      import: "default",
      query: "?raw",
    },
  );
  const tokens = new Set(
    Object.values({ ...sources, ...controls, ...scripts })
      .join("\n")
      .match(/\w+/g),
  );
  const manifest = ts.sys.readFile(host + "/wwwroot/manifest.json")!;
  const candidates = Object.keys(messages).filter(
    (key) => !tokens.has(key) && !manifest.includes(`__MSG_${key}__`),
  );
  if (candidates.length)
    console.warn(
      "Check dynamic use before removing messages:",
      candidates.join(", "),
    );
});
