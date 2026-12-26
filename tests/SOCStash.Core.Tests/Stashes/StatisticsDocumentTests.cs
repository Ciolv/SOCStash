// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;
using SOCStash.Core.Workspace;

namespace SOCStash.Core.Tests.Stashes;

public sealed class StatisticsDocumentTests
{
    private const string Id = "46002ef6-71fa-49bc-b311-18ed81cfab89";
    private static readonly DateOnly Today = new(2026, 5, 31);
    private static readonly UsageDay Sample = new(Today, Id, "user", false, true, "Sign in", 9);
    private static string File(params UsageDay[] items) =>
        StatisticsDocument.Export(new(false, [new(Id, true, [], [], ["hidden"])], items), Today, []);

    [Fact]
    public void ExtractsOriginalStatisticsOnlyWhenUnambiguous()
    {
        var stats = File(Sample);
        Assert.Equal(stats, StatisticsDocument.Extract($$"""{ "statistics": {{stats}} }"""));
        Assert.Null(StatisticsDocument.Extract("""{ "statistics": null, "statistics": {} }"""));
        Assert.Null(StatisticsDocument.Extract("""{ "statistics": { "counts": [], "counts": [] } }"""));
    }

    [Fact]
    public void TransfersRetainedCountsOnly()
    {
        var boundary = Sample with { Day = Today.AddMonths(-3) };
        var json = File(Sample, boundary, boundary with { Day = boundary.Day.AddDays(-1) });
        Assert.DoesNotContain("hidden", json, StringComparison.Ordinal);
        Assert.Equal([Sample, boundary], StatisticsDocument.Read(json, Today, [])!);
        Assert.Equal([Sample], StatisticsDocument.Read(json, Today.AddDays(1), [])!);
        Assert.Empty(StatisticsDocument.Read(File(), Today, [])!);
    }

    [Fact]
    public void MapsQueriesToReviewedRenameAndCanonicalGroup()
    {
        QueryTemplate saved = new("Lookup", "kql", "local");
        QueryTemplate incoming = new("Lookup", "kql", "secret") { LocalId = Guid.NewGuid().ToString("N") };
        TemplateReview review = new([saved], [incoming]);
        review.Rows[0].Decision = ConflictAction.Rename;
        review.Rows[0].Rename = "Copy";
        var row = new UsageDay(Today, "legacy", saved.LocalId, true, false, null);
        var text = StatisticsDocument.Export(new(true, [], [row]), Today, [saved]);
        Assert.DoesNotContain("legacy", text, StringComparison.Ordinal);
        Assert.DoesNotContain("local", text, StringComparison.Ordinal);
        var mapped = StatisticsDocument.Read(text, Today, StatisticsDocument.Destinations(review),
            new Dictionary<string, string> { ["legacy"] = Id });
        Assert.Equal(row with { Group = Id, Key = incoming.LocalId }, Assert.Single(mapped!));
    }

    [Theory]
    [InlineData("\"total\":9", "\"total\":0")]
    [InlineData("\"total\":9", "\"total\":2147483648")]
    [InlineData("\"total\":9", "\"total\":9,\"total\":9")]
    [InlineData("\"total\":9", "\"total\":9,\"value\":\"secret\"")]
    [InlineData(Id, "https://example.test/")]
    [InlineData("2026-05-31", "2026-06-01")]
    [InlineData("user", " ")]
    [InlineData("\"query\":false", "\"query\":true")]
    [InlineData("\"schemaVersion\":1", "\"schemaVersion\":2")]
    public void InvalidSectionRejectsWholeFile(string oldText, string replacement)
    {
        var json = File(Sample).Replace(oldText, replacement, StringComparison.Ordinal);
        Assert.Null(StatisticsDocument.Read(json, Today, []));
        Assert.Equal(oldText.Contains("schemaVersion", StringComparison.Ordinal), StatisticsDocument.IsNewer(json));
    }

    [Fact]
    public void RejectsAmbiguousMappingAndRawTemplateIds()
    {
        Assert.Throws<InvalidOperationException>(() => File(Sample with { Query = true, Automatic = false }));
        Assert.Throws<InvalidOperationException>(() => File(Sample with { Group = "https://example.test" }));
        var json = File(Sample, Sample with { Group = "other" });
        Assert.Null(StatisticsDocument.Read(json, Today, [], new Dictionary<string, string> { ["other"] = Id }));
    }

    [Fact]
    public void PreserveUnmatchedNameWithoutAssigningItToAnotherQuery()
    {
        QueryTemplate saved = new("Lookup", "kql", "local");
        var query = new UsageDay(Today, Id, saved.LocalId, true, false, null);
        var text = StatisticsDocument.Export(new(true, [], [query]), Today, [saved]);
        var archived = Assert.Single(StatisticsDocument.Read(text, Today, [])!);
        Assert.Equal("Lookup", archived.TemplateName);
        var renamed = saved.Renamed("Renamed");
        Assert.Equal(query, Assert.Single(StatisticsDocument.Read(File(archived), Today, [renamed])!));
        Assert.Throws<InvalidOperationException>(() =>
            StatisticsDocument.Export(CaptureInsights.Empty, Today, [saved, renamed]));
    }

    [Fact]
    public void LargeImportedCountsDoNotOverflowRankingOrIncrement()
    {
        var top = Sample with { Total = int.MaxValue };
        var rows = StatisticsDocument.Read(File(top, Sample with { Alert = null }), Today, []);
        var state = CaptureInsights.Empty with { Counts = rows! };
        Assert.Equal("user", Assert.Single(state.Count(Sample).Plan(Id, null).Highlight));
        Assert.Equal(int.MaxValue, state.Count(Sample).Counts[0].Total);
    }

    [Fact]
    public void RejectsDuplicateBucketsEvenWithDifferentTotals()
    {
        var json = File(Sample, Sample with { Day = Today.AddDays(-1), Total = 10 });
        Assert.Null(StatisticsDocument.Read(json.Replace("05-30", "05-31", StringComparison.Ordinal), Today, []));
    }
}
