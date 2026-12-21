// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Stashes;

public sealed class StashResumeTests
{
    private readonly StashCommands _commands = new(TimeProvider.System);

    [Theory]
    [InlineData("http://ONE.test:80/Event?q=3#A", true)]
    [InlineData("https://one.test/event#A", false)]
    [InlineData("https://one.test/Event#a", false)]
    [InlineData("https://other.test/Event#A", false)]
    [InlineData(null, false)]
    public void ComparesOnlyHostPathAndFragment(string? url, bool matches)
    {
        var (created, first, _) = _commands.CreateOrSelect(null, "https://one.test/Event?q=2#A");
        Assert.Null(StashResume.Find(created, url));
        var state = _commands.Create(created);
        Assert.Equal(matches ? first : null, StashResume.Find(state, url));
    }

    [Theory]
    [InlineData("https://one.test/", false)]
    [InlineData("https://one.test/?q=1", false)]
    [InlineData("https://one.test/#a", true)]
    [InlineData("https://one.test/Event", true)]
    public void RequiresADistinguishingRecord(string url, bool distinct)
    {
        var (created, first, _) = _commands.CreateOrSelect(null, url);
        Assert.Equal(distinct ? first : null, StashResume.Find(_commands.Create(created), url));
    }

    [Fact]
    public void NeverGuessesWhenMultipleCreationUrlsShareTheKey()
    {
        const string url = "https://one.test/event";
        var (created, _, _) = _commands.CreateOrSelect(null, url);
        var (other, _, _) = _commands.CreateOrSelect(created, url + "?x=2");
        Assert.Null(StashResume.Find(other, url));
        Assert.Null(StashResume.Find(_commands.Create(other), url));
    }
}
