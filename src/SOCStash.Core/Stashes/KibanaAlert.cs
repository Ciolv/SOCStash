// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text.RegularExpressions;

namespace SOCStash.Core.Stashes;

internal static partial class KibanaAlert
{
    private sealed record Document(string Id, string Index);

    // Kibana quotes digit-leading IDs in RISON. Require matching quotes around the full ID or none.
    [GeneratedRegex(@"\A!\(\(documentId:(?<quote>'?)(?<id>[0-9a-f]{64})\k<quote>,indexName:" +
        @"(?!\.{1,2},)(?<index>[a-z0-9.][a-z0-9._-]{0,254}),kind:document\)\)\z")]
    private static partial Regex SingleDocument();

    // An empty suffix keeps generic matching. A null suffix disqualifies an ambiguous flyout.
    public static string? ResumeSuffix(Uri uri)
    {
        var path = uri.AbsolutePath;
        if (path.EndsWith('/')) path = path[..^1];
        if (!path.EndsWith("/app/security/alerts", StringComparison.Ordinal) || uri.Query.Length == 0)
            return "";

        if (!TryFlyout(uri, out var document)) return null;
        return document is null ? "" :
            $"?flyoutV2=!((documentId:{document.Id},indexName:{document.Index},kind:document))";
    }

    // Only the detail table may borrow a verified document ID from its own page's flyout.
    internal static AlertSource? ResolveDetail(Uri uri, AlertSource source)
    {
        if (!source.Detail || uri.Query.Length == 0) return source;
        if (!TryFlyout(uri, out var document)) return null;
        if (document is null) return source;
        if (!string.IsNullOrEmpty(source.Id) && source.Id != document.Id ||
            !string.IsNullOrEmpty(source.Index) && source.Index != document.Index) return null;
        return source with { Id = document.Id, Index = document.Index };
    }

    internal static bool PointsTo(string? url, AlertSource? alert) =>
        alert is not null && Uri.TryCreate(url, UriKind.Absolute, out var uri) && uri.Query.Length > 0 &&
        TryFlyout(uri, out var document) && document is not null &&
        document.Id == alert.Id && document.Index == alert.Index;

    // A missing parameter is valid and leaves the visible table as the only source of identity.
    private static bool TryFlyout(Uri uri, out Document? document)
    {
        document = null;
        foreach (var parameter in uri.Query[1..].Split('&'))
        {
            var separator = parameter.IndexOf('=');
            var name = separator < 0 ? parameter : parameter[..separator];
            if (Uri.UnescapeDataString(name) != "flyoutV2") continue;
            if (separator < 0 || document is not null) return false;
            var match = SingleDocument().Match(Uri.UnescapeDataString(parameter[(separator + 1)..]));
            if (!match.Success) return false;
            document = new(match.Groups["id"].Value, match.Groups["index"].Value);
        }

        return true;
    }
}
