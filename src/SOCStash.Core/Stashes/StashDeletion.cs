// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Stashes;

public sealed record StashDeletion(string? Name, bool Pinned, IReadOnlyList<CapturedPair> Pairs, bool Active,
    string? CreationUrl = null, string? CreationUrlSource = null, long NoteVersion = 0, Bookmark[]? Bookmarks = null,
    long? EvidenceRevision = null);

public enum StashDeletionStatus
{
    Saved,
    Missing,
    Conflict
}

public sealed record StashDeletionResult(StashDeletionStatus Status, StashState State, bool Initialized = false);
