// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed class CaptureDashboardTests : BunitContext
{
    [Fact]
    public async Task HistoryResetRequiresExplicitConfirmationEvenWhenFiltered()
    {
        JSInterop.SetupVoid("Blazor._internal.domWrapper.focus", _ => true).SetVoidResult();
        var module = JSInterop.SetupModule("./sidebar");
        var save = module.SetupVoid("updateInsights", _ => true);
        save.SetVoidResult();
        var reference = await JSInterop.SidebarReferenceAsync();
        var row = new UsageDay(new(2026, 8, 1), "g", "host", false, false, "one");
        var state = new StashState(Guid.Empty, []) { Insights = new(true, [], [row]) };
        var panel = Render<CaptureDashboard>(parameters => parameters
            .Add(component => component.State, state)
            .Add(component => component.Groups, new Dictionary<string, string> { ["g"] = "Example" })
            .Add(component => component.Label, key => key)
            .Add(component => component.Module, reference));

        panel.Find("input[type=search]").Input("other");
        panel.Find("details > button.danger").Click();
        panel.Find(".delete-confirmation button").Click();
        Assert.Empty(save.Invocations);
        panel.Find("details > button.danger").Click();
        panel.Find(".delete-confirmation .destructive-action").Click();
        var request = Assert.IsType<InsightRequest>(Assert.Single(save.Invocations).Arguments[0]);
        Assert.Equal("reset", request.Action);
        Assert.Empty(panel.FindAll(".delete-confirmation"));
    }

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
    public async Task EmptyStatisticsRequireNewConsentAfterConcurrentWrite()
    {
        var module = JSInterop.SetupModule("./sidebar");
        var reference = await JSInterop.SidebarReferenceAsync();
        const string file = """{"documentType":"socstash-statistics","schemaVersion":1,"counts":[]}""";
        var snapshot = new StatisticsTransfer.Snapshot("initial", CaptureInsights.Empty, [], [], file);
        module.Setup<StatisticsTransfer.Snapshot?>("readStatistics", _ => true).SetResult(snapshot);
        var replace = module.Setup<StatisticsTransfer.Snapshot?>("replaceStatistics", _ => true);
        replace.SetResult(snapshot with { Stamp = "updated", Text = null });
        var panel = Render<StatisticsTransfer>(parameters => parameters
            .Add(component => component.Label, key => key)
            .Add(component => component.Module, reference));
        panel.Find("input[type=file]").Change("counts.json");
        Assert.Contains("statisticsClear", panel.Markup, StringComparison.Ordinal);
        Assert.True(panel.Find(".primary").HasAttribute("disabled"));
        panel.Find(".review-ack input").Change(true);
        panel.Find(".primary").Click();
        Assert.Contains("prefStale", panel.Markup, StringComparison.Ordinal);
        Assert.True(panel.Find(".primary").HasAttribute("disabled"));
        var arguments = Assert.Single(replace.Invocations).Arguments;
        Assert.Equal("initial", arguments[0]);
        Assert.Empty(Assert.IsType<UsageDay[]>(arguments[1]));
        panel.Find(".import-review button").Click();
        Assert.Empty(panel.FindAll(".review-ack"));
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
        panel.Find(".name-list li button").Click();
        foreach (var name in new[] { " B ", "C" })
        {
            panel.Find(".name-list input").Input(name);
            panel.Find(".name-list form").Submit();
        }
        panel.Find(".primary").Click();
        var request = Assert.IsType<InsightRequest>(Assert.Single(save.Invocations).Arguments[0]);
        Assert.Equal(["A"], request.Expected!);
        Assert.Equal(["B", "C"], request.Alerts!);
    }

    [Fact]
    public async Task RulesKeepDistinctExactKeysAndResetDraftsOnGroupChange()
    {
        var module = JSInterop.SetupModule("./sidebar");
        var save = module.SetupVoid("updateInsights", _ => true);
        save.SetVoidResult();
        var reference = await JSInterop.SidebarReferenceAsync();
        var panel = Render<CaptureDashboard>(parameters => parameters
            .Add(component => component.State, new StashState(Guid.Empty, []))
            .Add(component => component.Groups, new Dictionary<string, string> { ["a"] = "One", ["b"] = "Two" })
            .Add(component => component.Label, key => key)
            .Add(component => component.Module, reference));
        Assert.Equal(3, panel.FindAll(".name-list").Count);
        foreach (var key in new[] { "IP", " ip ", "ip", "  ", new string('x', 129) })
        {
            panel.Find(".name-list input").Input(key);
            panel.Find(".name-list form").Submit();
        }
        Assert.Equal(2, panel.FindAll(".name-list li").Count);
        Assert.True(panel.Find(".primary").HasAttribute("disabled"));
        panel.Find(".name-list input").Input("");
        panel.Find(".primary").Click();
        var request = Assert.IsType<InsightRequest>(Assert.Single(save.Invocations).Arguments[0]);
        Assert.Equal(["IP", "ip"], request.Policy!.Exclude);
        panel.Find("select").Change("b");
        Assert.Empty(panel.FindAll(".name-list li"));
    }
}
