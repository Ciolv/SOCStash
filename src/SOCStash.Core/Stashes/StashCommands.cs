// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Globalization;
using System.Text;

namespace SOCStash.Core.Stashes;

public sealed class StashCommands(TimeProvider clock)
{
    internal const int NameLimit = 64;
    public const int DefaultIdleMinutes = 180;
    public const int MinimumIdleMinutes = 1;
    public const int MaximumIdleMinutes = 1440;

    public static bool IsValidIdleMinutes(int minutes) => minutes is >= MinimumIdleMinutes and <= MaximumIdleMinutes;

    public StashState Read(StashState? state) =>
        state is not null && state.Stashes.Any(stash => stash.Id == state.ActiveId) ? state : Create(state);

    public static bool CanExpire(Stash stash, Guid activeId) =>
        !stash.Pinned && (stash.Id != activeId || stash.Pairs.Count > 0);

    public StashState? PruneExpired(StashState? state, int idleMinutes)
    {
        if (state is null) return null;

        var cutoff = clock.GetUtcNow() - TimeSpan.FromMinutes(idleMinutes);
        var retained = state.Stashes
            .Where(stash => !CanExpire(stash, state.ActiveId) || stash.LastActivityAt >= cutoff).ToArray();
        if (retained.Length == state.Stashes.Count) return state;

        return state with { Stashes = retained, LastIssuedNumber = LastIssuedNumber(state) };
    }

    private static int LastIssuedNumber(StashState? state) => state is { LastIssuedNumber: > 0 }
        ? state.LastIssuedNumber
        : state?.Stashes.Select(stash => stash.Number).DefaultIfEmpty().Max() ?? 0;

    // A named stash keeps its fallback so clearing its name cannot take another stash's label.
    private static int HighestFallback(IEnumerable<Stash> stashes) =>
        stashes.Select(stash => stash.FallbackNumber ?? stash.Number).DefaultIfEmpty().Max();

    public static StashState ResolveLabels(StashState state, string format)
    {
        var names = state.Stashes.Select(stash => stash.Name).OfType<string>().ToHashSet(StringComparer.Ordinal);
        if (names.Count == 0 || !format.Contains("{0}", StringComparison.Ordinal)) return state;

        string Label(int number) => format.Replace("{0}", number.ToString(CultureInfo.InvariantCulture),
            StringComparison.Ordinal);

        var last = HighestFallback(state.Stashes);
        Stash[]? updated = null;
        for (var index = 0; index < state.Stashes.Count; index++)
        {
            var stash = state.Stashes[index];
            if (stash.Name is not null || !names.Contains(Label(stash.FallbackNumber ?? stash.Number))) continue;

            do { last = checked(last + 1); } while (names.Contains(Label(last)));
            updated ??= state.Stashes.ToArray();
            updated[index] = stash with { FallbackNumber = last };
        }

        return updated is null ? state : state with { Stashes = updated };
    }

    public StashState Create(StashState? state) => CreateNew(state, null);

    public (StashState State, Stash Stash, bool Reused) CreateOrSelect(
        StashState? state, string? url, string? tabTitle = null)
    {
        var original = url;
        var root = KibanaCase.Root(url);
        url = root?.OriginalString ?? url;
        // Older libraries can contain one owner per case tab. Never merge those investigations.
        var owner = state?.Stashes.Where(stash => Owns(stash, url))
            .OrderByDescending(stash => stash.Id == state.ActiveId)
            .ThenByDescending(stash => stash.CreationUrl == original).FirstOrDefault();
        if (state is not null && owner is not null)
        {
            var selected = Select(state, owner.Id);
            return (selected, selected.Stashes.Single(stash => stash.Id == owner.Id), true);
        }

        var created = CreateNew(state, url);
        if (root is not null && KibanaCase.InitialName(tabTitle) is { } name)
            created = Replace(created, created.Stashes[^1] with { Name = name });
        return (created, created.Stashes[^1], false);
    }

    public static string? NormalizeUrl(string? url) => KibanaCase.Normalize(url);

    private static bool Owns(Stash stash, string? url) =>
        url is not null && NormalizeUrl(stash.CreationUrl) == url;

    private StashState CreateNew(StashState? state, string? url)
    {
        var existing = state?.Stashes ?? [];
        var number = checked(LastIssuedNumber(state) + 1);
        var fallback = checked(HighestFallback(existing) + 1);
        var now = clock.GetUtcNow();
        var stash = new Stash(Guid.NewGuid(), number, now, [],
            CreationUrl: url, CreationUrlSource: url is null ? null : "observed",
            FallbackNumber: fallback == number ? null : fallback, CreatedAt: now);
        return new StashState(stash.Id, [.. existing, stash], number) { Insights = state?.Insights };
    }

