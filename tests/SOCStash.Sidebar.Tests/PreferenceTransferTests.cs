// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json;
using Bunit;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.JSInterop;
using SOCStash.Browser.Common;
using SOCStash.Browser.Firefox;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;
using SOCStash.Core.Workspace;

namespace SOCStash.Sidebar.Tests;

public sealed class PreferenceTransferTests : BunitContext
{
    private readonly PreferencesModule _module = new();

    public PreferenceTransferTests() =>
        Services.AddSingleton<IJSRuntime>(_module);

    [Fact]
    public void RetentionPreviewExcludesPinnedStashesAndAnEmptyActiveStash()
    {
        Stash active = new(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch, []);
        var inactive = active with { Id = Guid.NewGuid(), Number = 2 };
        var pinned = active with { Id = Guid.NewGuid(), Number = 3, Pinned = true };
        var state = new StashState(active.Id, [active, inactive, pinned]);
        var panel = Render<PreferenceTransfer>();
        var json = JsonSerializer.Serialize(state, JsonSerializerOptions.Web);
        Assert.Equal(inactive.Id, Assert.Single(panel.Instance.Expired(json, 60)));
    }

    [Theory]
    [InlineData("collision", "skip")]
    [InlineData("choose", "override")]
    public void PoolDecisionRequestsAnUpdatedPreviewBeforeAllowingPublication(string action, string choice)
    {
        LanguagePool incoming = new("pool-a", "Cases", ["kql"], "kql");
        LanguagePool saved = new("pool-a", "Logs", ["lucene"], "lucene");
        var collision = action == "collision" ? incoming with { Id = "pool-b" } : null;
        GroupImportReview.PoolRow row = new(incoming, saved, collision, action, null, ["example.test"]);
        _module.Review = Preview(pool: row);
        var panel = Render<PreferenceTransfer>();
        panel.Find("#preferences-file").Change("pools.json");
        Assert.Contains("example.test", panel.Find("dialog article").TextContent, StringComparison.Ordinal);
        Assert.True(panel.Find("dialog .primary").HasAttribute("disabled"));
        Assert.Equal(collision is null, panel.FindAll("option[value=override]").Count == 1);

        _module.Review = Preview(pool: row with { Decision = choice });
        panel.Find("dialog select").Change(choice);
        Assert.Equal([incoming.Id, choice], _module.Decision);
        Assert.Empty(_module.Confirmations);
        Assert.False(panel.Find("dialog .primary").HasAttribute("disabled"));
        panel.Find("dialog .primary").Click();
        Assert.Single(_module.Confirmations);
    }

    [Fact]
    public void RefreshedReviewRequiresBothAcknowledgementsAgainBeforeClearingHistory()
    {
        var statistics = StatisticsDocument.Export(CaptureInsights.Empty, new DateOnly(2026, 1, 1), []);
        _module.Review = Preview(statistics: """{"statistics":""" + statistics + "}", destructive: true);
        _module.Refresh = _module.Review;
        var panel = Render<PreferenceTransfer>();
        panel.Find("#preferences-file").Change("settings.json");

        void Acknowledge()
        {
            var checks = panel.FindAll(".review-ack input");
            Assert.Equal(2, checks.Count);
            Assert.All(checks, input => Assert.False(input.HasAttribute("checked")));
            checks[0].Change(true);
            Assert.True(panel.Find("dialog .primary").HasAttribute("disabled"));
            panel.Find(".statistics-review input").Change(true);
            Assert.False(panel.Find("dialog .primary").HasAttribute("disabled"));
            panel.Find("dialog .primary").Click();
        }

        Assert.Contains("statisticsClear", panel.Find("dialog").TextContent, StringComparison.Ordinal);
        Acknowledge();
        Assert.Contains("prefStale", panel.Find("dialog").TextContent, StringComparison.Ordinal);
        _module.Refresh = null;
        Acknowledge();
        Assert.Empty(panel.FindAll("dialog"));
        Assert.Equal(2, _module.Confirmations.Count);
        Assert.All(_module.Confirmations, args =>
        {
            Assert.True(Assert.IsType<bool>(args[2]));
            Assert.Empty(Assert.IsType<UsageDay[]>(args[4]));
        });
    }

    [Fact]
    public void ReportConflictRequiresAChoiceAndRetryPreservesThePlanWithoutReplacingStatistics()
    {
        var report = new OutcomeTemplate("Summary", "Incoming", []);
        _module.Review = Preview(outcomes: OutcomeDocument.Export([report]));
        var panel = Render<PreferenceTransfer>();
        panel.Find("#preferences-file").Change("settings.json");
        Assert.True(panel.Find("dialog .primary").HasAttribute("disabled"));
        panel.Find("dialog select").Change("Replace");
        _module.Fail = true;
        panel.Find("dialog .primary").Click();
        Assert.Contains("prefFailed", panel.Find("dialog [role=alert]").TextContent, StringComparison.Ordinal);
        Assert.Empty(_module.Confirmations);
        _module.Fail = false;
        panel.Find("dialog .primary").Click();

        var args = Assert.Single(_module.Confirmations);
        Assert.Equal(report.Body, Assert.Single(Assert.IsType<OutcomeTemplate[]>(args[3])).Body);
        Assert.False(Assert.IsType<bool>(args[2]));
        Assert.Null(args[4]);
        Assert.Empty(panel.FindAll("dialog"));
    }

