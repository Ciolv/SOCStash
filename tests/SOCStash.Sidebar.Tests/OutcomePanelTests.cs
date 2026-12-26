// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Microsoft.JSInterop;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Sidebar.Tests;

public sealed class OutcomePanelTests : BunitContext
{
    private static readonly Stash Active = new(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch, [])
    {
        Notes = Notebook.Literal("Existing")
    };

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
        module.SetupVoid("unobserveOutcomes", _ => true).SetVoidResult();
        return module;
    }
}
