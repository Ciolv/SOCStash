// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Languages;

namespace SOCStash.Core.Tests;

public sealed class QueryAdapterTests
{
    [Fact]
    public void ElasticRegistersTheDocumentedIdsAndLabels()
    {
        Assert.Equal("Kibana Query Language", LanguageRegistry.Labels["kql"]);
        Assert.Equal("Lucene", LanguageRegistry.Labels["lucene"]);
        Assert.Equal("ES|QL", LanguageRegistry.Labels["esql"]);
    }

    [Fact]
    public void RegistrationsUseOrdinalIdsAcrossProviders()
    {
        QueryOutput first = new("id", "First", (value, _) => $"[{value}]");
        QueryOutput second = new("ID", "Second", (value, _) => $"({value})");
        var outputs = new OutputRegistry([first], [second]);

        Assert.Equal("First", outputs.Labels["id"]);
        Assert.Equal("Second", outputs.Labels["ID"]);
        Assert.Equal("[a]", outputs.Format("id", "a"));
        Assert.Equal("(a)", outputs.Format("ID", "a"));
        Assert.Throws<FormatException>(() => outputs.Format("Id", "a"));
    }

    [Fact]
    public void ARepeatedIdCannotReplaceAnotherFormat()
    {
        QueryOutput first = new("id", "First", (value, _) => $"[{value}]");
        QueryOutput second = new("id", "Second", (value, _) => $"({value})");

        Assert.Throws<ArgumentException>(() => new OutputRegistry([first, second]));
        Assert.Throws<ArgumentException>(() => new OutputRegistry([first], [second]));
    }

    [Fact]
    public void IncompleteOutputCannotBeAdvertised()
    {
        QueryOutput valid = new("id", "First", (value, _) => $"[{value}]");

        Assert.Throws<ArgumentException>(() => new OutputRegistry([valid with { Id = " " }]));
        Assert.Throws<ArgumentException>(() => new OutputRegistry([valid with { Label = "" }]));
        Assert.Throws<ArgumentException>(() => new OutputRegistry([valid with { Render = null! }]));
    }

    [Fact]
    public void EveryRegisteredOutputQuotesWholeValuesAndRejectsUnsupportedControls()
    {
        Assert.NotEmpty(LanguageRegistry.Labels);
        foreach (var (id, label) in LanguageRegistry.Labels)
        {
            Assert.False(string.IsNullOrWhiteSpace(label));
            Assert.Equal("\"0012\"", LanguageRegistry.Format(id, "0012"));
            Assert.Equal("\" 🤖 * ? \"", LanguageRegistry.Format(id, " 🤖 * ? "));
            Assert.Equal("\"a\\\"b\\\\\"", LanguageRegistry.Format(id, "a\"b\\"));
            Assert.Throws<FormatException>(() => LanguageRegistry.Format(id, "\0"));
            Assert.Throws<FormatException>(() => LanguageRegistry.Format(id, "\ud800"));
        }
    }

    [Theory]
    [InlineData("KQL")]
    [InlineData(" kql")]
    [InlineData("unregistered")]
    public void OnlyExactIdentifiersAreAccepted(string id) =>
        Assert.Throws<FormatException>(() => LanguageRegistry.Format(id, "literal"));

    [Theory]
    [InlineData("kql", "-12.30")]
    [InlineData("lucene", "\\-12.30")]
    [InlineData("esql", "-12.30")]
    public void OnlyWholeDeclaredTokensUseTypedSyntax(string language, string negative)
    {
        Assert.Equal(negative, LanguageRegistry.Format(language, "-12.30", "number"));
        foreach (var value in new[] { "0", "0.5", "100", "1234567890123456789" })
            Assert.Equal(value, LanguageRegistry.Format(language, value, "number"));
        Assert.Equal("false", LanguageRegistry.Format(language, "false", "boolean"));

        foreach (var value in new[] { "007", "1,200", "4 500", "+2", "1e2", ".2", "1.", "١", "1 OR *", "2\"\\*" })
            Assert.Equal(LanguageRegistry.Format(language, value), LanguageRegistry.Format(language, value, "number"));
        foreach (var value in new[] { "True", "0", "true OR false", "true\"" })
            Assert.Equal(LanguageRegistry.Format(language, value), LanguageRegistry.Format(language, value, "boolean"));
        Assert.Equal("\"42\"", LanguageRegistry.Format(language, "42", "unknown"));
        Assert.Equal("\"42\"", LanguageRegistry.Format(language, "42"));
        Assert.Throws<FormatException>(() => LanguageRegistry.Format(language, "42\0", "number"));
    }

    [Fact]
    public void ElasticFormatsHandleLineEndingsExplicitly()
    {
        foreach (var id in new[] { "kql", "esql" })
            Assert.Equal("\"\\t\\r\\n\"", LanguageRegistry.Format(id, "\t\r\n"));

        Assert.Throws<FormatException>(() => LanguageRegistry.Format("lucene", "\r\n"));
    }
}
