// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Stashes;

public sealed class PairClipboardTextTests
{
    [Fact]
    public void OnePairUsesOnlyTheLiteralKeyAndValue()
    {
        var pair = new CapturedPair("field name", "007\t{field}\nsecond: line, here", 8, 2,
            DateTimeOffset.UnixEpoch, "https://fixture.test/", "Fixture", "manual");

        Assert.Equal("field name: 007\t{field}\nsecond: line, here", PairClipboardText.Format(pair));
    }

    [Fact]
    public void BulkTextUsesPositionsAfterRemovalAndPreservesPairsWithRepeatedKeys()
    {
        var commands = new StashCommands(new TestClock());
        var state = commands.Append(null, new("discard", "old", "", "")).State!;
        state = commands.Append(state, new("field", "007\tfirst\nsecond: line, here", "", "")).State!;
        state = commands.Append(state, new("field", "literal {field}", "", "")).State!;
        var deleted = commands.DeletePair(state, state.ActiveId, state.Stashes[0].Pairs[0]);
        var pairs = deleted.State.Stashes[0].Pairs.Reverse();

        Assert.Equal("field: 007\tfirst\nsecond: line, here\nfield: literal {field}",
            PairClipboardText.FormatAll(pairs));
    }

    private sealed class TestClock : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => DateTimeOffset.UnixEpoch;
    }
}
