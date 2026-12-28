// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { describe, expect, it, vi } from "vitest";
import type { FirefoxApi } from "../../src/SOCStash.Browser.Firefox/scripts/activation/firefox.js";
import { createUrlTabReader } from "../../src/SOCStash.Browser.Firefox/scripts/stashes/url-tab.js";
import { sanitizeStashUrl } from "../../src/SOCStash.Browser.Firefox/scripts/stashes/url.js";

describe("stash URL sanitizer", () => {
  it.each([
    [
      "HTTP://user:p%40ss@EXAMPLE.test:80/a%20b?x=2&x=1#@path",
      "HTTP://EXAMPLE.test:80/a%20b?x=2&x=1#@path",
    ],
    ["https://first@second@host.test/a", "https://host.test/a"],
    ["https://@host.test/", "https://host.test/"],
    ["https://\tuser@host.test/", "https://host.test/"],
    [
      " h\nttps:\\\\name:pass@host.test\\path ",
      " h\nttps:\\\\host.test\\path ",
    ],
    ["https://name:p\tass@host.test", "https://host.test"],
  ])("removes only authority userinfo from %s", (raw, url) => {
    expect(sanitizeStashUrl(raw)).toEqual({ url, removedCredentials: true });
  });

  it.each([
    "about:blank",
    "data:text/plain,a",
    "/relative/path",
    "http://",
    "https://bad%40host.test",
  ])("rejects %s", (raw) => expect(sanitizeStashUrl(raw)).toBeNull());

  it("preserves a long value and @ outside the authority", () => {
    const url = `https://host.test/${"a".repeat(12_000)}@path?email=a@b#c@d`;
    expect(sanitizeStashUrl(url)).toEqual({ url, removedCredentials: false });
  });
});

it("observes only the requested window and rechecks the initiating tab and grant", async () => {
  const query = vi.fn(async ({ windowId }: { windowId?: number }) =>
    windowId === 2
      ? [{ id: 8, url: "https://allowed.test/p?q=1#h" }]
      : [{ id: 9, url: "https://other.test/" }],
  );
  const grant = vi.fn(async (url: string) =>
    url.startsWith("https://allowed.test/"),
  );
  const reader = createUrlTabReader(
    { query } as unknown as FirefoxApi["tabs"],
    grant,
  );
  const observed = await reader.observe(2);
  expect(observed).toEqual({
    tabId: 8,
    windowId: 2,
    url: "https://allowed.test/p?q=1#h",
    removedCredentials: false,
  });
  expect(query).toHaveBeenLastCalledWith({ active: true, windowId: 2 });
  expect(await reader.observe(3)).toBeNull();
  grant.mockResolvedValueOnce(false);
  expect(await reader.recheck(observed)).toBeNull();
  query.mockResolvedValueOnce([
    { id: 10, url: "https://allowed.test/p?q=1#h" },
  ]);
  expect(await reader.recheck(observed)).toBeNull();
  query.mockResolvedValueOnce([]);
  expect(await reader.observe(2)).toBeNull();
});

it("discards a tab that changes while its grant is being resolved", async () => {
  const grant = Promise.withResolvers<boolean>();
  const checkGrant = vi.fn(() => grant.promise);
  const old = { id: 8, url: "https://allowed.test/old" };
  const query = vi
    .fn()
    .mockResolvedValueOnce([old])
    .mockResolvedValueOnce([{ ...old, url: "https://allowed.test/new" }]);
  const reader = createUrlTabReader(
    { query } as unknown as FirefoxApi["tabs"],
    checkGrant,
  );
  const observation = reader.observe(2);
  await vi.waitFor(() => expect(checkGrant).toHaveBeenCalledOnce());
  grant.resolve(true);
  expect(await observation).toBeNull();
});

it.each([0, 1])(
  "discards a tab from another window at lookup %i",
  async (index) => {
    const tab = { id: 8, windowId: 2, url: "https://allowed.test/" };
    const query = vi.fn().mockResolvedValue([tab]);
    if (index === 1) query.mockResolvedValueOnce([tab]);
    query.mockResolvedValueOnce([{ ...tab, windowId: 3 }]);
    const reader = createUrlTabReader(
      { query } as unknown as FirefoxApi["tabs"],
      async () => true,
    );
    expect(await reader.observe(2)).toBeNull();
  },
);

it("only supplies a stable title from a rechecked tab, never from a sidebar observation", async () => {
  const tab = {
    id: 8,
    windowId: 2,
    url: "https://allowed.test/app/security/cases/11111111-2222-4333-a444-555555555555",
    title: "Host - Cases - Security - Kibana",
  };
  const query = vi.fn().mockResolvedValue([tab]);
  const reader = createUrlTabReader(
    { query } as unknown as FirefoxApi["tabs"],
    async () => true,
  );
  const observed = await reader.observe(2);
  expect(observed).not.toHaveProperty("tabTitle");
  expect(await reader.recheck(observed)).toMatchObject({ tabTitle: tab.title });
  for (const change of [
    { status: "loading" },
    { title: "Different case" },
    { title: undefined },
  ]) {
    query
      .mockResolvedValueOnce([tab])
      .mockResolvedValueOnce([{ ...tab, ...change }]);
    const current = await reader.recheck(observed);
    expect(current?.url).toBe(tab.url);
    expect(current?.tabTitle).toBeUndefined();
  }
});
