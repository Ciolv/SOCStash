// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Globalization;

namespace SOCStash.Core.Stashes;

public static class PairClipboardText
{
    public static string Preview(string value)
    {
        const int maxElements = 48;
        var text = new StringInfo(value);
        return text.LengthInTextElements <= maxElements ? value : text.SubstringByTextElements(0, maxElements) + "…";
    }

    public static string Format(CapturedPair pair) => $"{pair.Key}: {pair.Value}";

    public static string FormatGrouped(Stash stash, string parentLabel)
    {
        var sections = stash.Sections().Select(item => (Label: stash.Label(item), Fields: stash.Fields(item.Id)))
            .Append((Label: parentLabel, Fields: stash.Fields(null)));
        return string.Join("\n\n", sections.Where(section => section.Fields.Length != 0)
            .Select(section => section.Label + "\n" + FormatAll(section.Fields)));
    }

    public static string FormatAll(IEnumerable<CapturedPair> pairs) =>
        string.Join('\n', pairs.OrderBy(pair => pair.Position).Select(Format));
}
