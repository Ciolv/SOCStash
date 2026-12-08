// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text;

namespace SOCStash.Core.Stashes;

public sealed class StashCommands(TimeProvider clock)
{
    public StashState Read(StashState? state) => state ?? Create(null);

    public StashState Create(StashState? state)
    {
        var existing = state?.Stashes ?? [];
        var number = existing.Count == 0 ? 1 : existing.Max(stash => stash.Number) + 1;
        var stash = new Stash(Guid.NewGuid(), number, clock.GetUtcNow(), []);
        return new StashState(stash.Id, [.. existing, stash]);
    }

    public StashState Select(StashState state, Guid id)
    {
        var selected = state.Stashes.Single(stash => stash.Id == id);
        if (state.ActiveId != id)
        {
            state = Replace(state, selected with { LastActivityAt = clock.GetUtcNow() }) with { ActiveId = id };
        }

        return state;
    }

    public CaptureResult Append(StashState? state, CaptureDraft draft)
    {
        var normalized = draft with { Key = draft.Key.Trim(), Value = draft.Value.Trim() };
        if (Validate(normalized) is { } error)
        {
            return new CaptureResult(error, state);
        }

        return AppendValidated(Read(state), normalized, state is null);
    }

    private static CaptureStatus? Validate(CaptureDraft draft) => draft switch
    {
        { Value.Length: 0 } => CaptureStatus.EmptyValue,
        _ when Encoding.UTF8.GetByteCount(draft.Value) > 8192 => CaptureStatus.ValueTooLarge,
        _ when draft.Key.Length is 0 or > 128 || draft.Key.Any(char.IsWhiteSpace) => CaptureStatus.InvalidKey,
        _ => null
    };

    private CaptureResult AppendValidated(StashState state, CaptureDraft draft, bool initialized)
    {
        var stash = state.Stashes.Single(stash => stash.Id == state.ActiveId);
        if (stash.Pairs.Any(pair => pair.Key == draft.Key && pair.Value == draft.Value))
        {
            return new CaptureResult(CaptureStatus.Duplicate, state, stash.Number);
        }

        return SavePair(state, stash, draft, initialized);
    }

    private CaptureResult SavePair(StashState state, Stash stash, CaptureDraft draft, bool initialized)
    {
        var now = clock.GetUtcNow();
        var position = stash.Pairs.Count + 1;
        var seq = stash.CaptureCount + 1;
        var pair = new CapturedPair(draft.Key, draft.Value, seq, position, now, draft.SourceUrl, draft.PageTitle, "selection");
        var updated = stash with { LastActivityAt = now, Pairs = [.. stash.Pairs, pair], CaptureCount = seq };
        return new(CaptureStatus.Saved, Replace(state, updated), stash.Number, initialized);
    }

    private static StashState Replace(StashState state, Stash replacement) =>
        state with
        {
            Stashes = state.Stashes.Select(stash => stash.Id == replacement.Id ? replacement : stash).ToArray()
        };
}
