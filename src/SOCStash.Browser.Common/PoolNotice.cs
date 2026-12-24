// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Browser.Common;

/// <summary>A language pool outcome awaiting localization by a review or settings panel.</summary>
public sealed record PoolNotice(string Key, string[] Args);
