// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using SOCStash.Core.Stashes;
using SOCStash.Firefox.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed class StashPanelTests : BunitContext
{
    private static readonly Stash First = new(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch,
        [new("field", "<saved value>", 1, 1, DateTimeOffset.UnixEpoch, "", "", "selection")]);

    private static readonly Stash Second = new(Guid.NewGuid(), 2, DateTimeOffset.UnixEpoch.AddMinutes(1), []);

    [Fact]
    public void ReadsWithoutWritingAndRendersOnlyTheActivePairs()
    {
        var module = SetUpModule();
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(First.Id, [First, Second]), false));
        var panel = Render<StashPanel>();

        Assert.Contains("Stash 1", panel.Find("button[aria-current=true]").TextContent, StringComparison.Ordinal);
        Assert.Equal("<saved value>", panel.Find(".stash-row:has([aria-current=true]) .stash-value").TextContent);
        Assert.DoesNotContain(module.Invocations, call => call.Identifier is "create" or "select");
    }

    [Fact]
    public void CreateAndSelectSendCommandsThenRefreshTheCommittedSnapshot()
    {
        var module = SetUpModule();
        var read = module.Setup<StashPanel.Snapshot>("read");
        var first = new StashPanel.Snapshot(new(First.Id, [First]), false);
        var created = new StashPanel.Snapshot(new(Second.Id, [First, Second]), false);
        var switched = new StashPanel.Snapshot(new(First.Id, [First, Second]), false);
        read.SetResult(first);

        var create = module.Setup<StashPanel.Snapshot>("create");
        var select = module.Setup<StashPanel.Snapshot>("select", First.Id.ToString());
        var panel = Render<StashPanel>();

        read.SetResult(created);
        create.SetResult(created);
        panel.Find(".stash-header > button").Click();
        Assert.Single(create.Invocations);
        Assert.Equal("Created and activated Stash 2", panel.Find("[role=status]").TextContent);
        Assert.Equal("Empty stash", panel.Find(".stash-row:has([aria-current=true]) .stash-empty").TextContent);
        Assert.Empty(panel.FindAll(".stash-value"));

        read.SetResult(switched);
        select.SetResult(switched);
        panel.Find(".stash-list li:nth-child(2) button").Click();
        Assert.Single(select.Invocations);
        Assert.Empty(panel.FindAll(".stash-empty"));
        Assert.Equal("<saved value>", panel.Find(".stash-row:has([aria-current=true]) .stash-value").TextContent);
    }

    [Fact]
    public void ReportsAnUnconfirmedCommandWithoutRepeatingIt()
    {
        var module = SetUpModule();
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(First.Id, [First]), false));
        var create = module.Setup<StashPanel.Snapshot>("create");
        create.SetException(new Microsoft.JSInterop.JSException("No reply"));
        var panel = Render<StashPanel>();

        panel.Find(".stash-header > button").Click();

        Assert.Equal("Could not confirm", panel.Find("[role=alert]").TextContent);
        Assert.Single(create.Invocations);
        Assert.Equal("<saved value>", panel.Find(".stash-row:has([aria-current=true]) .stash-value").TextContent);
    }

    private BunitJSModuleInterop SetUpModule()
    {
        var module = JSInterop.SetupModule("./js/stashes/sidebar.js");
        module.Setup<Dictionary<string, string>>("translate", _ => true).SetResult(new()
        {
            ["stashLabel"] = "Stash {0}",
            ["stashCreated"] = "Created and activated Stash {0}",
            ["stashEmpty"] = "Empty stash",
            ["stashFailed"] = "Could not confirm"
        });
        module.SetupVoid("observe", _ => true).SetVoidResult();
        module.SetupVoid("unobserve").SetVoidResult();
        return module;
    }
}
