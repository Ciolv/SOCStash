// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, firefox, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import manifest from "../../../src/SOCStash.Browser.Firefox/wwwroot/manifest.json" with { type: "json" };

const id = "socstash-dev@ciolv";
const archive = resolve(
  "artifacts/packages/firefox/development",
  `socstash-dev-${manifest.version}.zip`,
);

// Playwright controls the browser lifetime. Firefox implements temporary
// installation and privileged extension-page navigation through WebDriver BiDi.
async function waitFor(socket: WebSocket, event: string) {
  const close = new AbortController();
  const abort = () => close.abort(new Error("Firefox disconnected"));
  socket.addEventListener("close", abort);
  socket.addEventListener("error", abort);
  try {
    return await once(socket, event, {
      signal: AbortSignal.any([close.signal, AbortSignal.timeout(30000)]),
    });
  } finally {
    socket.removeEventListener("close", abort);
    socket.removeEventListener("error", abort);
  }
}

async function connect(profile: string) {
  const file = join(profile, "WebDriverBiDiServer.json");
  await expect
    .poll(async () => readFile(file, "utf8").catch(() => ""))
    .toContain("ws_port");
  const { ws_port: port } = JSON.parse(await readFile(file, "utf8"));
  const socket = new WebSocket(`ws://127.0.0.1:${port}/session`);
  await waitFor(socket, "open");
  return socket;
}

async function checkPackage(socket: WebSocket, origin: string) {
  let sequence = 0;
  // No event subscriptions. Send one command at a time.
  async function command(method: string, params: object) {
    const reply = waitFor(socket, "message");
    socket.send(JSON.stringify({ id: ++sequence, method, params }));
    const [event] = await reply;
    const message = JSON.parse(event.data);
    if (message.type !== "success" || message.id !== sequence)
      throw new Error(`${method}: ${event.data}`);
    return message.result;
  }
  await command("session.new", { capabilities: {} });
  const installed = await command("webExtension.install", {
    extensionData: { type: "path", path: archive },
  });
  expect(installed.extension).toBe(id);

  const {
    contexts: [{ context }],
  } = await command("browsingContext.getTree", {});
  await command("browsingContext.navigate", {
    context,
    url: origin + manifest.sidebar_action.default_panel,
    wait: "complete",
  });
  async function evaluate(expression: string) {
    const result = await command("script.evaluate", {
      target: { context },
      expression,
      awaitPromise: true,
    });
    if (result.type === "exception")
      throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }
  const active = () =>
    evaluate('document.querySelector("#stash-switcher")?.innerText');
  await expect.poll(active, { timeout: 30000 }).toBe("Stash 1");
  await evaluate('document.querySelector("#stash-new").click()');
  await expect.poll(active, { timeout: 15000 }).toBe("Stash 2");
  await command("browsingContext.reload", { context, wait: "complete" });
  await expect.poll(active, { timeout: 30000 }).toBe("Stash 2");
}

test("the packaged sidebar creates a stash and restores it on reload", async ({
  headless,
}) => {
  test.setTimeout(120000);
  const profile = await mkdtemp(join(tmpdir(), "socstash-"));
  const uuid = randomUUID();
  try {
    const browser = await firefox.launchPersistentContext(profile, {
      headless,
      args: ["--remote-debugging-port=0"],
      firefoxUserPrefs: {
        "extensions.webextensions.uuids": JSON.stringify({ [id]: uuid }),
      },
      // Firefox 159 requires opt-in to navigate to moz-extension URLs.
      env: {
        MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: "1",
        HOME: profile,
        USERPROFILE: profile,
        ...Object.fromEntries(
          [
            "PATH",
            "SystemRoot",
            "TEMP",
            "TMP",
            "DISPLAY",
            "XAUTHORITY",
          ].flatMap((key) =>
            process.env[key] ? [[key, process.env[key]]] : [],
          ),
        ),
      },
    });
    try {
      const socket = await connect(profile);
      try {
        await checkPackage(socket, `moz-extension://${uuid}/`);
      } finally {
        socket.close();
      }
    } finally {
      await browser.close();
    }
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
});
