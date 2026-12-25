// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text.RegularExpressions;

namespace SOCStash.Core.Stashes;

internal static partial class KibanaAlert
{
    // Match only the single document shape observed in Alerts. Reject extra records and unknown state.
    [GeneratedRegex(@"\A!\(\(documentId:[0-9a-f]{64},indexName:" +
        @"(?!\.{1,2},)[a-z0-9.][a-z0-9._-]{0,254},kind:document\)\)\z")]
    private static partial Regex Document();

    // An empty suffix keeps generic matching. A null suffix disqualifies an ambiguous flyout.
    public static string? ResumeSuffix(Uri uri)
    {
        var path = uri.AbsolutePath;
        if (path.EndsWith('/')) path = path[..^1];
        if (!path.EndsWith("/app/security/alerts", StringComparison.Ordinal) || uri.Query.Length == 0)
            return "";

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

        return flyout is null ? "" : "?flyoutV2=" + flyout;
    }
}
