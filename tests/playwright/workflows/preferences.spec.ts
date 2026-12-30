// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "@playwright/test";
import { sidebarFixture } from "./sidebar-fixture";
import { openSidebar } from "./stash-sidebar";

test("the application menu renders an icon from the bundled Lucide sprite", async ({
  page,
}) => {
  await openSidebar(page);
  const logo = page.locator(".application-bar img");
  await expect(logo).toHaveAttribute("src", "icons/socstash.svg");
  await logo.evaluate((image: HTMLImageElement) => image.decode());
  const menu = page.locator("#application-menu svg");
  await expect(menu).toHaveAttribute("aria-hidden", "true");
  await expect(menu.locator("use")).toHaveAttribute(
    "href",
    "icons/lucide.svg#menu",
  );
  await expect
    .poll(() => menu.evaluate((svg: SVGSVGElement) => svg.getBBox().width))
    .toBeGreaterThan(0);
});

test("application menu supports keyboard dismissal and management shortcuts", async ({
  page,
}) => {
  await page.setViewportSize({ width: 196, height: 640 });
  const longLabel = "Vorlagen für Sicherheitsuntersuchungen verwalten";
  await page.route("**/_locales/en/messages.json", async (route) => {
    const response = await route.fetch();
    const messages = await response.json();
    messages.manageTemplates.message = longLabel;
    await route.fulfill({ response, json: messages });
  });
  await openSidebar(page);
  const menu = page.locator("#application-menu");
  const sites = page.locator(".managed-sites");
  await expect(sites).toBeHidden();
  await menu.press("Enter");
  const shortcuts = page.getByRole("group", { name: "Application menu" });
  await expect(shortcuts).toBeVisible();
  await expect(
    shortcuts.getByRole("button", { name: longLabel }),
  ).toBeFocused();
  expect(
    await shortcuts.evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await page.keyboard.press("Tab");
  await expect(page.locator("#manage-outcomes")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(page.locator("#manage-templates")).toBeHidden();
  await menu.click();
  await page.locator("#manage-sites").click();
  await expect(sites).toBeVisible();
  await expect(shortcuts).toBeHidden();
  await expect(page.locator("#workspace-back")).toBeFocused();
  await expect(page.locator("#stash-new")).toBeHidden();
  await page.locator("#workspace-back").click();
  await expect(sites).toBeHidden();
  await menu.click();
  await page.locator("#manage-templates").click();
  await expect(page.locator("main")).toHaveAttribute("data-view", "templates");

  // Switching or reselecting a destination still dismisses the menu and focuses Back.
  for (const view of ["templates", "preferences", "preferences", "templates"]) {
    await menu.press("Enter");
    await expect(page.locator("#manage-templates")).toBeFocused();
    if (view === "preferences") await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await expect(shortcuts).toBeHidden();
    await expect(page.locator("main")).toHaveAttribute("data-view", view);
    await expect(page.locator("#workspace-back")).toBeFocused();
  }
});

test("preferences adapt to width, follow the OS and persist an explicit choice", async ({
  page,
}) => {
  await page.setViewportSize({ width: 196, height: 640 });
  await page.emulateMedia({ colorScheme: "light" });
  await openSidebar(page);
  await page.locator("#application-menu").click();
  await page.locator("#preferences-open").click();
  const categories = page.locator(".preference-nav");
  await expect(categories).toBeVisible();
  await expect(
    categories.locator('[data-destination="assistance"]'),
  ).toContainText("Capture assistance");
  const file = page.locator("#preferences-file");
  await expect(file).toBeEnabled();
  await file.focus();
  await expect(file).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator(".transfer .file-actions button")).toBeFocused();
  await page.locator("[data-destination=appearance]").click();
  await expect(categories).toBeHidden();
  const corner = page.getByLabel("Website notification position");
  await expect(corner).toHaveValue("bottom-right");
  await corner.focus();
  await corner.press("Home");
  await expect(corner).toHaveValue("top-left");
  const color = () =>
    page.locator("main").evaluate((el) => getComputedStyle(el).backgroundColor);
  const light = await color();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(color).not.toBe(light);
  await page.locator("[data-appearance=light]").click();
  await expect.poll(color).toBe(light);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await page.setViewportSize({ width: 940, height: 700 });
  await expect(categories).toBeVisible();
  await expect(page.locator("[data-appearance=light]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await openSidebar(page, "reload");
  await expect(page.locator("main")).toHaveAttribute("data-theme", "light");
  await expect.poll(color).toBe(light);
  await page.locator("#application-menu").click();
  await page.locator("#preferences-open").click();
  await expect(corner).toHaveValue("top-left");
});

test("System follows Firefox before the OS and keeps the saved selection", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    const signal = { addListener() {}, removeListener() {} };
    let value = "dark";
    Reflect.set(window, "websiteAppearance", (next: string) => {
      value = next;
    });
    Reflect.set(window, "browser", {
      i18n: { getMessage: () => "" },
      storage: { onChanged: signal },
      runtime: { sendMessage: async () => [] },
      permissions: { onAdded: signal, onRemoved: signal },
      browserSettings: {
        overrideContentColorScheme: {
          get: async () => ({ value }),
          onChange: {
            addListener(listener: (setting: { value: string }) => void) {
              Reflect.set(
                window,
                "firefoxAppearance",
                (update: { value: string }) => {
                  value = update.value;
                  listener(update);
                },
              );
            },
          },
        },
      },
    });
  });
  const firefox = (value: string) =>
    page.evaluate(
      (value) => Reflect.get(window, "firefoxAppearance")({ value }),
      value,
    );
  // Firefox Settings changes the value without firing the extension API event.
  const settings = (value: string) =>
    page.evaluate(
      (value) => Reflect.get(window, "websiteAppearance")(value),
      value,
    );
  await openSidebar(page);
  const root = page.locator("html");
  await expect(root).toHaveCSS("color-scheme", "dark");
  await page.locator("#application-menu").click();
  await page.locator("#preferences-open").click();
  await page.locator("[data-destination=appearance]").click();
  const system = page.locator("[data-appearance=system]");
  await expect(system).toHaveAttribute("aria-pressed", "true");
  await page.locator("[data-appearance=light]").click();
  await expect(root).toHaveCSS("color-scheme", "light");
  await firefox("auto");
  await firefox("dark");
  await expect(root).toHaveCSS("color-scheme", "light");
  await system.click();
  await expect(root).toHaveCSS("color-scheme", "dark");
  await page.emulateMedia({ colorScheme: "dark" });
  await settings("light");
  await expect(root).toHaveCSS("color-scheme", "light");
  await settings("dark");
  await expect(root).toHaveCSS("color-scheme", "dark");
  await settings("auto");
  await expect(root).toHaveCSS("color-scheme", "light dark");
  await expect(system).toHaveAttribute("aria-pressed", "true");
  await expect(root).toHaveCSS("background-color", "rgb(16, 26, 23)");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(root).toHaveCSS("background-color", "rgb(243, 247, 245)");
});

