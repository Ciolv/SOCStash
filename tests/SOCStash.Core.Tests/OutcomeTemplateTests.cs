// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Core.Tests;

public sealed class OutcomeTemplateTests
{
    private static CapturedPair Pair(string key, int index, string value) =>
        new(key, value, index, index, DateTimeOffset.UnixEpoch, "", "", "selection");

    private static readonly Stash Active = new(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch,
        [Pair("user", 1, "T"), Pair("time", 2, "{{notes}}"), Pair("time", 3, "later")])
    {
        Notes = Notebook.Literal("Text {{notes}}")
    };

    [Fact]
    public void ReusableReferencesBindToTheDisplayedOccurrenceAndKeepMacrosDynamic()
    {
        OutcomeTemplate template = new("A", "{{time#1}} {{notes}} {{stash.name}} {{date}}", []);
        var note = template.Bind(Active).Draft!;
        Assert.Equal("{{time#2}} Text {{notes}} {{stash.name}} {{date}}", note.Source);
        Assert.True(note.Uses(2));
        var now = DateTimeOffset.UnixEpoch;
        Assert.Equal("{{notes}} Text {{notes}} Updated 1970-01-01",
            note.Resolve(Active.Pairs, key => NoteMacros.Resolve(key, Active, "Updated", now)));
        Assert.Null(note.Resolve([Active.Pairs[0], Active.Pairs[2]]));
    }

    [Fact]
    public void MetadataResolvesAtCopyAndQuotedKeysBypassReservedNames()
    {
        var stash = Active with
        {
            CreationUrl = "https://example.test/",
            Signals = new(["Unusual login", "New device"], []),
            Pairs = [Pair("alert.name", 1, "Captured")]
        };
        OutcomeTemplate template = new("A",
            "{{stash.url}} {{alert.name}} {{\"alert.name\"}} {{datetime}}", []);
        var note = template.Bind(stash).Draft!;
        var now = DateTimeOffset.UnixEpoch.ToOffset(TimeSpan.FromHours(2));
        Assert.Equal("https://example.test/ Unusual login, New device Captured 1970-01-01T02:00:00+02:00",
            note.Resolve(stash.Pairs, key => NoteMacros.Resolve(key, stash, "A", now)));
    }

    [Fact]
    public void SectionReferencesKeepIdentityWhenNotesAreEmbeddedAndNamesOrOrderChange()
    {
        SubStash first = new(Guid.NewGuid(), "First", false, false, null, null, false);
        var second = first with { Id = Guid.NewGuid(), Name = "Second" };
        var note = Notebook.Literal("").InsertSection(first.Id, 0, 0);
        var stash = Active with { Notes = note, SubStashes = [first, second] };
        OutcomeTemplate template = new("A", "{{notes}} / {{substash.names}}", []);
        var now = DateTimeOffset.UnixEpoch;
        var report = template.Bind(stash).Draft!;
        Assert.True(report.Uses(first.Id));
        Assert.False(report.Uses(second.Id));
        Assert.True(report.Valid(3));
        Assert.Equal("First / First, Second", report.Resolve(stash, "Case", now));
        var reordered = stash with { SubStashes = [second, first with { Name = "Updated" }] };
        Assert.Equal("Updated / Second, Updated", report.Resolve(reordered, "Case", now));
        Assert.Null(report.Resolve(stash with { SubStashes = [first with { Id = Guid.NewGuid() }] }, "Case", now));
        Assert.Equal("First / First, Second", report.Resolve(stash, "Case", now));
    }

    [Fact]
    public void RelinkingRetargetsOnlyAffectedSequenceBindings()
    {
        var note = Notebook.Parse("{{user#1}} {{time#2}} {{time#3}}", Active.Pairs);
        var result = note.Relink(3, 2).Refresh(Active.Pairs);
        Assert.Equal("{{user#1}} {{time#2}} {{time#2}}", result.Source);
        Assert.True(result.Uses(1));
        Assert.False(result.Uses(3));
    }

    [Fact]
    public void ChoicesBindEachOccurrenceIndependentlyBySequence()
    {
        var template = new OutcomeTemplate("Repeat", "{{time}} {{time}} {{time#1}} {{date}}", []);
        var plan = template.Prepare(Active);
        Assert.Null(plan.Problem);
        var choices = plan.Parts.Where(part => part.Ambiguous).ToArray();
        Assert.Equal(2, choices.Length);
        Assert.Equal([3, 2], choices[0].Matches.Select(pair => pair.Seq));
        choices[0].Choice = 3;
        Assert.Null(plan.Bind().Draft);
        choices[1].Choice = 1;
        Assert.Null(plan.Bind().Draft);
        choices[1].Choice = 2;
        var note = plan.Bind().Draft!;
        Assert.Equal("{{time#3}} {{time#2}} {{time#2}} {{date}}", note.Source);
        Assert.Equal(new int?[] { 3, 2, 2, null }, note.References.Select(reference => reference.Seq));
    }

    [Fact]
    public void LiteralKeysAllowChoicesButMissingFieldsStillBlockUse()
    {
        var stash = Active with { Pairs = [Pair("date", 1, "old"), Pair("date", 5, "new")] };
        var template = new OutcomeTemplate("Quoted", "{{\"date\"}} {{date}}", []);
        var plan = template.Prepare(stash);
        Assert.Single(plan.Parts, part => part.Ambiguous).Choice = 5;
        Assert.True(plan.Bind().Draft!.Uses(5));
        Assert.Equal("{{missing}}", (template with { Body = template.Body + " {{missing}}" }).Prepare(stash).Problem);
    }

    [Theory]
    [InlineData("{{time}}")]
    [InlineData("{{time#3}}")]
    [InlineData("{{missing}}")]
    public void MissingOrAmbiguousValuesNeverProducePartialOutput(string body)
    {
        var result = new OutcomeTemplate("A", body, []).Bind(Active);
        Assert.Null(result.Draft);
        Assert.Equal(body, result.Problem);
    }

    [Theory]
    [InlineData("""{"documentType":"socstash-outcome-templates","schemaVersion":2,"future":[] }""", true)]
    [InlineData("""{"documentType":"other","schemaVersion":2}""", false)]
    [InlineData("""{"documentType":"socstash-outcome-templates","schemaVersion":"new"}""", false)]
    [InlineData("invalid", false)]
    public void OnlyRecognizedNewerDocumentsSuggestUpdating(string text, bool newer)
    {
        Assert.Null(OutcomeDocument.Read(text));
        Assert.Equal(newer, OutcomeDocument.IsNewer(text));
    }

    [Fact]
    public void ReviewPreservesScopeAcrossTransfersAndRequiresConflictDecision()
    {
        OutcomeTemplate saved = new("Name", "Report", []);
        var scoped = saved with { Groups = ["example.test"] };
        var incoming = OutcomeDocument.Read(OutcomeDocument.Export([scoped]))!;
        var plan = new ImportPlan<OutcomeTemplate>([saved], incoming.Templates);
        Assert.False(plan.Ready);
        var row = Assert.Single(plan.Rows);
        row.Decision = ConflictAction.Rename;
        row.Rename = "Local";
        var report = plan.Result()[1];
        Assert.False(report.Eligible(null));
        Assert.True(report.Eligible("example.test"));
        Assert.Null(OutcomeDocument.Read(OutcomeDocument.Export([saved, scoped.Renamed(" name ")])));
        Assert.Null(OutcomeDocument.Read(OutcomeDocument.Export([scoped with { Groups = [""] }])));
        Assert.Null(OutcomeDocument.Read(OutcomeDocument.Export([scoped with { Groups = ["a", "a"] }])));
    }
}
