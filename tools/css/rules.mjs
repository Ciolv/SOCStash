// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { parse } from "parse5";
import parseValue from "postcss-value-parser";

export const config = {
  reportDescriptionlessDisables: true,
  reportNeedlessDisables: true,
  rules: {
    "property-no-unknown": true,
    "declaration-property-value-no-unknown": true,
    "declaration-block-no-duplicate-properties": true,
    "declaration-block-no-duplicate-custom-properties": true,
    "no-duplicate-selectors": true,
    "custom-property-no-missing-var-function": true,
    "color-no-hex": true,
    "color-named": "never",
    "function-disallowed-list": [
      "/^(rgba?|hsla?|hwb|(?:ok)?l(?:ab|ch)|color|device-cmyk)$/i",
    ],
    "declaration-no-important": true,
  },
};

export function stylesheets(html) {
  const links = [];
  function visit(node) {
    if (node.tagName === "link") {
      const { rel, href } = Object.fromEntries(
        node.attrs.map(({ name, value }) => [name, value]),
      );
      if (rel?.toLowerCase().split(/\s+/).includes("stylesheet"))
        links.push(href);
    }
    node.childNodes?.forEach(visit);
  }
  visit(parse(html));
  return links;
}

export function tokenErrors(roots) {
  const defined = new Set();
  const required = [];
  for (const root of roots) {
    root.walkDecls((decl) => {
      if (decl.prop.startsWith("--")) defined.add(decl.prop);
      if (!decl.value.includes("var(")) return;
      parseValue(decl.value).walk((node) => {
        if (node.type !== "function") return;
        if (node.value === "url") return false;
        if (node.value !== "var") return;
        const token = node.nodes.find((part) => part.type === "word")?.value;
        const fallback = node.nodes.some(
          (part) => part.type === "div" && part.value === ",",
        );
        if (!fallback) required.push({ token, decl });
      });
    });
  }
  return required.filter(({ token }) => !defined.has(token));
}
