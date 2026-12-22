// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Versioning;
using System.Text.Json;
using System.Text.Json.Serialization;
using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;

namespace SOCStash.Firefox.Stashes;

[SupportedOSPlatform("browser")]
public static partial class StashDispatch
{
    private static readonly StashCommands Commands = new(TimeProvider.System);

    [JSExport]
    public static string Apply(string json, string commandJson)
    {
        var state = JsonSerializer.Deserialize(json, StashJson.Default.StashState);
        var command = JsonSerializer.Deserialize(commandJson, StashJson.Default.StashRequest)
            ?? throw new JsonException("Missing stash command.");

        var idleMinutes = StashCommands.IsValidIdleMinutes(command.IdleMinutes)
            ? command.IdleMinutes
            : StashCommands.DefaultIdleMinutes;
        var current = Commands.PruneExpired(state, idleMinutes);
        if (current is not null && command.Type is not ("stash-create" or "stash-peek" or "stash-offer"))
            current = Commands.Read(current);

        var result = ResolveLabels(Execute(current, command), command.LabelFormat ?? "Stash {0}");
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
        return JsonSerializer.Serialize(result with
        {
            Changed = command.Type is not ("stash-peek" or "stash-offer") && !ReferenceEquals(state, result.State),
            Initialized = initialized,
            IdleMinutes = idleMinutes,
            NextExpiry = nextExpiry
        }, StashJson.Default.StashReply);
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

    private static StashReply Execute(StashState? state, StashRequest command)
    {
        if (command.Id != Guid.Empty && state?.Stashes.Any(stash => stash.Id == command.Id) != true)
            return new(state, "Missing");

        return command.Type switch
        {
            "stash-sweep" => new(state),
            "stash-read" => new(Commands.Read(state), Initialized: state is null),
            "stash-peek" => new(state ?? new StashState(Guid.Empty, [])),
            "stash-create" => Create(state, command.CreationUrl),
            "stash-language" => state is not null && command.Language?.Apply(state, command.Id) is { } updated
                ? new(updated, "Saved")
                : new(state, "Conflict"),
            "stash-url-edit" => EditUrl(state, command),
            "stash-url-read" => ReadUrl(state, command),
            "stash-select" => new(Commands.Select(state ?? throw new InvalidOperationException(), command.Id)),
            "stash-pin" => new(Commands.SetPinned(state ?? throw new InvalidOperationException(), command.Id,
                command.Pinned ?? throw new JsonException("Missing pin state.")), "Saved"),
            "stash-rename" => Rename(state, command),
            "stash-offer" or "stash-resume" => Resume(state, command),
            "stash-delete-whole" => DeleteStash(state, command),
            "stash-append" => Append(state, command.Draft ?? throw new JsonException("Missing capture draft.")),
            "stash-append-detected" => AppendDetected(state,
                command.DetectedDraft ?? throw new JsonException("Missing detected capture draft.")),
            "stash-edit" or "stash-delete-duplicate" => Edit(state, command),
            "stash-delete" or "stash-restore" or "stash-clear" => Remove(state, command),
            _ => throw new JsonException("Unknown stash command.")
        };
    }

    private static StashReply Create(StashState? state, string? url)
    {
        var (next, stash, reused) = Commands.CreateOrSelect(state, url);
        return new(next, reused ? "Reused" : "Created", stash.Number, StashName: stash.Name);
    }

    private static StashReply EditUrl(StashState? state, StashRequest command)
    {
        if (state is null) return new(null, "Missing");
        var draft = command.UrlEdit ?? throw new JsonException("Missing URL draft.");
        var result = StashCommands.EditUrl(state, command.Id, draft.ExpectedUrl, draft.ExpectedSource, draft.Url);
        return new(result.State, result.Status.ToString(), result.Owner?.Number, StashName: result.Owner?.Name);
    }

    private static StashReply Resume(StashState? state, StashRequest command)
    {
        var stash = StashResume.Find(state, command.CreationUrl);
        if (stash is null || state is null) return new(state, "Missing");
        if (command.Type == "stash-offer")
            return new(state, Offer: new(stash.Id, stash.Number, stash.Name, stash.Pairs.Count, stash.LastActivityAt));

        return stash.Id == command.Id ? new(Commands.Select(state, stash.Id), "Saved") : new(state, "Missing");
    }

    private static StashReply ReadUrl(StashState? state, StashRequest command)
    {
        var stash = state?.Stashes.FirstOrDefault(item => item.Id == command.Id);
        return stash?.CreationUrl is { } url && url == command.CreationUrl
            ? new(state, "Saved", CreationUrl: url)
            : new(state, "Missing");
    }

    private static StashReply Append(StashState? state, CaptureDraft draft)
    {
        var result = Commands.Append(state, draft);
        return CaptureReply(result);
    }

    private static StashReply Rename(StashState? state, StashRequest command)
    {
        var draft = command.Rename ?? throw new JsonException("Missing rename draft.");
        var result = Commands.Rename(state, command.Id, draft.ExpectedName, draft.Name);
        return new(result.State, result.Status.ToString());
    }

    private static StashReply DeleteStash(StashState? state, StashRequest command)
    {
        if (state is null) return new(null, "Missing");
        var expected = command.Deletion ?? throw new JsonException("Missing stash confirmation.");
        var result = Commands.DeleteStash(state, command.Id, expected);
        return new(result.State, result.Status.ToString(), Initialized: result.Initialized);
    }

    private static StashReply AppendDetected(StashState? state, DetectedCaptureDraft draft)
    {
        var result = Commands.AppendDetected(state, draft);
        return CaptureReply(result);
    }

    private static StashReply CaptureReply(CaptureResult result)
    {
        var name = result.State?.Stashes.FirstOrDefault(stash => stash.Number == result.StashNumber)?.Name;
        return new(result.State, result.Status.ToString(), result.StashNumber, result.Initialized, StashName: name);
    }

    private static StashReply Edit(StashState? state, StashRequest command)
    {
        var current = state ?? throw new InvalidOperationException("Missing stash state.");
        var edit = command.Edit ?? throw new JsonException("Missing edit draft.");
        var result = command.Type == "stash-edit"
            ? Commands.Edit(current, command.Id, edit.Seq, edit.ExpectedKey, edit.ExpectedValue, edit.Key, edit.Value)
            : Commands.DeleteDuplicate(current, command.Id, edit.Seq, edit.ExpectedKey, edit.ExpectedValue,
                edit.Key, edit.Value);
        return new(result.State, result.Status.ToString());
    }

    private static StashReply Remove(StashState? state, StashRequest command)
    {
        var current = state ?? throw new InvalidOperationException("Missing stash state.");
        var result = command.Type switch
        {
            "stash-delete" => Commands.DeletePair(current, command.Id,
                command.Pair ?? throw new JsonException("Missing pair.")),
            "stash-restore" => Commands.RestorePair(current, command.Id,
                command.Pair ?? throw new JsonException("Missing pair.")),
            _ => Commands.ClearPairs(current, command.Id,
                command.Pairs ?? throw new JsonException("Missing pairs."))
        };
        return new(result.State, result.Status.ToString(), RemovedPair: result.RemovedPair);
    }
}

internal sealed record EditDraft(int Seq, string ExpectedKey, string ExpectedValue, string Key, string Value);
internal sealed record RenameDraft(string? ExpectedName, string Name);
internal sealed record UrlEditDraft(string? ExpectedUrl, string? ExpectedSource, string? Url);
internal sealed record StashRequest(string Type, Guid Id, CaptureDraft? Draft, EditDraft? Edit,
    DetectedCaptureDraft? DetectedDraft, CapturedPair? Pair, IReadOnlyList<CapturedPair>? Pairs, RenameDraft? Rename,
    bool? Pinned, int IdleMinutes, StashDeletion? Deletion, string? CreationUrl, UrlEditDraft? UrlEdit,
    LanguageEdit? Language, string? LabelFormat);

internal sealed record ResumeOffer(Guid Id, int Number, string? Name, int Count, DateTimeOffset Activity);

internal sealed record StashReply(
    StashState? State,
    string? Status = null,
    int? StashNumber = null,
    bool Initialized = false,
    bool Changed = false,
    CapturedPair? RemovedPair = null,
    string? StashName = null,
    int IdleMinutes = 0,
    DateTimeOffset? NextExpiry = null,
    string? CreationUrl = null,
    ResumeOffer? Offer = null);

[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(StashState))]
[JsonSerializable(typeof(StashRequest))]
[JsonSerializable(typeof(StashReply))]
internal sealed partial class StashJson : JsonSerializerContext;
