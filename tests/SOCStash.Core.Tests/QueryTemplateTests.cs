// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Core.Tests;

public sealed class QueryTemplateTests
{
    private static readonly Stash Empty = new(Guid.Empty, 1, default, []);
    private static readonly string[] Languages = ["kql", "lucene", "esql"];
    private static readonly QueryTemplate Saved = new("Host", "kql", "host: {{ip}}");

    [Fact]
    public void LiveValuesAreEscapedOnceAndQuotedNamesRemainLiteral()
    {
        var query = new TemplateBody("kql", "{{date}} {{\"date\"}} {{notes}} {{stash.name}}");
        var now = new DateTimeOffset(2026, 8, 1, 0, 0, 0, TimeSpan.Zero);
        var stash = new Stash(Guid.NewGuid(), 1, now, [Pair("date", "A", 1), Pair("date", "B", 2)])
        {
            Notes = Notebook.Literal("{{date}}")
        };
        var parts = query.Bind(stash.Pairs);
        Assert.Single(parts, part => part.Ambiguous).Choice = 1;
        var result = query.Resolve(parts, stash, "a\"b", now);
        Assert.Empty(result.Missing);
        Assert.Equal("\"2026-08-01\" \"A\" \"{{date}}\" \"a\\\"b\"", result.Text);
    }

    [Fact]
    public void QueryRankingTreatsLivePlaceholdersAsAvailableButQuotedKeysAsFields()
    {
        QueryTemplate live = new("Today", "kql", "day:{{date}}");
        QueryTemplate field = new("Captured", "kql", "day:{{\"date\"}}");
        var matches = QueryRecommendations.Suggest([field, live], new("kql", null), Empty, null, "logs");
        Assert.Equal([live, field], matches);
    }

    [Fact]
    public void RankingUsesThePreferredBodyOrBestEligibleFallback()
    {
        var stash = Empty with { Pairs = [Pair("host", "web", 1), Pair("ip", "192.0.2.1", 2)] };
        QueryTemplate fallback = new("Z", [new("lucene", "{{missing}}"), new("esql", "{{host}}")]);
        QueryTemplate preferred = new("A", [new("kql", "{{host}} {{missing}}"), new("lucene", "*")]);
        QueryTemplate partial = new("B", "kql", "{{host}} {{ip}} {{other}}");
        QueryTemplate repeated = new("C", "kql", "{{ip}} {{ip}} {{ip}} {{missing}}");
        var matches = QueryRecommendations.Suggest([preferred, partial, repeated, fallback],
            new("kql", null), stash, null, "logs");
        Assert.Equal([fallback, partial, preferred], matches);
    }

    [Fact]
    public void MalformedBodyIsIncompleteAndAConstantNeedsNoFields()
    {
        QueryTemplate malformed = new("A", "kql", "{{}}");
        QueryTemplate constant = new("Z", "lucene", "host:*");
        var matches = QueryRecommendations.Suggest([malformed, constant], new("kql", null), Empty, null, "logs");
        Assert.Equal([constant, malformed], matches);
    }

    [Theory]
    [InlineData("{{}}")]
    [InlineData("{{a}b}}")]
    [InlineData("{{\"x\" }}")]
    [InlineData("{{\"\\q\"}}")]
    [InlineData("{{\"x}}")]
    [InlineData("{{a{b}}")]
    public void MalformedSourceBlocksSaving(string body) =>
        Assert.Equal("tplSyntax", (Saved.Bodies[0] with { Body = body }).Error(Languages));

    [Fact]
    public void ValidationPreservesSourceAndUsesUtf8Limits()
    {
        Assert.Equal("tplNameError", (Saved with { Name = " hOST " }).Error([Saved], Languages));
        Assert.Equal("tplNameError", (Saved with { Name = "a\nb" }).Error([], Languages));
        Assert.Equal("tplBodyError", (Saved.Bodies[0] with { Body = " " }).Error(Languages));
        Assert.Equal("tplLanguageError", Saved.Error([], []));
        var full = Saved.Bodies[0] with { Body = new string('é', 32768) };
        Assert.Null(full.Error(Languages));
        Assert.Equal("tplBodyError", (full with { Body = full.Body + "!" }).Error(Languages));
        Assert.False(Saved.Eligible([]));
        Assert.True(Saved.Eligible(null));
        Assert.True(Saved.Eligible(["lucene", "kql"]));
    }

