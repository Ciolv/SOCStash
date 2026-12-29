// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Microsoft.Extensions.DependencyInjection;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed partial class StashPanelTests : BunitContext
{
    private static readonly Stash First = new(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch,
        [new("field", "<saved value>", 1, 1, DateTimeOffset.UnixEpoch, "", "", "selection")]);

    private static readonly Stash Second = new(Guid.NewGuid(), 2, DateTimeOffset.UnixEpoch.AddMinutes(1), []);

    [Theory]
    [InlineData("Saved", true)]
    [InlineData("InvalidKey", false)]
    [InlineData("Conflict", false)]
    public async Task ShortcutResolvesTheOpenEditorBeforeCreation(string status, bool accepted)
    {
        var module = SetUpModule();
        var state = new StashState(First.Id, [First]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var save = module.Setup<StashPanel.Snapshot>("edit", _ => true);
        save.SetResult(new(state, false, status));
        var create = module.Setup<StashPanel.Snapshot>("create");
        var panel = Render<StashPanel>();
        panel.Find(".stash-key").DoubleClick(new());
        panel.Find("input.edit-field").Input("draft");

        var resolved = false;
        await panel.InvokeAsync(async () => resolved = await panel.Instance.FinishShortcutEdit());
        Assert.Equal(accepted, resolved);
        Assert.Single(save.Invocations);
        Assert.Empty(create.Invocations);
        if (accepted)
            Assert.Empty(panel.FindAll("input.edit-field"));
        else
            Assert.Equal("draft", panel.Find("input.edit-field").GetAttribute("value"));
    }

    [Theory]
    [InlineData("key", "field", "value")]
    [InlineData("value", "<saved value>", "key")]
    public void InlineEditSizesToTheOriginalTextOnly(string field, string original, string neighbour)
    {
        var module = SetUpModule();
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(First.Id, [First]), false));
        var panel = Render<StashPanel>();
        panel.Find($".stash-{field}").DoubleClick(new());
        panel.Find(".edit-field").Input("a different draft");

        var size = panel.Find(".pair-editor .edit-size");
        Assert.Equal("true", size.GetAttribute("aria-hidden"));
        Assert.Equal(original, size.TextContent);
        Assert.Single(panel.FindAll($"[data-copy-field='{neighbour}']"));
        Assert.Equal(2, panel.FindAll(".pair-editor .pair-edit-controls button[aria-label]").Count);
    }

    [Fact]
    public void KeyEditorAcceptsSpacedKeyOnSuccessfulSave()
    {
        var module = SetUpModule();
        var state = new StashState(First.Id, [First]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var save = module.Setup<StashPanel.Snapshot>("edit", _ => true);
        save.SetResult(new(state, false, "Saved"));
        var panel = Render<StashPanel>();
        panel.Find(".stash-key").DoubleClick(new());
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
        panel.Find(".stash-key").DoubleClick(new());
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
        panel.Find(".stash-key").DoubleClick(new());
        panel.Find("input.edit-field").Input("bad key");
        panel.Find("input.edit-field").KeyDown(
            new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Enter" });
        Assert.Equal("Invalid key", panel.Find(".pair-field [role=alert]").TextContent);
        var input = panel.Find("input.edit-field");
        Assert.Equal("true", input.GetAttribute("aria-invalid"));
        Assert.Equal("stash-pair-error", input.GetAttribute("aria-describedby"));
        input.Input("corrected");
        Assert.Empty(panel.FindAll("#stash-pair-error"));
        Assert.False(input.HasAttribute("aria-invalid"));

        save.SetResult(new(state, false, "Duplicate"));
        panel.Find("input.edit-field").KeyDown(
            new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Enter" });
        Assert.Equal(2, panel.FindAll(".pair-field dialog button").Count);
        Assert.Contains("Discard", panel.Find(".pair-field dialog").TextContent, StringComparison.Ordinal);
    }

    [Fact]
    public void DiscardReturnsToTheEditedMembershipEvenWhenTheFirstIsCollapsed()
    {
        var module = SetUpModule();
        var web = new SubStash(Guid.NewGuid(), "Web", Collapsed: true);
        var vpn = new SubStash(Guid.NewGuid(), "VPN");
        var pair = First.Pairs[0] with { Trace = new([web.Id, vpn.Id], [], []) };
        var owner = First with { SubStashes = [web, vpn], Pairs = [pair] };
        var state = new StashState(owner.Id, [owner]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        module.Setup<StashPanel.Snapshot>("edit", _ => true).SetResult(new(state, false, "Duplicate"));
        var panel = Render<StashPanel>();
        var row = panel.Find(".stash-pairs li").Id;
        panel.Find(".stash-key").DoubleClick(new());
        panel.Find(".edit-field").KeyDown(
            new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Enter" });
        panel.Find("#discard-duplicate").Click();
        Assert.Contains(module.Invocations, call => call.Identifier == "focusStashControl" &&
            Equals(call.Arguments[0], row));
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
        panel.Find(".stash-key").DoubleClick(new());
        panel.Find("input.edit-field").KeyDown(
            new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Enter" });
        read.SetResult(new(new(First.Id, [empty]), false));
        panel.Find(".pair-field .delete-confirmation .destructive-action").Click();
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
        panel.Find(".stash-key").DoubleClick(new());
        panel.Find("input.edit-field").KeyDown(
            new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Tab" });
        Assert.NotEmpty(panel.FindAll("textarea.edit-field"));
        panel.Find("textarea.edit-field").Input("draft");
        edit.SetException(new Microsoft.JSInterop.JSException("failure"));
        panel.Find("#stash-new").Click();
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
        panel.Find(".stash-key").DoubleClick(new());
        panel.Find("input.edit-field").Input("bad key");
        await panel.InvokeAsync(() => panel.Instance.EditorBlurred());
        Assert.Empty(panel.FindAll("input.edit-field"));
        Assert.Equal("field", panel.Find(".stash-key").TextContent);

        panel.Find(".stash-key").DoubleClick(new());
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
        panel.Find(".stash-key").DoubleClick(new());
        var pending = panel.Find("input.edit-field").KeyDownAsync(
            new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Enter" });
        panel.Find("#stash-new").Click();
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
        panel.Find(".stash-key").DoubleClick(new());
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

        Assert.Equal("Stash 1", panel.Find(".stash-row:has([aria-current=true]) .stash-display-name").TextContent);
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
        panel.Find("#stash-new").Click();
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

        panel.Find("#stash-new").Click();

        Assert.Equal("Could not confirm", panel.Find("[role=alert]").TextContent);
        Assert.Single(create.Invocations);
        Assert.Equal("<saved value>", panel.Find(".stash-row:has([aria-current=true]) .stash-value").TextContent);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task InspectionUsesTheNewestSnapshotWhenRefreshesOverlap(bool retained)
    {
        var module = SetUpModule();
        var original = new StashPanel.Snapshot(new(Second.Id, [First, Second]), false);
        module.Setup<StashPanel.Snapshot>("read").SetResult(original);
        var panel = Render<StashPanel>();

        var inspectionRead = module.Setup<StashPanel.Snapshot>("read");
        var click = panel.Find($"#inspect-{First.Id}").ClickAsync(new());
        panel.WaitForAssertion(() => Assert.Single(inspectionRead.Invocations));

        var notificationRead = module.Setup<StashPanel.Snapshot>("read");
        var refresh = panel.InvokeAsync(panel.Instance.RefreshStashes);
        panel.WaitForAssertion(() => Assert.Single(notificationRead.Invocations));
        inspectionRead.SetResult(original);
        notificationRead.SetResult(retained ? original : new(new(Second.Id, [Second]), false));
        await Task.WhenAll(click, refresh);

        Assert.Equal(retained ? 1 : 0, panel.FindAll(".pair-more").Count);
        Assert.Equal("true", panel.Find($"#select-{Second.Id}").GetAttribute("aria-current"));
    }

    [Fact]
    public void InactiveStashOffersKeyboardDeletionWithoutActivation()
    {
        var module = SetUpModule();
        var pair = First.Pairs[0];
        var read = module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(Second.Id, [First, Second]), false));
        var delete = module.Setup<StashPanel.Snapshot>("deletePair", First.Id.ToString(), pair);
        var panel = Render<StashPanel>();

        Assert.Empty(panel.FindAll(".pair-more"));
        panel.Find($"#inspect-{First.Id}").Click();
        read.SetResult(new(new(Second.Id, [First with { Pairs = [] }, Second]), false));
        delete.SetResult(new(new(Second.Id, [First with { Pairs = [] }, Second]), false, "Saved", pair));
        panel.Find(".stash-pairs li").KeyDown("Delete");

        Assert.Single(delete.Invocations);
        Assert.Empty(panel.FindAll(".pair-more"));
        Assert.Equal("Stash 2", panel.Find(".stash-row:has([aria-current=true]) .stash-display-name").TextContent);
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
        panel.Find("#stash-switcher").Click();
        Assert.Equal("true", panel.Find("#stash-switcher").GetAttribute("aria-expanded"));
        panel.Find($"#inspect-{First.Id}").Click();
        panel.Find($"#actions-{First.Id}").Click();
        Assert.False(panel.Find($"#menu-{First.Id}").HasAttribute("hidden"));
        panel.Find(".stash-clear").Click();
        Assert.Equal("Clear 1 pair from Stash 1?", panel.Find("#clear-message").TextContent);
        Assert.Equal("cancel-clear", panel.Find("dialog.clear-confirmation [autofocus]").Id);
        panel.Find("#cancel-clear").Click();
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
        Assert.Empty(panel.FindAll(".toast"));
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
        panel.Find(".stash-key").DoubleClick(new());
        panel.Find(".stash-pairs li").KeyDown("Delete");
        Assert.Empty(delete.Invocations);
        Assert.NotEmpty(panel.FindAll(".edit-field"));
        Assert.Contains("Finish the edit", panel.Markup, StringComparison.Ordinal);

        var edited = new StashState(First.Id, [First with { Pairs = [updated] }]);
        edit.SetResult(new(edited, false, "Saved"));
        read.SetResult(new(edited, false));
        delete.SetResult(new(edited, false, "Saved", updated));
        panel.Find(".stash-pairs li").KeyDown("Delete");
        Assert.Single(delete.Invocations);
    }

    [Fact]
    public void RenamingInactiveStashUsesItsIdAndReturnsFocusAfterSave()
    {
        var module = SetUpModule();
        var second = First with { Id = Guid.NewGuid(), Number = 2, Pairs = [] };
        var current = new StashState(First.Id, [First, second]);
        var read = module.Setup<StashPanel.Snapshot>("read").SetResult(new(current, false));
        var save = module.Setup<string>("saveRename", "<Incident>");
        var panel = Render<StashPanel>();

        panel.Find($"#rename-{second.Id}").Click();
        panel.Find(".rename-stash-input").Input("<Incident>");
        read.SetResult(new(current with { Stashes = [First, second with { Name = "<Incident>" }] }, false));
        save.SetResult("Saved");
        panel.Find(".rename-stash-input").KeyDown("Enter");

        Assert.Contains(module.Invocations, call => call.Identifier == "prepareRename" &&
            Equals(call.Arguments[1], second.Id.ToString()));
        Assert.Contains(module.Invocations, call => call.Identifier == "focusStashControl" &&
            Equals(call.Arguments[0], $"rename-{second.Id}"));
        Assert.Equal($"select-{First.Id}", panel.Find("[aria-current=true]").Id);
        Assert.Contains(panel.FindAll(".stash-display-name"), label => label.TextContent == "<Incident>");
        Assert.Empty(panel.FindAll("incident"));
    }

    [Fact]
    public async Task InvalidRenameBlocksCreationButOrdinaryBlurRevertsIt()
    {
        var module = SetUpModule();
        var current = new StashState(First.Id, [First]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(current, false));
        var create = module.Setup<StashPanel.Snapshot>("create").SetResult(new(current, false));
        module.Setup<string>("saveRename", "bad").SetResult("InvalidName");
        var panel = Render<StashPanel>();

        panel.Find(".stash-display-name").DoubleClick();
        panel.Find(".rename-stash-input").Input("bad");
        panel.Find("#stash-new").Click();
        Assert.Empty(create.Invocations);
        Assert.Equal("Invalid stash name", panel.Find("#stash-rename-error").TextContent);

        await panel.InvokeAsync(() => panel.Instance.RenameBlurred());
        Assert.Empty(panel.FindAll(".rename-stash-input"));
        Assert.Contains("Invalid stash name was discarded", panel.Markup, StringComparison.Ordinal);
        panel.Find("#stash-new").Click();
        Assert.Single(create.Invocations);
    }

    [Fact]
    public void ValidRenameIsSavedBeforeCreatingAnotherStash()
    {
        var module = SetUpModule();
        var current = new StashState(First.Id, [First]);
        var read = module.Setup<StashPanel.Snapshot>("read").SetResult(new(current, false));
        var renamed = current with { Stashes = [First with { Name = "Named" }] };
        var created = new StashState(Guid.NewGuid(), renamed.Stashes);
        created = created with { Stashes = [.. renamed.Stashes, First with { Id = created.ActiveId, Number = 2 }] };
        module.Setup<StashPanel.Snapshot>("create").SetResult(new(created, false));
        module.Setup<string>("saveRename", "Named").SetResult("Saved");
        var panel = Render<StashPanel>();
        panel.Find(".stash-rename").Click();
        panel.Find(".rename-stash-input").Input("Named");
        read.SetResult(new(created, false));
        panel.Find("#stash-new").Click();
        var calls = module.Invocations.Select(call => call.Identifier).ToList();
        Assert.True(calls.IndexOf("saveRename") >= 0);
        Assert.True(calls.IndexOf("saveRename") < calls.IndexOf("create"));
        Assert.Empty(panel.FindAll(".rename-stash-input"));
    }

    [Theory]
    [InlineData("Conflict", "Stash name changed")]
    [InlineData("Failed", "Could not confirm")]
    public void FailedRenameRetainsDraftAndEscapeRestoresFocus(string status, string message)
    {
        var module = SetUpModule();
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new StashState(First.Id, [First]), false));
        var save = module.Setup<string>("saveRename", "draft").SetResult(status);
        var panel = Render<StashPanel>();
        panel.Find(".stash-rename").Click();
        panel.Find(".rename-stash-input").Input("draft");
        panel.Find(".rename-stash-input").KeyDown("Enter");
        panel.Find(".rename-stash-input").KeyDown("Enter");
        Assert.Equal(2, save.Invocations.Count);
        Assert.Equal(message, panel.Find("#stash-rename-error").TextContent);

        panel.Find(".rename-stash-input").KeyDown("Escape");
        Assert.Empty(panel.FindAll(".rename-stash-input"));
        Assert.Equal("Stash 1", panel.Find(".stash-display-name").TextContent);
        Assert.Contains(module.Invocations, call => call.Identifier == "focusStashControl" &&
            Equals(call.Arguments[0], $"rename-{First.Id}"));
    }

    [Fact]
    public void PairEditMustCommitBeforeRenameCanOpen()
    {
        var module = SetUpModule();
        var current = new StashState(First.Id, [First]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(current, false));
        var edit = module.Setup<StashPanel.Snapshot>("edit", _ => true);
        edit.SetResult(new(current, false, "InvalidKey"));
        var panel = Render<StashPanel>();
        panel.Find(".stash-key").DoubleClick(new());
        panel.Find(".stash-rename").Click();
        Assert.Empty(panel.FindAll(".rename-stash-input"));
        Assert.Single(panel.FindAll(".edit-field"));

        edit.SetResult(new(current, false, "Saved"));
        panel.Find(".stash-rename").Click();
        Assert.Single(panel.FindAll(".rename-stash-input"));
        Assert.Empty(panel.FindAll(".edit-field"));
    }

    [Fact]
    public void ClearConfirmationUsesTheCommittedNameAsText()
    {
        var module = SetUpModule();
        var named = First with { Name = "<Incident>" };
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new StashState(named.Id, [named]), false));
        var panel = Render<StashPanel>();
        panel.Find(".stash-clear").Click();
        Assert.Equal("Clear 1 pair from <Incident>?", panel.Find("#clear-message").TextContent);
        Assert.Empty(panel.FindAll("incident"));
    }

    private BunitJSModuleInterop SetUpModule(TimeProvider? clock = null)
    {
        Services.AddSingleton(clock ?? TimeProvider.System);
        ComponentFactories.AddStub<InvestigationPanel>();
        ComponentFactories.AddStub<CaptureDashboard>();
        ComponentFactories.AddStub<SOCStash.Browser.Firefox.Templates.TemplatePanel>();
        var module = JSInterop.SetupModule("./js/stashes/sidebar.js");
        module.Setup<Dictionary<string, string>>("translate", _ => true).SetResult(new()
        {
            ["stashLabel"] = "Stash {0}",
            ["stashSelectName"] = "{0}: {1}",
            ["stashRenameInvalid"] = "Invalid stash name",
            ["stashRenameReverted"] = "Invalid stash name was discarded",
            ["stashRenameConflict"] = "Stash name changed",
            ["stashCreated"] = "Created and activated {0}",
            ["stashEmpty"] = "Empty stash",
            ["stashFailed"] = "Could not confirm",
            ["editInvalidKey"] = "Invalid key",
            ["editDuplicate"] = "Duplicate",
            ["editDiscard"] = "Discard",
            ["editDelete"] = "Delete",
            ["editConflict"] = "The pair changed",
            ["editFinishFirst"] = "Finish the edit",
            ["stashClearOne"] = "Clear {0} pair from {1}?",
            ["stashClearConfirm"] = "Clear {0} pairs from {1}?",
            ["stashCleared"] = "Cleared {0}",
            ["stashCancel"] = "Cancel",
            ["stashDelete"] = "Delete stash",
            ["stashDeleteFor"] = "Delete stash {0}",
            ["stashDeleteConfirm"] = "Delete {0} and all its pairs ({1})? This cannot be undone.",
            ["stashDeleteDraftWarning"] = "Deleting this stash will also discard its unsaved edit.",
            ["stashDeleted"] = "Deleted {0}.",
            ["stashDeleteMissing"] = "This stash is no longer available.",
            ["stashDeleteChanged"] = "This stash changed. Review it and confirm deletion again.",
            ["pairDeleted"] = "Deleted {0}: {1} from {2}",
            ["pairNameCopied"] = "Copied name: {0}",
            ["pairValueCopied"] = "Copied value: {0}",
            ["pairCopied"] = "Copied {0}: {1}.",
            ["pairCopyFailed"] = "Could not copy the pair.",
            ["stashCopyAll"] = "Copy all pairs",
            ["stashCopiedOne"] = "Copied {0} pair.",
            ["stashCopiedMany"] = "Copied {0} pairs.",
            ["stashCopyFailedOne"] = "Could not copy {0} pair.",
            ["stashCopyFailedMany"] = "Could not copy {0} pairs.",
            ["pairRestored"] = "Restored a pair to {0}",
            ["stashRemovalConflict"] = "The stash changed",
            ["stashPinFor"] = "Pin {0}",
            ["stashPin"] = "Pin",
            ["stashPinned"] = "Pinned",
            ["stashRetention"] = "Stash retention",
            ["stashIdleMinutes"] = "Expire after (minutes)",
            ["stashRetentionSave"] = "Save",
            ["stashRetentionInvalid"] = "Enter a whole number from {0} to {1}.",
            ["stashRetentionSaved"] = "Stash retention saved.",
            ["stashUrlOwned"] = "{0} already uses this URL.",
            ["stashUrlCredentials"] = "Credentials were removed from the URL.",
            ["stashUrlCopy"] = "Copy URL",
            ["stashUrlClear"] = "Remove URL",
            ["stashUrlCopied"] = "URL copied.",
            ["stashUrlOpenFailed"] = "Could not open the URL."
        });
        module.Setup<string>("observe", _ => true).SetResult("Delete Control+C");
        module.Setup<StashPanel.RenameRecovery?>("takeRenameRecovery").SetResult(null);
        module.Setup<StashPanel.UrlOutcome?>("takeUrlRecovery").SetResult(null);
        module.Setup<System.Text.Json.JsonElement?>("observeStashUrl").SetResult(null);
        module.Setup<bool>("canSetStashUrl").SetResult(false);
        module.SetupVoid("unobserve").SetVoidResult();
        module.Setup<string?>("takePairRecovery").SetResult(null);
        module.SetupVoid("forgetPair").SetVoidResult();
        module.SetupVoid("prepareEditor", _ => true).SetVoidResult();
        module.SetupVoid("prepareRename", _ => true).SetVoidResult();
        module.SetupVoid("cancelRename").SetVoidResult();
        module.SetupVoid("focusStashControl", _ => true).SetVoidResult();
        module.SetupVoid("focusAfterStashRemoval", _ => true).SetVoidResult();
        return module;
    }
}
