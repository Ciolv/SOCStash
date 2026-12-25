// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Languages;
using SOCStash.Core.Templates;

namespace SOCStash.Core.Tests;

public sealed class QuerySyntaxTests
{
    [Theory]
    [InlineData("kql", "host.name: {{host}} AND NOT response.status >= 400")]
    [InlineData("kql", "user: \\{{not-a-placeholder}}")]
    [InlineData("lucene", "message:\\{{literal}} AND name:{{\"a}b\"}}")]
    [InlineData("kql", "user:{ first: Alice and last: (Jones or Smith) }")]
    [InlineData("lucene", "+host:{{host}} AND -user:(root OR \"system user\")")]
    [InlineData("lucene", "event.id:[{{start}} TO {{end}}} AND path:/a[0-9]+/")]
    [InlineData("lucene", "message:\"connection error\"~3 OR host:web*^2")]
    [InlineData("esql", "FROM logs-*,metrics-* | WHERE host.name == {{host}} AND bytes > 42 | LIMIT 10")]
    [InlineData("esql", "ROW flag = true | EVAL id = TO_STRING({{\"field | 1\"}}) | KEEP id")]
    [InlineData("esql", "FROM logs-* // source\n| STATS total = COUNT(*) BY host.name | SORT total DESC")]
    [InlineData("esql", "FROM logs-* | WHERE `status code` IN (200, 201) AND user IS NOT NULL")]
    [InlineData("esql", "FROM logs-* | WHERE message LIKE \"*\" /* | LIMIT */ | KEEP *")]
    public void RecognizesSupportedExpressions(string language, string source)
    {
        var analysis = QuerySyntax.Analyze(language, source);
        Assert.Null(analysis.Issue);
        Assert.Equal(source, string.Concat(analysis.Tokens.Select(token => token.Text)));
    }

    [Theory]
    [InlineData("kql", "{{key}}:value")]
    [InlineData("kql", "host:'{{host}}'")]
    [InlineData("lucene", "host:\"{{host}}\"")]
    [InlineData("esql", "FROM logs-* | WHERE name == \"{{name}}\"")]
    [InlineData("esql", "FROM (")]
    [InlineData("esql", "FROM logs-* | WHERE {{x}} {{y}}")]
    [InlineData("kql", "field:")]
    [InlineData("kql", "host: {{ip}} AND OR port: 80")]
    [InlineData("kql", "host == {{ip}}")]
    [InlineData("kql", "host: (foo OR )")]
    [InlineData("kql", "host: \"oops")]
    [InlineData("lucene", "price:[0 10]")]
    [InlineData("lucene", "price:[0 TO ]")]
    [InlineData("lucene", "status: AND name: user")]
    [InlineData("lucene", "host:{{ip}}^")]
    [InlineData("lucene", "host:/foo")]
    [InlineData("esql", "WHERE bytes == {{bytes}}")]
    [InlineData("esql", "FROM | LIMIT 4")]
    [InlineData("esql", "FROM logs-* |")]
    [InlineData("esql", "FROM logs-* | WHEER x == 3")]
    [InlineData("esql", "FROM logs-* | WHERE host = {{value}}")]
    [InlineData("esql", "FROM logs-* | WHERE == {{value}}")]
    [InlineData("esql", "FROM logs-* | WHERE host {{value}}")]
    [InlineData("esql", "FROM logs-* | WHERE bytes > AND status == 200")]
    [InlineData("esql", "FROM logs-* | WHERE name == \"value")]
    [InlineData("esql", "FROM logs-* | LIMIT abc")]
    [InlineData("esql", "FROM logs-* | STATS COUNT(")]
    [InlineData("esql", "FROM logs-* | /* unclosed")]
    public void ReportsLocalSyntaxErrors(string language, string source)
    {
        var analysis = QuerySyntax.Analyze(language, source);
        Assert.NotNull(analysis.Issue);
        Assert.Equal(source, string.Concat(analysis.Tokens.Select(token => token.Text)));
    }

    [Fact]
    public void HighlightsUntrustedSourceAndOnlyRealPlaceholders()
    {
        const string body = """message: "<script> {{"a}b"}} \\{{literal}}" AND count >= 12""";
        var analysis = QuerySyntax.Analyze("kql", body);
        Assert.Equal("tplQueryLiteral", analysis.Issue?.MessageKey);
        Assert.Equal(body, string.Concat(analysis.Tokens.Select(token => token.Text)));
        var key = Assert.Single(analysis.Tokens, token => token.Kind == QueryTokenKind.Placeholder);
        Assert.Equal("{{\"a}b\"}}", key.Text);
        Assert.Contains(analysis.Tokens, token => token.Kind == QueryTokenKind.Field && token.Text == "message");
        Assert.Contains(analysis.Tokens, token => token.Kind == QueryTokenKind.Keyword && token.Text == "AND");
        Assert.Contains(analysis.Tokens, token => token.Kind == QueryTokenKind.Operator && token.Text == ">=");
        Assert.Contains(analysis.Tokens, token => token.Kind == QueryTokenKind.Number && token.Text == "12");
    }

    [Fact]
    public void ReportsTheOffendingTokenAcrossLineEndings()
    {
        var issue = QuerySyntax.Analyze("esql", "FROM logs-*\r\n| WHERE host = {{host}}").Issue;
        Assert.Equal(new QueryIssue("tplQueryOperator", 2, 14), issue);
    }

    [Theory]
    [InlineData("{{unclosed")]
    [InlineData("{{\"\\uD800\"}}")]
    [InlineData("{{\"\\uDEAD\"}}")]
    [InlineData("{{\"bad\\")]
    public void IncompletePlaceholdersKeepTheValidPrefixHighlighted(string suffix)
    {
        var body = "host: {{host}} AND ip: " + suffix;
        var analysis = QuerySyntax.Analyze("kql", body);
        Assert.Null(analysis.Issue);
        Assert.Equal(body, string.Concat(analysis.Tokens.Select(token => token.Text)));
        Assert.Contains(analysis.Tokens, token => token.Kind == QueryTokenKind.Placeholder);
        Assert.Equal(new QueryToken(suffix, QueryTokenKind.Text), analysis.Tokens[^1]);
        Assert.Equal("tplSyntax", new TemplateBody("kql", body).Error(["kql"]));
    }

    [Theory]
    [InlineData("other", "host:")]
    public void LeavesBlockingErrorsToTemplateValidation(string language, string body)
    {
        var analysis = QuerySyntax.Analyze(language, body);
        Assert.Null(analysis.Issue);
        Assert.Equal(body, Assert.Single(analysis.Tokens).Text);
    }

    [Fact]
    public void HandlesDeepGroupingWithoutRecursiveDescent()
    {
        var nested = new string('(', 32000) + "value" + new string(')', 32000);
        Assert.Null(QuerySyntax.Analyze("kql", nested).Issue);
        var oversized = new string('é', 32769);
        Assert.Equal(oversized, Assert.Single(QuerySyntax.Analyze("kql", oversized).Tokens).Text);
    }
}
