// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Stashes;

public sealed class StashCreationTimeTests
{
    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.UnixEpoch;
        public override DateTimeOffset GetUtcNow() => Now;
    }

    [Fact]
    public void ReuseAndActivityPreserveOriginalCreationTime()
    {
        var clock = new Clock();
        var commands = new StashCommands(clock);
        const string url = "https://example.org/case";
        var first = commands.CreateOrSelect(null, url);
        Assert.Equal(clock.Now, first.Stash.CreatedAt);
        clock.Now = clock.Now.AddMinutes(1);
        var second = commands.Create(first.State);
        var resumed = commands.CreateOrSelect(second, url);
        Assert.True(resumed.Reused);
        Assert.Equal(clock.Now, resumed.Stash.LastActivityAt);
        var captured = commands.Append(resumed.State, new("key", "value", "", "")).State!;
        Assert.Equal(DateTimeOffset.UnixEpoch, captured.Stashes[0].CreatedAt);
        Assert.Equal(clock.Now, captured.Stashes[1].CreatedAt);
    }

    [Fact]
    public void ExpiryReplacementReceivesItsOwnTimestamp()
    {
        var clock = new Clock();
        var commands = new StashCommands(clock);
        var first = commands.Append(null, new("field", "value", "", "")).State!;
        Assert.Equal(clock.Now, first.Stashes[0].CreatedAt);
        clock.Now = clock.Now.AddMinutes(2);
        var replacement = commands.Read(commands.PruneExpired(first, 1));
        Assert.NotEqual(first.ActiveId, replacement.ActiveId);
        Assert.Equal(clock.Now, Assert.Single(replacement.Stashes).CreatedAt);
    }
}
