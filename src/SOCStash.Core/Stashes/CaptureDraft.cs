// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Stashes;

public sealed record CaptureDraft(
    string Key, string Value, string SourceUrl, string PageTitle, string? RawType = null, string? TypeCategory = null);

public sealed record DetectedCaptureDraft(
    string Key, string Value, string SourceUrl, string PageTitle, string? RawType, string? TypeCategory);

public sealed record DeclaredType(string? Raw, string Category);

public enum CaptureStatus
{
    Saved,
    Duplicate,
    EmptyValue,
    ValueTooLarge,
    InvalidKey
}

public sealed record CaptureResult(
    CaptureStatus Status,
    StashState? State,
    int? StashNumber = null,
    bool Initialized = false);
