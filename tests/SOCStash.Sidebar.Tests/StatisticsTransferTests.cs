// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Microsoft.JSInterop;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;
using SOCStash.Core.Workspace;

namespace SOCStash.Sidebar.Tests;

public sealed class StatisticsTransferTests : BunitContext
{
    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.UtcNow);

    [Fact]
    public async Task ConfirmSendsReviewedStampAndRebindsGroupAndTemplateToLocalIdentifiers()
    {
        var source = new QueryTemplate("Host", "kql", "host.name");
        var target = source with { LocalId = Guid.NewGuid().ToString("N") };
        UsageDay imported = new(Today, "source", source.LocalId, true, false, null, 7);
        var text = StatisticsDocument.Export(new(true, [], [imported]), Today, [source]);
        var snapshot = new StatisticsTransfer.Snapshot("review", CaptureInsights.Empty, [target],
            new() { ["source"] = "local" }, text);
        var module = JSInterop.SetupModule("./sidebar");
        module.Setup<StatisticsTransfer.Snapshot?>("readStatistics", _ => true).SetResult(snapshot);
        var replace = module.Setup<StatisticsTransfer.Snapshot?>("replaceStatistics", _ => true).SetResult(null);
        var panel = await RenderTransfer();

        panel.Find("#statistics-file").Change("counts.json");
        Assert.Contains("statisticsReplace", panel.Find("dialog").TextContent, StringComparison.Ordinal);
        Assert.True(panel.Find("dialog .primary").HasAttribute("disabled"));
        Assert.Empty(replace.Invocations);
        panel.Find(".review-ack input").Change(true);
        panel.Find("dialog .primary").Click();

        var args = Assert.Single(replace.Invocations).Arguments;
        Assert.Equal("review", args[0]);
        Assert.Equal(imported with { Group = "local", Key = target.LocalId },
            Assert.Single(Assert.IsType<UsageDay[]>(args[1])));
        Assert.Empty(panel.FindAll("dialog"));
    }

    [Theory]
    [InlineData("{}", "statisticsInvalid")]
    [InlineData("""{"documentType":"socstash-statistics","schemaVersion":2}""", "prefNewer")]
    public async Task InvalidStatisticsCannotReplaceStoredCounts(string text, string expected)
    {
        var module = JSInterop.SetupModule("./sidebar");
        module.Setup<StatisticsTransfer.Snapshot?>("readStatistics", _ => true)
            .SetResult(new("review", CaptureInsights.Empty, [], [], text));
        var panel = await RenderTransfer();
        panel.Find("#statistics-file").Change("invalid.json");
        Assert.Contains(expected, panel.Find("[role=alert]").TextContent, StringComparison.Ordinal);
        Assert.Empty(panel.FindAll("dialog"));
        Assert.Empty(JSInterop.Invocations["replaceStatistics"]);
    }

    [Fact]
    public async Task ExportRetriesWithFreshCountsAfterTheBrowserRejectsTheDownload()
    {
        var module = JSInterop.SetupModule("./sidebar");
        var snapshot = new StatisticsTransfer.Snapshot("before", CaptureInsights.Empty, [], [], null);
        var read = module.Setup<StatisticsTransfer.Snapshot>("statisticsSnapshot").SetResult(snapshot);
        var export = module.Setup<object?>("exportStatistics", _ => true);
        export.SetException(new JSException("Denied"));
        var panel = await RenderTransfer();
        panel.Find(".file-actions button").Click();
        Assert.Contains("statisticsFailed", panel.Find("[role=alert]").TextContent, StringComparison.Ordinal);

        UsageDay count = new(Today, "local", "host.name", false, false, null, 3);
        read.SetResult(snapshot with { Insights = new(true, [], [count]) });
        export.SetResult(null);
        panel.Find(".file-actions button").Click();
        Assert.Empty(panel.FindAll("[role=alert]"));
        Assert.Equal(2, export.Invocations.Count);
        var file = Assert.IsType<string>(export.Invocations.Last().Arguments[0]);
        var rows = StatisticsDocument.Read(file, Today, [], new Dictionary<string, string> { ["local"] = "local" });
        Assert.Equal(count, Assert.Single(rows!));
    }

    private async Task<IRenderedComponent<StatisticsTransfer>> RenderTransfer()
    {
        var reference = await JSInterop.SidebarReferenceAsync();
        return Render<StatisticsTransfer>(builder => builder.Add(p => p.Label, key => key)
            .Add(p => p.Module, reference));
    }
}