    public static StashUrlResult EditUrl(
        StashState state, Guid id, string? expectedUrl, string? expectedSource, string? url)
    {
        var stash = state.Stashes.FirstOrDefault(item => item.Id == id);
        if (stash is null) return new(state, StashUrlStatus.Missing);
        if (stash.CreationUrl != expectedUrl || stash.CreationUrlSource != expectedSource)
            return new(state, StashUrlStatus.Conflict);

        url = NormalizeUrl(url);
        var owner = state.Stashes.FirstOrDefault(item => item.Id != id && Owns(item, url));
        if (owner is not null) return new(state, StashUrlStatus.Owned, owner);

        var updated = stash with { CreationUrl = url, CreationUrlSource = url is null ? null : "user" };
        return new(updated == stash ? state : Replace(state, updated), StashUrlStatus.Saved);
    }

    public StashDeletionResult DeleteStash(StashState state, Guid id, StashDeletion expected)
    {
        var target = state.Stashes.FirstOrDefault(stash => stash.Id == id);
        if (target is null) return new(StashDeletionStatus.Missing, state);

        var active = id == state.ActiveId;
        if (active != expected.Active || target.Name != expected.Name || target.Pinned != expected.Pinned ||
            target.CreationUrl != expected.CreationUrl || target.CreationUrlSource != expected.CreationUrlSource ||
            (expected.EvidenceRevision is { } revision && revision != target.EvidenceRevision) ||
            !target.Pairs.SequenceEqual(expected.Pairs) || target.NoteVersion != expected.NoteVersion ||
            !target.Bookmarks.SequenceEqual(expected.Bookmarks ?? []))
            return new(StashDeletionStatus.Conflict, state);

        var remaining = state with
        {
            LastIssuedNumber = LastIssuedNumber(state),
            Stashes = state.Stashes.Where(stash => stash.Id != id).ToArray()
        };
        return new(StashDeletionStatus.Saved, active ? Create(remaining) : remaining, Initialized: active);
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

    public StashState SetPinned(StashState state, Guid id, bool pinned)
    {
        var stash = state.Stashes.FirstOrDefault(item => item.Id == id);
        return stash is null || stash.Pinned == pinned
            ? state
            : Replace(state, stash with { Pinned = pinned, LastActivityAt = clock.GetUtcNow() });
    }

    public RenameResult Rename(StashState? state, Guid id, string? expectedName, string proposedName)
    {
        var stash = state?.Stashes.FirstOrDefault(item => item.Id == id);
        if (state is null || stash is null || stash.Name != expectedName)
            return new(RenameStatus.Conflict, state);

        var name = proposedName.Trim();
        if (name.EnumerateRunes().Count() > NameLimit || name.IndexOfAny(['\r', '\n', '\v', '\f', '\u0085',
            '\u2028', '\u2029']) >= 0)
            return new(RenameStatus.InvalidName, state);

        var normalized = name.Length == 0 ? null : name;
        if (normalized == stash.Name)
            return new(RenameStatus.Saved, state);

        var updated = stash with { Name = normalized, LastActivityAt = clock.GetUtcNow() };
        return new(RenameStatus.Saved, Replace(state, updated));
    }

    public CaptureResult Append(StashState? state, CaptureDraft draft, string group = "")
    {
        var normalized = draft with { Key = draft.Key.Trim(), Value = draft.Value.Trim() };
        if (Validate(normalized) is { } error)
        {
            return new CaptureResult(error, state);
        }

        return AppendValidated(Read(state), normalized, state is null, "selection", group);
    }

    public CaptureResult AppendDetected(StashState? state, DetectedCaptureDraft draft, string group = "") =>
        AppendField(state, draft, automatic: false, group);

    internal CaptureResult AppendField(StashState? state, DetectedCaptureDraft draft, bool automatic,
        string group = "")
    {
        var key = draft.Key.Trim();
        // Automatic candidates use the normalized display key from the recommendation list.
        if (!automatic && key.EndsWith(':')) key = key[..^1].TrimEnd();
        var normalized = new CaptureDraft(key, draft.Value.Trim(), draft.SourceUrl, draft.PageTitle,
            draft.RawType, draft.Source);
        if (Validate(normalized) is { } error) return new(error, state);
        return AppendValidated(Read(state), normalized, state is null, automatic ? "automatic" : "click", group);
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

        if (pair.Trace?.Independent == true && pair.Key == draft.Key && pair.Value == draft.Value)
            return new(EditStatus.Saved, state);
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
        if (original.Trace is { } trace)
        {
            var members = trace.Members.Where(id => stash.SubStashes.Any(item => item.Id == id)).ToArray();
            original = original with { Trace = trace with { Members = members } };
        }
        var retained = stash.Pairs.AsEnumerable();
        if (original.Trace?.Independent != true && stash.Pairs.FirstOrDefault(pair =>
            pair.Key == original.Key && pair.Value == original.Value) is { } duplicate)
        {
            // A deliberate split after deletion has no unambiguous merge target.
            if (duplicate.Trace?.Independent == true) return new(EditStatus.Conflict, state);
            retained = retained.Where(pair => pair.Seq != duplicate.Seq);
            if (original.Trace is not null || duplicate.Trace is not null)
                original = original with
                {
                    Trace = FieldTrace.Of(original).Merge(FieldTrace.Of(duplicate), original.Seq, restoring: true)
                };
        }
        return UpdatePairs(state, stash, retained.Append(original).OrderBy(pair => pair.Seq));
    }

    private EditResult UpdatePairs(StashState state, Stash stash, IEnumerable<CapturedPair> pairs) =>
        new(EditStatus.Saved, Replace(state, stash with
        {
            Pairs = Renumber(pairs),
            LastActivityAt = clock.GetUtcNow()
        }));

    internal static CapturedPair[] Renumber(IEnumerable<CapturedPair> pairs) =>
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
        string method, string group)
    {
        var current = state.Stashes.Single(stash => stash.Id == state.ActiveId);
        var automatic = method == "automatic";
        var policy = (state.Insights ?? CaptureInsights.Empty).ForGroup(group);
        var capture = AlertCapture.Resolve(current, draft, policy, automatic);
        var (stash, section) = capture?.Destination(current) ?? (current, null);
        var existing = stash.Pairs.Where(pair => pair.Key == draft.Key && pair.Value == draft.Value).ToArray();
        var match = section is { } id ? Array.Find(existing, pair => pair.Trace?.Members.Contains(id) == true) : null;
        match ??= existing.FirstOrDefault();
        if (match is not null && (capture is null ||
            (automatic && section.HasValue && match.Trace?.Blocked.Contains(section.Value) == true)))
            return new(CaptureStatus.Duplicate, state, stash.Number);

        var now = clock.GetUtcNow();
        var pair = match ?? new CapturedPair(draft.Key, draft.Value, checked(stash.CaptureCount + 1),
            stash.Pairs.Count + 1, now, draft.SourceUrl, draft.PageTitle, method,
            DeclaredType: DeclaredType.From(draft.RawType));

        if (capture is not null)
        {
            var origin = new FieldOrigin(pair.Seq, draft.SourceUrl, draft.PageTitle, method, now, capture.Source);
            var trace = match is null ? new FieldTrace([], [], [origin]) : capture.Record(FieldTrace.Of(pair), origin);
            if (section is { } target) trace = trace.Add(target);
            pair = pair with { Trace = trace };
        }
        if (match == pair && ReferenceEquals(stash, current))
            return new(CaptureStatus.Duplicate, state, stash.Number);

        var updated = SavePair(stash, pair, match, section, now, automatic);
        return new(CaptureStatus.Saved, Replace(state, updated), stash.Number, initialized);
    }

