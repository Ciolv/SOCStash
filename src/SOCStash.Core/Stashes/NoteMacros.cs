// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Globalization;

namespace SOCStash.Core.Stashes;

public static class NoteMacros
{
    public const string StashName = "stash.name";
    public const string StashUrl = "stash.url";
    public const string AlertName = "alert.name";
    public const string SectionName = "substash.name";
    public const string SectionNames = "substash.names";
    public const string Bookmarks = "bookmarks";
    public const string Date = "date";
    public const string LocalDateTime = "datetime";

    // {{notes}} expands only when binding an analysis template, never inside Notes itself.
    public static bool IsKnown(string key) =>
        key is StashName or StashUrl or AlertName or Bookmarks or Date or LocalDateTime or SectionNames;

    public static string? Resolve(string key, Stash stash, string activeName) =>
        Resolve(key, stash, activeName, DateTimeOffset.Now);

    public static string? Resolve(string key, Stash stash, string activeName, DateTimeOffset now) => key switch
    {
        StashName => activeName,
        StashUrl => stash.CreationUrl ?? "",
        AlertName => string.Join(", ", stash.Signals?.Alerts ?? []),
        SectionNames => string.Join(", ", stash.Sections().Select(section => section.Name)),
        Bookmarks => string.Join('\n', stash.Bookmarks.Select(item => item.Link)),
        Date => now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
        LocalDateTime => now.ToString("yyyy-MM-dd'T'HH:mm:sszzz", CultureInfo.InvariantCulture),
        _ => null
    };
}
