// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Browser.Firefox.Stashes;

// Shared presentation order and descriptions for Notes and analysis template help.
internal static class NoteFields
{
    internal static readonly (string Key, string Label)[] All =
    [
        (NoteMacros.StashName, "analysisName"), (NoteMacros.StashUrl, "analysisUrl"),
        (NoteMacros.AlertName, "analysisAlerts"), (NoteMacros.Bookmarks, "analysisBookmarks"),
        (NoteMacros.Date, "analysisDate"), (NoteMacros.LocalDateTime, "analysisDateTime"),
        (NoteMacros.SectionNames, "analysisSections")
    ];
}
