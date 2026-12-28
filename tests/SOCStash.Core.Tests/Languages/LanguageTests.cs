// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Languages;

public sealed class LanguageTests
{
    private static readonly LanguagePool Kibana = new("id", "Kibana", ["kql", "lucene"], "kql");

    [Fact]
    public void AutomaticChoiceDoesNotCountAsExplicit()
    {
        var draft = new PoolDraft { Name = "  Investigations  " };
        draft.Toggle("kql", true);
        Assert.Equal("kql", draft.DefaultId);
        draft.Toggle("esql", true);
        Assert.Null(draft.DefaultId);
        Assert.Null(draft.Save([]));
        draft.Select("esql");
        Assert.Equal("Investigations", draft.Save([])!.Name);
        draft.Toggle("lucene", true);
        Assert.Equal("esql", draft.DefaultId);
        draft.Toggle("esql", false);
        Assert.Null(draft.DefaultId);
        draft.Toggle("lucene", false);
        Assert.Equal("kql", draft.DefaultId);
        draft.Toggle("kql", false);
        Assert.Null(draft.Save([])!.DefaultId);
    }

    [Fact]
    public void EditingPreservesSavedDefaultAndIdentity()
    {
        var draft = new PoolDraft(Kibana);
        draft.Toggle("esql", true);
        draft.Name = "Renamed";
        var edited = draft.Save([Kibana])!;
        Assert.Equal(Kibana.Id, edited.Id);
        Assert.Equal("kql", edited.DefaultId);
        Assert.Contains("esql", edited.Members);
    }

    [Theory]
    [InlineData("  ")]
    [InlineData("KIBANA ")]
    [InlineData("a\nb")]
    [InlineData("a\u2029b")]
    public void InvalidNamesBlockSaveWithoutDiscardingDraft(string name)
    {
        var draft = new PoolDraft { Name = name };
        Assert.Null(draft.Save([Kibana]));
        Assert.Equal(name, draft.Name);
    }

    [Fact]
    public void EmptyAssignedPoolDoesNotFallBackAndNoPoolDoesNotInherit()
    {
        LanguagePool empty = new("empty", "Empty", [], null);
        LanguagePool shared = new("shared", "Other", ["kql"], "kql");
        LanguagePool[] pools = [empty, shared, Kibana];
        var none = LanguageContext.Resolve(pools, null, null);
        Assert.Null(none.EffectiveId);
        Assert.Null(none.PoolMembers);
        Assert.Equal(["kql", "lucene"], none.Choices);
        Assert.Equal("lucene", LanguageContext.Resolve(pools, "missing", "lucene").EffectiveId);
        var restricted = LanguageContext.Resolve(pools, empty.Id, "kql");
        Assert.Empty(restricted.PoolMembers!);
        Assert.Empty(restricted.Choices);
        Assert.Null(restricted.EffectiveId);
    }

    [Fact]
    public void PoolChoicesPreserveOrderAndKeepEmptyAssignmentsSeparateFromTheUnion()
    {
        LanguagePool withdrawn = new("empty", "Empty", ["gone"], "gone");
        LanguagePool shared = new("Other", "Shared", ["esql", "kql"], null);
        var choices = LanguageContext.ChoiceTable([withdrawn, shared, Kibana])
            .ToDictionary(row => row.PoolId, row => row.Choices);
        Assert.Empty(choices[withdrawn.Id]);
        Assert.Equal(["esql", "kql"], choices[shared.Id]);
        Assert.Equal(["kql", "lucene"], choices[Kibana.Id]);
        Assert.Equal(["esql", "kql", "lucene"], choices[""]);
        Assert.Empty(Assert.Single(LanguageContext.ChoiceTable([])).Choices);
    }

    [Fact]
    public void ExplicitOverrideSurvivesDefaultChangesUntilInvalidated()
    {
        var changed = Kibana with { DefaultId = "lucene" };
        Assert.Equal("kql", LanguageContext.Resolve([changed], changed.Id, "kql").EffectiveId);
        Assert.Equal("lucene", LanguageContext.Resolve([changed], changed.Id, "esql").EffectiveId);
        Assert.Equal("lucene", LanguageContext.Resolve([changed], changed.Id, null).EffectiveId);
    }

    [Fact]
    public void OverrideTargetsOriginalStashWithoutChangingActivity()
    {
        var commands = new StashCommands(TimeProvider.System);
        var state = commands.Create(commands.Read(null));
        var target = state.Stashes[0];
        LanguageEdit edit = new(null, null, "kql", ["kql"]);
        var updated = edit.Apply(state, target.Id)!;
        Assert.Equal(target with { LanguageOverrideId = "kql" }, updated.Stashes[0]);
        Assert.Same(state.Stashes[1], updated.Stashes[1]);
        Assert.Equal(state.ActiveId, updated.ActiveId);
        Assert.Null(edit.Apply(updated, target.Id));
        Assert.Null(edit.Apply(state, Guid.NewGuid()));
        Assert.Null((edit with { ExpectedUrl = "https://other" }).Apply(state, target.Id));
        Assert.Null((edit with { Id = "esql" }).Apply(state, target.Id));
        Assert.Null((edit with { Id = "unknown", Eligible = ["unknown"] }).Apply(state, target.Id));
        var reset = new LanguageEdit(null, "kql", null, []);
        Assert.Equal(target, reset.Apply(updated, target.Id)!.Stashes[0]);
    }
}
