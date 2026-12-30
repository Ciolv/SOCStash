// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

export type SanitizedUrl = { url: string; removedCredentials: boolean };

export function sanitizeStashUrl(raw: string): SanitizedUrl | null {
  const parsed = URL.parse(raw);
  if (!parsed || (parsed.protocol !== "http:" && parsed.protocol !== "https:"))
    return null;

  // Locate the original authority without serializing the parser's canonical URL.
  // HTTP(S) parsing ignores ASCII tabs and line breaks and treats backslashes as slashes here.
  const projected = raw.replace(/[\t\r\n]/g, "");
  // The URL parser ignores leading C0 controls and spaces.
  // eslint-disable-next-line no-control-regex
  const authority = /^[\u0000-\u0020]*https?:[/\\]*([^/\\?#]*)/i.exec(
    projected,
  );
  if (!authority?.[1]) return null;
  const at = authority[1].lastIndexOf("@");
  if (at < 0)
    return parsed.username || parsed.password
      ? null
      : { url: raw, removedCredentials: false };

  const start = authority[0].length - authority[1].length;
  const rawIndex = (index: number) => {
    let count = 0;
    for (let offset = 0; offset < raw.length; offset++) {
      if (/[\t\r\n]/.test(raw.charAt(offset))) continue;
      if (count++ === index) return offset;
    }
    return raw.length;
  };
  const url =
    raw.slice(0, rawIndex(start - 1) + 1) + raw.slice(rawIndex(start + at) + 1);
  parsed.username = "";
  parsed.password = "";
  return URL.parse(url)?.href === parsed.href
    ? { url, removedCredentials: true }
    : null;
}
