// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Stashes;

public static class PairClipboardText
{
    public static string Format(CapturedPair pair) => $"{pair.Key}: {pair.Value}";

    public static string FormatAll(IEnumerable<CapturedPair> pairs) =>
        string.Join('\n', pairs.OrderBy(pair => pair.Position).Select(Format));
}
