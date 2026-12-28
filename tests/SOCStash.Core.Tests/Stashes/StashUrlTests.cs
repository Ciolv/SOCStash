// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Stashes;

public sealed class StashUrlTests
{
    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.UnixEpoch;
        public override DateTimeOffset GetUtcNow() => Now;
    }

    private const string CaseId = "11111111-2222-4333-a444-555555555555";
    private const string CaseUrl = "https://example.test:9443/base/s/team/app/security/cases/" + CaseId;

    [Theory]
    [InlineData("  Web - 42  - Cases - Security - Kibana", "Web - 42")]
    [InlineData("Alert - Cases - Kibana", "Alert")]
    [InlineData("Incident - Cases - Security - Elastic", "Incident")]
    [InlineData("Incident - Tickets - Security - Kibana", "Incident")]
    [InlineData("Incident - Cas - Sécurité - Kibana", "Incident")]
    [InlineData("Incident - Casos - Segurança - Kibana", "Incident")]
    [InlineData("Incident - ケース - セキュリティ - Kibana", "Incident")]
    [InlineData("Incident - 案例 - 安全 - Kibana", "Incident")]
    [InlineData("Cases - Security - Kibana", null)]
    [InlineData("Cases - Kibana", null)]
    [InlineData("Generic page title", null)]
    [InlineData("  - Cases - Security - Kibana", null)]
    [InlineData("Injected\nheading - Cases - Security - Kibana", null)]
    [InlineData(null, null)]
    public void CaseTitlesSupplyAnOptionalInitialName(string? title, string? expected)
    {
        var commands = new StashCommands(new Clock());
        var (state, stash, _) = commands.CreateOrSelect(null, CaseUrl + "?tabId=attachments", title);
        Assert.Equal(expected, stash.Name);
        Assert.Equal(stash, Assert.Single(state.Stashes));
        Assert.Equal(CaseUrl, stash.CreationUrl);
        Assert.Equal(stash.CreatedAt, stash.LastActivityAt);
        Assert.Null(commands.CreateOrSelect(null, "https://example.test/other", title).Stash.Name);
    }

    [Fact]
    public void CaseNamesRespectUnicodeLengthAndDoNotReplaceAnEditedName()
    {
        var commands = new StashCommands(new Clock());
        var prefix = new string('a', 63) + "🔎";
        var title = prefix + " beyond the limit - Cases - Security - Kibana";
        var (state, stash, _) = commands.CreateOrSelect(null, CaseUrl, title);
        Assert.Equal(prefix, stash.Name);
        var renamed = commands.Rename(state, stash.Id, prefix, "Reviewed");
        var (_, owner, reused) = commands.CreateOrSelect(renamed.State, CaseUrl + "/activity", title);
        Assert.True(reused);
        Assert.Equal("Reviewed", owner.Name);
        var cleared = commands.Rename(renamed.State, stash.Id, owner.Name, "");
        Assert.Null(commands.CreateOrSelect(cleared.State, CaseUrl, title).Stash.Name);
    }

    [Fact]
    public void CaseViewsShareOneOwnerButKeepPairProvenance()
    {
        var commands = new StashCommands(new Clock());
        const string activity = CaseUrl + "/?tabId=activity";
        const string attachment = CaseUrl + "/attachments/alert?flyoutV2=detail#row";
        var (state, owner, _) = commands.CreateOrSelect(null, activity);
        Assert.Equal(CaseUrl, owner.CreationUrl);
        Assert.Equal("observed", owner.CreationUrlSource);
        state = commands.Append(state, new("key", "value", attachment, "")).State!;
        var (other, target, _) = commands.CreateOrSelect(state, null);
        var (_, reused, selected) = commands.CreateOrSelect(other, attachment);
        Assert.True(selected);
        Assert.Equal(owner.Id, reused.Id);
        Assert.Equal(attachment, Assert.Single(reused.Pairs).SourceUrl);
        Assert.Equal(StashUrlStatus.Owned, StashCommands.EditUrl(other, target.Id, null, null, attachment).Status);
        var edited = StashCommands.EditUrl(other, owner.Id, CaseUrl, "observed", attachment);
        Assert.Equal(CaseUrl, edited.State.Stashes[0].CreationUrl);
        Assert.Equal("user", edited.State.Stashes[0].CreationUrlSource);
        Assert.Equal(owner.Id, StashResume.Find(other, attachment)?.Stash.Id);
        Assert.Equal(StashResume.Find(other, activity)?.Key, StashResume.Find(other, attachment)?.Key);
        Assert.Equal(owner.Id, StashResume.Find(other, CaseUrl + "?" + new string('x', 70000))?.Stash.Id);
    }

    [Fact]
    public void OlderCaseUrlsRemainIntactAndAmbiguousOffersStayHidden()
    {
        var commands = new StashCommands(new Clock());
        var (state, first, _) = commands.CreateOrSelect(null, null);
        var (_, second, _) = commands.CreateOrSelect(state, null);
        first = first with { CreationUrl = CaseUrl + "/?tabId=activity", CreationUrlSource = "observed" };
        second = second with { CreationUrl = CaseUrl + "/?tabId=attachments", CreationUrlSource = "user" };
        var legacy = new StashState(second.Id, [first, second], 2);
        Assert.Same(legacy, commands.CreateOrSelect(legacy, first.CreationUrl).State);
        var unrelated = commands.Create(legacy);
        Assert.Null(StashResume.Find(unrelated, CaseUrl));
        var selected = commands.CreateOrSelect(unrelated, second.CreationUrl);
        Assert.True(selected.Reused);
        Assert.Equal(second.Id, selected.State.ActiveId);
        Assert.Equal(second.CreationUrl, selected.Stash.CreationUrl);
        Assert.Equal(3, selected.State.Stashes.Count);
        Assert.Equal(StashUrlStatus.Owned,
            StashCommands.EditUrl(unrelated, unrelated.ActiveId, null, null, CaseUrl).Status);
    }

    [Theory]
    [InlineData("https://example.test:9443/base/s/other/app/security/cases/" + CaseId)]
    [InlineData("https://example.test:9443/other/s/team/app/security/cases/" + CaseId)]
    [InlineData("https://example.test/base/s/team/app/security/cases/" + CaseId)]
    [InlineData("http://example.test:9443/base/s/team/app/security/cases/" + CaseId)]
    [InlineData("https://other.test:9443/base/s/team/app/security/cases/" + CaseId)]
    [InlineData("https://example.test:9443/base/s/team/app/security/cases/21111111-2222-4333-a444-555555555555")]
    public void DistinctCaseLinksDoNotResumeOrReuseTheOwner(string url)
    {
        var commands = new StashCommands(new Clock());
        var state = commands.Create(commands.CreateOrSelect(null, CaseUrl).State);
        Assert.Null(StashResume.Find(state, url));
        Assert.False(commands.CreateOrSelect(state, url).Reused);
    }

    [Theory]
    [InlineData("https://app/security/cases/" + CaseId + "?tabId=activity")]
    [InlineData(CaseUrl + "/../other?tabId=activity")]
    [InlineData(CaseUrl + "/%2E%2E/other?tabId=activity")]
    public void TheCaseIdentityMustBelongToTheParsedPath(string url) =>
        Assert.Equal(url, new StashCommands(new Clock()).CreateOrSelect(null, url).Stash.CreationUrl);

    [Theory]
    [InlineData("/search?link=/app/security/cases/" + CaseId)]
    [InlineData("/search#/app/security/cases/" + CaseId)]
    [InlineData("/app/security/cases/create")]
    [InlineData("/app/security/cases/+1111111-2222-4333-a444-555555555555")]
    [InlineData("/app/security/cases/" + CaseId + "-extra")]
    [InlineData("/app/security/cases/" + CaseId + "%2Fextra")]
    [InlineData("/app/security/cases/11111111-2222-4333-a444-55555555555g")]
    [InlineData("/app/security/alerts/" + CaseId)]
    public void OtherUrlsPreserveFullIdentity(string path)
    {
        var url = "https://example.test" + path + "/?tabId=activity#row";
        Assert.Equal(url, new StashCommands(new Clock()).CreateOrSelect(null, url).Stash.CreationUrl);
    }

    [Fact]
    public void ReuseSelectsTheExactOwnerWithoutAllocatingANumber()
    {
        var clock = new Clock();
        var commands = new StashCommands(clock);
        const string url = "https://example.test/event?q=1#one";
        var (created, first, reused) = commands.CreateOrSelect(null, url);
        Assert.False(reused);
        Assert.Equal(url, first.CreationUrl);
        Assert.Equal("observed", first.CreationUrlSource);

        var captured = commands.Append(created, new("key", "value", "", "")).State!;
        var named = commands.Rename(captured, first.Id, null, "Investigation").State!;
        var pinned = commands.SetPinned(named, first.Id, true);
        var (different, other, _) = commands.CreateOrSelect(pinned, "https://example.test/event?q=1#two");
        Assert.NotEqual(first.Id, other.Id);
        var missing = commands.CreateOrSelect(different, null).State;
        missing = commands.CreateOrSelect(missing, null).State;
        Assert.Equal(4, missing.LastIssuedNumber);
        Assert.Null(missing.Stashes[^1].CreationUrlSource);

        clock.Now = clock.Now.AddMinutes(1);
        var (selected, owner, wasReused) = commands.CreateOrSelect(missing, url);
        Assert.True(wasReused);
        Assert.Equal(first.Id, selected.ActiveId);
        Assert.Equal(4, selected.LastIssuedNumber);
        Assert.Equal(pinned.Stashes[0] with { LastActivityAt = clock.Now }, owner);
        Assert.Same(selected, commands.CreateOrSelect(selected, url).State);
    }

    [Fact]
    public void EditAndClearPreserveActivityAndRejectStaleOrCompetingClaims()
    {
        var clock = new Clock();
        var commands = new StashCommands(clock);
        const string url = "http://example.test:80/#one";
        var (first, owner, _) = commands.CreateOrSelect(null, url);
        var (second, target, _) = commands.CreateOrSelect(first, null);
        clock.Now = clock.Now.AddMinutes(1);
        var conflict = StashCommands.EditUrl(second, target.Id, null, null, url);
        Assert.Equal(StashUrlStatus.Owned, conflict.Status);
        Assert.Equal(owner, conflict.Owner);
        Assert.Same(second, conflict.State);

        var cleared = StashCommands.EditUrl(second, owner.Id, url, "observed", null).State;
        Assert.Null(cleared.Stashes[0].CreationUrlSource);
        var edited = StashCommands.EditUrl(cleared, target.Id, null, null, url).State;
        Assert.Equal(target with { CreationUrl = url, CreationUrlSource = "user" }, edited.Stashes[1]);
        Assert.Equal(second.ActiveId, edited.ActiveId);
        Assert.Equal(StashUrlStatus.Conflict, StashCommands.EditUrl(edited, target.Id, null, null, null).Status);

        clock.Now = clock.Now.AddTicks(1);
        var preserved = commands.Read(commands.PruneExpired(edited, 1));
        Assert.Equal(target.Id, preserved.ActiveId);
        Assert.True(commands.CreateOrSelect(preserved, url).Reused);
        var retained = commands.Read(commands.PruneExpired(commands.Create(preserved), 1));
        Assert.Equal(StashUrlStatus.Missing, StashCommands.EditUrl(retained, target.Id, url, "user", null).Status);
        Assert.False(commands.CreateOrSelect(retained, url).Reused);
    }

    [Fact]
    public void DeletionRequiresFreshConfirmationAfterUrlOrSourceChanges()
    {
        var commands = new StashCommands(new Clock());
        const string url = "https://example.test/event#one";
        var (state, owner, _) = commands.CreateOrSelect(null, url);
        var original = new StashDeletion(null, false, [], true, url, "observed");
        var assigned = StashCommands.EditUrl(state, owner.Id, url, "observed", url).State;
        var staleSource = commands.DeleteStash(assigned, owner.Id, original);
        Assert.Equal(StashDeletionStatus.Conflict, staleSource.Status);
        Assert.Same(assigned, staleSource.State);

        var changed = StashCommands.EditUrl(assigned, owner.Id, url, "user", url + "2").State;
        var manual = original with { CreationUrlSource = "user" };
        var staleUrl = commands.DeleteStash(changed, owner.Id, manual);
        Assert.Equal(StashDeletionStatus.Conflict, staleUrl.Status);
        Assert.Same(changed, staleUrl.State);

        var deleted = commands.DeleteStash(changed, owner.Id, manual with { CreationUrl = url + "2" });
        Assert.Equal(StashDeletionStatus.Saved, deleted.Status);
        var replacement = Assert.Single(deleted.State.Stashes);
        Assert.Null(replacement.CreationUrl);
        Assert.Null(replacement.CreationUrlSource);
        Assert.False(commands.CreateOrSelect(deleted.State, url + "2").Reused);
    }
}
