// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;
using SOCStash.Core.Workspace;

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
        Assert.Equal(matches ? first : null, StashResume.Find(state, url)?.Stash);
    }

    [Theory]
    [InlineData("https://one.test/", false)]
    [InlineData("https://one.test/?q=1", false)]
    [InlineData("https://one.test/#a", true)]
    [InlineData("https://one.test/Event", true)]
    public void RequiresADistinguishingRecord(string url, bool distinct)
    {
        var (created, first, _) = _commands.CreateOrSelect(null, url);
        Assert.Equal(distinct ? first : null, StashResume.Find(_commands.Create(created), url)?.Stash);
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

    private const string Alerts = "https://one.test/s/team/app/security/alerts?";
    private static string Document(char id, string index = ".ds-.alerts-security.alerts-team-001") =>
        $"!((documentId:{new string(id, 64)},indexName:{index},kind:document))";

    [Fact]
    public void AlertDetailsAreDistinctFromTheListAndOtherDocuments()
    {
        var url = Alerts + "flyoutV2=" + Document('a');
        var (created, first, _) = _commands.CreateOrSelect(null, url);
        var state = _commands.Create(created);
        Assert.Null(StashResume.Find(state, Alerts));
        Assert.Null(StashResume.Find(state, Alerts + "flyoutV2=" + Document('b')));
        Assert.Null(StashResume.Find(state, Alerts + "flyoutV2=" + Document('a', "other-index")));
        Assert.Null(StashResume.Find(state, url.Replace("/team/", "/other/")));
        Assert.Null(StashResume.Find(state, url + "#separate"));
        var (both, second, reused) = _commands.CreateOrSelect(state, Alerts + "flyoutV2=" + Document('b'));
        Assert.False(reused);
        Assert.Equal(first, StashResume.Find(both, url)?.Stash);
        Assert.Null(StashResume.Find(both, second.CreationUrl));
        Assert.Equal(second, StashResume.Find(_commands.Create(both), second.CreationUrl)?.Stash);
    }

    [Fact]
    public void EncodedFlyoutAndRepeatedFiltersIdentifyTheSameAlertButDoNotMergeUrlOwners()
    {
        var url = Alerts + "flyoutV2=" + Document('a') + "&filter=open";
        var variant = Alerts + "filter=low&flyout%562=" + Uri.EscapeDataString(Document('a')) + "&filter=high";
        var (created, first, _) = _commands.CreateOrSelect(null, url);
        Assert.Equal(first, StashResume.Find(_commands.Create(created), variant)?.Stash);
        var (both, _, reused) = _commands.CreateOrSelect(created, variant);
        Assert.False(reused);
        Assert.Null(StashResume.Find(both, url));
        Assert.Null(StashResume.Find(_commands.Create(both), variant));
    }

    [Fact]
    public void AlertResumeMatchesTheSameDocumentAcrossRisonQuoting()
    {
        var id = new string('1', 64);
        var original = Document('1');
        var quoted = original.Replace(id, $"'{id}'", StringComparison.Ordinal);
        var (created, first, _) = _commands.CreateOrSelect(null, Alerts + "flyoutV2=" + Uri.EscapeDataString(quoted));
        var state = _commands.Create(created);
        Assert.Equal(first, StashResume.Find(state, Alerts + "flyoutV2=" + original)?.Stash);
        Assert.Null(StashResume.Find(state, Alerts + "flyoutV2=" + Document('2')));
        Assert.Null(StashResume.Find(state, Alerts + "flyoutV2=" + Document('1', "other")));
    }

    [Fact]
    public void UnsupportedFlyoutsNeverFallBackToTheListOrEachOther()
    {
        var (list, _, _) = _commands.CreateOrSelect(null, Alerts + "filter=open");
        var state = _commands.Create(list);
        var parameter = "flyoutV2=" + Document('a');
        Assert.Equal(list.Stashes[0], StashResume.Find(state, Alerts + "filter=low")?.Stash);
        Assert.Null(StashResume.Find(state, Alerts + parameter));
        foreach (var query in new[]
        {
            "flyoutV2", "flyoutV2=", "flyoutV2=%zz", parameter + "&flyout%562=" + Document('b'),
            parameter + "&" + parameter, parameter.Replace("kind:document", "kind:other"),
            parameter.Replace("documentId:", "documentId:extra"), "flyoutV2=" + Document('a', ""),
            "flyoutV2=" + Document('a', "."), "flyoutV2=" + Document('a', ".."),
            "flyoutV2=" + Document('a', "_invalid"), "flyoutV2=" + Document('a', "-invalid"),
            "flyoutV2=" + Document('a', new string('x', 256)),
            parameter.Replace("documentId:", "documentId:'"), parameter.Replace(",indexName:", "',indexName:"),
            parameter.Replace("documentId:", "documentId:''").Replace(",indexName:", "'',indexName:"),
            parameter.Replace("))", "),(kind:other))"),
            "flyoutV2=" + Uri.EscapeDataString(Uri.EscapeDataString(Document('a')))
        })
        {
            Assert.Null(StashResume.Find(state, Alerts + query));
            var (invalid, _, _) = _commands.CreateOrSelect(null, Alerts + query);
            Assert.Null(StashResume.Find(_commands.Create(invalid), Alerts + query));
        }
    }

    [Fact]
    public void AcceptanceRechecksAlertIdentityAndThePrivateKeyOmitsFilters()
    {
        var url = Alerts + "flyoutV2=" + Document('a');
        var (created, first, _) = _commands.CreateOrSelect(null, url);
        var state = _commands.Create(created);
        var transaction = new StashTransaction(TimeProvider.System);
        var preview = transaction.Apply(state, new("stash-offer", CreationUrl: url + "&filter=open"));
        Assert.False(preview.Changed);
        Assert.Equal(first.Id, preview.Offer!.Id);
        Assert.DoesNotContain("filter", preview.Offer.Key);
        var changed = Alerts + "flyoutV2=" + Document('b');
        Assert.False(transaction.Apply(state, new("stash-resume", first.Id, CreationUrl: changed)).Changed);
        var accepted = transaction.Apply(state, new("stash-resume", first.Id, CreationUrl: url + "&filter=low"));
        Assert.Equal(first.Id, accepted.State!.ActiveId);
    }

    [Theory]
    [InlineData("https://one.test/app/security/alerts/?", false)]
    [InlineData("https://one.test/app/security/alerts//?", true)]
    [InlineData("https://one.test/app/security/alerts/archive?", true)]
    [InlineData("https://one.test/search?route=/app/security/alerts&", true)]
    public void OnlyTheAlertsRouteUsesDocumentIdentity(string prefix, bool matches)
    {
        var (created, first, _) = _commands.CreateOrSelect(null, prefix + "flyoutV2=" + Document('a'));
        var selected = StashResume.Find(_commands.Create(created), prefix + "flyoutV2=" + Document('b'));
        Assert.Equal(matches ? first : null, selected?.Stash);
    }
}
