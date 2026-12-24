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
        QueryOutput first = new("id", "First", value => $"[{value}]");
        QueryOutput second = new("ID", "Second", value => $"({value})");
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
        QueryOutput first = new("id", "First", value => $"[{value}]");
        QueryOutput second = new("id", "Second", value => $"({value})");

        Assert.Throws<ArgumentException>(() => new OutputRegistry([first, second]));
        Assert.Throws<ArgumentException>(() => new OutputRegistry([first], [second]));
    }

    [Fact]
    public void IncompleteOutputCannotBeAdvertised()
    {
        QueryOutput valid = new("id", "First", value => $"[{value}]");

        Assert.Throws<ArgumentException>(() => new OutputRegistry([valid with { Id = " " }]));
        Assert.Throws<ArgumentException>(() => new OutputRegistry([valid with { Label = "" }]));
        Assert.Throws<ArgumentException>(() => new OutputRegistry([valid with { Quote = null! }]));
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

    [Fact]
    public void ElasticFormatsHandleLineEndingsExplicitly()
    {
        foreach (var id in new[] { "kql", "esql" })
            Assert.Equal("\"\\t\\r\\n\"", LanguageRegistry.Format(id, "\t\r\n"));

        Assert.Throws<FormatException>(() => LanguageRegistry.Format("lucene", "\r\n"));
    }
}
