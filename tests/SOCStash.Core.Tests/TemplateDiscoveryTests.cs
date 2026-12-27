// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Templates;

namespace SOCStash.Core.Tests;

public sealed class TemplateDiscoveryTests
{
    [Fact]
    public void BothLibrariesRankTrimmedMatchesBeforeLimitingResults()
    {
        string[] names = ["none", "zhost", "host b", "Host", "Host A", "ahost", "bhost", "chost", "dhost",
            "ehost", "fhost", "ghost"];
        string[] expected = ["Host", "Host A", "host b", "ahost", "bhost", "chost", "dhost", "ehost", "fhost", "ghost"];
        var queries = names.Select(name => new QueryTemplate(name, "kql", "source")).ToArray();
        var outcomes = names.Select(name => new OutcomeTemplate(name, "body", []));
        Dictionary<QueryTemplate, int> copies = new() { [queries[1]] = 10 };

        Assert.Equal(names.Skip(1), TemplateDiscovery.Filter(queries, " HOST ").Select(item => item.Name));
        Assert.Equal(expected, TemplateDiscovery.Search(queries, " HOST ", copies).Select(item => item.Name));
        Assert.Equal(expected, TemplateDiscovery.Search(outcomes, " HOST ").Select(item => item.Name));
    }

    [Fact]
    public void EmptySearchShowsThreeWithAlphabeticalTiesAfterSessionCounts()
    {
        string[] names = ["D", "C", "B", "A"];
        var queries = names.Select(name => new QueryTemplate(name, "kql", "source")).ToArray();
        var outcomes = names.Select(name => new OutcomeTemplate(name, "body", []));
        Dictionary<QueryTemplate, int> copies = new() { [queries[0]] = 1 };

        Assert.Equal(["D", "A", "B"], TemplateDiscovery.Search(queries, "  ", copies).Select(item => item.Name));
        Assert.Equal(["A", "B", "C"], TemplateDiscovery.Search(outcomes, "").Select(item => item.Name));
    }

    [Fact]
    public void NamesCountUnicodeScalarsAndRejectDuplicatesInBothLibraries()
    {
        string name = string.Concat(Enumerable.Repeat("😀", 63)) + "a";
        QueryTemplate query = new(name, "kql", "source");
        OutcomeTemplate outcome = new(name, "body", []);
        Assert.Null(query.Error([], ["kql"]));
        Assert.Null(outcome.Error());
        foreach (var invalid in new[] { name + "b", " " + name.ToUpperInvariant() + " ", "a\nb" })
        {
            Assert.Equal("tplNameError", query.Renamed(invalid).Error([query], ["kql"]));
            Assert.Equal("tplNameError", outcome.Renamed(invalid).Error([outcome]));
        }
    }
}
