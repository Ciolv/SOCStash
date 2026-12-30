// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;

namespace SOCStash.Core.Workspace;

public sealed record EditDraft(int Seq, string ExpectedKey, string ExpectedValue, string Key, string Value);
public sealed record RenameDraft(string? ExpectedName, string Name);
public sealed record UrlEditDraft(string? ExpectedUrl, string? ExpectedSource, string? Url);
public sealed record StashRequest(
    string Type,
    Guid Id = default,
    CaptureDraft? Draft = null,
    EditDraft? Edit = null,
    DetectedCaptureDraft? DetectedDraft = null,
    CapturedPair? Pair = null,
    IReadOnlyList<CapturedPair>? Pairs = null,
    RenameDraft? Rename = null,
    bool? Pinned = null,
    int IdleMinutes = 0,
    StashDeletion? Deletion = null,
    string? CreationUrl = null,
    UrlEditDraft? UrlEdit = null,
    LanguageEdit? Language = null,
    string? LabelFormat = null,
    InsightRequest? Insight = null,
    BookmarkEdit? Bookmarks = null,
    Notebook? Notes = null,
    long? NoteVersion = null,
    string? TabTitle = null,
    SectionEdit? Section = null,
    GroupDefault? GroupDefault = null,
    DefaultInsertion? Insertion = null,
    bool Append = false);

public sealed record ResumeOffer(Guid Id, int Number, string? Name, int Count, DateTimeOffset Activity, string Key);

public sealed record StashReply(
    StashState? State,
    string? Status = null,
    int? StashNumber = null,
    bool Initialized = false,
    bool Changed = false,
    CapturedPair? RemovedPair = null,
    string? StashName = null,
    int IdleMinutes = 0,
    DateTimeOffset? NextExpiry = null,
    string? CreationUrl = null,
    ResumeOffer? Offer = null,
    CapturePlan? Plan = null,
    DefaultInsertion? Insertion = null);
