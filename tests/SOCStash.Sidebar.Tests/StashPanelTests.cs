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
    public void KeyEditorAcceptsSpacedKeyOnSuccessfulSave()
    {
        var module = SetUpModule();
        var state = new StashState(First.Id, [First]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var save = module.Setup<StashPanel.Snapshot>("edit", _ => true);
        save.SetResult(new(state, false, "Saved"));
        var panel = Render<StashPanel>();
        panel.Find("button.edit-key").Click();
        panel.Find("input.edit-field").Input("Source IP");
        panel.Find("input.edit-field").KeyDown(
            new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Enter" });
        Assert.Single(save.Invocations);
        Assert.Empty(panel.FindAll("input.edit-field"));
    }

    [Fact]
    public void KeyboardAccessibleEditCanBeCancelled()
    {
        var module = SetUpModule();
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(First.Id, [First]), false));
        var panel = Render<StashPanel>();
        panel.Find("button.edit-key").Click();
        var input = panel.Find("input.edit-field");
        input.Input("changed");
        input.KeyDown(new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Escape" });
        Assert.Empty(panel.FindAll("input.edit-field"));
        Assert.Equal("field", panel.Find(".stash-key").TextContent);
    }

    [Fact]
    public void InvalidEditStaysOpenAndDuplicateOffersTwoActions()
    {
        var module = SetUpModule();
        var state = new StashState(First.Id, [First]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var save = module.Setup<StashPanel.Snapshot>("edit", _ => true);
        save.SetResult(new(state, false, "InvalidKey"));
        var panel = Render<StashPanel>();
        panel.Find("button.edit-key").Click();
        panel.Find("input.edit-field").Input("bad key");
        panel.Find("input.edit-field").KeyDown(
            new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Enter" });
        Assert.Equal("Invalid key", panel.Find(".pair-field [role=alert]").TextContent);
        Assert.NotEmpty(panel.FindAll("input.edit-field"));

        save.SetResult(new(state, false, "Duplicate"));
        panel.Find("input.edit-field").KeyDown(
            new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Enter" });
        Assert.Equal(2, panel.FindAll(".pair-field [role=group] button").Count);
        Assert.Contains("Discard", panel.Find(".pair-field [role=group]").TextContent, StringComparison.Ordinal);
    }

    [Fact]
    public void SuccessfulEditRefreshesAndDuplicateDeletionDoesNotOfferUndo()
    {
        var module = SetUpModule();
        var state = new StashState(First.Id, [First]);
        var read = module.Setup<StashPanel.Snapshot>("read");
        read.SetResult(new(state, false));
        var save = module.Setup<StashPanel.Snapshot>("edit", _ => true);
        save.SetResult(new(state, false, "Duplicate"));
        var delete = module.Setup<StashPanel.Snapshot>("deleteDuplicate", _ => true);
        var empty = First with { Pairs = [] };
        delete.SetResult(new(new(First.Id, [empty]), false, "Saved"));
        var panel = Render<StashPanel>();
        panel.Find("button.edit-key").Click();
        panel.Find("input.edit-field").KeyDown(
            new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Enter" });
        read.SetResult(new(new(First.Id, [empty]), false));
        panel.Find(".pair-field [role=group] button:last-child").Click();
        Assert.Single(delete.Invocations);
        Assert.Empty(panel.FindAll(".stash-key"));
        Assert.DoesNotContain("Undo", panel.Markup, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void TabSavesAndTraversesWhileFailureRetainsDraftAndBlocksStashAction()
    {
        var module = SetUpModule();
        var state = new StashState(First.Id, [First]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var edit = module.Setup<StashPanel.Snapshot>("edit", _ => true);
        edit.SetResult(new(state, false, "Saved"));
        var create = module.Setup<StashPanel.Snapshot>("create");
        var panel = Render<StashPanel>();
        panel.Find("button.edit-key").Click();
        panel.Find("input.edit-field").KeyDown(
            new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Tab" });
        Assert.NotEmpty(panel.FindAll("textarea.edit-field"));
        panel.Find("textarea.edit-field").Input("draft");
        edit.SetException(new Microsoft.JSInterop.JSException("failure"));
        panel.Find(".stash-header > button").Click();
        Assert.Empty(create.Invocations);
        Assert.Equal("draft", panel.Find("textarea.edit-field").GetAttribute("value"));
    }

    [Fact]
    public async Task BlurRevertsInvalidEditsAndKeepsUnconfirmedEdits()
    {
        var module = SetUpModule();
        var state = new StashState(First.Id, [First]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var edit = module.Setup<StashPanel.Snapshot>("edit", _ => true);
        edit.SetResult(new(state, false, "InvalidKey"));
        var panel = Render<StashPanel>();
        panel.Find("button.edit-key").Click();
        panel.Find("input.edit-field").Input("bad key");
        await panel.InvokeAsync(() => panel.Instance.EditorBlurred());
        Assert.Empty(panel.FindAll("input.edit-field"));
        Assert.Equal("field", panel.Find(".stash-key").TextContent);

        panel.Find("button.edit-key").Click();
        panel.Find("input.edit-field").Input("draft");
        edit.SetException(new Microsoft.JSInterop.JSException("failure"));
        await panel.InvokeAsync(() => panel.Instance.EditorBlurred());
        Assert.Equal("draft", panel.Find("input.edit-field").GetAttribute("value"));
    }

    [Fact]
    public async Task PendingEditBlocksCreateUntilTheWriteFinishes()
    {
        var module = SetUpModule();
        var state = new StashState(First.Id, [First]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var edit = module.Setup<StashPanel.Snapshot>("edit", _ => true);
        var create = module.Setup<StashPanel.Snapshot>("create");
        var panel = Render<StashPanel>();
        panel.Find("button.edit-key").Click();
        var pending = panel.Find("input.edit-field").KeyDownAsync(
            new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Enter" });
        panel.Find(".stash-header > button").Click();
        Assert.Empty(create.Invocations);
        edit.SetResult(new(state, false, "Saved"));
        await pending;
        Assert.Empty(panel.FindAll("input.edit-field"));
    }

    [Fact]
    public void InvalidTraversalIsBlockedAndReverseTraversalWraps()
    {
        var module = SetUpModule();
        var state = new StashState(First.Id, [First]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var edit = module.Setup<StashPanel.Snapshot>("edit", _ => true);
        edit.SetResult(new(state, false, "InvalidKey"));
        var panel = Render<StashPanel>();
        panel.Find("button.edit-key").Click();
        var reverseTab = new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Tab", ShiftKey = true };
        panel.Find("input.edit-field").KeyDown(reverseTab);
        Assert.NotEmpty(panel.FindAll("input.edit-field"));
        edit.SetResult(new(state, false, "Saved"));
        panel.Find("input.edit-field").KeyDown(reverseTab);
        Assert.NotEmpty(panel.FindAll("textarea.edit-field"));
    }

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
            ,
            ["editInvalidKey"] = "Invalid key",
            ["editDuplicate"] = "Duplicate",
            ["editDiscard"] = "Discard",
            ["editDelete"] = "Delete"
        });
        module.SetupVoid("observe", _ => true).SetVoidResult();
        module.SetupVoid("unobserve").SetVoidResult();
        module.SetupVoid("prepareEditor", _ => true).SetVoidResult();
        return module;
    }
}
