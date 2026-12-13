// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Stashes;

public sealed class PairRemovalTests
{
    [Fact]
    public void DeleteAndRestoreOutOfOrderPreservesSequenceMetadataAndCounter()
    {
        var clock = new Clock();
        var commands = new StashCommands(clock);
        var state = commands.Append(null, new("one", "value", "url", "title")).State!;
        state = commands.Append(state, new("two", "value", "url", "title")).State!;
        state = commands.Append(state, new("three", "value", "url", "title")).State!;
        var first = state.Stashes[0].Pairs[0];
        var second = state.Stashes[0].Pairs[1];
        clock.Now = clock.Now.AddMinutes(1);
        var deleted = commands.DeletePair(state, state.ActiveId, first);
        Assert.Equal(EditStatus.Saved, deleted.Status);
        Assert.Equal(clock.Now, deleted.State.Stashes[0].LastActivityAt);
        var next = commands.DeletePair(deleted.State, state.ActiveId, second);
        Assert.Equal(EditStatus.Saved, next.Status);
        Assert.Equal(second with { Position = 1 }, next.RemovedPair);
        Assert.Equal(3, Assert.Single(next.State.Stashes[0].Pairs).Seq);
        var restored = commands.RestorePair(next.State, state.ActiveId, next.RemovedPair!);
        restored = commands.RestorePair(restored.State, state.ActiveId, first);
        Assert.Equal([1, 2, 3], restored.State.Stashes[0].Pairs.Select(p => p.Seq));
        Assert.Equal([1, 2, 3], restored.State.Stashes[0].Pairs.Select(p => p.Position));
        Assert.Equal(first, restored.State.Stashes[0].Pairs[0]);
        Assert.Equal(3, restored.State.Stashes[0].CaptureCount);
        Assert.Equal(EditStatus.Conflict, commands.DeletePair(deleted.State, state.ActiveId, first).Status);
    }

    [Fact]
    public void RestoreReplacesRecapturedDuplicateAndClearRechecksContents()
    {
        var commands = new StashCommands(new Clock());
        var state = commands.Append(null, new("key", "value", "original", "title")).State!;
        var original = state.Stashes[0].Pairs[0];
        state = commands.DeletePair(state, state.ActiveId, original).State;
        state = commands.Append(state, new("key", "value", "new", "title")).State!;
        var restored = commands.RestorePair(state, state.ActiveId, original).State;
        Assert.Equal(original, Assert.Single(restored.Stashes[0].Pairs));
        Assert.Equal(2, restored.Stashes[0].CaptureCount);
        Assert.Equal(EditStatus.Conflict, commands.ClearPairs(restored, state.ActiveId, state.Stashes[0].Pairs).Status);
        var cleared = commands.ClearPairs(restored, state.ActiveId, restored.Stashes[0].Pairs);
        Assert.Empty(cleared.State.Stashes[0].Pairs);
        Assert.Equal(2, cleared.State.Stashes[0].CaptureCount);
    }

    [Fact]
    public void RestoreReplacesAnOlderPairEditedToTheSameValue()
    {
        var commands = new StashCommands(new Clock());
        var state = commands.Append(null, new("older", "value", "", "")).State!;
        state = commands.Append(state, new("target", "value", "", "")).State!;
        var original = state.Stashes[0].Pairs[1];
        state = commands.DeletePair(state, state.ActiveId, original).State;
        state = commands.Edit(state, state.ActiveId, 1, "older", "value", "target", "value").State;
        var result = commands.RestorePair(state, state.ActiveId, original);
        Assert.Equal(EditStatus.Saved, result.Status);
        Assert.Equal(original with { Position = 1 }, Assert.Single(result.State.Stashes[0].Pairs));
        Assert.Equal(2, result.State.Stashes[0].CaptureCount);
    }

    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.UnixEpoch;
        public override DateTimeOffset GetUtcNow() => Now;
    }
}
