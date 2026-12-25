// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Stashes;

internal static class KibanaCase
{
    private const string Route = "/app/security/cases/";

    // Only the creation URL and resume identity use this root. Never shorten authorization or pair source URLs.
    public static string? Normalize(string? url) => Root(url)?.OriginalString ?? url;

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
