// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Stashes;

public static class StashResume
{
    public static Stash? Find(StashState? state, string? url)
    {
        if (state is null || Key(url) is not { } target) return null;
        var matches = state.Stashes.Where(item => Key(item.CreationUrl) == target).Take(2).ToArray();
        return matches.Length == 1 && matches[0].Id != state.ActiveId ? matches[0] : null;
    }

    private static (string Host, string Path, string Fragment)? Key(string? url)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https") ||
            (uri.AbsolutePath == "/" && uri.Fragment.Length <= 1))
            return null;

        return (uri.IdnHost.ToLowerInvariant(), uri.AbsolutePath, uri.Fragment);
    }
}
