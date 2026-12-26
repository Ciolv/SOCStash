// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Bunit.TestDoubles;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Browser.Firefox.Templates;
using SOCStash.Core.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed partial class StashPanelTests
{
    [Fact]
    public async Task UngroupedQueryKeysFollowOnlyTheActiveStash()
    {
        var other = Second with { Pairs = [First.Pairs[0] with { Key = "peer" }] };
        var state = new StashState(First.Id, [First, other]);
        var module = SetUpModule();
        var read = module.Setup<StashPanel.Snapshot>("read");
        read.SetResult(new(state, false));
        var panel = Render<StashPanel>();
        string[] Keys() => panel.FindComponent<Stub<TemplatePanel>>().Instance.Parameters.Get(p => p.KeySuggestions);

        Assert.Equal(["field"], Keys());
        read.SetResult(new(state with { ActiveId = other.Id }, false));
        await panel.InvokeAsync(panel.Instance.RefreshStashes);
        Assert.Equal(["peer"], Keys());
    }

    [Fact]
    public void RenamingAnInactiveStashUpdatesBothGroupAndRowRecency()
    {
        var third = Second with { Id = Guid.NewGuid(), Number = 3, LastActivityAt = Second.LastActivityAt.AddMinutes(1) };
        var state = new StashState(third.Id, [First, Second, third]);
        var groups = new StashPanel.GroupView([
            new("b", "b.example", "Beta", null, [third.Id]),
            new("a", "a.example", "Alpha", null, [Second.Id, First.Id])
        ], "all", "b", "b", "");
        var renamed = new StashCommands(TimeProvider.System).Rename(state, First.Id, null, "Recent").State!;
        var module = SetUpModule();
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(renamed, false, GroupView: groups));
        var panel = Render<StashPanel>();

        Assert.Equal(["Recent", "Stash 2", "Stash 3"],
            panel.FindAll(".stash-display-name").Select(row => row.TextContent.Trim()));
        Assert.Equal("Stash 3", panel.Find(".stash-row:has([aria-current=true]) .stash-display-name").TextContent);
    }

    [Fact]
    public void AutomaticCreationNeverClaimsTheCaptureOrPreviousStashUrl()
    {
        const string url = "https://example.org/case";
        var commands = new StashCommands(TimeProvider.System);
        var first = commands.Append(null, new("key", "value", url, "")).State!;
        Assert.Null(Assert.Single(first.Stashes).CreationUrl);
        var explicitStash = commands.CreateOrSelect(first, url);
        var other = commands.Create(explicitStash.State);
        var after = commands.DeleteStash(other, other.ActiveId, new(null, false, [], true)).State;
        Assert.NotEqual(explicitStash.Stash.Id, after.ActiveId);
        Assert.Same(explicitStash.Stash, after.Stashes.Single(s => s.CreationUrl == url));
        var replacement = after.Stashes.Single(s => s.Id == after.ActiveId);
        Assert.Null(replacement.CreationUrl);
        Assert.Null(replacement.CreationUrlSource);
    }
}
