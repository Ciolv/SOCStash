// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.JSInterop;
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
        module.Setup<Dictionary<string, string>>("translate", _ => true).SetResult([]);
        module.Setup<int>("observeOutcomes", _ => true).SetResult(1);
        module.SetupVoid("attachChoices", _ => true).SetVoidResult();
        module.SetupVoid("modal", _ => true).SetVoidResult();
        module.SetupVoid("unobserveOutcomes", _ => true).SetVoidResult();
        return module;
    }
}
