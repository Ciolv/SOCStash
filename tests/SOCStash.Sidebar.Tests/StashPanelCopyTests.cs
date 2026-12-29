// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.JSInterop;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed partial class StashPanelTests
{
    private const string CopySuccess = ".toast-stack .toast[data-stash-owner]:not(.undo-toast) p:not([role=alert])";

    [Fact]
    public void FieldMenuPreservesDelegatedCommandsAndIcons()
    {
        var module = SetUpModule();
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(First.Id, [First]), false));
        var panel = Render<StashPanel>();
        var buttons = panel.FindAll("#pair-actions.action-menu[popover=auto] button");
        Assert.Equal(["key", "value", "pair", "edit-key", "edit-value", "details", "move", "link",
            "unlink", "relink", "remove", "delete-all", "delete"],
            buttons.Select(b => b.GetAttribute("data-field-action")));
        Assert.All(buttons, b => Assert.NotNull(b.QuerySelector("svg[aria-hidden=true]")));
        Assert.Equal(2, panel.FindAll("#pair-actions button.danger").Count);
    }

    [Theory]
    [InlineData("key", "field")]
    [InlineData("value", "007\t{field}\nsecond line")]
    [InlineData("pair", "field: 007\t{field}\nsecond line")]
    public async Task FieldActionCopiesExactlyTheRequestedText(string action, string expected)
    {
        var clock = new UndoClock();
        var module = SetUpModule(clock);
        var pair = First.Pairs[0] with { Value = "007\t{field}\nsecond line" };
        var state = new StashState(First.Id, [First with { Pairs = [pair] }]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var write = module.SetupVoid("writePairText", expected);
        write.SetVoidResult();
        var panel = Render<StashPanel>();

        await panel.InvokeAsync(() => panel.Instance.RunFieldAction(First.Id, pair.Seq, action));

        Assert.Single(write.Invocations);
        var notice = action switch
        {
            "key" => $"Copied name: {expected}",
            "value" => $"Copied value: {expected}",
            _ => $"Copied {expected}."
        };
        Assert.Equal(notice, panel.Find(CopySuccess).TextContent);
        Assert.Equal(notice, panel.Find(".toast-announcement").TextContent);
        await panel.InvokeAsync(() => clock.Advance(5));
        await panel.WaitForAssertionAsync(() => Assert.Empty(panel.FindAll(".toast")));
    }

    [Fact]
    public async Task CopyTargetsOneCommittedPairWithoutWritingStashState()
    {
        var module = SetUpModule();
        const string value = "007\t{field}\nsecond line";
        var committed = First.Pairs[0] with { Value = value };
        var other = committed with { Seq = 2, Position = 2, Value = "another value" };
        var state = new StashState(First.Id, [First with { Pairs = [committed, other] }, Second]);
        var read = module.Setup<StashPanel.Snapshot>("read");
        read.SetResult(new(state, false));
        var write = module.SetupVoid("writePairText", $"field: {value}");
        write.SetVoidResult();
        var anotherWrite = module.SetupVoid("writePairText", "field: another value");
        anotherWrite.SetVoidResult();
        var panel = Render<StashPanel>();
        panel.Find(".stash-key").DoubleClick(new());
        panel.Find(".edit-field").Input("unsaved key");

        await panel.InvokeAsync(() => panel.Instance.CopyPair(First.Id, committed.Seq));
        await panel.InvokeAsync(() => panel.Instance.CopyPair(First.Id, other.Seq));
        await panel.InvokeAsync(() => panel.Instance.CopyPair(First.Id, 999));
        await panel.InvokeAsync(() => panel.Instance.CopyPair(Second.Id, 1));

        Assert.Single(write.Invocations);
        Assert.Single(anotherWrite.Invocations);
        Assert.Equal(4, read.Invocations.Count);
        Assert.DoesNotContain(module.Invocations, call => call.Identifier is "edit" or "select" or "pin");
        Assert.Equal("unsaved key", panel.Find(".edit-field").GetAttribute("value"));
        Assert.Equal(First.LastActivityAt,
            DateTimeOffset.Parse(panel.Find(".stash-row:has([aria-current=true]) time").GetAttribute("datetime")!,
                System.Globalization.CultureInfo.InvariantCulture));

        var saved = committed with { Key = "unsaved key" };
        var updated = state with { Stashes = [First with { Pairs = [saved, other] }, Second] };
        module.Setup<StashPanel.Snapshot>("edit", _ => true).SetResult(new(updated, false, "Saved"));
        read.SetResult(new(updated, false));
        var savedWrite = module.SetupVoid("writePairText", $"unsaved key: {value}");
        savedWrite.SetVoidResult();
        await panel.Find(".edit-field").KeyDownAsync(new KeyboardEventArgs { Key = "Enter" });
        await panel.InvokeAsync(() => panel.Instance.CopyPair(First.Id, saved.Seq));
        Assert.Single(savedWrite.Invocations);
    }

    [Fact]
    public async Task DeferredCopyRejectsAChangedPairSnapshot()
    {
        var module = SetUpModule();
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(First.Id, [First]), false));
        var write = module.SetupVoid("writePairText", _ => true);
        write.SetVoidResult();
        var panel = Render<StashPanel>();

        await panel.InvokeAsync(() => panel.Instance.CopyClickedPair(First.Id, 1, "old key", "<saved value>", "value"));
        await panel.InvokeAsync(() => panel.Instance.CopyClickedPair(First.Id, 1, "field", "old value", "value"));
        Assert.Empty(write.Invocations);
        await panel.InvokeAsync(() => panel.Instance.CopyClickedPair(First.Id, 1, "field", "<saved value>", "value"));
        Assert.Single(write.Invocations);
    }

    [Fact]
    public async Task CopyAndUndoPauseTogetherButDismissIndependently()
    {
        var clock = new UndoClock();
        var module = SetUpModule(clock);
        var (panel, delete) = ArrangeDeletions(module, 2);
        await delete();
        var pair = UndoStash(2).Pairs[1];
        var write = module.SetupVoid("writePairText", $"{pair.Key}: {pair.Value}");
        write.SetVoidResult();
        var focusCalls = module.Invocations.Count(item => item.Identifier == "focusStashControl");

        await panel.InvokeAsync(() => panel.Instance.CopyPair(First.Id, pair.Seq));

        Assert.Equal($"Copied {pair.Key}: {pair.Value}.", panel.Find(CopySuccess).TextContent);
        Assert.Single(panel.FindAll(".undo-toast"));
        Assert.Equal(focusCalls, module.Invocations.Count(item => item.Identifier == "focusStashControl"));
        await panel.Find(".undo-stack").FocusInAsync();
        await panel.InvokeAsync(() => clock.Advance(6));
        Assert.Single(panel.FindAll(".undo-toast"));
        await panel.Find(".undo-stack").FocusOutAsync();
        await panel.InvokeAsync(() => clock.Advance(4));
        Assert.NotEmpty(panel.Find(CopySuccess).TextContent);
        await panel.Find(CopySuccess).ParentElement!.QuerySelector("button")!.ClickAsync(new());
        await panel.WaitForAssertionAsync(() => Assert.Empty(panel.FindAll(CopySuccess)));
        Assert.Single(panel.FindAll(".undo-toast"));
        await panel.InvokeAsync(() => clock.Advance(1));
        await panel.WaitForAssertionAsync(() => Assert.Empty(panel.FindAll(".undo-toast")));
    }

    [Fact]
    public async Task RejectedWriteDoesNotRetryOrAllowAnOlderResultToReplaceTheError()
    {
        var module = SetUpModule(new UndoClock());
        var stash = UndoStash(2);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(stash.Id, [stash]), false));
        var older = module.SetupVoid("writePairText", "key1: <saved value>");
        var rejected = module.SetupVoid("writePairText", "key2: <saved value>");
        rejected.SetException(new JSException("Denied"));
        var panel = Render<StashPanel>();

        var olderCopy = panel.InvokeAsync(() => panel.Instance.CopyPair(stash.Id, 1));
        await panel.WaitForAssertionAsync(() => Assert.Single(older.Invocations));
        await panel.InvokeAsync(() => panel.Instance.CopyPair(stash.Id, 2));
        older.SetVoidResult();
        await olderCopy;

        Assert.Single(rejected.Invocations);
        Assert.Empty(panel.FindAll(CopySuccess));
        Assert.Equal("Could not copy the pair.", panel.Find(".pair-copy-error").TextContent);
        Assert.Equal(2, panel.FindAll(".stash-value").Count);
    }
}
