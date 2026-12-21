// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Stashes;

public sealed class StashCommandsTests
{
    private static readonly DateTimeOffset Start = DateTimeOffset.UnixEpoch;

    [Fact]
    public void RestoreInitializesOneStashAndDoesNotTouchActivityOnReopen()
    {
        var clock = new TestClock();
        var commands = new StashCommands(clock);

        var initial = commands.Read(null);
        clock.Now = Start.AddHours(1);

        Assert.Same(initial, commands.Read(initial));
        Assert.Equal(Start, Assert.Single(initial.Stashes).LastActivityAt);
        Assert.Equal(initial.Stashes[0].Id, initial.ActiveId);
    }

    [Fact]
    public void CreateAndSelectKeepIndependentIdentitiesAndPreserveTheOutgoingStash()
    {
        var clock = new TestClock();
        var commands = new StashCommands(clock);
        var initial = commands.Read(null);
        var first = Assert.Single(initial.Stashes);

        clock.Now = Start.AddMinutes(1);
        var created = commands.Create(initial);
        var second = created.Stashes[1];
        Assert.Equal(second.Id, created.ActiveId);
        Assert.NotEqual(first.Id, second.Id);
        Assert.Equal(2, second.Number);
        Assert.Empty(second.Pairs);
        Assert.Same(first, created.Stashes[0]);

        clock.Now = Start.AddMinutes(2);
        var switched = commands.Select(created, first.Id);
        Assert.Equal(first.Id, switched.ActiveId);
        Assert.Equal(clock.Now, switched.Stashes[0].LastActivityAt);
        Assert.Same(second, switched.Stashes[1]);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public void AppendTargetsTheStashActiveWhenApplied(bool appendFirst)
    {
        var clock = new TestClock();
        var commands = new StashCommands(clock);
        var first = commands.Read(null);
        var second = commands.Create(first);
        var state = commands.Select(second, first.ActiveId);
        var store = new TestStore(state);
        var draft = new CaptureDraft(" event.id ", "  first\tvalue\nsecond  ", "https://fixture.test/", "Fixture");

        void Append() => store.Update(current => commands.Append(current, draft).State!);
        void Select() => store.Update(current => commands.Select(current!, second.ActiveId));

        if (appendFirst)
        {
            Append();
            Select();
        }
        else
        {
            Select();
            Append();
        }

        Assert.Equal(second.ActiveId, store.State!.ActiveId);
        var target = store.State.Stashes[appendFirst ? 0 : 1];
        Assert.Equal(new("event.id", "first\tvalue\nsecond", 1, 1, Start, draft.SourceUrl, "Fixture", "selection",
            DeclaredType: new(null, "unknown")),
            Assert.Single(target.Pairs));
        Assert.Empty(store.State.Stashes[appendFirst ? 1 : 0].Pairs);
    }

    [Theory]
    [InlineData("key", "  ", CaptureStatus.EmptyValue)]
    [InlineData("a\tb", "value", CaptureStatus.InvalidKey)]
    [InlineData("", "value", CaptureStatus.InvalidKey)]
    public void InvalidInputDoesNotInitializeState(string key, string value, CaptureStatus expected)
    {
        var commands = new StashCommands(new TestClock());
        var result = commands.Append(null, new(key, value, "", ""));
        Assert.Equal(expected, result.Status);
        Assert.Null(result.State);
    }

    [Fact]
    public void ManualCaptureAllowsInternalSpacesInKeys()
    {
        var commands = new StashCommands(new TestClock());
        var result = commands.Append(null, new(" Source IP ", "value", "", ""));
        Assert.Equal(CaptureStatus.Saved, result.Status);
        Assert.Equal("Source IP", Assert.Single(result.State!.Stashes[0].Pairs).Key);
    }

    [Fact]
    public void CountsUtf8BytesAndEnforcesTheKeyLength()
    {
        var commands = new StashCommands(new TestClock());
        var oversized = new CaptureDraft("k", new string('é', 4097), "", "");
        Assert.Equal(CaptureStatus.ValueTooLarge, commands.Append(null, oversized).Status);
        Assert.Equal(CaptureStatus.InvalidKey, commands.Append(null, new(new string('k', 129), "v", "", "")).Status);
        Assert.Equal(CaptureStatus.Saved, commands.Append(null, new(new string('k', 128), new string('é', 4096),
            "", "")).Status);
    }

    [Fact]
    public void DuplicateSuppressionIsLocalAndDoesNotAdvanceSequence()
    {
        var commands = new StashCommands(new TestClock());
        var draft = new CaptureDraft("field", "original", "", "");
        var first = commands.Append(null, draft);
        var duplicate = commands.Append(first.State, draft with { Value = " original " });
        Assert.Equal(CaptureStatus.Duplicate, duplicate.Status);
        Assert.Same(first.State, duplicate.State);

        var next = commands.Append(first.State, draft with { Value = "different" });
        var pairs = next.State!.Stashes[0].Pairs;
        Assert.Equal(2, pairs[1].Seq);
        Assert.Equal(2, pairs[1].Position);

        var other = commands.Create(next.State);
        var crossStash = commands.Append(other, draft);
        Assert.Equal(CaptureStatus.Saved, crossStash.Status);
        Assert.Equal(draft.Value, Assert.Single(crossStash.State!.Stashes[1].Pairs).Value);
    }

    private sealed class TestStore(StashState state)
    {
        public StashState? State { get; private set; } = state;

        public void Update(Func<StashState?, StashState> update) => State = update(State);
    }

    private sealed class TestClock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = Start;

        public override DateTimeOffset GetUtcNow() => Now;
    }
}
