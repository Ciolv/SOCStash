// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Stashes;

public enum RenameStatus { Saved, InvalidName, Conflict }

public sealed record RenameResult(RenameStatus Status, StashState? State);