    [Fact]
    public void ResolvesIndependentChoicesInSourceOrder()
    {
        var query = Saved.Bodies[0] with { Body = "\\{{x}} {{\"a}b\"}} {{x}} {{x}} {{X}} {{ x }}" };
        var parts = query.Bind([Pair("x", "old", 1), Pair("x", "new", 2), Pair("a}b", "0\"7", 3)]);
        var choices = parts.Where(part => part.Ambiguous).ToArray();
        Assert.Equal(2, choices.Length);
        Assert.Equal("new", choices[0].Matches[0].Value);
        Assert.Throws<InvalidOperationException>(() => query.Resolve(parts, Empty, "", default));
        choices[0].Choice = 2;
        choices[1].Choice = 1;
        var result = query.Resolve(parts, Empty, "", default);
        Assert.Equal("{{x}} \"0\\\"7\" \"new\" \"old\"  ", result.Text);
        Assert.Equal(["X", " x "], result.Missing);
    }

    [Theory]
    [InlineData("kql", "a\\b\n", "\"a\\\\b\\n\"")]
    [InlineData("esql", "\"a\"\t", "\"\\\"a\\\"\\t\"")]
    [InlineData("lucene", "a\"b", "\"a\\\"b\"")]
    public void FormatWholeLiteral(string language, string input, string expected) =>
        Assert.Equal(expected, LanguageRegistry.Format(language, input));

    [Theory]
    [InlineData("kql")]
    [InlineData("lucene")]
    [InlineData("esql")]
    public void EachPlaceholderUsesTheChosenPairsDeclaration(string language)
    {
        var query = new TemplateBody(language, "{{x}} {{x}} {{flag}} {{\"date\"}} {{ip}}");
        var parts = query.Bind([
            Pair("x", "42", 1) with { DeclaredType = new("Number", "number") },
            Pair("x", "12", 2) with { DeclaredType = new("String", "text") },
            Pair("flag", "true", 3) with { DeclaredType = new("Boolean", "boolean") },
            Pair("date", "Dec 1, 2026", 4) with { DeclaredType = new("Date", "date") },
            Pair("ip", "192.0.2.1", 5) with { DeclaredType = new("IP", "text") }
        ]);
        var choices = parts.Where(part => part.Ambiguous).ToArray();
        choices[0].Choice = 1;
        choices[1].Choice = 2;
        Assert.Equal("42 \"12\" true \"Dec 1, 2026\" \"192.0.2.1\"", query.Resolve(parts, Empty, "", default).Text);
        choices[0].Choice = 2;
        choices[1].Choice = 1;
        Assert.Equal("\"12\" 42 true \"Dec 1, 2026\" \"192.0.2.1\"", query.Resolve(parts, Empty, "", default).Text);
    }

    [Fact]
    public void UnsupportedValuesNeverFallBackToRawText()
    {
        Assert.Throws<FormatException>(() => LanguageRegistry.Format("unknown", "example"));
        Assert.Throws<FormatException>(() => LanguageRegistry.Format("kql", "\0"));
    }

    [Fact]
    public void SourceOnlyTransferRejectsEntireInvalidFile()
    {
        var json = TemplateDocument.Export([Saved]);
        Assert.Equal(Saved, Assert.Single(TemplateDocument.Read(json, Languages).Items));
        Assert.Equal("tplNewer", TemplateDocument.Read(json.Replace(":1,", ":3,", StringComparison.Ordinal),
            Languages).Error);
        Assert.Equal("tplFile", TemplateDocument.Read("{\"bad\":1}", Languages).Error);
        Assert.Equal("tplFile", TemplateDocument.Read("?", Languages).Error);
        var invalid = TemplateDocument.Read(TemplateDocument.Export([Saved, Saved with { Name = " host " },
            new("ok", "esql", "{{")]), Languages);
        Assert.Empty(invalid.Items);
        Assert.Equal(2, invalid.Invalid);
    }

