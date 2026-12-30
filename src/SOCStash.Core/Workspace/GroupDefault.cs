// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Core.Workspace;

// The host matches document URLs. Only the winning group's setting can supply a default.
public sealed record GroupDefault(string Pattern, string? PreviousPattern, string Name, int Revision,
    OutcomeTemplate[] Items)
{
    private OutcomeTemplate? Resolve() => Items.FirstOrDefault(item => item.MatchesDefault(Name, Pattern));

    public StashReply Initialize(StashReply result, Stash target)
    {
        if (result.State is not { } state || target.CreationUrl is null || PreviousPattern == Pattern ||
            Resolve() is not { } template) return result;
        if (target.Notes is { Source.Length: > 0 })
            return result with { Insertion = Offer(state, target, template) };

        if (template.Bind(target).Draft is not { Source.Length: > 0 } draft) return result;
        var updated = target with { Notes = draft, NoteVersion = target.NoteVersion + 1 };
        return result with { State = StashCommands.Replace(state, updated) };
    }

    public Notebook? Confirm(StashState state, Stash target, DefaultInsertion expected, bool append) =>
        Resolve() is { } template && Offer(state, target, template) == expected
            ? template.Prepare(target).Bind(append).Draft
            : null;

    private DefaultInsertion Offer(StashState state, Stash target, OutcomeTemplate template) =>
        new(target.Id, state.ActiveId, target.CreationUrl!, target.NoteVersion, target.EvidenceRevision,
            Pattern, template.Name, Revision);
}

// A URL edit may target an inactive row. Keep the decision tied to both that row and the original selection.
public sealed record DefaultInsertion(Guid Id, Guid ActiveId, string Url, long NoteVersion, long EvidenceRevision,
    string Pattern, string Name, int Revision);
