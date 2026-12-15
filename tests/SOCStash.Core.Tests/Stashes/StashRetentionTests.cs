// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Stashes;

public sealed class StashRetentionTests
{
    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.UnixEpoch;
        public override DateTimeOffset GetUtcNow() => Now;
    }

    [Fact]
    public void PinAndUnpinUpdateOnlyTheTargetAndDoNotPreventPairRemoval()
    {
        var clock = new Clock();
        var commands = new StashCommands(clock);
        var first = commands.Append(null, new("key", "value", "", "")).State!;
        var state = commands.Create(first);
        var stash = state.Stashes[0];
        Assert.False(stash.Pinned);

        clock.Now = clock.Now.AddHours(1);
        var pinned = commands.SetPinned(state, stash.Id, true);
        Assert.Equal(stash with { Pinned = true, LastActivityAt = clock.Now }, pinned.Stashes[0]);
        Assert.Equal(state.ActiveId, pinned.ActiveId);
        Assert.Same(state.Stashes[1], pinned.Stashes[1]);

        clock.Now = clock.Now.AddHours(4);
        Assert.Same(pinned, commands.SetPinned(pinned, stash.Id, true));
        Assert.Same(pinned, commands.SetPinned(pinned, Guid.NewGuid(), true));
        Assert.True(commands.DeletePair(pinned, stash.Id, stash.Pairs[0]).State.Stashes[0].Pinned);
        Assert.True(commands.ClearPairs(pinned, stash.Id, stash.Pairs).State.Stashes[0].Pinned);

        var unpinned = commands.SetPinned(pinned, stash.Id, false);
        Assert.Equal(stash with { LastActivityAt = clock.Now }, unpinned.Stashes[0]);
        Assert.Same(pinned.Stashes[1], unpinned.Stashes[1]);
    }

    [Fact]
    public void ExpiryUsesStrictCutoffAndReplacementKeepsTheLegacyNumberHighWaterMark()
    {
        var clock = new Clock();
        var commands = new StashCommands(clock);
        var pinned = new Stash(Guid.NewGuid(), 2, clock.Now.AddHours(-2), [], Pinned: true);
        var active = new Stash(Guid.NewGuid(), 9, clock.Now.AddMinutes(-60), []);
        var state = new StashState(active.Id, [pinned, active]);

        Assert.Same(state, commands.PruneExpired(state, 60));
        clock.Now = clock.Now.AddTicks(1);
        Assert.Same(state, commands.PruneExpired(state, 61));

        var retained = commands.Read(commands.PruneExpired(state, 60));
        Assert.Same(pinned, retained.Stashes[0]);
        Assert.DoesNotContain(retained.Stashes, stash => stash.Id == active.Id);
        var replacement = retained.Stashes[1];
        Assert.Equal(replacement.Id, retained.ActiveId);
        Assert.Equal(10, replacement.Number);
        Assert.Equal(clock.Now, replacement.LastActivityAt);
        Assert.Empty(replacement.Pairs);
        Assert.Same(retained, commands.Read(retained));
    }

    [Fact]
    public void UnpinningStartsAFullIdlePeriodAndReadsDoNotRenewIt()
    {
        var clock = new Clock();
        var commands = new StashCommands(clock);
        var state = commands.Read(null);
        var id = state.ActiveId;
        state = commands.SetPinned(state, id, true);

        clock.Now = clock.Now.AddHours(12);
        Assert.Same(state, commands.PruneExpired(state, 1));
        state = commands.SetPinned(state, id, false);
        clock.Now = clock.Now.AddMinutes(1);
        Assert.Same(state, commands.Read(commands.PruneExpired(state, 1)));
        clock.Now = clock.Now.AddTicks(1);
        Assert.NotEqual(id, commands.Read(commands.PruneExpired(state, 1)).ActiveId);
    }
}
