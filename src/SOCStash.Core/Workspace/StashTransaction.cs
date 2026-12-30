// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Workspace;

public sealed class StashTransaction(TimeProvider clock)
{
    private readonly InsightTransaction _insights = new(clock);
    private readonly StashCommands _commands = new(clock);

    public StashReply Apply(StashState? state, StashRequest command)
    {
        var idleMinutes = StashCommands.IsValidIdleMinutes(command.IdleMinutes)
            ? command.IdleMinutes
            : StashCommands.DefaultIdleMinutes;
        var preview = command.Type is "stash-peek" or "stash-offer";
        var current = _commands.PruneExpired(state, idleMinutes);
        if (current is not null && !preview && command.Type != "stash-create")
            current = _commands.Read(current);

        var result = ResolveLabels(Execute(current, command), command.LabelFormat ?? "Stash {0}");
        if (current is not null && BreaksUnconfirmedReference(current, command, result))
            result = new(current, "Conflict");
        result = _insights.Record(state, command, result);
        // A closed sidebar can miss an entire activation cycle. Persist its revision
        // in the same transaction, including active undo which leaves CaptureCount intact.
        if (state is not null && result.State is { } next &&
            (state.ActiveId != next.ActiveId ||
             (command.Type == "stash-restore" && command.Id == next.ActiveId && result.Status == "Saved")))
            result = result with { State = next with { GroupRevision = state.GroupRevision + 1 } };

        var initialized = result.Initialized || (current is not null && current.ActiveId != state?.ActiveId);
        var nextExpiry = result.State?.Stashes
            .Where(stash => StashCommands.CanExpire(stash, result.State.ActiveId))
            .Select(stash => (DateTimeOffset?)stash.LastActivityAt).Min()?.AddMinutes(idleMinutes);
        return result with
        {
            Changed = !preview && !ReferenceEquals(state, result.State),
            Initialized = initialized,
            IdleMinutes = idleMinutes,
            NextExpiry = nextExpiry
        };
    }

    private static StashReply ResolveLabels(StashReply result, string format)
    {
        if (result.State is null) return result;
        var state = StashCommands.ResolveLabels(result.State, format);
        int DisplayNumber(int number) =>
            state.Stashes.FirstOrDefault(stash => stash.Number == number)?.FallbackNumber ?? number;

        return result with
        {
            State = state,
            StashNumber = result.StashNumber is int number ? DisplayNumber(number) : null,
            Offer = result.Offer is { } offer ? offer with { Number = DisplayNumber(offer.Number) } : null
        };
    }

    private StashReply Execute(StashState? state, StashRequest command)
    {
        if (command.Id != Guid.Empty && state?.Stashes.Any(stash => stash.Id == command.Id) != true)
            return new(state, "Missing");

        return command.Type switch
        {
            "stash-section" => Organize(state, command),
            "stash-insights" => _insights.Apply(state, command),
            "stash-note" or "stash-bookmarks" => SaveInvestigation(state, command),
            "stash-sweep" => new(state),
            "stash-read" => new(state ?? _commands.Create(null), Initialized: state is null),
            "stash-peek" => new(state ?? new StashState(Guid.Empty, [])),
            "stash-create" => Create(state, command),
            "stash-language" => state is not null && command.Language?.Apply(state, command.Id) is { } updated
                ? new(updated, "Saved")
                : new(state, "Conflict"),
            "stash-url-edit" => EditUrl(state, command),
            "stash-url-read" => ReadUrl(state, command),
            "stash-select" => new(_commands.Select(state ?? throw new InvalidOperationException(), command.Id)),
            "stash-pin" => new(_commands.SetPinned(
                state ?? throw new InvalidOperationException(), command.Id,
                command.Pinned ?? throw new ArgumentException("Missing pin state.")), "Saved"),
            "stash-rename" => Rename(state, command),
            "stash-offer" or "stash-resume" => Resume(state, command),
            "stash-delete-whole" => DeleteStash(state, command),
            "stash-append" => CaptureReply(_commands.Append(state,
                command.Draft ?? throw new ArgumentException("Missing capture draft."), command.Insight?.Group ?? "")),
            "stash-append-detected" => CaptureReply(_commands.AppendDetected(state,
                command.DetectedDraft ?? throw new ArgumentException("Missing detected capture draft."),
                command.Insight?.Group ?? "")),
            "stash-edit" or "stash-delete-duplicate" => Edit(state, command),
            "stash-delete" or "stash-restore" or "stash-clear" => Remove(state, command),
            _ => throw new ArgumentException("Unknown stash command.")
        };
    }

    private static bool BreaksUnconfirmedReference(StashState state, StashRequest command, StashReply reply)
    {
        if (reply.Status != "Saved" || reply.State is null ||
            command.Type is not ("stash-delete" or "stash-delete-duplicate" or "stash-clear" or "stash-restore"
                or "stash-section"))
            return false;
        var before = state.Stashes.Single(stash => stash.Id == command.Id);
        if (before.Notes is null || before.NoteVersion == command.NoteVersion) return false;
        var after = reply.State.Stashes.Single(stash => stash.Id == command.Id);
        var retained = after.Pairs.Select(pair => pair.Seq).ToHashSet();
        if (command.Section?.Action == "relink") return false;
        return before.Pairs.Any(pair => !retained.Contains(pair.Seq) && before.Notes.Uses(pair.Seq)) ||
            before.SubStashes.Any(section => before.Notes.Uses(section.Id) &&
                !after.SubStashes.Any(item => item.Id == section.Id));
    }

