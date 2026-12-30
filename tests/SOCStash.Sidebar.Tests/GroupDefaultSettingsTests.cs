// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Bunit.TestDoubles;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed partial class StashPanelTests
{
    private IRenderedComponent<StashPanel> GroupWithDefault()
    {
        var groups = new StashPanel.GroupView([
            new("a", "lab.test", "Lab", null, [First.Id], DefaultTemplate: " report ")
        ], "all", "a", "a", "");
        var module = SetUpModule();
        module.SetupVoid("focusGroup", _ => true).SetVoidResult();
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new StashState(First.Id, [First]), false,
            GroupView: groups));
        return Render<StashPanel>();
    }

    [Fact]
    public async Task DefaultChoicesFollowTheDraftPatternAndLibraryWithoutEditingSavedGroups()
    {
        var panel = GroupWithDefault();
        var settings = panel.FindComponent<Stub<InvestigationPanel>>().Instance.Parameters.Get(p => p.Settings);
        await panel.InvokeAsync(() => settings.LoadOutcomes(new(0, [
            new("Report", "{{notes}}", ["lab.test"]),
            new("Other", "For another site", ["other.test"]),
            new("Capture", "{{field}}", []),
            new("All", "{{stash.name}}", [])
        ], true)));
        IEnumerable<string?> Choices() => panel.FindAll("#group-template option").Select(o => o.GetAttribute("value"));

        Assert.Empty(Choices());
        Assert.Empty(panel.FindAll(".group-suggest"));
        panel.Find("#new-group").Click();
        Assert.Single(panel.FindAll(".group-suggest"));
        Assert.Equal(["", "All"], Choices());
        panel.Find(".group-settings form button[type=button]").Click();
        Assert.Empty(Choices());
        panel.Find(".group-settings .group-definition button").Click();
        Assert.Empty(panel.FindAll(".group-suggest"));
        Assert.Equal(["", "All", "Report"], Choices());
        panel.Find("#group-template").Change("");
        panel.Find("#group-pattern").Input("other.test");
        Assert.Equal(["", "All", "Other"], Choices());
        panel.Find(".group-settings form button[type=button]").Click();
        Assert.Empty(Choices());
        Assert.Empty(JSInterop.Invocations["changeGroup"]);
        panel.Find(".group-settings .group-definition button").Click();
        await panel.InvokeAsync(() => settings.LoadOutcomes(new(2, [], true)));
        var unavailable = panel.Find("#group-template option[disabled]");
        Assert.Equal(" report ", unavailable.GetAttribute("value"));
        Assert.Equal(unavailable.TextContent.Trim(), panel.Find("#group-template-hint bdi").TextContent.Trim());
        panel.Find("#group-template").Change("");
        Assert.Equal([""], Choices());
        Assert.Empty(panel.FindAll("#group-template-hint bdi"));
    }
}
