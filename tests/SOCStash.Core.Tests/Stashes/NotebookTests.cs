// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;
using SOCStash.Core.Workspace;

namespace SOCStash.Core.Tests.Stashes;

public sealed class NotebookTests
{
    private static CapturedPair Pair(string key, string value, int seq, int position) =>
        new(key, value, seq, position, DateTimeOffset.UnixEpoch, "", "", "selection");

    private static readonly CapturedPair First = Pair("host.name", "srv", 1, 1);
    private static readonly CapturedPair Second = Pair("host.name", "srv-12", 8, 2);

    [Fact]
    public void DateAndTimeUseTheSameSuppliedLocalInstantForEachResolution()
    {
        var stash = new Stash(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch, []);
        var note = Notebook.Parse("{{date}} / {{datetime}}", []);
        var midnight = new DateTimeOffset(2026, 12, 31, 0, 0, 0, TimeSpan.FromMinutes(330));

        Assert.Equal("2026-12-30 / 2026-12-30T23:59:59+05:30", note.Resolve(stash, "", midnight.AddSeconds(-1)));
        Assert.Equal("2026-12-31 / 2026-12-31T00:00:00+05:30", note.Resolve(stash, "", midnight));
    }

    [Fact]
    public void InsertedMacrosStayDynamicAndKeepAdjacentSequenceBindings()
    {
        var stash = new Stash(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch, [First, Second]);
        var draft = Notebook.Parse("{{host.name#1}} {{st {{host.name#2}}", stash.Pairs);
        var start = draft.Source.IndexOf("{{st", StringComparison.Ordinal);
        var result = draft.InsertMacro("stash.name", start, start + 4);
        Assert.Equal("{{host.name#1}} {{stash.name}} {{host.name#2}}", result.Source);
        Assert.True(result.Valid(8));
        Assert.Null(result.References[1].Seq);
        Assert.Equal("srv Now srv-12", result.Resolve(stash, "Now", DateTimeOffset.UnixEpoch));
        Assert.Equal("srv Later srv-12", result.Resolve(stash, "Later", DateTimeOffset.UnixEpoch));
        Assert.Throws<ArgumentException>(() => draft.InsertMacro("notes", start, start + 4));
    }

    [Fact]
    public void ReformattingUsesSequenceAndNeverAdoptsAReplacement()
    {
        var note = Notebook.Parse("Seen {{host.name#2}}.", [First, Second]);
        Assert.Equal("Seen srv-12.", note.Resolve([Second]));
        var remaining = Second with { Key = "device", Position = 1 };
        Assert.Equal("Seen {{device#1}}.", note.Refresh([remaining]).Source);
        var replacement = Second with { Seq = 9 };
        Assert.Null(note.Resolve([First, replacement]));
        var edited = note.Edit(note.Source + " Updated", [First, replacement]);
        Assert.Null(edited.Resolve([First, replacement]));
        var dropped = Assert.Single(edited.References);
        var repaired = edited.Insert(replacement, dropped.Start, dropped.Start + dropped.Length);
        Assert.Equal(edited.Source, repaired.Source);
        Assert.Equal("Seen srv-12. Updated", repaired.Resolve([First, replacement]));
        Assert.Null(edited.Refresh([First, replacement]).Resolve([First, replacement]));
        Assert.Equal("Seen srv-12. Updated", edited.Resolve([First, Second]));
    }

    [Fact]
    public void CompleteLongTokensConvertWithoutTouchingPositionReferences()
    {
        var original = Notebook.Literal("srv srv-12 server");
        var (changed, caret) = original.ConvertValues([First, Second], original.Source.Length, true);
        Assert.Equal("{{host.name#1}} {{host.name#2}} server", changed.Source);
        Assert.Equal(changed.Source.Length, caret);
        Assert.Equal(original.Source, changed.Resolve([First, Second]));
        var longer = Second with { Value = "srv east" };
        var prefix = Notebook.Literal("srv ");
        Assert.Same(prefix, prefix.ConvertValues([First, longer], prefix.Source.Length, false).Note);
        var phrase = Notebook.Literal("srv east ");
        Assert.Equal("{{host.name#2}} ",
            phrase.ConvertValues([First, longer], phrase.Source.Length, false).Note.Source);
        var partial = Notebook.Literal("10.0.0.1");
        var ip = First with { Value = partial.Source };
        Assert.Same(partial, partial.ConvertValues([ip], partial.Source.Length, false).Note);
        Assert.Equal("10.0.0.10 ", Notebook.Literal("10.0.0.10 ").ConvertValues([ip], 10, true).Note.Source);
    }

