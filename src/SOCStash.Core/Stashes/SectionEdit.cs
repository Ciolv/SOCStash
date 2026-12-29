// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using System.Text;

namespace SOCStash.Core.Stashes;

public sealed record SectionEdit(string Action, long Revision, Guid? From = null, Guid? To = null,
    int Seq = 0, string? Name = null, int Other = 0, Stash? Previous = null)
{
    internal Stash? Apply(Stash stash)
    {
        if (Revision != stash.EvidenceRevision) return null;
        var section = Array.Find(stash.SubStashes, item => item.Id == From);
        var pair = stash.Pairs.FirstOrDefault(item => item.Seq == Seq);
        if (From.HasValue && section is null && Action != "restore-section") return null;
        if (To.HasValue && !stash.SubStashes.Any(item => item.Id == To)) return null;

        return Action switch
        {
            "create" => Create(stash),
            "rename" when section is not null => Rename(stash, section),
            "collapse" or "expand" => Toggle(stash),
            "collapse-parent" or "expand-parent" or "delete-parent"
                when From is null && To is null && stash.ShowsParent() => EditParent(stash),
            "up" or "down" or "reorder" when section is not null => Reorder(stash, section),
            "link" when To.HasValue => Transfer(stash, pair),
            "move" or "remove" => Transfer(stash, pair),
            "unlink" when pair is not null && section is not null => Split(stash, pair, section),
            "relink" when pair is not null => Merge(stash, pair),
            "delete" or "delete-fields" when section is not null => Delete(stash, section),
            "clear" => stash with { Pairs = [] },
            "clear-all" => stash with { Pairs = [], SubStashes = [], DeletedSubStashes = [] },
            "restore-section" => Restore(stash),
            "undo" => Undo(stash),
            _ => null
        };
    }

    private static bool ValidName(string? name) => !string.IsNullOrWhiteSpace(name) &&
        name.Trim().EnumerateRunes().Count() <= StashCommands.NameLimit && name.ReplaceLineEndings("") == name;

    private Stash? Create(Stash stash)
    {
        if (!ValidName(Name)) return null;
        var section = new SubStash(Guid.NewGuid(), Name!.Trim());
        var created = stash with { SubStashes = [.. stash.SubStashes, section] };
        return Seq == 0 ? created : (this with { Action = "move", To = section.Id }).Apply(created);
    }

    private Stash? Rename(Stash stash, SubStash section)
    {
        if (Name is null ? section.Alert is null : !ValidName(Name)) return null;
        var renamed = section with { Name = Name?.Trim() ?? section.Name, Renamed = Name is not null };
        return (stash with
        {
            SubStashes = stash.SubStashes.Select(item => item.Id == From ? renamed : item).ToArray()
        }).RefreshHeadings();
    }

    private Stash EditParent(Stash stash) => Action == "delete-parent"
        ? stash with { Pairs = StashCommands.Renumber(stash.Pairs.Where(pair => !Stash.IsUnassigned(pair))) }
        : stash with { ParentCollapsed = Action == "collapse-parent", ParentUnread = false };

    private Stash Toggle(Stash stash) => stash with
    {
        ParentCollapsed = From is null ? Action == "collapse" && stash.ShowsParent() : stash.ParentCollapsed,
        ParentUnread = From.HasValue && stash.ParentUnread,
        SubStashes = stash.SubStashes.Select(item => From is null || item.Id == From
            ? item with { Collapsed = Action == "collapse", Unread = false } : item).ToArray()
    };

    private Stash? Reorder(Stash stash, SubStash section)
    {
        var items = stash.SubStashes.ToList();
        if (Action == "reorder")
        {
            if (From == To) return null;
            items.Remove(section);
            items.Insert(To is null ? items.Count : items.FindIndex(item => item.Id == To), section);
        }
        else
        {
            var visible = stash.Sections();
            var index = Array.IndexOf(visible, section);
            var target = index + (Action == "up" ? -1 : 1);
            if (index < 0 || target < 0 || target >= visible.Length) return null;
            var first = items.IndexOf(section);
            var second = items.IndexOf(visible[target]);
            (items[first], items[second]) = (items[second], items[first]);
        }
        return stash with { SubStashes = [.. items] };
    }

    private Stash? Transfer(Stash stash, CapturedPair? pair)
    {
        if (pair is null || From == To) return null;
        var trace = FieldTrace.Of(pair);
        if (From is { } source)
        {
            if (!trace.Members.Contains(source)) return null;
            if (Action != "link") trace = trace.Remove(source);
        }
        else if (trace.Members.Length > 0 && Action != "link") return null;
        if (To is { } destination) trace = trace.Add(destination);
        var updated = stash with
        {
            Pairs = stash.Pairs.Select(item => item.Seq == Seq ? item with { Trace = trace } : item).ToArray()
        };
        return To.HasValue || trace.Members.Length == 0 ? updated.Expand(To) : updated;
    }

    private static Stash? Split(Stash stash, CapturedPair pair, SubStash section)
    {
        var trace = FieldTrace.Of(pair);
        if (trace.Members.Length < 2 || !trace.Members.Contains(section.Id)) return null;
        var original = pair with { Trace = trace.Remove(section.Id) with { Independent = true } };
        int seq = checked(stash.CaptureCount + 1);
        var origins = trace.Sources.Where(origin => AlertCapture.SameDocument(section.Alert, section.SourceUrl,
            origin.Alert, origin.SourceUrl)).ToArray();
        if (origins.Length == 0) origins = trace.Sources;
        var source = origins[0];
        var clone = pair with
        {
            Seq = seq,
            Position = stash.Pairs.Count + 1,
            SourceUrl = source.SourceUrl,
            PageTitle = source.PageTitle,
            CaptureMethod = source.CaptureMethod,
            CaptureTimestamp = source.Timestamp,
            Trace = new([section.Id], [.. trace.Blocked.Union(original.Trace.Members)],
                [.. origins.Select(item => item with { Seq = seq })], true)
        };
        return (stash with
        {
            CaptureCount = seq,
            Pairs = [.. stash.Pairs.Select(item => item.Seq == pair.Seq ? original : item), clone]
        }).Expand(section.Id);
    }

    private Stash? Merge(Stash stash, CapturedPair pair)
    {
        var other = stash.Pairs.FirstOrDefault(item => item.Seq == Other);
        if (other is null || Seq == Other || pair.Key != other.Key || pair.Value != other.Value) return null;
        var trace = FieldTrace.Of(other).Merge(FieldTrace.Of(pair), Other);
        var references = stash.Notes?.Uses(Seq) == true;
        return stash with
        {
            Pairs = StashCommands.Renumber(stash.Pairs.Where(item => item.Seq != Seq)
                .Select(item => item.Seq == Other ? item with { Trace = trace } : item)),
            Notes = references ? stash.Notes!.Relink(Seq, Other) : stash.Notes,
            NoteVersion = references ? stash.NoteVersion + 1 : stash.NoteVersion
        };
    }

    private Stash Delete(Stash stash, SubStash section)
    {
        var kept = stash.Pairs.Where(pair => Action != "delete-fields" ||
            pair.Trace?.Members is not [var only] || only != section.Id);
        return (stash with
        {
            SubStashes = Array.FindAll(stash.SubStashes, item => item.Id != section.Id),
            DeletedSubStashes = section.Alert is null ? stash.DeletedSubStashes : [.. stash.DeletedSubStashes, section],
            Pairs = StashCommands.Renumber(kept.Select(pair => pair.Trace?.Members.Contains(section.Id) == true
                ? pair with { Trace = pair.Trace.Detach(section.Id, section.Alert is not null) } : pair))
        }).RefreshHeadings();
    }

    private Stash? Restore(Stash stash)
    {
        var section = Array.Find(stash.DeletedSubStashes, item => item.Id == From);
        if (section is null) return null;
        return (stash with
        {
            DeletedSubStashes = Array.FindAll(stash.DeletedSubStashes, item => item.Id != From),
            SubStashes = [.. stash.SubStashes, section],
            Pairs = stash.Pairs.Select(pair => pair.Trace?.Detached.Contains(section.Id) == true
                ? pair with { Trace = pair.Trace.Add(section.Id) } : pair).ToArray()
        }).RefreshHeadings();
    }

    // Undo restores evidence only. A changed revision rejects the command instead of overwriting newer captures.
    private Stash? Undo(Stash stash)
    {
        if (Previous is not { } before || before.Id != stash.Id || before.EvidenceRevision + 1 != Revision)
            return null;
        return stash with
        {
            ParentCollapsed = before.ParentCollapsed,
            ParentUnread = before.ParentUnread,
            SubStashes = before.SubStashes,
            DeletedSubStashes = before.DeletedSubStashes,
            Pairs = before.Pairs,
            Signals = before.Signals
        };
    }
}
