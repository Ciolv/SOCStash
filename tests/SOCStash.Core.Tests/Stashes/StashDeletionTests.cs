// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Stashes;

public sealed class StashDeletionTests
{
    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.UnixEpoch;
        public override DateTimeOffset GetUtcNow() => Now;
    }

    [Theory]
    [InlineData(false, false)]
    [InlineData(false, true)]
    [InlineData(true, false)]
    [InlineData(true, true)]
    public void DeleteOnlyTheConfirmedStash(bool active, bool populated)
    {
        var clock = new Clock();
        var commands = new StashCommands(clock);
        var original = commands.Read(null);
        original = commands.Create(original);
        if (populated)
            original = commands.Append(original, new("field", "value", "url", "title")).State!;
        var target = original.Stashes[1] with { Name = "Target", Pinned = populated };
        var survivor = original.Stashes[0];
        var legacy = new StashState(active ? target.Id : survivor.Id, [survivor, target]);
        clock.Now = clock.Now.AddHours(1);

        var result = commands.DeleteStash(legacy, target.Id, new(target.Name, target.Pinned, target.Pairs, active));

        Assert.Equal(StashDeletionStatus.Saved, result.Status);
        Assert.Same(survivor, result.State.Stashes[0]);
        Assert.DoesNotContain(result.State.Stashes, stash => stash.Id == target.Id);
        if (active)
        {
            var replacement = result.State.Stashes[1];
            Assert.Equal(result.State.ActiveId, replacement.Id);
            Assert.Equal(3, replacement.Number);
            Assert.Equal(clock.Now, replacement.LastActivityAt);
            Assert.Empty(replacement.Pairs);
            Assert.Null(replacement.Name);
            Assert.False(replacement.Pinned);
            Assert.Equal(0, replacement.CaptureCount);
        }
        else
        {
            Assert.Equal(survivor.Id, result.State.ActiveId);
            Assert.Single(result.State.Stashes);
            Assert.Equal(3, commands.Create(result.State).LastIssuedNumber);
        }
    }

    [Fact]
    public void DeletingTheOnlyStashCreatesExactlyOneReplacement()
    {
        var commands = new StashCommands(new Clock());
        var state = commands.Create(null);
        var result = commands.DeleteStash(state, state.ActiveId, new(null, false, [], true));

        var replacement = Assert.Single(result.State.Stashes);
        Assert.Equal(result.State.ActiveId, replacement.Id);
        Assert.NotEqual(state.ActiveId, replacement.Id);
        Assert.Equal(2, replacement.Number);
    }

    [Theory]
    [InlineData("pair", StashDeletionStatus.Conflict)]
    [InlineData("name", StashDeletionStatus.Conflict)]
    [InlineData("pin", StashDeletionStatus.Conflict)]
    [InlineData("active", StashDeletionStatus.Conflict)]
    [InlineData("missing", StashDeletionStatus.Missing)]
    public void StaleConfirmationCannotDelete(string change, StashDeletionStatus status)
    {
        var commands = new StashCommands(new Clock());
        var first = commands.Create(null);
        var original = commands.Append(commands.Create(first), new("key", "value", "", "")).State!;
        var target = original.Stashes[1];
        var expected = new StashDeletion(target.Name, target.Pinned, target.Pairs, true);
        var current = change switch
        {
            "pair" => commands.Edit(original, target.Id, 1, "key", "value", "key", "changed").State,
            "name" => commands.Rename(original, target.Id, null, "Renamed").State!,
            "pin" => commands.SetPinned(original, target.Id, true),
            "active" => commands.Select(original, first.ActiveId),
            _ => first
        };

        var result = commands.DeleteStash(current, target.Id, expected);

        Assert.Equal(status, result.Status);
        Assert.Same(current, result.State);
        Assert.False(result.Initialized);
    }
}
