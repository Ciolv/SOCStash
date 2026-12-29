// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Browser.Common;

public static class EvidenceContext
{
    public static string QueryChoice(Stash stash, CapturedPair pair, Func<string, string> label)
    {
        var context = Suffix(stash, pair, label);
        // Independent copies can remain identical even after their last section is removed.
        return context.Length > 0 || stash.IsUnlinked(pair.Seq)
            ? $"{pair.Position}. {pair.Value}{context}"
            : pair.Value;
    }

    // One choice per sequence, including all of a shared pair's current labels.
    public static string Suffix(Stash stash, CapturedPair pair, Func<string, string> label)
    {
        if (stash.SubStashes.Length == 0) return "";
        var groups = stash.Groups(pair.Seq);
        if (groups.Length > 0) return " · " + string.Join(", ", groups.Select(stash.Label));
        return stash.Sections().Length == 0 ? "" : " · " + label(stash.IsCase() ? "subCase" : "subUngrouped");
    }
}
