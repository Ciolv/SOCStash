// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;
using SOCStash.Core.Workspace;

namespace SOCStash.Core.Tests.Stashes;

public sealed class CaptureInsightsTests
{
    private const string Url = "https://example.test/app/security/cases/11111111-2222-4333-a444-555555555555";
    private readonly StashTransaction _transaction = new(TimeProvider.System);

    [Fact]
    public void CountSuccessfulGroupedCapturesOnlyAndRetainAcrossDeletion()
    {
        var save = new StashRequest("stash-append", Draft: new("host", "secret", Url, ""),
            Insight: new("capture", "group"));
        var state = _transaction.Apply(null, save).State!;
        state = _transaction.Apply(state, save).State!;
        state = _transaction.Apply(state, new("stash-create", CreationUrl: Url)).State!;
        var owner = state.Stashes[0];
        var expected = new StashDeletion(null, false, owner.Pairs, false);
        var deleted = _transaction.Apply(state, new("stash-delete-whole", owner.Id, Deletion: expected));
        Assert.Equal("Saved", deleted.Status);
        var item = Assert.Single(deleted.State!.Insights!.Counts);
        Assert.Equal("host", item.Key);
        Assert.Equal(1, item.Total);
        Assert.DoesNotContain("secret", item.ToString(), StringComparison.Ordinal);
        Assert.Null(_transaction.Apply(null, save with { Insight = null }).State!.Insights);
    }

    [Fact]
    public void GroupRankExcludesOldKeysAndCombinesExplicitOverrides()
    {
        var today = new DateOnly(2026, 5, 31);
        var usage = Enumerable.Range(1, 15).Select(i => new UsageDay(today, "g", "k" + i, false, false, null, i));
        var insights = new CaptureInsights(true, [new("g", true, ["k15"], ["pin"], ["auto"])],
            [.. usage, new(today.AddMonths(-3).AddDays(-1), "g", "old", false, false, null, 100)]);
        var plan = insights.Current(today).Plan("g", "token");
        Assert.Equal(11, plan.Highlight.Length);
        Assert.Equal("k14", plan.Highlight[0]);
        Assert.Contains("pin", plan.Highlight);
        Assert.DoesNotContain("pin", plan.Automatic);
        Assert.Contains("auto", plan.Automatic);
        Assert.DoesNotContain("k15", plan.Automatic);
    }

    [Fact]
    public void AutomaticCaptureChecksRecordAndRemembersRemovedPairs()
    {
        var state = _transaction.Apply(null, new("stash-create", CreationUrl: Url)).State!;
        var view = Url + "/?tabId=attachments";
        state = _transaction.Apply(state, new("stash-insights",
            Insight: new("policy", "g", Policy: new("g", true, [], [], ["host"])))).State!;
        var request = new StashRequest("stash-insights", CreationUrl: view, Insight: new("plan", "g"));
        var plan = _transaction.Apply(state, request).Plan!;
        Assert.Null(_transaction.Apply(state, request with { CreationUrl = Url + "x" }).Plan!.Token);
        var batch = new StashRequest("stash-insights", CreationUrl: view, Insight:
            new("observe", "g", Token: plan.Token, Alerts: ["R1", "R2"],
                Fields: [new("host", "one", view, "", null), new("other", "two", view, "", null)]));
        state = _transaction.Apply(state, batch).State!;
        var stash = state.Stashes.Single();
        Assert.Equal(["R1", "R2"], stash.Signals!.Alerts);
        Assert.True(Assert.Single(state.Insights!.Counts).Automatic);
        var pair = Assert.Single(stash.Pairs);
        state = _transaction.Apply(state, new("stash-delete", stash.Id, Pair: pair)).State!;
        Assert.Empty(_transaction.Apply(state, batch).State!.Stashes.Single().Pairs);
        var changed = batch with { Insight = batch.Insight! with { Fields = [new("host", "new", view, "", null)] } };
        Assert.Equal("new", Assert.Single(_transaction.Apply(state, changed).State!.Stashes.Single().Pairs).Value);
    }

    [Fact]
    public void QueryRankingUsesLocalIdentityLanguageAndFillability()
    {
        var query = new QueryTemplate("Original", "kql", "host:{{host}}");
        var renamed = query.Renamed("Renamed");
        var stash = new Stash(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch,
            [new("host", "web", 1, 1, DateTimeOffset.UnixEpoch, Url, "", "click")]);
        CaptureInsights history = new(true, [], [new(new(2026, 1, 1), "g", query.LocalId, true, false, null)]);
        var templates = new QueryTemplate[]
        {
            new("A", "kql", "host:{{missing}}"), renamed, new("B", "kql", "host:*"),
            new("C", "lucene", "host:*"), new("D", "esql", "FROM logs")
        };
        var result = QueryRecommendations.Suggest(templates, new("kql", ["lucene", "kql"]), stash, history, "g");
        Assert.Equal(["Renamed", "B", "C"], result.Select(item => item.Name));
        Assert.DoesNotContain(query.LocalId, TemplateDocument.Export([renamed]), StringComparison.Ordinal);
    }