    private StashReply Organize(StashState? state, StashRequest command)
    {
        if (state?.Stashes.FirstOrDefault(item => item.Id == command.Id) is not { } target)
            return new(state, "Missing");
        if (command.Section?.Apply(target) is not { } updated) return new(state, "Conflict");
        return new(StashCommands.Replace(state, updated with { LastActivityAt = clock.GetUtcNow() }), "Saved");
    }

    private StashReply SaveInvestigation(StashState? state, StashRequest command)
    {
        if (state?.Stashes.FirstOrDefault(item => item.Id == command.Id) is not { } target)
            return new(state, "Missing");
        if (command.Type == "stash-bookmarks")
            return command.Bookmarks?.Apply(target) is { } updated
                ? new(StashCommands.Replace(state, updated), "Saved") : new(state, "Conflict");

        var note = command.Insertion is { } insertion
            ? command.GroupDefault?.Confirm(state, target, insertion, command.Append)
            : command.NoteVersion == target.NoteVersion ? command.Notes : null;
        if (note is null || !note.Valid(target.CaptureCount)) return new(state, "Conflict");
        var refreshed = note.Refresh(target.Pairs);
        if ((target.Notes ?? Notebook.Literal("")).SameContent(refreshed)) return new(state, "Saved");
        return new(StashCommands.Replace(state, target with
        {
            Notes = refreshed,
            NoteVersion = target.NoteVersion + 1,
            LastActivityAt = clock.GetUtcNow()
        }), "Saved");
    }

    private StashReply Create(StashState? state, StashRequest command)
    {
        var (next, stash, reused) = _commands.CreateOrSelect(state, command.CreationUrl, command.TabTitle);
        StashReply reply = new(next, reused ? "Reused" : "Created", stash.Number, StashName: stash.Name);
        return !reused && command.GroupDefault is { } group ? group.Initialize(reply, stash) : reply;
    }

    private static StashReply EditUrl(StashState? state, StashRequest command)
    {
        if (state is null) return new(null, "Missing");
        var draft = command.UrlEdit ?? throw new ArgumentException("Missing URL draft.");
        var result = StashCommands.EditUrl(state, command.Id, draft.ExpectedUrl, draft.ExpectedSource, draft.Url);
        StashReply reply = new(result.State, result.Status.ToString(), result.Owner?.Number,
            StashName: result.Owner?.Name);
        if (result.Status != StashUrlStatus.Saved || command.GroupDefault is not { } group) return reply;
        return group.Initialize(reply, result.State.Stashes.Single(stash => stash.Id == command.Id));
    }

    private StashReply Resume(StashState? state, StashRequest command)
    {
        if (state is null || StashResume.Find(state, command.CreationUrl) is not { } match)
            return new(state, "Missing");
        var stash = match.Stash;
        if (command.Type == "stash-offer")
            return new(state, Offer: new(stash.Id, stash.Number, stash.Name, stash.Pairs.Count,
                stash.LastActivityAt, match.Key));

        return stash.Id == command.Id ? new(_commands.Select(state, stash.Id), "Saved") : new(state, "Missing");
    }

    private static StashReply ReadUrl(StashState? state, StashRequest command)
    {
        var stash = state?.Stashes.FirstOrDefault(item => item.Id == command.Id);
        return stash?.CreationUrl is { } url && url == command.CreationUrl
            ? new(state, "Saved", CreationUrl: url)
            : new(state, "Missing");
    }

    private StashReply Rename(StashState? state, StashRequest command)
    {
        var draft = command.Rename ?? throw new ArgumentException("Missing rename draft.");
        var result = _commands.Rename(state, command.Id, draft.ExpectedName, draft.Name);
        return new(result.State, result.Status.ToString());
    }

    private StashReply DeleteStash(StashState? state, StashRequest command)
    {
        if (state is null) return new(null, "Missing");
        var expected = command.Deletion ?? throw new ArgumentException("Missing stash confirmation.");
        var result = _commands.DeleteStash(state, command.Id, expected);
        return new(result.State, result.Status.ToString(), Initialized: result.Initialized);
    }

    private static StashReply CaptureReply(CaptureResult result)
    {
        var name = result.State?.Stashes.FirstOrDefault(stash => stash.Number == result.StashNumber)?.Name;
        return new(result.State, result.Status.ToString(), result.StashNumber, result.Initialized, StashName: name);
    }

    private StashReply Edit(StashState? state, StashRequest command)
    {
        var current = state ?? throw new InvalidOperationException("Missing stash state.");
        var edit = command.Edit ?? throw new ArgumentException("Missing edit draft.");
        var result = command.Type == "stash-edit"
            ? _commands.Edit(current, command.Id, edit.Seq, edit.ExpectedKey, edit.ExpectedValue, edit.Key, edit.Value)
            : _commands.DeleteDuplicate(current, command.Id, edit.Seq, edit.ExpectedKey, edit.ExpectedValue,
                edit.Key, edit.Value);
        return new(result.State, result.Status.ToString());
    }

    private StashReply Remove(StashState? state, StashRequest command)
    {
        var current = state ?? throw new InvalidOperationException("Missing stash state.");
        var result = command.Type switch
        {
            "stash-delete" => _commands.DeletePair(current, command.Id,
                command.Pair ?? throw new ArgumentException("Missing pair.")),
            "stash-restore" => _commands.RestorePair(current, command.Id,
                command.Pair ?? throw new ArgumentException("Missing pair.")),
            _ => _commands.ClearPairs(current, command.Id,
                command.Pairs ?? throw new ArgumentException("Missing pairs."))
        };
        return new(result.State, result.Status.ToString(), RemovedPair: result.RemovedPair);
    }
}
