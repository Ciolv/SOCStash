// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json;
using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Stashes;

public sealed class PairEditTests
{
    private static readonly DateTimeOffset Start = DateTimeOffset.UnixEpoch;
    private readonly Clock _clock = new();

    [Fact]
    public void EditNormalizesAndPreservesMetadataAndOtherStashes()
    {
        var commands = new StashCommands(_clock);
        var initial = commands.Append(null, new("key", "value", "https://example.test/", "title")).State!;
        var other = commands.Create(initial);
        var pair = initial.Stashes[0].Pairs[0];
        _clock.Now = Start.AddMinutes(1);

        var result = commands.Edit(other, initial.ActiveId, pair.Seq, pair.Key, pair.Value, " key2 ", " value\n2 ");

        Assert.Equal(EditStatus.Saved, result.Status);
        var edited = result.State.Stashes[0].Pairs[0];
        Assert.Equal(pair with { Key = "key2", Value = "value\n2", ModifiedAt = _clock.Now }, edited);
        Assert.Equal(_clock.Now, result.State.Stashes[0].LastActivityAt);
        Assert.Same(other.Stashes[1], result.State.Stashes[1]);
    }

    [Theory]
    [InlineData("bad\tkey", "value", EditStatus.InvalidKey)]
    [InlineData("", "value", EditStatus.InvalidKey)]
    [InlineData("key", " ", EditStatus.EmptyValue)]
    public void InvalidEditDoesNotChangeState(string key, string value, EditStatus status)
    {
        var commands = new StashCommands(_clock);
        var state = commands.Append(null, new("key", "value", "", "")).State!;
        var result = commands.Edit(state, state.ActiveId, 1, "key", "value", key, value);
        Assert.Equal(status, result.Status);
        Assert.Same(state, result.State);
    }

    [Fact]
    public void LimitsAndDuplicatesAreCheckedWithinTheTargetStash()
    {
        var commands = new StashCommands(_clock);
        var first = commands.Append(null, new("one", "value", "", "")).State!;
        var state = commands.Append(first, new("two", "value", "", "")).State!;
        Assert.Equal(EditStatus.Duplicate,
            commands.Edit(state, state.ActiveId, 2, "two", "value", "one", "value").Status);
        Assert.Equal(EditStatus.InvalidKey, commands.Edit(state, state.ActiveId, 2, "two", "value",
            new string('x', 129), "value").Status);
        Assert.Equal(EditStatus.ValueTooLarge, commands.Edit(state, state.ActiveId, 2, "two", "value",
            "two", new string('é', 4097)).Status);
        var other = commands.Create(state);
        other = commands.Append(other, new("three", "value", "", "")).State!;
        Assert.Equal(EditStatus.Saved,
            commands.Edit(other, other.ActiveId, 1, "three", "value", "one", "value").Status);
    }

    [Fact]
    public void DeleteDuplicateRechecksStateAndKeepsSequenceCounter()
    {
        var commands = new StashCommands(_clock);
        var state = commands.Append(null, new("one", "value", "", "")).State!;
        state = commands.Append(state, new("two", "value", "", "")).State!;
        state = commands.Append(state, new("three", "value", "", "")).State!;
        var conflict = commands.DeleteDuplicate(state, state.ActiveId, 2, "stale", "value", "one", "value");
        Assert.Equal(EditStatus.Conflict, conflict.Status);
        Assert.Same(state, conflict.State);
        Assert.Equal(EditStatus.Conflict,
            commands.DeleteDuplicate(state, state.ActiveId, 9, "two", "value", "one", "value").Status);
        var deleted = commands.DeleteDuplicate(state, state.ActiveId, 2, "two", "value", "one", "value");
        Assert.Equal(EditStatus.Saved, deleted.Status);
        var stash = Assert.Single(deleted.State.Stashes);
        Assert.Equal([1, 3], stash.Pairs.Select(pair => pair.Seq));
        Assert.Equal([1, 2], stash.Pairs.Select(pair => pair.Position));
        Assert.Equal(3, stash.CaptureCount);
        Assert.Equal(EditStatus.Conflict,
            commands.DeleteDuplicate(state, state.ActiveId, 2, "two", "value", "absent", "value").Status);
    }

    [Fact]
    public void OldSerializedPairWithoutModificationTimestampRemainsReadable()
    {
        var commands = new StashCommands(_clock);
        var state = commands.Append(null, new("key", "value", "https://example.test/", "title")).State!;
        var json = JsonSerializer.Serialize(state).Replace(",\"ModifiedAt\":null", "", StringComparison.Ordinal);
        var restored = JsonSerializer.Deserialize<StashState>(json)!;
        Assert.Equal(state.ActiveId, restored.ActiveId);
        Assert.Equal(state.Stashes[0].Pairs[0], restored.Stashes[0].Pairs[0]);
        var roundTrip = JsonSerializer.Deserialize<StashState>(JsonSerializer.Serialize(restored))!;
        Assert.Equal(restored.Stashes[0].Pairs[0], roundTrip.Stashes[0].Pairs[0]);
    }

    [Fact]
    public void EditsAllowSpacedKeysAndPreserveDetectedProvenance()
    {
        var commands = new StashCommands(_clock);
        var original = commands.AppendDetected(null, new("Source IP", "one", "url", "page", "keyword", "text"));
        var state = original.State!;
        var result = commands.Edit(state, state.ActiveId, 1, "Source IP", "one", "Client IP", "two");
        Assert.Equal(EditStatus.Saved, result.Status);
        var pair = Assert.Single(result.State.Stashes[0].Pairs);
        Assert.Equal("Client IP", pair.Key);
        Assert.Equal("click", pair.CaptureMethod);
        Assert.Equal(new("keyword", "text"), pair.DeclaredType);
    }

    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = Start;
        public override DateTimeOffset GetUtcNow() => Now;
    }
}
