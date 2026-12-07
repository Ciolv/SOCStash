// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

export type Entry = { pattern: string; denied?: boolean };
export type EntryStatus =
  "active" | "unsupported" | "denied" | "revoked" | "failed";

export function parsePattern(value: string) {
  const match = /^(https?):\/\/(\*\.)?(\*|[^/*?#\s]+)(\/[^#\s]*)$/i.exec(
    value.trim(),
  );
  if (!match) return undefined;
  const [, scheme, wildcard = "", host, path] = match;
  const protocol = scheme.toLowerCase();
  if (host === "*") {
    if (wildcard) return undefined;
    return { pattern: `${protocol}://*${path}`, exact: path === "/*" };
  }
  try {
    const url = new URL(`${protocol}://${host}/`);
    if (
      url.username ||
      url.password ||
      host.includes("@") ||
      url.pathname !== "/"
    )
      return undefined;
    const authority = host.toLowerCase();
    const pattern = `${protocol}://${wildcard}${authority}${path}`;
    return {
      pattern,
      exact:
        path === "/*" && authority === url.hostname && !authority.includes(":"),
    };
  } catch {
    return undefined;
  }
}

export function patternForUrl(url: string | undefined) {
  if (!url) return undefined;
  try {
    const site = new URL(url);
    return parsePattern(`${site.protocol}//${site.host}/*`)?.pattern;
  } catch {
    return undefined;
  }
}

function siteOf(pattern: string) {
  const [, scheme, host] = /^(https?):\/\/([^/]+)/.exec(pattern) ?? [];
  return { scheme, host };
}

export function covers(grant: string, entry: string) {
  const scope = siteOf(grant);
  const target = siteOf(entry);
  if (!scope.host || !target.host || scope.scheme !== target.scheme)
    return false;
  if (scope.host === "*" || scope.host === target.host) return true;
  if (!scope.host.startsWith("*.")) return false;
  const suffix = scope.host.slice(2);
  const host = target.host.replace(/^\*\./, "");
  return host === suffix || host.endsWith(`.${suffix}`);
}

export function matchesDocument(pattern: string, url: string) {
  try {
    const { protocol, hostname } = new URL(url);
    return covers(pattern, `${protocol}//${hostname}/*`);
  } catch {
    return false;
  }
}

export function planActivation(entry: Entry, granted: boolean): EntryStatus {
  if (!parsePattern(entry.pattern)?.exact) return "unsupported";
  if (granted) return "active";
  return entry.denied ? "denied" : "revoked";
}

export function registrationId(pattern: string) {
  return `site-${encodeURIComponent(pattern)}`;
}
