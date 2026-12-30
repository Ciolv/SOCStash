// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Browser.Firefox.Stashes;

public sealed record TemplateChoice(string Key, int Start, int End, string Text, string? Description);

// Shared presentation order and descriptions for Notes and both template editors.
internal static class NoteFields
{
    internal static readonly (string Key, string Label)[] All =
    [
        (NoteMacros.StashName, "analysisName"), (NoteMacros.StashUrl, "analysisUrl"),
        (NoteMacros.AlertName, "analysisAlerts"), (NoteMacros.Bookmarks, "analysisBookmarks"),
        (NoteMacros.Date, "analysisDate"), (NoteMacros.LocalDateTime, "analysisDateTime"),
        (NoteMacros.SectionNames, "analysisSections")
    ];

    internal static readonly (string Key, string Label)[] Tokens = [("notes", "analysisNotes"), .. All];

    internal static TemplateChoice[] Describe(TemplateCompletion[] edits, Dictionary<string, string> labels) =>
        [.. edits.Select(edit => new TemplateChoice(edit.Key, edit.Start, edit.End, edit.Text,
            edit.Special ? labels.GetValueOrDefault(Tokens.First(token => token.Key == edit.Key).Label) : null))];
}
