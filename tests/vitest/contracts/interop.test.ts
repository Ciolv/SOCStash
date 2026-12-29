// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import ts from "typescript";
import { argumentsOf, host, sources } from "./source";
import { expect, test } from "vitest";

type Contract = { min: number; max: number };
type Methods = Map<string, Contract[]>;
// Resolve re-exports through the same module graph as the extension build.
function adapters() {
  const config = ts.readConfigFile(host + "/tsconfig.json", ts.sys.readFile);
  const { fileNames, options } = ts.parseJsonConfigFileContent(
    config.config,
    ts.sys,
    host,
  );
  const program = ts.createProgram(fileNames, {
    ...options,
    noLib: true,
    types: [],
  });
  const checker = program.getTypeChecker();
  const modules = new Map<string, Methods>();
  const callers: ts.SourceFile[] = [];
  for (const file of program.getSourceFiles()) {
    if (file.isDeclarationFile || !file.fileName.includes("/scripts/"))
      continue;
    callers.push(file);
    const symbol = checker.getSymbolAtLocation(file);
    if (!symbol) continue;
    const methods: Methods = new Map();
    for (const member of checker.getExportsOfModule(symbol)) {
      const signatures = checker
        .getTypeOfSymbolAtLocation(member, file)
        .getCallSignatures();
      const bounds = signatures.flatMap((signature) => {
        const parameters = signature.getDeclaration()?.parameters;
        if (!parameters) return [];
        const min = parameters.reduce(
          (n, p, i) =>
            p.questionToken || p.dotDotDotToken || p.initializer ? n : i + 1,
          0,
        );
        return [
          {
            min,
            max: parameters.some((p) => p.dotDotDotToken)
              ? Infinity
              : parameters.length,
          },
        ];
      });
      if (bounds.length) methods.set(member.name, bounds);
    }
    modules.set(
      file.fileName.replace(/^.*\/scripts\//, "./js/").replace(/\.ts$/, ".js"),
      methods,
    );
  }
  return { modules, callers };
}

function check(
  methods: Methods | undefined,
  name: string,
  count: number,
  site: string,
) {
  if (!methods) throw Error(`${site}: missing module`);
  const bounds = methods.get(name);
  if (!bounds) throw Error(`${site}: missing callable ${name}`);
  if (!bounds.some(({ min, max }) => count >= min && count <= max))
    throw Error(
      `${site}: ${name} called with ${count} argument(s), expected ${JSON.stringify(bounds)}`,
    );
}

test("a rename, deleted module or changed signature breaks the bridge", () => {
  const methods: Methods = new Map([["copy", [{ min: 1, max: 2 }]]]);
  expect(() => check(undefined, "copy", 1, "test")).toThrow("missing module");
  expect(() => check(methods, "renamed", 1, "test")).toThrow(
    "missing callable",
  );
  expect(() => check(methods, "copy", 0, "test")).toThrow("argument");
  expect(() => check(methods, "copy", 3, "test")).toThrow("argument");
  check(methods, "copy", 1, "test");
  check(methods, "copy", 2, "test");
});

// C# partials and child panels share the module imported by the named owner.
function owners(file: string, receiver: string) {
  const panel = file.split("/").pop()!.split(".")[0]!;
  if (receiver === "_editor") return ["TemplateEditor"];
  if (panel === "TemplateSelection") return ["WorkflowPanel", "TemplatePanel"];
  if (["OutcomePanel", "BookmarkPanel"].includes(panel))
    return ["WorkflowPanel"];
  if (
    [
      "NotebookPanel",
      "CaptureDashboard",
      "InvestigationPanel",
      "StatisticsTransfer",
    ].includes(panel)
  )
    return ["StashPanel"];
  return [panel];
}

function bindings() {
  const paths = new Map<string, string>();
  const imports =
    /(\w+)\s*\??\??=\s*await Js\.InvokeAsync<IJSObjectReference>\("import",\s*"([^"]+)"/g;
  for (const [file, text] of Object.entries(sources)) {
    for (const [, receiver, path] of text.matchAll(imports))
      paths.set(owners(file, receiver!)[0]!, path!);
  }
  return paths;
}

// Only these forwarding sites resolve method names from their callers above.
function forwards(file: string, id: string) {
  const panel = file.split("/").pop()!;
  switch (id) {
    case "method":
      return [
        "StatisticsTransfer.razor",
        "StashPanel.Groups.cs",
        "PreferenceTransfer.razor",
      ].includes(panel);
    case "action":
      return [
        "StashPanel.razor",
        "InvestigationPanel.razor",
        "StashPanel.Url.cs",
        "StashPanel.Removal.cs",
      ].includes(panel);
    case "operation":
      return panel === "Home.razor";
    default:
      return false;
  }
}