test("preference pages share a stationary header and card origin", async ({
  context,
}) => {
  const fixture = await sidebarFixture(context);
  const page = await fixture.open(919);
  await page.setViewportSize({ width: 1182, height: 919 });
  await page.locator("#application-menu").click();
  await page.locator("#preferences-open").click();
  const back = page.locator("#workspace-back");
  const navigation = page.locator(".preference-nav");
  const title = page.locator("#preference-title");
  const card = page.locator(".preference-card:visible");
  const origin = async () =>
    page
      .locator(
        "#workspace-back, .preference-nav, #preference-title, .preference-card:visible",
      )
      .evaluateAll((elements) =>
        elements.map((element) => {
          const { x, y } = element.getBoundingClientRect();
          return { x, y };
        }),
      );
  await expect(back).toHaveCSS("align-items", "center");
  const initial = await origin();
  for (const entry of await navigation.locator("[data-destination]").all()) {
    await entry.click();
    await expect(entry).toHaveAttribute("aria-current", "page");
    await expect(title).toHaveText(await entry.innerText());
    await expect(card).toHaveCount(1);
    expect(await origin()).toEqual(initial);
    const heading = await title.boundingBox();
    const panel = await card.boundingBox();
    expect(heading!.x).toEqual(panel!.x);
    expect(heading!.y + heading!.height).toBeLessThanOrEqual(panel!.y);
  }
});
