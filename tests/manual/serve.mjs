// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { demoPage } from "./investigation.mjs";

const assets = new Map([
  ["/demo.css", "text/css"],
  ["/css/sidebar.css", "text/css"],
  ["/icons/socstash.svg", "image/svg+xml"],
]);
const host = "127.0.0.1";
const port = 8080;

createServer((request, response) => {
  const url = URL.parse(`http://${host}:${port}${request.url}`);
  if (!url) {
    response.writeHead(400);
    response.end();
    return;
  }
  const type = assets.get(url.pathname);
  const root = url.pathname === "/demo.css" ? "." : "../../src/SOCStash.Browser.Firefox/wwwroot";
  const body = type ? readFileSync(new URL(root + url.pathname, import.meta.url)) : demoPage(url);
  response.writeHead(body ? 200 : 404, {
    "Content-Type": type ?? "text/html; charset=utf-8",
    "Content-Security-Policy": "default-src 'none'; style-src 'self'; img-src 'self'; frame-ancestors 'none'",
    "Cache-Control": "no-store",
  });
  response.end(body ?? "Unknown demo route");
}).listen(port, host, () => console.log(`Open http://${host}:${port}/capture-demo.html`));