    [Fact]
    public void UngroupedAlertsDoNotEnableAutomaticFieldsOrCountsAndCanBeRemoved()
    {
        var state = _transaction.Apply(null, new("stash-create", CreationUrl: Url)).State!;
        var plan = _transaction.Apply(state, new("stash-insights", CreationUrl: Url, Insight: new("plan"))).Plan!;
        Assert.Empty(plan.Automatic);
        var batch = new StashRequest("stash-insights", CreationUrl: Url, Insight: new("observe",
            Token: plan.Token, Alerts: ["sample"], Fields: [new("host", "one", Url, "", null)]));
        state = _transaction.Apply(state, batch).State!;
        Assert.Null(state.Insights);
        Assert.Empty(state.Stashes.Single().Pairs);
        state = _transaction.Apply(state, new("stash-insights", state.ActiveId,
            Insight: new("alerts", Alerts: [], Expected: ["sample"]))).State!;
        Assert.Empty(_transaction.Apply(state, batch).State!.Stashes.Single().Signals!.Alerts);
    }

    [Fact]
    public void PausingCollectionDoesNotResetCountsAndResetDoesNotChangeGroups()
    {
        var state = _transaction.Apply(null, new("stash-read")).State!;
        var save = new StashRequest("stash-append", Draft: new("host", "x", Url, ""),
            Insight: new("capture", "group"));
        state = _transaction.Apply(state, save).State!;
        state = _transaction.Apply(state, new("stash-insights", Insight: new("collect", Enabled: false))).State!;
        state = _transaction.Apply(state, save with { Draft = save.Draft! with { Value = "y" } }).State!;
        Assert.Equal(1, Assert.Single(state.Insights!.Counts).Total);
        state = _transaction.Apply(state, new("stash-insights", Insight: new("reset"))).State!;
        Assert.Empty(state.Insights!.Counts);
        Assert.False(state.Insights.Enabled);
    }

    [Fact]
    public void EditedValuesStayEditedWhenThePageRendersAgain()
    {
        var state = _transaction.Apply(null, new("stash-create", CreationUrl: Url)).State!;
        var save = new StashRequest("stash-append", Draft: new("host", "web-01", Url, ""),
            Insight: new("capture", "g"));
        state = _transaction.Apply(state, save).State!;
        var plan = _transaction.Apply(state, new("stash-insights", CreationUrl: Url,
            Insight: new("plan", "g"))).Plan!;
        Assert.Contains("host", plan.Automatic);
        var edit = new EditDraft(1, "host", "web-01", "host", "corrected");
        state = _transaction.Apply(state, new("stash-edit", state.ActiveId, Edit: edit)).State!;
        var batch = new StashRequest("stash-insights", CreationUrl: Url, Insight: new("observe", "g",
            Token: plan.Token, Alerts: ["A", "B"], Fields: [
                new("host", "web-01", Url, "", null, "A"),
                new("host", "web-02", Url, "", null, "B")
            ]));
        var result = _transaction.Apply(state, batch);
        Assert.Equal(1, result.Plan!.Added);
        Assert.Equal(["corrected", "web-02"], result.State!.Stashes[0].Pairs.Select(item => item.Value));
        Assert.Equal("automatic", result.State.Stashes[0].Pairs[1].CaptureMethod);
        Assert.Equal("B", Assert.Single(result.State.Insights!.Counts, row => row.Automatic).Alert);
        var other = _transaction.Apply(result.State, new("stash-create", CreationUrl: "https://example.test/other"));
        Assert.Equal("Conflict", _transaction.Apply(other.State, batch).Status);
    }

    [Fact]
    public void AnIndividualAlertDoesNotAuthorizeItsNeighborsOrMalformedFlyouts()
    {
        const string prefix = "https://example.test/app/security/alerts?flyoutV2=!((documentId:";
        var url = prefix + new string('a', 64) + ",indexName:alerts,kind:document))";
        var state = _transaction.Apply(null, new("stash-create", CreationUrl: url)).State!;
        var request = new StashRequest("stash-insights", CreationUrl: url, Insight: new("plan", "g"));
        Assert.NotNull(_transaction.Apply(state, request).Plan!.Token);
        var neighbor = prefix + new string('b', 64) + ",indexName:alerts,kind:document))";
        Assert.Null(_transaction.Apply(state, request with { CreationUrl = neighbor }).Plan!.Token);
        Assert.Null(_transaction.Apply(state, request with { CreationUrl = prefix }).Plan!.Token);
    }
}
