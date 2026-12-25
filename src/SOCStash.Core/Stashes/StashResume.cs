// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Stashes;

public sealed record ResumeMatch(Stash Stash, string Key);

public static class StashResume
{
    public static ResumeMatch? Find(StashState? state, string? url)
    {
        if (state is null || Key(url) is not { } target) return null;
        var matches = state.Stashes.Where(item => Key(item.CreationUrl) == target).Take(2).ToArray();
        return matches.Length == 1 && matches[0].Id != state.ActiveId ? new(matches[0], target) : null;
    }

    internal static string? Key(string? url)
    {
        if (KibanaCase.Root(url) is { } record)
            return $"{record.Scheme}://{record.IdnHost}:{record.Port}{record.AbsolutePath}";

        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https") ||
            (uri.AbsolutePath == "/" && uri.Fragment.Length <= 1))
            return null;

        var suffix = KibanaAlert.ResumeSuffix(uri);
        return suffix is null ? null : uri.IdnHost.ToLowerInvariant() + uri.AbsolutePath + suffix + uri.Fragment;
    }
}
