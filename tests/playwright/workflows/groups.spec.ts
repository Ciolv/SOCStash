// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { preferences } from "./preferences";
import { expect, test } from "./coverage-fixture";
import { openSidebar, openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test("preview, select, rename and restore groups without changing the active stash", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 196, height: 640 });
  await page.addInitScript((strings) => {
    const stashes = ["alpha.example", "beta.example"].map((host, i) => ({
      id: "00000000-0000-0000-0000-00000000000" + (i + 1),
      number: i + 1,
      name: host,
      lastActivityAt: new Date(2026, 1, i + 1).toISOString(),
      captureCount: 1,
      pairs: [
        {
          key: "source.ip",
          value: "192.0.2.13",
          seq: 1,
          position: 1,
          captureTimestamp: "2026-01-01T00:00:00Z",
          sourceUrl: "",
          pageTitle: "",
          captureMethod: "selection",
        },
      ],
      creationUrl: "https://" + host + "/",
    }));
    const signal = { addListener() {}, removeListener() {} };
    Reflect.set(globalThis, "browser", {
      i18n: { getMessage: (key: keyof typeof strings) => strings[key].message },
      storage: {
        onChanged: signal,
        local: {
          get: async (key: string) => ({
            [key]: JSON.parse(localStorage.getItem(key) ?? "null"),
          }),
          set: async (values: Record<string, unknown>) => {
            for (const [key, value] of Object.entries(values))
              localStorage.setItem(key, JSON.stringify(value));
          },
        },
      },
      permissions: { onAdded: signal, onRemoved: signal },
      runtime: {
        onMessage: signal,
        async sendMessage(command: { type: string }) {
          if (command.type === "activation-list") return [];
          if (command.type === "stash-read")
            return { state: { activeId: stashes[0].id, stashes } };
          return null;
        },
      },
    });
  }, messages);
  await openStashSidebar(page);
  await preferences(page, "groups");
  await page.getByRole("button", { name: "Add group", exact: true }).click();
  await page.getByText("Suggest groups from saved URLs").click();
  await expect(page.locator(".group-tabs button")).toHaveCount(1);
  for (const box of await page
    .locator(".group-settings input[type=checkbox]")
    .all())
    await box.check();
  await page.getByText("Create selected groups").click();
  await page.locator("#workspace-back").click();
  await page.locator("#stash-switcher").click();
  await expect(page.locator(".stash-display-name")).toHaveText([
    "alpha.example",
  ]);
  await page.locator(".group-tabs button").last().press("Home");
  await expect(page.locator(".stash-display-name")).toHaveText([
    "beta.example",
  ]);
  await page.locator(".group-tabs button").first().press("F2");
  await page.locator("#group-inline").fill("Assigned");
  await page.locator("#group-inline").press("Enter");
  await expect(page.locator(".group-tabs button").first()).toContainText(
    "Assigned",
  );
  const membership = page.locator(".stash-summary .stash-group");
  await expect(membership.locator("summary")).toHaveText("Assigned");
  await membership.locator("summary").press("Enter");
  await expect(membership).toContainText("beta.example");
  await expect(membership).not.toContainText("https://");
  await openSidebar(page, "reload");
  await page.locator("#stash-switcher").click();
  await expect(page.locator(".stash-display-name")).toHaveText([
    "beta.example",
  ]);
  await preferences(page, "groups");
  await page.locator("#group-mode").selectOption("vertical-tabs");
  await page.locator("#workspace-back").click();
  if (
    (await page.locator("#stash-switcher").getAttribute("aria-expanded")) ===
    "false"
  )
    await page.locator("#stash-switcher").click();
  await expect(page.locator(".vertical-tabs")).toBeVisible();
  const group = page.locator(".vertical-tabs");
  await group.locator('[id^="inspect-"]').click();
  const key = group.locator(".stash-key");
  await expect(key).toBeVisible();
  expect(await key.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await preferences(page, "groups");
  await page.locator("#group-mode").selectOption("all");
  await page.locator("#workspace-back").click();
  if (
    (await page.locator("#stash-switcher").getAttribute("aria-expanded")) ===
    "false"
  )
    await page.locator("#stash-switcher").click();
  await expect(page.locator(".stash-display-name")).toHaveText([
    "beta.example",
    "alpha.example",
  ]);
  await expect(membership).toHaveCount(2);
  await expect(membership.last()).toHaveText("alpha.example");
  await expect(
    page.locator(".stash-row:has([aria-current=true]) .stash-display-name"),
  ).toHaveText("alpha.example");
});

test("the sidebar resolves overlapping expanded patterns with Core precedence", async ({
  page,
}) => {
  await openSidebar(page);
  const owners = await page.evaluate(async () => {
    const { matcher } = await import("/js/stashes/groups.js");
    const groups = [
      { id: "host", pattern: "Example.org" },
      { id: "tenant", pattern: "https://X.example.org/*" },
      { id: "query", pattern: "https://x.example.org/a?case=*" },
      { id: "more-stars", pattern: "https://x.example.org/a?case=**" },
      { id: "suffix", pattern: "https://x.example.org/*?case=2" },
    ];
    return [groups, groups.toReversed()].map((entries) => {
      const match = matcher(entries);
      return [
        "https://x.example.org/a?case=2#local",
        "https://x.example.org/a?case=3",
        "https://x.example.org/b?case=2",
        "https://x.example.org/a?other",
        "http://example.org/a",
        "https://fakeexample.org/a",
        null,
        "",
        "invalid",
      ].map((url) => match(url)?.id ?? null);
    });
  });
  const expected = [
    "suffix",
    "query",
    "suffix",
    "tenant",
    "host",
    null,
    null,
    null,
    null,
  ];
  expect(owners).toEqual([expected, expected]);
});