function checkImports(modules: Map<string, Methods>) {
  const paths = bindings();
  expect(paths.size).toBeGreaterThan(0);
  for (const [owner, path] of paths)
    expect(modules.has(path), owner + ": " + path).toBe(true);
  for (const [file, text] of Object.entries(sources)) {
    const wrappers =
      "Call|GroupCallAsync|SendAsync|SaveInvestigationAsync|ChangeAsync|ChangeUrlAsync|RemoveAsync";
    const calls = new RegExp(
      String.raw`(?:(\w+)!?\.(?:InvokeVoidAsync|InvokeAsync<[^()]+?>)|\b(${wrappers})(?:<[^()]+?>)?)\s*\(`,
      "g",
    );
    for (const match of text.matchAll(calls)) {
      const [, receiver, wrapper] = match;
      const args = argumentsOf(text, match.index + match[0].length);
      // Resolve dynamic wrappers at the caller, before params arrays expand.
      const id = args[wrapper === "ChangeUrlAsync" ? 1 : 0] ?? "";
      if (wrapper && id.startsWith("string ")) continue;
      if (wrapper === "ChangeAsync" && !file.endsWith("/Home.razor")) continue;
      if (receiver && forwards(file, id)) continue;
      if (id === '"import"') {
        const path = args[1]?.match(/^"(.+)"$/)?.[1];
        if (!path || !modules.has(path))
          throw Error(`${file}: unknown import ${args[1]}`);
        continue;
      }
      // A returned JS object, not a module export.
      if (
        receiver === "_observer" &&
        id === '"dispose"' &&
        file.endsWith("/ResumeSettings.razor")
      )
        continue;
      const names = [...id.matchAll(/"(\w+)"/g)].map((m) => m[1]!);
      if (!names.length) throw Error(`${file}: unmodeled interop name ${id}`);
      for (const owner of owners(file, receiver ?? "")) {
        const path = paths.get(owner);
        for (const name of names) {
          const count =
            args.length - 1 + (wrapper === "ChangeUrlAsync" ? 1 : 0);
          check(modules.get(path ?? ""), name, count, `${file} via ${path}`);
        }
      }
    }
  }
}

function callbacks() {
  const instance: Methods = new Map();
  const shared: Methods = new Map();
  const exposed =
    /\[JSInvokable(?:\("([^"]+)"\))?[^\]]*\]\s*public\s+(static\s+)?[^()]+?\s+(\w+)\(/g;
  for (const source of Object.values(sources)) {
    for (const m of source.matchAll(exposed)) {
      const count = argumentsOf(source, m.index + m[0].length).length;
      const target = m[2] ? shared : instance;
      target.set((m[1] ?? m[3])!, [{ min: count, max: count }]);
    }
  }
  return { instance, shared };
}

function checkCallbacks(files: ts.SourceFile[]) {
  const { instance, shared } = callbacks();
  expect(instance.size).toBeGreaterThan(0);
  for (const file of files) {
    function visit(node: ts.Node) {
      if (ts.isCallExpression(node)) {
        const call = node.expression;
        const blur = ts.isIdentifier(call) && call.text === "resolveBlur";
        if (
          blur ||
          (ts.isPropertyAccessExpression(call) &&
            ["invokeMethod", "invokeMethodAsync"].includes(call.name.text))
        ) {
          const dotNet = call.getText(file).startsWith("DotNet.");
          const index = blur || dotNet ? 1 : 0;
          if (dotNet) {
            const assembly = node.arguments[0]?.getText(file);
            if (
              assembly !== '"SOCStash.Browser.Firefox"' &&
              !(
                assembly === "assembly" &&
                /const assembly\s*=\s*"SOCStash\.Browser\.Firefox"/.test(
                  file.text,
                )
              )
            )
              throw Error(
                `${file.fileName}: unknown callback assembly ${assembly}`,
              );
          }
          const name = node.arguments[index];
          if (name && ts.isStringLiteral(name))
            check(
              dotNet ? shared : instance,
              name.text,
              node.arguments.length - index - 1,
              file.fileName,
            );
          else if (
            name?.getText(file) !== "method" ||
            !file.fileName.endsWith("/stashes/sidebar.ts")
          )
            throw Error(
              `${file.fileName}: unmodeled callback ${node.getText(file)}`,
            );
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(file);
  }
}

test("Firefox interop resolves modules, exports and JSInvokable callbacks", () => {
  const { modules, callers } = adapters();
  checkImports(modules);
  checkCallbacks(callers);
});

test("callback names and arity are checked at TypeScript call sites", () => {
  function run(source: string) {
    checkCallbacks([
      ts.createSourceFile("fixture.ts", source, ts.ScriptTarget.Latest),
    ]);
  }
  expect(() => run('listener.invokeMethodAsync("Missing")')).toThrow(
    "missing callable",
  );
  expect(() => run('listener.invokeMethodAsync("RefreshStashes",1)')).toThrow(
    "argument",
  );
  expect(() =>
    run('DotNet.invokeMethod("Unknown","OrderPatterns",[])'),
  ).toThrow("assembly");
});