    [Fact]
    public void StaleReviewKeepsOnlyStillValidDecisions()
    {
        var incoming = new QueryTemplate("Host", "kql", "new");
        var other = Saved with { Name = "Other" };
        var review = new TemplateReview([Saved], [incoming, other]);
        Assert.False(review.Ready);
        var row = review.Rows[0];
        row.Decision = ConflictAction.Rename;
        row.Rename = " other ";
        Assert.False(review.Ready);
        row.Rename = "Third";
        Assert.True(review.Ready);
        Assert.Equal(3, review.Result().Length);
        var updated = review.Refresh([Saved, other]);
        Assert.Equal(ConflictAction.Rename, updated.Rows[0].Decision);
        Assert.Equal(1, updated.Duplicates);
        Assert.False(updated.Refresh([Saved, other with { Name = "third" }]).Ready);
        Assert.False(updated.Refresh([new("Host", "esql", "host: {{ip}}")]).Ready);
        row.Decision = ConflictAction.Replace;
        Assert.Equal([incoming, other], review.Result());
        row.Decision = ConflictAction.Ignore;
        Assert.Equal([Saved, other], review.Result());
    }

    private static readonly QueryTemplate Mixed =
        new("Host", [Saved.Bodies[0], new("esql", "FROM logs | WHERE host == {{ip}}")]);

    [Fact]
    public void EffectiveLanguageSelectsOnlyEligibleBodies()
    {
        Assert.Null(Mixed.Error([], Languages));
        Assert.False(Mixed.Eligible(["lucene"]));
        Assert.True(Mixed.Eligible(["esql"]));
        Assert.Null(Mixed.SelectBody(new("lucene", ["kql", "lucene"])));
        Assert.Null(Mixed.SelectBody(new("esql", ["kql"])));
        Assert.Null(Mixed.SelectBody(new(null, null)));
        Assert.Equal(Mixed.Bodies[1], Mixed.SelectBody(new("esql", null)));
        Assert.Equal(Mixed.Bodies[0], Mixed.SelectBody(new(null, ["kql"])));
        Assert.Equal(Saved, Mixed.Without("esql"));
        Assert.Null(Saved.Without("kql"));
    }

    [Fact]
    public void TransferPreservesWholeTemplatesAndIgnoresOrderInReview()
    {
        var other = Saved with { Name = "Other" };
        var json = TemplateDocument.Export([Mixed, other]);
        Assert.Contains("\"schemaVersion\":2", json, StringComparison.Ordinal);
        Assert.Equal([Mixed, other], TemplateDocument.Read(json, Languages).Items);
        var reordered = Mixed with { Name = "host", Bodies = [.. Mixed.Bodies.Reverse()] };
        Assert.Equal(1, new TemplateReview([Mixed], [reordered]).Duplicates);
        var review = new TemplateReview([Saved], [Mixed]);
        Assert.False(review.Ready);
        review.Rows[0].Decision = ConflictAction.Replace;
        Assert.Equal(Mixed, Assert.Single(review.Result()));
        Assert.False(review.Refresh([new("Host", "esql", "FROM logs")]).Ready);
    }

    [Theory]
    [InlineData("[]")]
    [InlineData("[null]")]
    [InlineData("[{\"languageId\":\"kql\",\"body\":\"x\",\"other\":0}]")]
    [InlineData("[{\"languageId\":\"kql\",\"body\":\"x\"},{\"languageId\":\"kql\",\"body\":\"y\"}]")]
    [InlineData("[{\"languageId\":\"kql\",\"body\":\"x\"},{\"languageId\":\"esql\",\"body\":\"{{\"}]")]
    public void RejectsEntireDocumentOnInvalidBodies(string bodies)
    {
        var text = $$"""
            {"documentType":"socstash-query-templates","schemaVersion":2,"templates":[
                {"name":"valid","bodies":[{"languageId":"lucene","body":"*"}]},
                {"name":"invalid","bodies":{{bodies}}}
            ]}
            """;
        var file = TemplateDocument.Read(text, Languages);
        Assert.Empty(file.Items);
        Assert.Equal(2, file.Entry);
        Assert.Equal(1, file.Invalid);
    }

    private static CapturedPair Pair(string key, string value, int seq) =>
        new(key, value, seq, seq, DateTimeOffset.UnixEpoch, "", "", "selection");
}