    [Fact]
    public void LiteralContentAndUnusualKeysStayNonrecursive()
    {
        var pair = First with { Key = "a}b#3", Value = "{{date}} <img>" };
        var source = Notebook.Token(pair);
        var parsed = Notebook.Parse(source, [pair]).Append(Notebook.Literal(" {{date}}"));
        Assert.Equal("{{date}} <img> {{date}}", parsed.Resolve([pair], _ => "today"));
        Assert.Equal("today", Notebook.Parse("{{date}}", []).Resolve([], _ => "today"));
    }

    [Fact]
    public void TransactionProtectsReferencesAndCountsOnlyChangedTextAsActivity()
    {
        var clock = TimeProvider.System;
        var commands = new StashCommands(clock);
        var tx = new StashTransaction(clock);
        var stash = new Stash(Guid.NewGuid(), 1, clock.GetUtcNow().AddMinutes(-1), [First, Second], 8);
        var initial = new StashState(stash.Id, [stash]);
        var write = new StashRequest("stash-note", stash.Id, Notes: Notebook.Parse("{{host.name#2}}", stash.Pairs),
            NoteVersion: 0);
        var saved = tx.Apply(initial, write).State!;
        Assert.True(saved.Stashes[0].LastActivityAt > stash.LastActivityAt);
        Assert.Equal("Conflict", tx.Apply(saved, write).Status);
        Assert.False(tx.Apply(saved, write with { NoteVersion = 1 }).Changed);
        Assert.Equal("Conflict", tx.Apply(saved, new("stash-delete", stash.Id, Pair: Second)).Status);
        Assert.Equal("Conflict", tx.Apply(saved, new("stash-clear", stash.Id, Pairs: stash.Pairs)).Status);
        var reduced = tx.Apply(saved, new("stash-delete", stash.Id, Pair: First)).State!;
        Assert.Equal("{{host.name#1}}", reduced.Stashes[0].Notes!.Source);
        var edited = commands.Edit(reduced, stash.Id, 8, "host.name", "srv-12", "key", "changed").State;
        Assert.Equal("{{key#1}}", edited.Stashes[0].Notes!.Source);
        var changed = edited.Stashes[0];
        var cleared = tx.Apply(edited, new("stash-clear", stash.Id, Pairs: changed.Pairs,
            NoteVersion: changed.NoteVersion)).State!;
        Assert.Null(cleared.Stashes[0].Notes!.Resolve([]));
    }

    [Fact]
    public void DelayedWriteAfterSwitchTargetsOnlyItsOwnerAndNeverRecreatesDeletedStash()
    {
        var a = new Stash(Guid.NewGuid(), 1, DateTimeOffset.UtcNow, []);
        var b = new Stash(Guid.NewGuid(), 2, DateTimeOffset.UtcNow, []);
        var tx = new StashTransaction(TimeProvider.System);
        var write = new StashRequest("stash-note", a.Id, Notes: Notebook.Literal("Draft"), NoteVersion: 0);
        var saved = tx.Apply(new(b.Id, [a, b]), write).State!;
        Assert.Equal(b.Id, saved.ActiveId);
        Assert.Equal("Draft", saved.Stashes.Single(stash => stash.Id == a.Id).Notes!.Source);
        Assert.Null(saved.Stashes.Single(stash => stash.Id == b.Id).Notes);
        Assert.Equal("Missing", tx.Apply(new(b.Id, [b]), write).Status);
    }

    [Fact]
    public void UndoReplacingAReferencedDuplicateRequiresConsentAndDoesNotRebind()
    {
        var duplicate = First with { Seq = 2 };
        var stash = new Stash(Guid.NewGuid(), 1, DateTimeOffset.UtcNow, [duplicate], 2)
        {
            Notes = Notebook.Parse("{{host.name#1}}", [duplicate]),
            NoteVersion = 2
        };
        var tx = new StashTransaction(TimeProvider.System);
        var state = new StashState(stash.Id, [stash]);
        var restore = new StashRequest("stash-restore", stash.Id, Pair: First);
        Assert.Equal("Conflict", tx.Apply(state, restore).Status);
        Assert.Equal("Conflict", tx.Apply(state, restore with { NoteVersion = 1 }).Status);
        var next = tx.Apply(state, restore with { NoteVersion = 2 }).State!.Stashes.Single();
        Assert.Equal(First, Assert.Single(next.Pairs));
        Assert.Null(next.Notes!.Resolve(next.Pairs));
    }
}
