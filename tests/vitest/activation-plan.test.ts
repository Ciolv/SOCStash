// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { describe, expect, it } from "vitest";
import {
  covers,
  expand,
  hostScope,
  matchesDocument,
  needsQueryHint,
  parsePattern,
  patternForUrl,
  planActivation,
} from "../../src/SOCStash.Browser.Firefox/scripts/activation/plan";

describe("Firefox activation planning", () => {
  it.each([
    ["https://example.test/record", true],
    ["http://*.example.test/*?id=7", true],
    ["https://example.test/record?filter=*  ", false],
    ["example.test", false],
    ["ftp://example.test/record", false],
    ["https://example.test/record#abc", false],
    ["", false],
  ] as const)("identifies fixed suffixes in %s", (draft, expected) => {
    expect(needsQueryHint(draft)).toBe(expected);
  });

  it("supports exact host and host wildcard scopes", () => {
    expect(planActivation({ pattern: "https://*.example.test/*" }, true)).toBe(
      "active",
    );
    expect(
      matchesDocument(
        "https://*.example.test/*",
        "https://example.test/alerts",
      ),
    ).toBe(true);
    expect(
      matchesDocument(
        "https://*.example.test/*",
        "https://sub.example.test:8443/alerts",
      ),
    ).toBe(true);
    expect(
      matchesDocument(
        "https://*.example.test/*",
        "https://notexample.test/alerts",
      ),
    ).toBe(false);
    expect(
      matchesDocument("https://*.example.test/*", "http://example.test/alerts"),
    ).toBe(false);
  });

  it.each([
    "https://example.test/alerts/*",
    "https://example.test/?case=*",
    "https://example.test:8443/*",
  ])("activates constrained scope %s with host access", (pattern) => {
    expect(parsePattern(pattern)?.pattern).toBe(pattern);
    expect(planActivation({ pattern }, true)).toBe("active");
  });

  it("distinguishes denied and missing grants", () => {
    expect(
      planActivation(
        { pattern: "https://example.test/*", denied: true },
        false,
      ),
    ).toBe("denied");
    expect(planActivation({ pattern: "https://example.test/*" }, false)).toBe(
      "revoked",
    );
  });

  it("only releases a grant if it no longer covers another entry", () => {
    expect(
      covers("https://*.example.test/*", "https://sub.example.test/*"),
    ).toBe(true);
    expect(covers("https://example.test/*", "https://*.example.test/*")).toBe(
      false,
    );
    expect(
      covers("http://*.example.test/*", "https://sub.example.test/*"),
    ).toBe(false);
  });

  it("does not copy credentials, fragments, or paths from the current site", () => {
    expect(
      patternForUrl(
        "https://user:pass@example.test/alerts?token=sample#fragment",
      ),
    ).toBe("https://example.test/*");
    expect(patternForUrl("about:blank")).toBeUndefined();
    expect(parsePattern("https://user@example.test/*")).toBeUndefined();
  });
});

it("expands shorthand with the same canonical spelling as an import", () => {
  expect(expand("Example.TEST")).toEqual([
    "https://*.example.test/*",
    "http://*.example.test/*",
  ]);
  expect(expand("ftp://example.test/")).toEqual([]);
});

it.each([
  ["/a*b?case=Blue*", "/a/b?case=Blue#x", true],
  ["/a*b?case=Blue*", "/ab?case=blue", false],
  ["/a*b?case=Blue*", "/ab?case=Blue", true],
  ["/a*b?case=Blue*", "/abXcase=Blue", false],
  ["/a*a", "/a", false],
  ["/a*b*c*d", "/abcd", true],
  ["/a*b*c*d", "/acbd", false],
  ["/a**b", "/ab", true],
  ["/a?", "/a?#fragment", true],
  ["/a", "/a?b", false],
  ["/a", "/a#b", true],
  ["/a", "/A", false],
])("matches %s against %s", (path, target, result) => {
  expect(
    matchesDocument(
      "HTTPS://*.EXAMPLE.TEST" + path,
      "https://example.test" + target,
    ),
  ).toBe(result);
});

it("limits explicit ports to the same effective port", () => {
  const pattern = "https://example.test:8443/*";
  expect(matchesDocument(pattern, "https://example.test:8443/")).toBe(true);
  expect(matchesDocument(pattern, "https://example.test/")).toBe(false);
  expect(
    matchesDocument("https://example.test:443/*", "https://example.test/"),
  ).toBe(true);
});

it("projects wildcard permissions without losing the explicit port constraint", () => {
  const pattern = "https://*:8443/*";
  expect(expand("HTTPS://*:8443/*")).toEqual([pattern]);
  expect(hostScope(pattern)).toBe("https://*/*");
  expect(matchesDocument(pattern, "https://one.test:8443/path")).toBe(true);
  expect(matchesDocument(pattern, "https://two.test:8443/")).toBe(true);
  expect(matchesDocument(pattern, "https://one.test/")).toBe(false);
  expect(matchesDocument(pattern, "http://one.test:8443/")).toBe(false);
});

it.each([
  ["https://*:443/*", "https://host.test/"],
  ["http://*:80/*", "http://host.test/"],
  ["https://*:65535/*", "https://host.test:65535/"],
])("matches the effective port for %s", (pattern, url) => {
  expect(parsePattern(pattern)).toEqual({ pattern, exact: false });
  expect(matchesDocument(pattern, url)).toBe(true);
  const other = new URL(url);
  other.port = "81";
  expect(matchesDocument(pattern, other.href)).toBe(false);
});

it.each(["*:", "*:abc", "*:-1", "*:65536", "*.*:8443", "*host:8443"])(
  "rejects invalid wildcard authority %s",
  (authority) => {
    expect(expand(`https://${authority}/*`)).toEqual([]);
  },
);