    [Theory]
    [InlineData("{}", null, null, "/templates")]
    [InlineData(null, "{}", null, "/outcomes")]
    [InlineData(null, null, "{}", "/statistics")]
    [InlineData(null, """{"documentType":"socstash-outcome-templates","schemaVersion":2}""", null, "prefNewer")]
    [InlineData(null, null, """{"statistics":{"documentType":"socstash-statistics","schemaVersion":2}}""", "prefNewer")]
    public void InvalidSectionBlocksTheWholeImportAndACorrectedFileCanBeCancelled(
        string? templates, string? outcomes, string? statistics, string message)
    {
        _module.Review = Preview(templates, outcomes, statistics);
        var panel = Render<PreferenceTransfer>();
        panel.Find("#preferences-file").Change("bad.json");
        Assert.Contains(message, panel.Find("[role=alert]").TextContent, StringComparison.Ordinal);
        Assert.Empty(panel.FindAll("dialog"));
        _module.Review = Preview();
        panel.Find("#preferences-file").Change("corrected.json");
        Assert.Empty(panel.FindAll("[role=alert]"));
        panel.Find("dialog [data-dismiss]").Click();
        Assert.Empty(panel.FindAll("dialog"));
        Assert.True(_module.Cancelled);
        Assert.Empty(_module.Confirmations);
    }

    [Fact]
    public void DownloadFailureReenablesExportAndRetryUsesTheCurrentSnapshot()
    {
        _module.Fail = true;
        var panel = Render<PreferenceTransfer>();
        panel.Find(".file-actions button").Click();
        Assert.Contains("prefFailed", panel.Find("[role=alert]").TextContent, StringComparison.Ordinal);
        Assert.False(panel.Find(".file-actions button").HasAttribute("disabled"));
        _module.Fail = false;
        _module.Snapshot = _module.Snapshot with { Items = [new("Host", "kql", "host.name")] };
        panel.Find(".file-actions button").Click();
        Assert.Empty(panel.FindAll("[role=alert]"));
        Assert.Equal(TemplateDocument.Export(_module.Snapshot.Items), _module.Download![0]);
        Assert.Equal(_module.Snapshot.Export(), _module.Download[1]);
    }

    private static object Preview(string? templates = null, string? outcomes = null, string? statistics = null,
        bool destructive = false, GroupImportReview.PoolRow? pool = null) => new
        {
            previous = "light",
            theme = "dark",
            previousCorner = "top-left",
            corner = "bottom-right",
            current = new
            {
                mode = "all",
                idleMinutes = 90,
                resume = new
                {
                    enabled = true,
                    minutes = 5,
                    hosts = new[] { "known.test" }
                }
            },
            incoming = new
            {
                mode = "vertical-tabs",
                idleMinutes = 60,
                resume = new
                {
                    enabled = false,
                    minutes = 0,
                    hosts = new[] { "new.test" }
                }
            },
            previousGroup = "",
            selectedGroup = "Cases",
            patterns = Array.Empty<object>(),
            rows = pool is null ? Array.Empty<GroupImportReview.PoolRow>() : [pool],
            notices = Array.Empty<object>(),
            lost = Array.Empty<string>(),
            complete = pool is null || pool.Decision is not null,
            expired = destructive ? 1 : 0,
            destructive,
            counts = new { imported = 1, skipped = 0, duplicates = 0 },
            sites = new[] { new { pattern = "https://example.test/*", active = false } },
            templates = templates ?? TemplateDocument.Export([]),
            items = Array.Empty<QueryTemplate>(),
            outcomes,
            reports = new[] { new OutcomeTemplate("Summary", "Existing", []) },
            prompt = true,
            statistics,
            insights = CaptureInsights.Empty,
            groupIds = new Dictionary<string, string>()
        };

    // Exercise the same JSON boundary as the private browser review DTO.
    private sealed class PreferencesModule : IJSObjectReference, IJSRuntime
    {
        public object? Review { get; set; }
        public object? Refresh { get; set; }
        public bool Fail { get; set; }
        public bool Cancelled { get; private set; }
        public object?[]? Decision { get; private set; }
        public object?[]? Download { get; private set; }
        public List<object?[]> Confirmations { get; } = [];
        public StatisticsTransfer.Snapshot Snapshot { get; set; } = new("1", CaptureInsights.Empty, [], [], null);

        public ValueTask<T> InvokeAsync<T>(string method, CancellationToken token, object?[]? args) =>
            throw new NotSupportedException(method);

        public ValueTask<T> InvokeAsync<T>(string method, object?[]? args)
        {
            object? result = null;
            switch (method)
            {
                case "import" when args is ["./js/preferences.js"]: result = this; break;
                case "translate":
                    result = ((string[])args![0]!).Distinct().ToDictionary(key => key);
                    break;
                case "review": result = Review; break;
                case "decide": Decision = args; result = Review; break;
                case "statisticsSnapshot": result = Snapshot; break;
                case "cancel": Cancelled = true; break;
                case "confirm" or "download" when Fail: throw new JSException("Storage unavailable");
                case "confirm":
                    Confirmations.Add(args!);
                    result = Refresh;
                    break;
                case "download": Download = args; break;
                default: throw new NotSupportedException(method);
            }
            if (result is null) return ValueTask.FromResult(default(T)!);
            if (result is T typed) return ValueTask.FromResult(typed);
            var json = JsonSerializer.SerializeToElement(result, JsonSerializerOptions.Web);
            return ValueTask.FromResult(json.Deserialize<T>(JsonSerializerOptions.Web)!);
        }

        public ValueTask DisposeAsync() => ValueTask.CompletedTask;
    }
}
