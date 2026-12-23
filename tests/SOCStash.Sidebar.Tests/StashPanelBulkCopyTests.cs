// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Microsoft.JSInterop;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed partial class StashPanelTests
{
    private const string BulkButton = "button[data-copy-all-stash]";

    [Fact]
    public async Task BulkCopyIsOnlyAvailableForTheCurrentNonemptyActiveStash()
    {
        var module = SetUpModule();
        var read = module.Setup<StashPanel.Snapshot>("read");
        var write = module.SetupVoid("writePairText", _ => true);
        write.SetVoidResult();
        var panel = Render<StashPanel>();
        Assert.Empty(panel.FindAll(BulkButton));
        await panel.InvokeAsync(() => panel.Instance.CopyAllPairs(First.Id));

        var second = Second with { Pairs = First.Pairs };
        read.SetResult(new(new(First.Id, [First, second]), false));
        await panel.WaitForAssertionAsync(() =>
            Assert.Equal(First.Id.ToString(), panel.Find(BulkButton).GetAttribute("data-copy-all-stash")));
        await panel.Find($"#inspect-{Second.Id}").ClickAsync(new());
        Assert.Single(panel.FindAll(BulkButton));
        await panel.InvokeAsync(() => panel.Instance.CopyAllPairs(second.Id));

        var empty = First with { Pairs = [] };
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(First.Id, [empty, second]), false));
        await panel.InvokeAsync(panel.Instance.RefreshStashes);
        Assert.Empty(panel.FindAll(BulkButton));
        await panel.InvokeAsync(() => panel.Instance.CopyAllPairs(First.Id));

        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(second.Id, [First, second]), false));
        await panel.InvokeAsync(panel.Instance.RefreshStashes);
        Assert.Equal(second.Id.ToString(), panel.Find(BulkButton).GetAttribute("data-copy-all-stash"));
        await panel.InvokeAsync(() => panel.Instance.CopyAllPairs(First.Id));
        Assert.Empty(write.Invocations);
    }

    [Fact]
    public async Task BulkCopyUsesLatestCommittedPairsAndAnnouncesTheWrittenCountUntilItExpires()
    {
        var clock = new UndoClock();
        var module = SetUpModule(clock);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(First.Id, [First]), false));
        const string expected = "field: <saved value>\nfield: 007\t{field}\nsecond: line";
        var write = module.SetupVoid("writePairText", expected);
        var panel = Render<StashPanel>();
        panel.Find(".stash-key").DoubleClick(new());
        panel.Find(".edit-field").Input("draft");
        var second = First.Pairs[0] with { Seq = 2, Position = 2, Value = "007\t{field}\nsecond: line" };
        var updated = First with { Pairs = [second, First.Pairs[0]] };
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(First.Id, [updated]), false));
        await panel.InvokeAsync(panel.Instance.RefreshStashes);

        var copy = panel.InvokeAsync(() => panel.Instance.CopyAllPairs(First.Id));
        await panel.WaitForAssertionAsync(() => Assert.Single(write.Invocations));
        Assert.Empty(panel.Find(".pair-copy-status").TextContent);

        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(First.Id, [First]), false));
        await panel.InvokeAsync(panel.Instance.RefreshStashes);
        write.SetVoidResult();
        await copy;

        Assert.Equal("Copied 2 pairs.", panel.Find(".pair-copy-status").TextContent);
        Assert.Equal("draft", panel.Find(".edit-field").GetAttribute("value"));
        Assert.DoesNotContain(module.Invocations, call => call.Identifier is "edit" or "select" or "focusStashControl");
        await panel.InvokeAsync(() => clock.Advance(2));
        await panel.WaitForAssertionAsync(() => Assert.Empty(panel.Find(".pair-copy-status").TextContent));
    }

    [Fact]
    public async Task FailedBulkCopyReportsTheAttemptedCountAndSupersedesAnOlderSingleCopy()
    {
        var module = SetUpModule();
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(First.Id, [First]), false));
        var writer = module.SetupVoid("writePairText", "field: <saved value>");
        var panel = Render<StashPanel>();
        var older = panel.InvokeAsync(() => panel.Instance.CopyPair(First.Id, 1));
        await panel.WaitForAssertionAsync(() => Assert.Single(writer.Invocations));
        var current = module.SetupVoid("writePairText", "field: <saved value>");
        current.SetException(new JSException("Denied"));

        await panel.InvokeAsync(() => panel.Instance.CopyAllPairs(First.Id));
        writer.SetVoidResult();
        await older;

        Assert.Single(current.Invocations);
        Assert.Empty(panel.Find(".pair-copy-status").TextContent);
        Assert.Equal("Could not copy 1 pair.", panel.Find(".pair-copy-error").TextContent);
        Assert.Equal("<saved value>", panel.Find(".stash-value").TextContent);
    }

    [Fact]
    public async Task BulkCopyAnnouncesOnePairWhenOnlyOnePairIsWritten()
    {
        var module = SetUpModule();
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(First.Id, [First]), false));
        module.SetupVoid("writePairText", "field: <saved value>").SetVoidResult();
        var panel = Render<StashPanel>();

        await panel.InvokeAsync(() => panel.Instance.CopyAllPairs(First.Id));

        Assert.Equal("Copied 1 pair.", panel.Find(".pair-copy-status").TextContent);
    }
}
