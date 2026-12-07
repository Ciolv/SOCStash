// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Tests.CaptureFoundation;

public sealed class FixtureStashCommandsTests
{
    [Theory]
    [InlineData(true, "A")]
    [InlineData(false, "B")]
    public async Task AppendGoesToTheStashActiveWhenItsUpdateIsApplied(bool appendFirst, string expectedTarget)
    {
        var firstStash = new FixtureStash("A", [new("existing", "first")]);
        var secondStash = new FixtureStash("B", [new("existing", "second")]);
        var captured = new FixturePair("field", "synthetic");
        var store = new ControlledStore(new FixtureState("A", [firstStash, secondStash]));
        var commands = new FixtureStashCommands(store);

        var append = commands.AppendAsync(captured);
        var select = commands.SelectAsync("B");
        store.Commit(appendFirst ? 0 : 1);
        store.Commit(appendFirst ? 1 : 0);
        await Task.WhenAll(append, select);

        Assert.Equal("B", store.State.ActiveId);
        foreach (var original in new[] { firstStash, secondStash })
        {
            var actual = Assert.Single(store.State.Stashes, stash => stash.Id == original.Id);
            if (original.Id == expectedTarget)
            {
                Assert.Equal<FixturePair>([.. original.Pairs, captured], actual.Pairs);
            }
            else
            {
                Assert.Same(original, actual);
            }
        }
    }

    private sealed class ControlledStore(FixtureState initial) : IFixtureStore
    {
        private readonly List<(Func<FixtureState, FixtureState> Update, TaskCompletionSource Receipt)> pending = [];

        public FixtureState State { get; private set; } = initial;

        public Task UpdateAsync(Func<FixtureState, FixtureState> update)
        {
            var receipt = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
            pending.Add((update, receipt));
            return receipt.Task;
        }

        public void Commit(int index)
        {
            var (update, receipt) = pending[index];
            State = update(State);
            receipt.SetResult();
        }
    }
}
