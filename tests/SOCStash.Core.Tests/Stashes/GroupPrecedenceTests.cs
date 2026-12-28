// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Stashes;

public sealed class GroupPrecedenceTests
{
    [Theory]
    [InlineData("https://x.example.org/*", "https://*.example.org/longer/*")]
    [InlineData("https://x.example.org/a?case=*", "https://x.example.org/a?*")]
    [InlineData("https://x.example.org/a*b", "https://x.example.org/a**b")]
    [InlineData("https://x.example.org/Z*", "https://x.example.org/a*")]
    [InlineData("https://*:8443/*", "https://*/*")]
    public void RanksCanonicalEntriesIndependentlyOfInsertionOrder(string preferred, string other)
    {
        Assert.Equal([1, 0], GroupPrecedence.Order([other, preferred]));
        Assert.Equal([0, 1], GroupPrecedence.Order([preferred, other]));
    }

    [Fact]
    public void RetainsBothSchemesAndAllIndices()
    {
        Assert.Empty(GroupPrecedence.Order([]));
        string[] patterns = ["https://*.example.org/*", "http://*.example.org/*", "https://x.example.org/*"];
        Assert.Equal([2, 1, 0], GroupPrecedence.Order(patterns));
    }
}
