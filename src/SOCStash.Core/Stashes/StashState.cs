// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Stashes;

public sealed record StashState(Guid ActiveId, IReadOnlyList<Stash> Stashes, int LastIssuedNumber = 0)
{
    public CaptureInsights? Insights { get; init; }
    public long GroupRevision { get; init; }
}

public sealed partial record Stash(
    Guid Id,
    int Number,
    DateTimeOffset LastActivityAt,
    IReadOnlyList<CapturedPair> Pairs,
    int CaptureCount = 0,
    string? Name = null,
    bool Pinned = false,
    string? CreationUrl = null,
    string? CreationUrlSource = null,
    string? LanguageOverrideId = null,
    int? FallbackNumber = null,
    DateTimeOffset? CreatedAt = null,
    StashSignals? Signals = null)
{
    public Notebook? Notes { get; init; }
    public long NoteVersion { get; init; }
    public Bookmark[] Bookmarks { get; init; } = [];
}

public enum StashUrlStatus { Saved, Missing, Conflict, Owned }

public sealed record StashUrlResult(StashState State, StashUrlStatus Status, Stash? Owner = null);

public sealed record CapturedPair(
    string Key,
    string Value,
    int Seq,
    int Position,
    DateTimeOffset CaptureTimestamp,
    string SourceUrl,
    string PageTitle,
    string CaptureMethod,
    DateTimeOffset? ModifiedAt = null,
    DeclaredType? DeclaredType = null,
    FieldTrace? Trace = null);
