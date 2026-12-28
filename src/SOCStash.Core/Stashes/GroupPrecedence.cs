// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Stashes;

/// <summary>Order expanded, canonical activation patterns so the first match owns the URL (GRP-02).</summary>
public static class GroupPrecedence
{
    public static int[] Order(string[] patterns) =>
        [.. patterns.Select(Rank)
            .OrderByDescending(entry => entry.Host)
            .ThenByDescending(entry => entry.Path)
            .ThenBy(entry => entry.Wildcards)
            .ThenBy(entry => patterns[entry.Index], StringComparer.Ordinal)
            .Select(entry => entry.Index)];

    private static (int Index, int Host, int Path, int Wildcards) Rank(string pattern, int index)
    {
        var start = pattern.IndexOf("://", StringComparison.Ordinal) + 3;
        var path = pattern.IndexOf('/', start);
        var host = pattern.AsSpan(start, path - start);
        var route = pattern.AsSpan(path);
        var hostStars = host.Count('*');
        var routeStars = route.Count('*');
        return (index, host.Length - hostStars, route.Length - routeStars, hostStars + routeStars);
    }
}
