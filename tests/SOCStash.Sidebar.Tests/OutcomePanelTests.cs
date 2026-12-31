// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.JSInterop;
using SOCStash.Browser.Common;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Sidebar.Tests;

public sealed class OutcomePanelTests : BunitContext
{
    public OutcomePanelTests() => Services.AddSingleton(TimeProvider.System);

    private static readonly Stash Active = new(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch, [])
    {
        Notes = Notebook.Literal("Existing")
    };

    private static Stash Versions => Active with
    {
        Pairs =
        [
            new("_version", "1", 10, 1, DateTimeOffset.UnixEpoch, "", "", "selection"),
            new("_version", "2", 20, 2, DateTimeOffset.UnixEpoch, "", "", "selection")
        ]
    };

    [Fact]
    public void ChoicesRequireAllFieldsAndPreserveBindingsThroughAppend()
    {
        Setup(new OutcomeTemplate("Test", "{{_version}} {{_version}}", []));
        Notebook? written = null;
        var panel = Render<OutcomePanel>(builder => builder.Add(p => p.Active, Versions)
            .Add(p => p.Groups, []).Add(p => p.ActiveName, "A")
            .Add(p => p.SaveNotes, (_, note) => { written = note; return Task.FromResult(true); }));
        panel.Find("[aria-label='outcomeInsert Test']").Click();
        Assert.Equal(["", "20", "10"], panel.FindAll("select")[0].Children.Select(o => o.GetAttribute("value")));
        panel.FindAll("select")[0].Change("20");
        Assert.True(panel.Find("dialog .primary").HasAttribute("disabled"));
        panel.FindAll("select")[1].Change("10");
        Assert.False(panel.Find("dialog .primary").HasAttribute("disabled"));
        panel.Find("dialog .primary").Click();
        Assert.Null(written);
        Assert.Equal("icons/lucide.svg#pencil", panel.Find("#insert-dialog strong use").GetAttribute("href"));
        var actions = panel.FindAll("#insert-dialog button");
        Assert.Equal(["tplCancel", "outcomeAppend", "outcomeOverwrite"], actions.Select(b => b.TextContent.Trim()));
        Assert.True(actions[0].HasAttribute("autofocus"));
        actions[1].Click();
        Assert.Equal("Existing\n\n{{_version#2}} {{_version#1}}", written!.Source);
        Assert.Equal(new int?[] { 20, 10 }, written.References.Select(r => r.Seq));
    }

    [Fact]
    public void CancelAndStaleChoicesDoNotCopyOrWriteNotes()
    {
        var module = Setup(new OutcomeTemplate("Test", "{{_version}}", []));
        var panel = Render<OutcomePanel>(builder => builder.Add(p => p.Active, Versions)
            .Add(p => p.Groups, []).Add(p => p.ActiveName, "A")
            .Add(p => p.SaveNotes, (_, _) => throw new InvalidOperationException()));
        panel.Find(".template-copy").Click();
        panel.Find("dialog select").Change("10");
        panel.Find("dialog button:not(.primary)").Click();
        Assert.Empty(panel.FindAll("dialog"));
        panel.Find(".template-copy").Click();
        panel.Render(builder => builder.Add(p => p.Active, Versions with { EvidenceRevision = 1 }));
        Assert.Empty(panel.FindAll("dialog"));
        Assert.Contains("tplChanged", panel.Markup, StringComparison.Ordinal);
        Assert.Empty(JSInterop.Invocations["writePairText"]);
        module.SetupVoid("writePairText", "2").SetVoidResult();
        panel.Find(".template-copy").Click();
        panel.Find("dialog select").Change("20");
        panel.Find("dialog .primary").Click();
        Assert.Single(JSInterop.Invocations["writePairText"]);
    }

