// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Tests.CaptureFoundation;

internal sealed record FixturePair(string Key, string Value);

internal sealed record FixtureStash(string Id, IReadOnlyList<FixturePair> Pairs);

internal sealed record FixtureState(string ActiveId, IReadOnlyList<FixtureStash> Stashes);

internal interface IFixtureStore
{
    Task UpdateAsync(Func<FixtureState, FixtureState> update);
}

internal sealed class FixtureStashCommands(IFixtureStore store)
{
    public Task AppendAsync(FixturePair pair) => store.UpdateAsync(state =>
        state with
        {
            Stashes = state.Stashes.Select(stash => stash.Id == state.ActiveId
                ? stash with { Pairs = [.. stash.Pairs, pair] }
                : stash).ToArray()
        });

    public Task SelectAsync(string stashId) => store.UpdateAsync(state =>
    {
        if (!state.Stashes.Any(stash => stash.Id == stashId))
        {
            throw new InvalidOperationException("The selected fixture stash does not exist.");
        }

        return state with { ActiveId = stashId };
    });
}
