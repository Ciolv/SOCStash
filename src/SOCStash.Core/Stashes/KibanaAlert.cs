// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text.RegularExpressions;

namespace SOCStash.Core.Stashes;

internal static partial class KibanaAlert
{
    // Match only the single document shape observed in Alerts. Reject extra records and unknown state.
    [GeneratedRegex(@"\A!\(\(documentId:(?<id>[0-9a-f]{64}),indexName:" +
        @"(?!\.{1,2},)(?<index>[a-z0-9.][a-z0-9._-]{0,254}),kind:document\)\)\z")]
    private static partial Regex Document();

    // An empty suffix keeps generic matching. A null suffix disqualifies an ambiguous flyout.
    public static string? ResumeSuffix(Uri uri)
    {
        var path = uri.AbsolutePath;
        if (path.EndsWith('/')) path = path[..^1];
        if (!path.EndsWith("/app/security/alerts", StringComparison.Ordinal) || uri.Query.Length == 0)
            return "";

        return Flyout(uri) switch
        {
            null => null,
            "" => "",
            var value => "?flyoutV2=" + value
        };
    }

    // Only the detail table may borrow a verified document ID from its own page's flyout.
    internal static AlertSource? ResolveDetail(Uri uri, AlertSource source)
    {
        if (!source.Detail || uri.Query.Length == 0) return source;
        var flyout = Flyout(uri);
        if (flyout is null) return null;
        if (flyout.Length == 0) return source;
        var document = Document().Match(flyout);
        var id = document.Groups["id"].Value;
        var index = document.Groups["index"].Value;
        if (!string.IsNullOrEmpty(source.Id) && source.Id != id ||
            !string.IsNullOrEmpty(source.Index) && source.Index != index) return null;
        return source with { Id = id, Index = index };
    }

    internal static bool PointsTo(string? url, AlertSource? alert)
    {
        if (alert is null || !Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Query.Length == 0 ||
            Flyout(uri) is not { Length: > 0 } flyout) return false;
        var document = Document().Match(flyout);
        return document.Groups["id"].Value == alert.Id && document.Groups["index"].Value == alert.Index;
    }

    private static string? Flyout(Uri uri)
    {
        string? flyout = null;
        foreach (var parameter in uri.Query[1..].Split('&'))
        {
            var separator = parameter.IndexOf('=');
            var name = separator < 0 ? parameter : parameter[..separator];
            if (Uri.UnescapeDataString(name) != "flyoutV2") continue;
            if (separator < 0 || flyout is not null) return null;
            flyout = Uri.UnescapeDataString(parameter[(separator + 1)..]);
            if (!Document().IsMatch(flyout)) return null;
        }

        return flyout ?? "";
    }
}
