// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Core.Tests;

public sealed class TemplateCompletionTests
{
    [Fact]
    public void TemplateKeysFollowTheActiveGroupsRemainingFieldHistory()
    {
        var day = new DateOnly(2026, 8, 1);
        var history = new CaptureInsights(true, [], [
            new(day, "a", "old", false, true, null),
            new(day, "b", "private", false, true, null),
            new(day, "a", "query", true, false, null),
            new(day, "a", "field", false, false, null)
        ]);
        var stash = new Stash(Guid.Empty, 1, default, [new("field", "value", 1, 1, default, "", "", "selection")]);

        Assert.Equal(["field", "old"], FieldKeys.ForTemplates([stash], history, "a"));
        Assert.Equal(["field"], FieldKeys.ForTemplates([stash], history.Current(day.AddMonths(4)), "a"));
        Assert.Equal(["field"], FieldKeys.ForTemplates([stash], history, null));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("kql")]
    public void CompleteFieldsAndLiveTokensAtOpeningBraces(string? language)
    {
        var all = TemplateCompletion.Suggest(language, "{{", 2, []);
        Assert.Equal(8, all.Length);
        Assert.Contains(all, edit => edit.Text == "{{notes}}");
        var matches = TemplateCompletion.Suggest(language, "x {{DAT}}!", 7, ["date", "date"]);
        Assert.Equal(["{{\"date\"}}", "{{date}}", "{{datetime}}"], matches.Select(edit => edit.Text));
        Assert.All(matches, edit => Assert.Equal((2, 9), (edit.Start, edit.End)));
        Assert.Empty(TemplateCompletion.Suggest(language, "\\{{", 3, []));
    }

    [Theory]
    [InlineData("{{ho#1}}", 4)]
    [InlineData("{{ho name}}", 4)]
    [InlineData("{{ho name}}", 9)]
    public void NeverSplitAnExistingField(string source, int caret)
    {
        Assert.Empty(TemplateCompletion.Suggest(null, source, caret, ["host", "name"]));
        Assert.Empty(TemplateCompletion.Suggest("kql", source, caret, ["host", "name"]));
    }

    [Fact]
    public void AnalysisRequiresBracesAndProtectsLiteralIndexes()
    {
        Assert.Empty(TemplateCompletion.Suggest(null, "host", 4, ["host"]));
        var edit = Assert.Single(TemplateCompletion.Suggest(null, "{{host", 6, ["host#1"]));
        Assert.Equal("{{\"host#1\"}}", edit.Text);
    }

    [Theory]
    [InlineData("kql", "sou|", "source.ip : {{source.ip}}")]
    [InlineData("lucene", "source.ip|", "source.ip : {{source.ip}}")]
    [InlineData("esql", "WHERE sou|", "WHERE source.ip == {{source.ip}}")]
    [InlineData("kql", "(sou| : {{host}})", "(source.ip : {{host}})")]
    [InlineData("lucene", "host: sou|", "host: {{source.ip}}")]
    [InlineData("esql", "host == {{sou|}}", "host == {{source.ip}}")]
    [InlineData("kql", "{{sou|", "{{source.ip}}")]
    [InlineData("kql", "sou| {{source.ip}}", "source.ip : {{source.ip}}")]
    [InlineData("kql", "sou| : ", "source.ip : {{source.ip}}")]
    [InlineData("lucene", "(sou|:)", "(source.ip: {{source.ip}})")]
    [InlineData("esql", "sou| == ", "source.ip == {{source.ip}}")]
    [InlineData("esql", "Source.IP| == 7", "source.ip == 7")]
    public void InsertOnlyMissingParts(string language, string sample, string expected)
    {
        var index = sample.IndexOf('|', StringComparison.Ordinal);
        var source = sample.Remove(index, 1);
        var edit = Assert.Single(TemplateCompletion.Suggest(language, source, index, ["source.ip"]));
        Assert.Equal(expected, source[..edit.Start] + edit.Text + source[edit.End..]);
    }

    [Theory]
    [InlineData("esql", "WHERE \"sou")]
    [InlineData("esql", "// sou")]
    [InlineData("kql", "\\{{sou")]
    [InlineData("unsupported", "sou")]
    public void NoSuggestionInUnrelatedContexts(string language, string source) =>
        Assert.Empty(TemplateCompletion.Suggest(language, source, source.Length, ["source.ip"]));

    [Theory]
    [InlineData("lucene", "a+b", "a\\+b : {{a+b}}")]
    [InlineData("kql", "a:b", "a\\:b : {{a:b}}")]
    [InlineData("esql", "a b`c", "`a b``c` == {{a b`c}}")]
    [InlineData("kql", "a{b}", "a\\{b\\} : {{\"a{b}\"}}")]
    public void EscapesIdentifiersAndPlaceholdersSeparately(string language, string key, string expected)
    {
        var edit = Assert.Single(TemplateCompletion.Suggest(language, "a", 1, [key]));
        Assert.Equal(expected, edit.Text);
        var parts = new TemplateBody(language, edit.Text).Bind([]);
        Assert.Equal(key, Assert.Single(parts, part => part.Key is not null).Key);
    }

    [Fact]
    public void PrefixFilterIsBoundedAndPreservesCase()
    {
        string[] keys = ["ip", "IP", "ip", "host", .. Enumerable.Range(1, 25).Select(n => $"ip{n}")];
        Assert.Empty(FieldKeys.Suggest(keys, ""));
        var matches = FieldKeys.Suggest(keys, "ip");
        Assert.Equal(10, matches.Length);
        Assert.Equal("ip", matches[0]);
        Assert.Equal("IP", matches[1]);
        Assert.Distinct(matches);
        Assert.DoesNotContain("host", matches);
    }

    [Theory]
    [InlineData("kql", "@timestamp")]
    [InlineData("lucene", "_id")]
    [InlineData("esql", "@timestamp")]
    [InlineData("kql", "source.ip")]
    [InlineData("lucene", "source.ip")]
    [InlineData("esql", "source.ip")]
    public void ExactIdentifiersProduceValidQueries(string language, string key)
    {
        var edit = Assert.Single(TemplateCompletion.Suggest(language, key, key.Length, [key]));
        Assert.StartsWith(key + " ", edit.Text, StringComparison.Ordinal);
        var body = language == "esql" ? "FROM logs-* | WHERE " + edit.Text : edit.Text;
        Assert.Null(QuerySyntax.Analyze(language, body).Issue);
    }
}
