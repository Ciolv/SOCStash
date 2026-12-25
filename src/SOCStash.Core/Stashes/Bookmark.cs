// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json.Serialization;

namespace SOCStash.Core.Stashes;

public sealed record Bookmark(string Url, string? Name)
{
    [JsonIgnore]
    public bool Valid =>
        !string.IsNullOrEmpty(Url) && !Url.Any(char.IsWhiteSpace) && !Url.Any(char.IsControl) &&
        Url.IndexOfAny(['<', '>', '\\']) < 0 && Uri.TryCreate(Url, UriKind.Absolute, out var uri) &&
        uri.Scheme is "http" or "https" && uri.Host.Length > 0 && uri.UserInfo.Length == 0 &&
        (Name is null || !string.IsNullOrWhiteSpace(Name) && !Name.Any(char.IsControl));

    internal string Link => Name is null ? $"- <{Url}>" :
        $"- [{Name.Replace("\\", "\\\\", StringComparison.Ordinal).Replace("[", "\\[", StringComparison.Ordinal)
            .Replace("]", "\\]", StringComparison.Ordinal)}](<{Url}>)";
}

public sealed record BookmarkEdit(Bookmark[] Expected, Bookmark[] Updated)
{
    public Stash? Apply(Stash stash)
    {
        if (Expected is null || Updated is null || !stash.Bookmarks.SequenceEqual(Expected)) return null;
        HashSet<string> urls = new(StringComparer.Ordinal);
        return Updated.All(item => item is { Valid: true } && urls.Add(item.Url))
            ? stash with { Bookmarks = Updated }
            : null;
    }
}
