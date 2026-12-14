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
        var lastIssued = state is { LastIssuedNumber: > 0 }
            ? state.LastIssuedNumber
            : existing.Select(stash => stash.Number).DefaultIfEmpty().Max();
        var number = checked(lastIssued + 1);
        var stash = new Stash(Guid.NewGuid(), number, clock.GetUtcNow(), []);
        return new StashState(stash.Id, [.. existing, stash], number);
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

    public RenameResult Rename(StashState? state, Guid id, string? expectedName, string proposedName)
    {
        var stash = state?.Stashes.FirstOrDefault(item => item.Id == id);
        if (state is null || stash is null || stash.Name != expectedName)
            return new(RenameStatus.Conflict, state);

        var name = proposedName.Trim();
        if (name.EnumerateRunes().Count() > 64 || name.IndexOfAny(['\r', '\n', '\v', '\f', '\u0085',
            '\u2028', '\u2029']) >= 0)
            return new(RenameStatus.InvalidName, state);

        var normalized = name.Length == 0 ? null : name;
        if (normalized == stash.Name)
            return new(RenameStatus.Saved, state);

        var updated = stash with { Name = normalized, LastActivityAt = clock.GetUtcNow() };
        return new(RenameStatus.Saved, Replace(state, updated));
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

    public CaptureResult AppendDetected(StashState? state, DetectedCaptureDraft draft)
    {
        var key = draft.Key.Trim();
        if (key.EndsWith(':')) key = key[..^1].TrimEnd();
        var normalized = new CaptureDraft(key, draft.Value.Trim(), draft.SourceUrl, draft.PageTitle);
        if (Validate(normalized) is { } error) return new(error, state);
        var category = draft.TypeCategory is "text" or "number" or "boolean" or "date"
            ? draft.TypeCategory : "unknown";
        var declared = new DeclaredType(draft.RawType, draft.RawType is null ? "unknown" : category);
        return AppendValidated(Read(state), normalized, state is null, "click", declared);
    }

    public EditResult Edit(StashState state, Guid stashId, int seq, string expectedKey, string expectedValue,
        string key, string value)
    {
        var stash = state.Stashes.FirstOrDefault(item => item.Id == stashId);
        var pair = stash?.Pairs.FirstOrDefault(item => item.Seq == seq);
        if (pair is null || pair.Key != expectedKey || pair.Value != expectedValue)
        {
            return new(EditStatus.Conflict, state);
        }

        var draft = new CaptureDraft(key.Trim(), value.Trim(), pair.SourceUrl, pair.PageTitle);
        var error = Validate(draft);
        if (error is not null)
        {
            return new(error switch
            {
                CaptureStatus.InvalidKey => EditStatus.InvalidKey,
                CaptureStatus.EmptyValue => EditStatus.EmptyValue,
                _ => EditStatus.ValueTooLarge
            }, state);
        }

        if (stash!.Pairs.Any(item => item.Seq != seq && item.Key == draft.Key && item.Value == draft.Value))
        {
            return new(EditStatus.Duplicate, state);
        }

        var now = clock.GetUtcNow();
        var edited = pair with { Key = draft.Key, Value = draft.Value, ModifiedAt = now };
        var updated = stash with
        {
            LastActivityAt = now,
            Pairs = stash.Pairs.Select(item => item.Seq == seq ? edited : item).ToArray()
        };
        return new(EditStatus.Saved, Replace(state, updated));
    }

    public EditResult DeleteDuplicate(StashState state, Guid stashId, int seq, string expectedKey,
        string expectedValue, string proposedKey, string proposedValue)
    {
        var stash = state.Stashes.FirstOrDefault(item => item.Id == stashId);
        var pair = stash?.Pairs.FirstOrDefault(item => item.Seq == seq);
        if (pair is null || pair.Key != expectedKey || pair.Value != expectedValue ||
            !stash!.Pairs.Any(item => item.Seq != seq && item.Key == proposedKey.Trim() &&
                item.Value == proposedValue.Trim()))
        {
            return new(EditStatus.Conflict, state);
        }

        return UpdatePairs(state, stash, stash.Pairs.Where(item => item.Seq != seq).OrderBy(item => item.Position));
    }

    public EditResult DeletePair(StashState state, Guid stashId, CapturedPair expected)
    {
        var stash = state.Stashes.FirstOrDefault(item => item.Id == stashId);
        var current = stash?.Pairs.FirstOrDefault(pair => pair.Seq == expected.Seq);
        // A concurrent deletion can move this pair without changing what the analyst chose to remove.
        if (stash is null || current is null || current != (expected with { Position = current.Position }))
            return new(EditStatus.Conflict, state);
        var remaining = stash.Pairs.Where(pair => pair.Seq != expected.Seq).OrderBy(pair => pair.Position);
        return UpdatePairs(state, stash, remaining)
            with
        { RemovedPair = current };
    }

    public EditResult ClearPairs(StashState state, Guid stashId, IReadOnlyList<CapturedPair> expected)
    {
        var stash = state.Stashes.FirstOrDefault(item => item.Id == stashId);
        if (stash is null || expected.Count == 0 || !stash.Pairs.SequenceEqual(expected))
            return new(EditStatus.Conflict, state);
        return UpdatePairs(state, stash, []);
    }

    public EditResult RestorePair(StashState state, Guid stashId, CapturedPair original)
    {
        var stash = state.Stashes.FirstOrDefault(item => item.Id == stashId);
        if (stash is null || original.Seq < 1 || original.Seq > stash.CaptureCount ||
            stash.Pairs.Any(pair => pair.Seq == original.Seq))
            return new(EditStatus.Conflict, state);
        var pairs = stash.Pairs.Where(pair => pair.Key != original.Key || pair.Value != original.Value)
            .Append(original);
        return UpdatePairs(state, stash, pairs.OrderBy(pair => pair.Seq));
    }

    private EditResult UpdatePairs(StashState state, Stash stash, IEnumerable<CapturedPair> pairs) =>
        new(EditStatus.Saved, Replace(state, stash with
        {
            Pairs = Renumber(pairs),
            LastActivityAt = clock.GetUtcNow()
        }));

    private static CapturedPair[] Renumber(IEnumerable<CapturedPair> pairs) =>
        pairs.Select((pair, index) => pair with { Position = index + 1 }).ToArray();

    private static CaptureStatus? Validate(CaptureDraft draft) => draft switch
    {
        { Value.Length: 0 } => CaptureStatus.EmptyValue,
        _ when Encoding.UTF8.GetByteCount(draft.Value) > 8192 => CaptureStatus.ValueTooLarge,
        _ when draft.Key.Length is 0 or > 128 ||
            draft.Key.Any(character => char.IsWhiteSpace(character) && character != ' ')
            => CaptureStatus.InvalidKey,
        _ => null
    };

    private CaptureResult AppendValidated(StashState state, CaptureDraft draft, bool initialized,
        string method = "selection", DeclaredType? declaredType = null)
    {
        var stash = state.Stashes.Single(stash => stash.Id == state.ActiveId);
        if (stash.Pairs.Any(pair => pair.Key == draft.Key && pair.Value == draft.Value))
        {
            return new CaptureResult(CaptureStatus.Duplicate, state, stash.Number);
        }

        return SavePair(state, stash, draft, initialized, method, declaredType);
    }

    private CaptureResult SavePair(StashState state, Stash stash, CaptureDraft draft, bool initialized,
        string method, DeclaredType? declaredType)
    {
        var now = clock.GetUtcNow();
        var position = stash.Pairs.Count + 1;
        var seq = stash.CaptureCount + 1;
        var pair = new CapturedPair(draft.Key, draft.Value, seq, position, now, draft.SourceUrl, draft.PageTitle,
            method, DeclaredType: declaredType);
        var updated = stash with { LastActivityAt = now, Pairs = [.. stash.Pairs, pair], CaptureCount = seq };
        return new(CaptureStatus.Saved, Replace(state, updated), stash.Number, initialized);
    }

    private static StashState Replace(StashState state, Stash replacement) =>
        state with
        {
            Stashes = state.Stashes.Select(stash => stash.Id == replacement.Id ? replacement : stash).ToArray()
        };
}
