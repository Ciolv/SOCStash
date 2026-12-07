// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { describe, expect, it } from "vitest";
import {
  covers,
  matchesDocument,
  parsePattern,
  patternForUrl,
  planActivation,
} from "../../src/SOCStash.Firefox/scripts/activation/plan";

describe("Firefox activation planning", () => {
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
  ])("keeps valid but unverified scope %s inactive", (pattern) => {
    expect(parsePattern(pattern)?.pattern).toBe(pattern);
    expect(planActivation({ pattern }, true)).toBe("unsupported");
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
