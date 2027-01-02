// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import type { Page } from "@playwright/test";
import { expect, test } from "./coverage-fixture";

async function openPopup(
  page: Page,
  url: string,
  theme = "system",
  firefoxTheme = "auto",
  entries: { pattern: string; status: string }[] = [],
) {
  await page.setViewportSize({ width: 280, height: 480 });
  await page.addInitScript(
    ({ url, theme, firefoxTheme, entries }) => {
      localStorage.setItem("socstash.appearance", theme);
      Object.assign(window, {
        close: () => {
          document.body.dataset.closed = "true";
        },
        browser: {
          browserSettings: {
            overrideContentColorScheme: {
              get: async () => ({ value: firefoxTheme }),
              onChange: { addListener() {} },
            },
          },
          tabs: { query: async () => [{ id: 8, url }] },
          i18n: {
            getMessage: (key: string) => (key === "@@ui_locale" ? "en" : ""),
          },
          permissions: {
            request: async ({ origins }: { origins: string[] }) => {
              document.body.dataset.grant = origins.join();
              return true;
            },
          },
          runtime: {
            sendMessage: async (message: {
              type: string;
              pattern?: string;
            }) => {
              if (message.type === "stash-sweep") {
                document.body.dataset.sweep = JSON.stringify(message);
                return;
              }
              if (message.type === "toolbar-inspect") return entries;
              document.body.dataset.intent = JSON.stringify(message);
              return undefined;
            },
          },
          sidebarAction: {
            open: async () => {
              document.body.dataset.opened = "true";
            },
          },
        },
      });
    },
    { url, theme, firefoxTheme, entries },
  );
  await page.goto("/popup.html");
}

test("toolbar wraps the activation scope and supports both actions from the keyboard", async ({
  page,
}) => {
  const origin = "https://" + "a".repeat(60) + ".example.org";
  await page.emulateMedia({ colorScheme: "light" });
  await openPopup(page, origin + "/secret?private=1", "dark", "light");
  const logo = page.locator("h1 img");
  await expect(logo).toHaveAttribute("src", "icons/socstash.svg");
  await logo.evaluate((image: HTMLImageElement) => image.decode());
  await expect(page.locator("#site")).toHaveText(origin + "/*");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(280);
  const enable = page.getByRole("button", { name: "Enable on this site" });
  await page.keyboard.press("Tab");
  await expect(enable).toBeFocused();
  await expect(enable).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveAttribute(
    "data-grant",
    origin + "/*",
  );
  await expect(page.locator("body")).toHaveAttribute("data-closed", "true");
  await expect(page.locator("body")).toHaveAttribute(
    "data-intent",
    JSON.stringify({
      type: "toolbar-enable",
      pattern: origin + "/*",
      tabId: 8,
    }),
  );
  await expect(page.getByRole("status")).toBeEmpty();
});

test("reopening a matching managed route shows site state and only offers the sidebar", async ({
  page,
}) => {
  await openPopup(
    page,
    "https://app.fixture.test/allowed?secret=1",
    "system",
    "auto",
    [{ pattern: "https://*.fixture.test/allowed?*", status: "active" }],
  );
  await expect(page.locator("#site")).toHaveText("https://app.fixture.test/*");
  await expect(page.locator("#state")).toHaveText("Active");
  await expect(page.locator("#enable")).toBeHidden();
  await expect(page.getByRole("status")).toBeEmpty();
  await page.getByRole("button", { name: "Open sidebar" }).press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-opened", "true");
});

test("a narrower route or revoked grant does not mark this site active", async ({
  page,
}) => {
  await openPopup(page, "https://fixture.test:8443/other", "system", "auto", [
    { pattern: "https://fixture.test:8443/allowed", status: "active" },
    { pattern: "https://fixture.test:8443/*", status: "revoked" },
  ]);
  await expect(page.locator("#state")).toBeEmpty();
  await page.locator("#enable").click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-grant",
    "https://fixture.test/*",
  );
  await expect(page.locator("body")).toHaveAttribute(
    "data-intent",
    JSON.stringify({
      type: "toolbar-enable",
      pattern: "https://fixture.test:8443/*",
      tabId: 8,
    }),
  );
});

test("an unavailable site leaves a labelled sidebar action and respects system theme changes", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openPopup(page, "about:blank");
  await expect(page.locator("body")).toHaveAttribute(
    "data-sweep",
    JSON.stringify({ type: "stash-sweep" }),
  );
  await expect(page.getByRole("status")).toHaveText(
    "The current site is unavailable.",
  );
  await expect(page.locator("#enable")).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Open sidebar" }),
  ).toBeVisible();
  const root = page.locator("html");
  const light = await root.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).not.toHaveCSS("background-color", light);
});

test("popup failures follow their action and stay distinct from success", async ({
  page,
}) => {
  await openPopup(page, "https://fixture.test/");
  await page.evaluate(() => {
    const api = Reflect.get(globalThis, "browser");
    api.sidebarAction.open = async () => {
      throw new Error("blocked");
    };
    api.permissions.request = () => {
      throw new Error("denied");
    };
  });
  const settings = page.locator("#settings");
  await settings.click();
  const failure = page.locator("#settings + #outcome");
  await expect(failure).toHaveText("Could not open the sidebar.");
  await expect(failure).toHaveAttribute("data-outcome", "error");
  await page.locator("#enable").click();
  await expect(page.locator("#enable + #outcome")).toHaveText(
    "Site activation failed.",
  );
  await expect(failure).toHaveCount(0);
});

test("the System popup uses Firefox website appearance before device colors", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openPopup(page, "about:blank", "system", "dark");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await expect(page.locator("main")).toHaveCSS(
    "background-color",
    "rgb(16, 26, 23)",
  );
});
