// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Microsoft.Extensions.DependencyInjection;
using SOCStash.Core.Stashes;
using SOCStash.Firefox.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed partial class StashPanelTests : BunitContext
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

    [Fact]
    public void InactiveStashOffersKeyboardDeletionWithoutActivation()
    {
        var module = SetUpModule();
        var pair = First.Pairs[0];
        var read = module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(Second.Id, [First, Second]), false));
        var delete = module.Setup<StashPanel.Snapshot>("deletePair", First.Id.ToString(), pair);
        var panel = Render<StashPanel>();

        Assert.Empty(panel.FindAll(".pair-delete"));
        panel.Find("[aria-expanded=false]").Click();
        read.SetResult(new(new(Second.Id, [First with { Pairs = [] }, Second]), false));
        delete.SetResult(new(new(Second.Id, [First with { Pairs = [] }, Second]), false, "Saved", pair));
        panel.Find(".stash-pairs li").KeyDown("Delete");

        Assert.Single(delete.Invocations);
        Assert.Empty(panel.FindAll(".pair-delete"));
        Assert.Contains("Stash 2", panel.Find("[aria-current=true]").TextContent, StringComparison.Ordinal);
        Assert.DoesNotContain(module.Invocations, call => call.Identifier == "select");
    }

    [Fact]
    public void ClearConfirmsExactStashAndCountAndCanBeCancelled()
    {
        var module = SetUpModule();
        var state = new StashState(Second.Id, [First, Second]);
        var read = module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var clear = module.Setup<StashPanel.Snapshot>("clearPairs", _ => true);
        var panel = Render<StashPanel>();
        panel.Find("[aria-expanded=false]").Click();
        panel.Find(".stash-clear").Click();
        Assert.Equal("Clear 1 pairs from Stash 1?", panel.Find("#clear-message").TextContent);
        panel.Find("#cancel-clear").KeyDown("Escape");
        Assert.Empty(clear.Invocations);
        Assert.Empty(panel.FindAll(".clear-confirmation"));

        var cleared = new StashState(Second.Id, [First with { Pairs = [] }, Second]);
        clear.SetResult(new(cleared, false, "Saved"));
        read.SetResult(new(cleared, false));
        panel.Find(".stash-clear").Click();
        panel.Find(".clear-confirmation .destructive-action").Click();

        var command = Assert.Single(clear.Invocations);
        Assert.Equal(First.Id.ToString(), command.Arguments[0]);
        Assert.Equal(First.Pairs, command.Arguments[1]);
        Assert.Empty(panel.FindAll(".stash-pairs"));
        Assert.Equal("Cleared Stash 1", panel.Find("[role=status]").TextContent);
    }

    [Fact]
    public void DeleteBlocksInvalidEditAndUsesTheCommittedPairAfterSaving()
    {
        var module = SetUpModule();
        var state = new StashState(First.Id, [First]);
        var read = module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var edit = module.Setup<StashPanel.Snapshot>("edit", _ => true).SetResult(new(state, false, "InvalidKey"));
        var updated = First.Pairs[0] with { Key = "updated" };
        var delete = module.Setup<StashPanel.Snapshot>("deletePair", First.Id.ToString(), updated);
        var panel = Render<StashPanel>();
        panel.Find(".edit-key").Click();
        panel.Find(".pair-delete").Click();
        Assert.Empty(delete.Invocations);
        Assert.NotEmpty(panel.FindAll(".edit-field"));
        Assert.Contains("Finish the edit", panel.Markup, StringComparison.Ordinal);

        var edited = new StashState(First.Id, [First with { Pairs = [updated] }]);
        edit.SetResult(new(edited, false, "Saved"));
        read.SetResult(new(edited, false));
        delete.SetResult(new(edited, false, "Saved", updated));
        panel.Find(".pair-delete").Click();
        Assert.Single(delete.Invocations);
    }

    private BunitJSModuleInterop SetUpModule(TimeProvider? clock = null)
    {
        Services.AddSingleton(clock ?? TimeProvider.System);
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
            ["editDelete"] = "Delete",
            ["editConflict"] = "The pair changed",
            ["editFinishFirst"] = "Finish the edit",
            ["stashClearConfirm"] = "Clear {0} pairs from Stash {1}?",
            ["stashCleared"] = "Cleared Stash {0}",
            ["pairDeleted"] = "Deleted {0}: {1} from Stash {2}",
            ["pairCopied"] = "Copied {0}: {1}.",
            ["pairCopyFailed"] = "Could not copy the pair.",
            ["stashCopyAll"] = "Copy all pairs",
            ["stashCopiedOne"] = "Copied {0} pair.",
            ["stashCopiedMany"] = "Copied {0} pairs.",
            ["stashCopyFailedOne"] = "Could not copy {0} pair.",
            ["stashCopyFailedMany"] = "Could not copy {0} pairs.",
            ["pairRestored"] = "Restored a pair to Stash {0}",
            ["stashRemovalConflict"] = "The stash changed"
        });
        module.Setup<string>("observe", _ => true).SetResult("Delete Control+C");
        module.SetupVoid("unobserve").SetVoidResult();
        module.SetupVoid("prepareEditor", _ => true).SetVoidResult();
        module.SetupVoid("focusStashControl", _ => true).SetVoidResult();
        return module;
    }
}
