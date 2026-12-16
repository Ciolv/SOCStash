// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Stashes;

public sealed class StashUrlTests
{
    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.UnixEpoch;
        public override DateTimeOffset GetUtcNow() => Now;
    }

    [Fact]
    public void ReuseSelectsTheExactOwnerWithoutAllocatingANumber()
    {
        var clock = new Clock();
        var commands = new StashCommands(clock);
        const string url = "https://example.test/event?q=1#one";
        var (created, first, reused) = commands.CreateOrSelect(null, url);
        Assert.False(reused);
        Assert.Equal(url, first.CreationUrl);
        Assert.Equal("observed", first.CreationUrlSource);

        var captured = commands.Append(created, new("key", "value", "", "")).State!;
        var named = commands.Rename(captured, first.Id, null, "Investigation").State!;
        var pinned = commands.SetPinned(named, first.Id, true);
        var (different, other, _) = commands.CreateOrSelect(pinned, "https://example.test/event?q=1#two");
        Assert.NotEqual(first.Id, other.Id);
        var missing = commands.CreateOrSelect(different, null).State;
        missing = commands.CreateOrSelect(missing, null).State;
        Assert.Equal(4, missing.LastIssuedNumber);
        Assert.Null(missing.Stashes[^1].CreationUrlSource);

        clock.Now = clock.Now.AddMinutes(1);
        var (selected, owner, wasReused) = commands.CreateOrSelect(missing, url);
        Assert.True(wasReused);
        Assert.Equal(first.Id, selected.ActiveId);
        Assert.Equal(4, selected.LastIssuedNumber);
        Assert.Equal(pinned.Stashes[0] with { LastActivityAt = clock.Now }, owner);
        Assert.Same(selected, commands.CreateOrSelect(selected, url).State);
    }

    [Fact]
    public void EditAndClearPreserveActivityAndRejectStaleOrCompetingClaims()
    {
        var clock = new Clock();
        var commands = new StashCommands(clock);
        const string url = "http://example.test:80/#one";
        var (first, owner, _) = commands.CreateOrSelect(null, url);
        var (second, target, _) = commands.CreateOrSelect(first, null);
        clock.Now = clock.Now.AddMinutes(1);
        var conflict = StashCommands.EditUrl(second, target.Id, null, null, url);
        Assert.Equal(StashUrlStatus.Owned, conflict.Status);
        Assert.Equal(owner, conflict.Owner);
        Assert.Same(second, conflict.State);

        var cleared = StashCommands.EditUrl(second, owner.Id, url, "observed", null).State;
        Assert.Null(cleared.Stashes[0].CreationUrlSource);
        var edited = StashCommands.EditUrl(cleared, target.Id, null, null, url).State;
        Assert.Equal(target with { CreationUrl = url, CreationUrlSource = "user" }, edited.Stashes[1]);
        Assert.Equal(second.ActiveId, edited.ActiveId);
        Assert.Equal(StashUrlStatus.Conflict, StashCommands.EditUrl(edited, target.Id, null, null, null).Status);

        clock.Now = clock.Now.AddTicks(1);
        var retained = commands.Read(commands.PruneExpired(edited, 1));
        Assert.Equal(StashUrlStatus.Missing, StashCommands.EditUrl(retained, target.Id, url, "user", null).Status);
        Assert.False(commands.CreateOrSelect(retained, url).Reused);
    }
}
