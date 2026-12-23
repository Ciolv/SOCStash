// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expect, test, type Page } from "@playwright/test";

async function openPopup(
  page: Page,
  url: string,
  theme = "system",
  firefoxTheme = "auto",
) {
  await page.setViewportSize({ width: 280, height: 480 });
  await page.addInitScript(
    ({ url, theme, firefoxTheme }) => {
      localStorage.setItem("socstash.appearance", theme);
      Object.assign(window, {
        browser: {
          browserSettings: {
            overrideContentColorScheme: {
              get: async () => ({ value: firefoxTheme }),
              onChange: { addListener() {} },
            },
          },
          tabs: { query: async () => [{ url }] },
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
              return [{ pattern: message.pattern, status: "active" }];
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
    { url, theme, firefoxTheme },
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
  await expect(page.getByRole("status")).toHaveText("Active");
  await expect(page.getByRole("status")).toHaveAttribute(
    "data-outcome",
    "success",
  );
  await page.getByRole("button", { name: "Open sidebar" }).press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-opened", "true");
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
    api.permissions.request = async () => {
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
