// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

export type Entry = { pattern: string; denied?: boolean };
export type EntryStatus =
  "active" | "unsupported" | "denied" | "revoked" | "failed";

export function parsePattern(value: string) {
  const match =
    /^(https?):\/\/(\*\.)?(\*(?::\d+)?|[^/*?#\s]+)(\/[^#\s]*)$/i.exec(
      value.trim(),
    );
  if (!match) return undefined;
  const [, scheme, wildcard = "", host, path] = match;
  if (!scheme || !host || !path) return undefined;
  const protocol = scheme.toLowerCase();
  if (wildcard && host.startsWith("*")) return undefined;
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

export function needsQueryHint(draft: string) {
  const entry = parsePattern(draft);
  return !!entry && !entry.pattern.endsWith("*");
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
  const [, scheme = "", host = ""] =
    /^(https?):\/\/([^/]+)/.exec(pattern) ?? [];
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

export function expand(value: string) {
  const parsed = parsePattern(value);
  if (parsed) return [parsed.pattern];
  const host = value.trim();
  if (
    !/^[a-z0-9.-]+$/i.test(host) ||
    host
      .split(".")
      .some((part) => !part || part.startsWith("-") || part.endsWith("-"))
  )
    return [];
  const patterns = ["https", "http"].map((scheme) =>
    parsePattern(`${scheme}://*.${host}/*`),
  );
  return patterns.flatMap((item) => (item ? [item.pattern] : []));
}

function matchesPath(pattern: string, value: string) {
  const segments = pattern.split("*");
  if (segments.length === 1) return pattern === value;
  const first = segments[0] ?? "";
  const last = segments.at(-1) ?? "";
  if (!value.startsWith(first) || !value.endsWith(last)) return false;
  let offset = first.length;
  for (const segment of segments.slice(1, -1)) {
    const index = value.indexOf(segment, offset);
    if (index < 0) return false;
    offset = index + segment.length;
  }
  return offset <= value.length - last.length;
}

export function matchesDocument(pattern: string, url: string) {
  const canonical = parsePattern(pattern)?.pattern;
  if (!canonical) return false;
  try {
    const site = new URL(url);
    const { scheme, host } = siteOf(canonical);
    const path = canonical.slice(scheme.length + 3 + host.length);
    const port = /:(\d+)$/.exec(host);
    const effectivePort = site.port || (scheme === "https" ? "443" : "80");
    if (port && Number(port[1]) !== Number(effectivePort)) return false;
    const hostname = port ? host.slice(0, port.index) : host;
    if (
      !covers(
        `${scheme}://${hostname}/*`,
        `${site.protocol}//${site.hostname}/*`,
      )
    )
      return false;
    // URL.search drops an empty query delimiter. Preserve it when comparing literal paths.
    const query = site.href.split("#", 1)[0]?.indexOf("?") ?? -1;
    return matchesPath(
      path,
      site.pathname +
        (query < 0 ? "" : site.href.slice(query).split("#", 1)[0]),
    );
  } catch {
    return false;
  }
}

// Only this projection may be passed to Firefox host permission and registration APIs.
// Keep the original entry for every decision involving page content.
export function hostScope(pattern: string) {
  const entry = parsePattern(pattern);
  if (!entry) return undefined;
  const { scheme, host } = siteOf(entry.pattern);
  const scope = scheme + "://" + host.replace(/:\d+$/, "") + "/*";
  return parsePattern(scope)?.exact ? scope : undefined;
}

export function planActivation(entry: Entry, granted: boolean): EntryStatus {
  if (!hostScope(entry.pattern)) return "unsupported";
  if (granted) return "active";
  return entry.denied ? "denied" : "revoked";
}

export function registrationId(pattern: string) {
  return `site-${encodeURIComponent(pattern)}`;
}
