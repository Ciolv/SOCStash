// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Globalization;

namespace SOCStash.Core.Stashes;

public static class NoteMacros
{
    public static string? Resolve(string key, Stash stash, string activeName) =>
        Resolve(key, stash, activeName, DateTimeOffset.Now);

    public static string? Resolve(string key, Stash stash, string activeName, DateTimeOffset now) => key switch
    {
        "stash.name" => activeName,
        "stash.url" => stash.CreationUrl ?? "",
        "alert.name" => string.Join(", ", stash.Signals?.Alerts ?? []),
        "bookmarks" => string.Join('\n', stash.Bookmarks.Select(item => item.Link)),
        "date" => now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
        "datetime" => now.ToString("yyyy-MM-dd'T'HH:mm:sszzz", CultureInfo.InvariantCulture),
        _ => null
    };
}
