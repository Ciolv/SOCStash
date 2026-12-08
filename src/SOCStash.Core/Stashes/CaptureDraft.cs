// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Stashes;

public sealed record CaptureDraft(string Key, string Value, string SourceUrl, string PageTitle);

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
