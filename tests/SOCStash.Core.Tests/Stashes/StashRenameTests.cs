// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Stashes;

public sealed class StashRenameTests
{
    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.UnixEpoch;
        public override DateTimeOffset GetUtcNow() => Now;
    }

    [Fact]
    public void FallbackSkipsEveryOccupiedNameAndKeepsTheReplacementAfterClearing()
    {
        var clock = new Clock();
        var commands = new StashCommands(clock);
        var first = commands.Create(null);
        var state = commands.Create(commands.Create(commands.Create(first)));
        foreach (var stash in state.Stashes.Skip(1))
            state = commands.Rename(state, stash.Id, null, stash.Number == 4 ? "Case 5" : "Case 1").State!;

        var resolved = StashCommands.ResolveLabels(state, "Case {0}");
        Assert.Equal(first.Stashes[0] with { FallbackNumber = 6 }, resolved.Stashes[0]);
        Assert.Equal(state.Stashes.Skip(1), resolved.Stashes.Skip(1));
        Assert.Equal(4, resolved.LastIssuedNumber);
        Assert.Same(resolved, StashCommands.ResolveLabels(resolved, "Case {0}"));

        var cleared = commands.Rename(resolved, resolved.Stashes[1].Id, "Case 1", "").State!;
        cleared = commands.Rename(cleared, cleared.Stashes[2].Id, "Case 1", "").State!;
        Assert.Same(cleared, StashCommands.ResolveLabels(cleared, "Case {0}"));
        var next = commands.Create(cleared).Stashes[^1];
        Assert.Equal(5, next.Number);
        Assert.Equal(7, next.FallbackNumber);
    }

    [Fact]
    public void RenameTargetsTheInactiveIdentityAndPreservesPairsAndTheActiveStash()
    {
        var clock = new Clock();
        var commands = new StashCommands(clock);
        var captured = commands.Append(null, new("key", "value", "", "")).State!;
        var state = commands.Create(captured);
        var first = state.Stashes[0];
        var active = state.Stashes[1];
        state = commands.Rename(state, active.Id, null, "Investigation").State!;
        clock.Now = clock.Now.AddHours(1);

        var result = commands.Rename(state, first.Id, null, "  Investigation  ");

        Assert.Equal(RenameStatus.Saved, result.Status);
        Assert.Equal(active.Id, result.State!.ActiveId);
        Assert.Equal(first with { Name = "Investigation", LastActivityAt = clock.Now }, result.State.Stashes[0]);
        Assert.Same(state.Stashes[1], result.State.Stashes[1]);
        Assert.Equal(state.LastIssuedNumber, result.State.LastIssuedNumber);
        Assert.Same(result.State, commands.Rename(result.State, first.Id, "Investigation", "Investigation").State);
        var cleared = commands.Rename(result.State, first.Id, "Investigation", " \t ");
        Assert.Null(cleared.State!.Stashes[0].Name);
        Assert.Equal(first.Number, cleared.State.Stashes[0].Number);
    }

    [Theory]
    [InlineData("two\nlines")]
    [InlineData("two\rlines")]
    [InlineData("two\u2028lines")]
    public void CannotSaveLineBreaks(string name)
    {
        var commands = new StashCommands(new Clock());
        var state = commands.Read(null);
        Assert.Equal(new(RenameStatus.InvalidName, state), commands.Rename(state, state.ActiveId, null, name));
    }

    [Fact]
    public void NameLengthIsCheckedAfterTrimming()
    {
        var commands = new StashCommands(new Clock());
        var state = commands.Read(null);
        var limit = new string('a', 64);
        Assert.Equal(RenameStatus.Saved, commands.Rename(state, state.ActiveId, null, $" {limit} ").Status);
        Assert.Equal(new(RenameStatus.InvalidName, state), commands.Rename(state, state.ActiveId, null, limit + "a"));
    }

    [Fact]
    public void RejectsStaleAndMissingTargets()
    {
        var commands = new StashCommands(new Clock());
        var original = commands.Read(null);
        var state = commands.Rename(original, original.ActiveId, null, "New name").State!;
        Assert.Equal(new(RenameStatus.Conflict, state), commands.Rename(state, state.ActiveId, null, "Other"));
        Assert.Equal(new(RenameStatus.Conflict, state), commands.Rename(state, Guid.Empty, null, "Other"));
    }
}
