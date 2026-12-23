// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;
using SOCStash.Core.Workspace;

namespace SOCStash.Core.Tests.Stashes;

public sealed class StashTransactionTests
{
    private sealed class Clock(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }

    [Fact]
    public void ReadEnforcesExpiryAfterTheBoundaryAndReportsTheNextDeadline()
    {
        var now = DateTimeOffset.UnixEpoch;
        var first = new StashCommands(new Clock(now)).Append(null, new("key", "value", "", "")).State!;
        var deadline = now.AddMinutes(1);
        var read = new StashRequest("stash-read", IdleMinutes: 1);

        var atBoundary = new StashTransaction(new Clock(deadline)).Apply(first, read);

        Assert.Same(first, atBoundary.State);
        Assert.False(atBoundary.Changed);
        Assert.Equal(deadline, atBoundary.NextExpiry);

        var expired = new StashTransaction(new Clock(deadline.AddTicks(1))).Apply(first, read);

        Assert.True(expired.Changed);
        Assert.True(expired.Initialized);
        Assert.NotEqual(first.ActiveId, expired.State!.ActiveId);
        Assert.Equal(first.GroupRevision + 1, expired.State.GroupRevision);
        Assert.Null(expired.NextExpiry);
    }

    [Theory]
    [InlineData("stash-peek")]
    [InlineData("stash-offer")]
    public void PreviewPrunesWithoutRequestingAWriteOrInitializing(string type)
    {
        var now = DateTimeOffset.UnixEpoch;
        var state = new StashCommands(new Clock(now)).Append(null, new("key", "value", "", "")).State!;
        var transaction = new StashTransaction(new Clock(now.AddDays(1)));

        var result = transaction.Apply(state, new(type));

        Assert.False(result.Changed);
        Assert.False(result.Initialized);
        Assert.Empty(result.State!.Stashes);
        Assert.Equal(StashCommands.DefaultIdleMinutes, result.IdleMinutes);
    }
}