    [Fact]
    public void RejectedCopyOffersTheResolvedTextUntilClosed()
    {
        var module = Setup(new OutcomeTemplate("Report", "Case {{stash.name}}", []));
        module.SetupVoid("writePairText", "Case A").SetException(new JSException("Denied"));
        var panel = Render<OutcomePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Groups, []).Add(p => p.ActiveName, "A")
            .Add(p => p.SaveNotes, (_, _) => throw new InvalidOperationException()));

        panel.Find("[aria-label='tplCopy Report']").Click();
        Assert.Equal("Case A", panel.Find("textarea[readonly]").GetAttribute("value"));
        panel.FindAll("button").Single(button => button.TextContent.Trim() == "tplClose").Click();
        Assert.Empty(panel.FindAll("textarea[readonly]"));
    }

    [Fact]
    public void StashSwitchWithdrawsPendingOverwriteAndHidesRestrictedOutcomes()
    {
        Setup(new OutcomeTemplate("Only here", "Template", ["test.site"]));
        var writes = 0;
        var panel = Render<OutcomePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Groups, [new("example", "test.site", "", null, [])]).Add(p => p.GroupPattern, "test.site")
            .Add(p => p.ActiveName, "A")
            .Add(p => p.SaveNotes, (_, _) => Task.FromResult(++writes > 0)));
        panel.Find("[aria-label='outcomeInsert Only here']").Click();
        Assert.Contains("outcomeOverwrite", panel.Markup, StringComparison.Ordinal);
        panel.Render(builder => builder.Add(p => p.Active, Active with { Id = Guid.NewGuid() })
            .Add(p => p.GroupPattern, "other.test"));
        Assert.DoesNotContain("outcomeOverwrite", panel.Markup, StringComparison.Ordinal);
        Assert.DoesNotContain("Only here", panel.Markup, StringComparison.Ordinal);
        Assert.Equal(0, writes);
    }

    [Fact]
    public void WorkspaceSearchOnlyOffersEligibleTemplatesWithoutManagement()
    {
        Setup(new("Case summary", "Notes", []), new("Restricted", "Private", ["other.test"]),
            new("Case review", "Context", ["test.site"]));
        var panel = Render<OutcomePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Groups, [new("example", "test.site", "", null, [])])
            .Add(p => p.GroupPattern, "test.site").Add(p => p.ActiveName, "A")
            .Add(p => p.SaveNotes, (_, _) => throw new InvalidOperationException()));
        Assert.Equal(2, panel.FindAll(".template-copy").Count);
        Assert.Empty(panel.FindAll("input[type=file], .template-settings, details"));
        panel.Find("#analysis-search").Input(" REVIEW ");
        Assert.Equal("Case review", Assert.Single(panel.FindAll(".template-copy")).TextContent.Trim());
        panel.Find("#analysis-search").Input("restricted");
        Assert.Empty(panel.FindAll(".template-copy"));
    }

    [Fact]
    public void InterveningNoteWriteWithdrawsPendingOverwrite()
    {
        Setup(new OutcomeTemplate("Report", "Edited", []));
        var panel = Render<OutcomePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Groups, []).Add(p => p.ActiveName, "A")
            .Add(p => p.SaveNotes, (_, _) => throw new InvalidOperationException()));
        panel.Find("[aria-label='outcomeInsert Report']").Click();
        Assert.Contains("outcomeOverwrite", panel.Markup, StringComparison.Ordinal);
        panel.Render(builder => builder.Add(p => p.Active,
            Active with { NoteVersion = 1, Notes = Notebook.Literal("New") }));
        Assert.DoesNotContain("outcomeOverwrite", panel.Markup, StringComparison.Ordinal);
        Assert.Contains("tplChanged", panel.Markup, StringComparison.Ordinal);
    }

    [Fact]
    public void ChangingBookmarkPromptPreservesAnalysisTemplatesAndUsesTheCurrentRevision()
    {
        var existing = new OutcomeTemplate("Report", "Edited", []);
        var module = Setup(existing);
        module.Setup<WorkflowPanel.Library?>("changeOutcomes", 1, null, false).SetResult(new(2, [existing], false));
        var panel = Render<BookmarkPanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.SaveBookmarks, (_, _) => throw new InvalidOperationException()));
        Assert.Empty(panel.FindAll(".bookmark-panel input[type=checkbox]"));
        var prompt = panel.Find(".bookmark-settings input");
        Assert.True(prompt.HasAttribute("checked"));
        prompt.Change(false);
        Assert.False(panel.Find(".bookmark-settings input").HasAttribute("checked"));
        panel.Find(".bookmark-panel button:not(.primary)").Click();
        Assert.Empty(panel.FindAll(".bookmark-panel input:not([type=url])"));
    }

    [Fact]
    public async Task RejectedBookmarkPreferenceKeepsTheSavedValueUntilAnotherViewChangesIt()
    {
        var module = SetupInterop();
        var read = module.Setup<WorkflowPanel.Library>("savedOutcomes").SetResult(new(1, [], true));
        module.Setup<WorkflowPanel.Library?>("changeOutcomes", 1, null, false).SetResult(null);
        var panel = Render<BookmarkPanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.SaveBookmarks, (_, _) => throw new InvalidOperationException()));
        panel.Find(".bookmark-settings input").Change(false);
        Assert.True(panel.Find(".bookmark-settings input").HasAttribute("checked"));
        Assert.Contains("tplStale", panel.Find(".bookmark-settings").TextContent, StringComparison.Ordinal);

        read.SetResult(new(2, [], false));
        await panel.Instance.ReloadOutcomes();
        Assert.False(panel.Find(".bookmark-settings input").HasAttribute("checked"));
        Assert.DoesNotContain("tplStale", panel.Markup, StringComparison.Ordinal);
    }

    [Fact]
    public void UnsafeCurrentTabFallsBackToManualEntryWithoutSaving()
    {
        var module = Setup();
        module.Setup<Bookmark?>("currentLink").SetResult(new("file:///private", "Restricted"));
        var writes = 0;
        var panel = Render<BookmarkPanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.SaveBookmarks, (_, _) => Task.FromResult(++writes > 0)));
        panel.Find("button.primary").Click();
        Assert.Contains("bookmarkUnavailable", panel.Markup, StringComparison.Ordinal);
        Assert.DoesNotContain("private", panel.Markup, StringComparison.Ordinal);
        Assert.Single(panel.FindAll("input[type=url]"));
        Assert.Equal(0, writes);
    }

    [Fact]
    public void BookmarkRemovalIsBoundToTheReviewedStashAndLink()
    {
        Setup();
        var active = Active with { Bookmarks = [new("https://example.test", "Review")] };
        var writes = 0;
        var panel = Render<BookmarkPanel>(builder => builder.Add(p => p.Active, active)
            .Add(p => p.SaveBookmarks, (_, _) => Task.FromResult(++writes > 0)));
        panel.Find(".bookmark-panel button.danger").Click();
        Assert.Contains("Review", panel.Find("dialog").TextContent, StringComparison.Ordinal);
        panel.Find("dialog [autofocus]").Click();
        Assert.Equal(0, writes);
        panel.Find(".bookmark-panel button.danger").Click();
        var updated = active with { Bookmarks = [new("https://other.test", null)] };
        panel.Render(builder => builder.Add(p => p.Active, updated));
        Assert.Empty(panel.FindAll("dialog"));
        Assert.Equal(0, writes);
        panel.Find(".bookmark-panel button.danger").Click();
        panel.Find("dialog .destructive-action").Click();
        Assert.Equal(1, writes);
    }

    [Fact]
    public async Task ReplacingAReportInAnotherViewInvalidatesPendingFieldChoices()
    {
        var module = SetupInterop();
        var library = module.Setup<WorkflowPanel.Library>("savedOutcomes");
        library.SetResult(new(1, [new("Summary", "{{_version}}", [])], true));
        var panel = Render<OutcomePanel>(builder => builder.Add(p => p.Active, Versions)
            .Add(p => p.Groups, []).Add(p => p.ActiveName, "A")
            .Add(p => p.SaveNotes, (_, _) => throw new InvalidOperationException()));
        panel.Find(".template-copy").Click();
        panel.Find("dialog select").Change("10");
        library.SetResult(new(2, [new("Summary", "Replacement", [])], true));
        await panel.Instance.ReloadOutcomes();
        Assert.Empty(panel.FindAll("dialog"));
        Assert.Contains("tplChanged", panel.Markup, StringComparison.Ordinal);
        Assert.Empty(JSInterop.Invocations["writePairText"]);
    }

    private IRenderedComponent<OutcomePanel> Manage() =>
        Render<OutcomePanel>(builder => builder.AddCascadingValue(PreferenceNavigation.Outcomes)
            .Add(p => p.Active, Active).Add(p => p.ActiveName, "A")
            .Add(p => p.Groups, [new("example", "example.test", "example.test", "Cases", [])])
            .Add(p => p.SaveNotes, (_, _) => throw new InvalidOperationException()));

    [Fact]
    public void ScopedDraftSurvivesWriteFailureAndRetriesWithTheReviewedGroup()
    {
        var existing = new OutcomeTemplate("Other", "Keep", []);
        var module = Setup(existing);
        var save = module.Setup<WorkflowPanel.Library?>("changeOutcomes", _ => true);
        save.SetException(new JSException("Storage unavailable"));
        var panel = Manage();
        panel.Find("fieldset > button.primary").Click();
        panel.Find("form input").Input("  Summary  ");
        panel.Find("#analysis-source").Input("Case {{stash.name}}");
        panel.Find("form select").Change("selected");
        panel.Find("form").Submit();
        Assert.Contains("outcomeLimit", panel.Markup, StringComparison.Ordinal);
        Assert.Empty(save.Invocations);
        panel.FindAll("form select")[1].Change("example.test");
        panel.Find(".analysis-group button").Click();
        Assert.Empty(panel.FindAll(".analysis-group"));
        panel.FindAll("form select")[1].Change("example.test");
        panel.Find("form").Submit();
        Assert.Contains("tplWriteError", panel.Markup, StringComparison.Ordinal);
        Assert.Contains("Cases", panel.Find(".analysis-group").TextContent, StringComparison.Ordinal);

        var stored = new OutcomeTemplate("Summary", "Case {{stash.name}}", ["example.test"]);
        save.SetResult(new(2, [existing, stored], true));
        panel.Find("form").Submit();
        Assert.Equal(2, save.Invocations.Count);
        var args = save.Invocations.Last().Arguments;
        Assert.Equal(1, args[0]);
        Assert.Null(args[2]);
        var items = Assert.IsType<OutcomeTemplate[]>(args[1]);
        Assert.Equal(existing, items[0]);
        Assert.Equal(stored.Name, items[1].Name);
        Assert.True(stored.SameBodies(items[1]));
        Assert.Empty(panel.FindAll("form"));
        Assert.Single(panel.FindAll("[data-edit-template=Summary]"));
    }

    [Fact]
    public void ChangedLibraryRequiresASecondImportReviewBeforeReplacingAnotherViewsReport()
    {
        var module = SetupInterop();
        var library = module.Setup<WorkflowPanel.Library>("savedOutcomes");
        library.SetResult(new(1, [], true));
        var incoming = new OutcomeTemplate("Triage", "Incoming", []);
        module.Setup<string?>("readTemplates", _ => true).SetResult(OutcomeDocument.Export([incoming]));
        var save = module.Setup<WorkflowPanel.Library?>("changeOutcomes", _ => true);
        save.SetResult(null);
        var panel = Manage();
        panel.Find("#outcome-file").Change("report.json");
        Assert.Empty(panel.FindAll("dialog select"));
        var concurrent = new OutcomeTemplate("Triage", "Other view", []);
        library.SetResult(new(2, [concurrent], true));
        panel.Find("dialog .primary").Click();

        Assert.Equal(1, Assert.Single(save.Invocations).Arguments[0]);
        Assert.Contains("tplStale", panel.Find("dialog").TextContent, StringComparison.Ordinal);
        Assert.True(panel.Find("dialog .primary").HasAttribute("disabled"));
        Assert.Equal(["Other view", "Incoming"], panel.FindAll("dialog pre").Select(p => p.TextContent));
        panel.Find("dialog select").Change("Rename");
        panel.Find("dialog input").Input("Copy");
        save.SetResult(new(3, [concurrent, incoming.Renamed("Copy")], true));
        panel.Find("dialog .primary").Click();

        var args = save.Invocations.Last().Arguments;
        Assert.Equal(2, args[0]);
        var items = Assert.IsType<OutcomeTemplate[]>(args[1]);
        Assert.Equal(["Triage", "Copy"], items.Select(item => item.Name));
        Assert.Equal(["Other view", "Incoming"], items.Select(item => item.Body));
        Assert.Empty(panel.FindAll("dialog"));
    }

    [Fact]
    public void SelectedExportDoesNotIncludeOtherReportsAndDeletionRequiresConfirmation()
    {
        var keep = new OutcomeTemplate("Alpha", "Private", []);
        var selected = new OutcomeTemplate("Beta", "Shared", ["former.test"]);
        var module = Setup(keep, selected);
        var export = module.SetupVoid("exportFile", _ => true).SetVoidResult();
        var save = module.Setup<WorkflowPanel.Library?>("changeOutcomes", _ => true);
        save.SetResult(new(2, [keep], true));
        var panel = Manage();
        panel.Find(".template-selection input").Change(true);
        panel.Find(".template-entry input").Change(false);
        panel.Find(".file-actions button").Click();

        var args = Assert.Single(export.Invocations).Arguments;
        Assert.Equal("socstash-outcome-templates-v1.json", args[2]);
        var document = OutcomeDocument.Read(Assert.IsType<string>(args[0]));
        Assert.True(selected.SameBodies(Assert.Single(document!.Templates)));
        panel.Find("[aria-label='tplDelete Beta']").Click();
        panel.Find("dialog [data-dismiss]").Click();
        Assert.Empty(save.Invocations);
        panel.Find("[aria-label='tplDelete Beta']").Click();
        panel.Find("dialog .destructive-action").Click();
        var writes = Assert.IsType<OutcomeTemplate[]>(Assert.Single(save.Invocations).Arguments[1]);
        Assert.Equal(keep, Assert.Single(writes));
        Assert.True(panel.Find(".file-actions button").HasAttribute("disabled"));
        Assert.Empty(panel.FindAll("[data-edit-template=Beta]"));
    }

    [Theory]
    [InlineData("{}", "outcomeFile")]
    [InlineData("""{"documentType":"socstash-outcome-templates","schemaVersion":2}""", "tplNewer")]
    public void InvalidReportImportLeavesLibraryUnchanged(string text, string expected)
    {
        var module = Setup(new OutcomeTemplate("Original", "Keep", []));
        module.Setup<string?>("readTemplates", _ => true).SetResult(text);
        var panel = Manage();
        panel.Find("#outcome-file").Change("reports.json");
        Assert.Contains(expected, panel.Find("[role=alert]").TextContent, StringComparison.Ordinal);
        Assert.Empty(panel.FindAll("dialog"));
        Assert.Single(panel.FindAll("[data-edit-template=Original]"));
        Assert.Empty(JSInterop.Invocations["changeOutcomes"]);
    }

    private BunitJSModuleInterop Setup(params OutcomeTemplate[] items)
    {
        var module = SetupInterop();
        module.Setup<WorkflowPanel.Library>("savedOutcomes").SetResult(new(1, items, true));
        return module;
    }

    private BunitJSModuleInterop SetupInterop()
    {
        JSInterop.SetupVoid("Blazor._internal.domWrapper.focus", _ => true).SetVoidResult();
        var module = JSInterop.SetupModule("./js/templates/outcomes.js");
        string[] labels = ["settingsError", "tplCancel", "prefReview"];
        module.Setup<Dictionary<string, string>>("translate", _ => true).SetResult(labels.ToDictionary(key => key));
        module.SetupVoid("restoreTemplateFocus", _ => true).SetVoidResult();
        module.SetupVoid("setIndeterminate", _ => true).SetVoidResult();
        module.Setup<int>("observeOutcomes", _ => true).SetResult(1);
        module.SetupVoid("attachChoices", _ => true).SetVoidResult();
        module.SetupVoid("modal", _ => true).SetVoidResult();
        module.SetupVoid("unobserveOutcomes", _ => true).SetVoidResult();
        return module;
    }
}