    private static Stash SavePair(Stash stash, CapturedPair pair, CapturedPair? match, Guid? section,
        DateTimeOffset now, bool automatic)
    {
        var updated = stash with
        {
            LastActivityAt = now,
            CaptureCount = Math.Max(stash.CaptureCount, pair.Seq),
            Pairs = match is null ? [.. stash.Pairs, pair]
                : stash.Pairs.Select(item => item.Seq == pair.Seq ? pair : item).ToArray()
        };
        if (!automatic)
            updated = updated with
            {
                ManualRevision = stash.ManualRevision + 1,
                LastManualSeq = pair.Seq,
                LastManualSection = section
            };
        else if (section is null && match is null && stash.ParentCollapsed)
            updated = updated with { ParentUnread = true };
        else if (section is { } destination && match?.Trace?.Members.Contains(destination) != true)
            updated = updated with
            {
                SubStashes = stash.SubStashes.Select(item => item.Id == destination && item.Collapsed
                    ? item with { Unread = true } : item).ToArray()
            };
        return updated;
    }

    internal static StashState Replace(StashState state, Stash replacement)
    {
        var previous = state.Stashes.Single(stash => stash.Id == replacement.Id);
        // The parent heading disappears when empty and when the stash returns to a flat list.
        if (replacement.ParentCollapsed && !replacement.ShowsParent())
            replacement = replacement.Expand(null);
        if (previous.ParentCollapsed != replacement.ParentCollapsed ||
            previous.ParentUnread != replacement.ParentUnread ||
            !ReferenceEquals(previous.Pairs, replacement.Pairs) ||
            !ReferenceEquals(previous.SubStashes, replacement.SubStashes))
            replacement = AlertCapture.UpdateRules(replacement) with
            {
                EvidenceRevision = previous.EvidenceRevision + 1
            };
        if (replacement.Notes is { } note)
        {
            var refreshed = note.Refresh(replacement.Pairs);
            if (!note.SameContent(refreshed))
                replacement = replacement with { Notes = refreshed, NoteVersion = replacement.NoteVersion + 1 };
        }
        return state with
        {
            Stashes = state.Stashes.Select(stash => stash.Id == replacement.Id ? replacement : stash).ToArray()
        };
    }
}
