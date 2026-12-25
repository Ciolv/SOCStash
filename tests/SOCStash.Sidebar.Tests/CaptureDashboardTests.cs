// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed class CaptureDashboardTests : BunitContext
{
    [Fact]
    public async Task FilterRowsAndRemoveOnlyTheChosenDay()
    {
        var module = JSInterop.SetupModule("./sidebar");
        var save = module.SetupVoid("updateInsights", _ => true);
        save.SetVoidResult();
        var reference = await JSInterop.SidebarReferenceAsync();
        var first = new UsageDay(new(2026, 8, 1), "g", "host", false, false, "one");
        var second = first with { Key = "user", Alert = "two" };
        var state = new StashState(Guid.Empty, []) { Insights = new(true, [], [first, second]) };
        var panel = Render<CaptureDashboard>(parameters => parameters
            .Add(component => component.State, state)
            .Add(component => component.Groups, new Dictionary<string, string> { ["g"] = "Example" })
            .Add(component => component.Label, key => key)
            .Add(component => component.Module, reference));
        Assert.Equal(2, panel.FindAll(".usage-day").Count);
        panel.Find("input[type=search]").Input("two");
        var row = Assert.Single(panel.FindAll(".usage-day"));
        Assert.Contains("user", row.TextContent, StringComparison.Ordinal);
        panel.Find(".usage-day button").Click();
        var request = Assert.IsType<InsightRequest>(Assert.Single(save.Invocations).Arguments[0]);
        Assert.Equal("remove", request.Action);
        Assert.Equal(second, request.Entry);
    }

    [Fact]
    public async Task AlertEditorStartsCollapsedAndSendsExpectedNamesForConcurrency()
    {
        var module = JSInterop.SetupModule("./sidebar");
        var save = module.SetupVoid("updateInsights", _ => true);
        save.SetVoidResult();
        var reference = await JSInterop.SidebarReferenceAsync();
        var stash = new Stash(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch, [], Signals: new(["A"], [], []));
        var panel = Render<AlertNames>(parameters => parameters
            .Add(component => component.Active, stash)
            .Add(component => component.Label, key => key)
            .Add(component => component.Module, reference));
        Assert.False(panel.Find("details").HasAttribute("open"));
        panel.Find("textarea").Input("B\nC");
        panel.Find("button").Click();
        var request = Assert.IsType<InsightRequest>(Assert.Single(save.Invocations).Arguments[0]);
        Assert.Equal(["A"], request.Expected!);
        Assert.Equal(["B", "C"], request.Alerts!);
    }
}
