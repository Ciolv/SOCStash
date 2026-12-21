// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Core.Tests;

public sealed class QueryTemplateTests
{
    private static readonly string[] Languages = ["kql", "lucene", "esql"];
    private static readonly QueryTemplate Saved = new("Host", "kql", "host: {{ip}}");

    [Theory]
    [InlineData("{{}}")]
    [InlineData("{{a}b}}")]
    [InlineData("{{\"x\" }}")]
    [InlineData("{{\"\\q\"}}")]
    [InlineData("{{\"x}}")]
    [InlineData("{{a{b}}")]
    public void MalformedSourceBlocksSaving(string body) =>
        Assert.Equal("tplSyntax", (Saved with { Body = body }).Error([], Languages));

    [Fact]
    public void ValidationPreservesSourceAndUsesUtf8Limits()
    {
        Assert.Equal("tplNameError", (Saved with { Name = " hOST " }).Error([Saved], Languages));
        Assert.Equal("tplNameError", (Saved with { Name = "a\nb" }).Error([], Languages));
        Assert.Equal("tplBodyError", (Saved with { Body = " " }).Error([], Languages));
        Assert.Equal("tplLanguageError", Saved.Error([], []));
        var full = Saved with { Body = new string('é', 32768) };
        Assert.Null(full.Error([], Languages));
        Assert.Equal("tplBodyError", (full with { Body = full.Body + "!" }).Error([], Languages));
        Assert.False(Saved.Eligible([]));
        Assert.True(Saved.Eligible(null));
        Assert.True(Saved.Eligible(["lucene", "kql"]));
    }

    [Fact]
    public void ResolvesIndependentChoicesInSourceOrder()
    {
        var query = Saved with { Body = "\\{{x}} {{\"a}b\"}} {{x}} {{x}} {{X}} {{ x }}" };
        var parts = query.Bind([Pair("x", "old", 1), Pair("x", "new", 2), Pair("a}b", "0\"7", 3)]);
        var choices = parts.Where(part => part.Ambiguous).ToArray();
        Assert.Equal(2, choices.Length);
        Assert.Equal("new", choices[0].Matches[0].Value);
        Assert.Throws<InvalidOperationException>(() => query.Resolve(parts));
        choices[0].Choice = 2;
        choices[1].Choice = 1;
        var result = query.Resolve(parts);
        Assert.Equal("{{x}} \"0\\\"7\" \"new\" \"old\"  ", result.Text);
        Assert.Equal(["X", " x "], result.Missing);
    }

    [Theory]
    [InlineData("kql", "a\\b\n", "\"a\\\\b\\n\"")]
    [InlineData("esql", "\"a\"\t", "\"\\\"a\\\"\\t\"")]
    [InlineData("lucene", "a\"b", "\"a\\\"b\"")]
    public void FormatWholeLiteral(string language, string input, string expected) =>
        Assert.Equal(expected, LanguageRegistry.Format(language, input));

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
        Assert.Equal("tplNewer", TemplateDocument.Read(json.Replace(":1,", ":2,", StringComparison.Ordinal),
            Languages).Error);
        Assert.Equal("tplFile", TemplateDocument.Read("{\"bad\":1}", Languages).Error);
        Assert.Equal("tplFile", TemplateDocument.Read("?", Languages).Error);
        var invalid = TemplateDocument.Read(TemplateDocument.Export([Saved, Saved with { Name = " host " },
            Saved with { Name = "ok", Body = "{{" }]), Languages);
        Assert.Empty(invalid.Items);
        Assert.Equal(2, invalid.Invalid);
    }

    [Fact]
    public void StaleReviewKeepsOnlyStillValidDecisions()
    {
        var incoming = Saved with { Body = "new" };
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
        Assert.False(updated.Refresh([Saved with { LanguageId = "esql" }]).Ready);
        row.Decision = ConflictAction.Replace;
        Assert.Equal([incoming, other], review.Result());
        row.Decision = ConflictAction.Ignore;
        Assert.Equal([Saved, other], review.Result());
    }

    private static CapturedPair Pair(string key, string value, int seq) =>
        new(key, value, seq, seq, DateTimeOffset.UnixEpoch, "", "", "selection");
}
