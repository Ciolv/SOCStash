// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using SOCStash.Browser.Firefox.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed partial class StashPanelTests
{
    [Fact]
    public async Task RemovingUrlOnlySubmitsTheValueReviewedBeforeAnExternalChange()
    {
        var module = SetUpModule();
        var saved = First with { CreationUrl = "https://example.test/a" };
        var read = module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(saved.Id, [saved]), false));
        var remove = module.Setup<StashPanel.UrlOutcome>("clearStashUrl", _ => true).SetResult(new("Conflict"));
        var panel = Render<StashPanel>();
        panel.FindAll(".stash-menu button").Single(button => button.TextContent.Trim() == "Remove URL").Click();
        Assert.Empty(remove.Invocations);
        var changed = saved with { CreationUrl = "https://example.test/b" };
        read.SetResult(new(new(changed.Id, [changed]), false));
        await panel.InvokeAsync(panel.Instance.RefreshStashes);
        Assert.Contains(saved.CreationUrl, panel.Find("#remove-url-dialog").TextContent, StringComparison.Ordinal);
        panel.Find("#remove-url-dialog .destructive-action").Click();
        var expected = Assert.Single(remove.Invocations).Arguments[1];
        var request = System.Text.Json.JsonSerializer.SerializeToElement(expected);
        Assert.Equal(saved.CreationUrl, request.GetProperty("ExpectedUrl").GetString());
        Assert.Equal(changed.CreationUrl, panel.Find(".stash-url-link").TextContent.Trim());
    }

    [Fact]
    public async Task UrlEditorKeepsAConflictingDraftAndRestoresFocusOnEscape()
    {
        var module = SetUpModule();
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(First.Id, [First, Second]), false));
        module.SetupVoid("prepareUrlEditor", _ => true).SetVoidResult();
        module.Setup<StashPanel.UrlOutcome>("saveStashUrl").SetResult(new("Owned", 2, "Other case"));
        var panel = Render<StashPanel>();

        Assert.True(panel.Find(".stash-set-tab").HasAttribute("disabled"));
        panel.Find($"#edit-stash-url-{First.Id}").Click();
        Assert.NotEmpty(panel.FindAll(".stash-url-input"));
        await panel.InvokeAsync(() => panel.Instance.UrlEntered());
        Assert.Contains("Other case", panel.Find(".stash-url-details [role=alert]").TextContent);

        await panel.InvokeAsync(() => panel.Instance.UrlCanceled());
        Assert.Empty(panel.FindAll(".stash-url-input"));
        Assert.Contains(module.Invocations, call => call.Identifier == "focusStashControl" &&
            Equals(call.Arguments[0], $"edit-stash-url-{First.Id}"));
    }

    [Fact]
    public async Task UrlSaveRehydratesTheCommittedValueAndReportsCredentialRemoval()
    {
        var module = SetUpModule();
        var before = new StashPanel.Snapshot(new(First.Id, [First]), false);
        var saved = First with { CreationUrl = "https://example.test/record#one", CreationUrlSource = "user" };
        var read = module.Setup<StashPanel.Snapshot>("read").SetResult(before);
        module.SetupVoid("prepareUrlEditor", _ => true).SetVoidResult();
        module.Setup<StashPanel.UrlOutcome>("saveStashUrl").SetResult(new("Saved", RemovedCredentials: true));
        var panel = Render<StashPanel>();
        panel.Find($"#edit-stash-url-{First.Id}").Click();
        read.SetResult(new(new(saved.Id, [saved]), false));

        await panel.InvokeAsync(() => panel.Instance.UrlEntered());
        Assert.Equal(saved.CreationUrl, panel.Find(".stash-url-link").TextContent.Trim());
        Assert.Contains("Credentials", panel.Find("p[role=status]").TextContent);
    }

    [Fact]
    public void UrlActionsPassTheCompleteSavedValueAndReportFailures()
    {
        var module = SetUpModule();
        var url = "https://example.test/" + new string('a', 1000) + "#part";
        var saved = First with { CreationUrl = url };
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(saved.Id, [saved]), false));
        var copy = module.Setup<bool>("copyStashUrl", saved.Id.ToString(), url).SetResult(true);
        var open = module.Setup<bool>("openStashUrl", saved.Id.ToString(), url).SetResult(false);
        var panel = Render<StashPanel>();

        panel.FindAll(".stash-menu button").Single(button => button.TextContent.Trim() == "Copy URL").Click();
        Assert.Single(copy.Invocations);
        Assert.Equal("URL copied.", panel.Find("p[role=status]").TextContent);
        panel.Find(".stash-url-link").Click();
        Assert.Single(open.Invocations);
        Assert.Equal("Could not open the URL.", panel.Find("p[role=alert]").TextContent);
    }
}
