// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Stashes;

public enum EditStatus
{
    Saved,
    Duplicate,
    EmptyValue,
    ValueTooLarge,
    InvalidKey,
    Conflict
}

public sealed record EditResult(EditStatus Status, StashState State)
{
    public CapturedPair? RemovedPair { get; init; }
}
