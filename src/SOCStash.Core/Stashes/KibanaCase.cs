// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using System.Text;

namespace SOCStash.Core.Stashes;

internal static class KibanaCase
{
    private const string Route = "/app/security/cases/";

    // Only the creation URL and resume identity use this root. Never shorten authorization or pair source URLs.
    public static string? Normalize(string? url) => Root(url)?.OriginalString ?? url;

    // Kibana joins the reversed case breadcrumbs and base document title with " - ".
    // Keep separators inside the case title and ignore loading screens or unrelated page titles.
    public static string? InitialName(string? title)
    {
        if (title is null) return null;
        const string separator = " - ";
        var parts = title.Split(separator);
        if (parts.Length < 3) return null;
        int cases = parts.Length - 2;
        if (parts[cases] is "Security" or "Elastic Security" or "Sécurité" or "Sicherheit" or
            "Segurança" or "セキュリティ" or "安全") cases--;
        // xpack.cases.breadcrumbs.all_cases in Kibana's built-in translations.
        if (cases < 1 || parts[cases] is not ("Cases" or "Tickets" or "Cas" or "Casos" or "ケース" or "案例"))
            return null;

        var name = string.Join(separator, parts, 0, cases).Trim();
        if (name.Length == 0 || name != name.ReplaceLineEndings("")) return null;
        var end = name.EnumerateRunes().Take(StashCommands.NameLimit).Sum(rune => rune.Utf16SequenceLength);
        return name[..end].TrimEnd();
    }

    public static Uri? Root(string? url)
    {
        if (url is null) return null;
        int view = url.AsSpan().IndexOfAny('?', '#');
        var path = url.AsSpan(0, view < 0 ? url.Length : view);
        int route = path.IndexOf(Route, StringComparison.Ordinal);
        if (route < 0) return null;

        var rest = path[(route + Route.Length)..];
        int slash = rest.IndexOf('/');
        var id = slash < 0 ? rest : rest[..slash];
        if (id.Length != 36 || !Guid.TryParseExact(id, "D", out var uuid) ||
            !id.Equals(uuid.ToString("D"), StringComparison.OrdinalIgnoreCase)) return null;

        // Preserve the supplied spelling for STASH-10. Check the parsed path to avoid traversals
        // such as /cases/<uuid>/../another and leave long query strings out of the platform parser.
        var root = url[..(route + Route.Length + id.Length)];
        if (!Uri.TryCreate(root, UriKind.Absolute, out var record) || record.Scheme is not ("http" or "https"))
            return null;
        if (!record.AbsolutePath.EndsWith(string.Concat(Route, id), StringComparison.Ordinal)) return null;
        if (slash < 0) return record;
        return Uri.TryCreate(path.ToString(), UriKind.Absolute, out var page) &&
            page.AbsolutePath.StartsWith(record.AbsolutePath + "/", StringComparison.Ordinal) ? record : null;
    }
}
