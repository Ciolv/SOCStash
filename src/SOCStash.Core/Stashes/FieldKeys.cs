// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Stashes;

public static class FieldKeys
{
    private static bool Valid(string key) => !string.IsNullOrWhiteSpace(key) &&
        key.Length <= 128 && !key.Any(char.IsControl);

    public static string[] ForGroup(IEnumerable<Stash> stashes) =>
        [.. stashes.SelectMany(stash => stash.Pairs).Select(pair => pair.Key)
            .Where(Valid)
            .Distinct(StringComparer.Ordinal)];

    public static string[] Suggest(IEnumerable<string> keys, string prefix) =>
        !Valid(prefix) ? [] :
        [.. keys.Where(key => Valid(key) && key.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
            .Distinct(StringComparer.Ordinal)
            .OrderByDescending(key => key.Equals(prefix, StringComparison.Ordinal))
            .ThenBy(key => key, StringComparer.OrdinalIgnoreCase)
            .ThenBy(key => key, StringComparer.Ordinal)
            .Take(10)];
}
