// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Microsoft.JSInterop;
using SOCStash.Browser.Firefox.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed partial class StashPanelTests
{
    [Theory]
    [InlineData(180)]
    [InlineData(181)]
    public async Task EqualOrLongerRetentionSavesWithoutConfirmation(int minutes)
    {
        var module = SetUpModule();
        var state = new StashPanel.Snapshot(new(First.Id, [First]), false, IdleMinutes: 180);
        module.Setup<StashPanel.Snapshot>("read").SetResult(state);
        var save = module.SetupVoid("saveRetention", minutes).SetVoidResult();
        var panel = Render<StashPanel>();
        panel.Find("#stash-idle-minutes").Input(minutes.ToString(System.Globalization.CultureInfo.InvariantCulture));
        await panel.Find(".stash-retention form").SubmitAsync();
        Assert.Empty(panel.FindAll("#retention-dialog"));
        Assert.Single(save.Invocations);
    }

    [Fact]
    public async Task PinMovesTheRowAndPreservesTheCurrentInvestigationAndFocus()
    {
        var module = SetUpModule();
        var state = new StashPanel.Snapshot(new(Second.Id, [First, Second]), false);
        module.Setup<StashPanel.Snapshot>("read").SetResult(state);
        var pin = module.Setup<StashPanel.Snapshot>("pin", First.Id.ToString(), true);
        var panel = Render<StashPanel>();
        var selector = $"#pin-{First.Id}";
        Assert.Equal("false", panel.Find(selector).GetAttribute("aria-pressed"));
        Assert.Equal("Pin Stash 1", panel.Find(selector).GetAttribute("aria-label"));

        var click = panel.Find(selector).ClickAsync(new());
        var updated = state with { State = state.State with { Stashes = [First with { Pinned = true }, Second] } };
        module.Setup<StashPanel.Snapshot>("read").SetResult(updated);
        pin.SetResult(updated with { Status = "Saved" });
        await click;

        Assert.Equal("Stash 1", panel.Find(".stash-row .stash-display-name").TextContent);
        Assert.Equal("Stash 2", panel.Find(".stash-row:has([aria-current=true]) .stash-display-name").TextContent);
        Assert.Equal("true", panel.Find(selector).GetAttribute("aria-pressed"));
        Assert.Contains(module.Invocations, invocation =>
            invocation.Identifier == "focusStashControl" && Equals(invocation.Arguments[0], $"pin-{First.Id}"));
    }

    [Fact]
    public async Task RetentionRejectsZeroAndReportsFailedAndSuccessfulSaves()
    {
        var module = SetUpModule();
        var state = new StashPanel.Snapshot(new(First.Id, [First]), false, IdleMinutes: 180);
        module.Setup<StashPanel.Snapshot>("read").SetResult(state);
        var save = module.SetupVoid("saveRetention", 1);
        var panel = Render<StashPanel>();
        const string input = "#stash-idle-minutes";
        const string form = ".stash-retention form";
        panel.Find(input).Input("0");
        await panel.Find(form).SubmitAsync();
        Assert.Equal("true", panel.Find(input).GetAttribute("aria-invalid"));
        Assert.Empty(save.Invocations);

        save.SetException(new JSException("Failed"));
        panel.Find(input).Input("1");
        await panel.Find(form).SubmitAsync();
        Assert.Empty(save.Invocations);
        panel.Find("#retention-dialog [autofocus]").Click();
        Assert.Empty(save.Invocations);
        await panel.Find(form).SubmitAsync();
        await panel.Find("#retention-dialog .destructive-action").ClickAsync();
        Assert.Equal("Could not confirm", panel.Find("#stash-retention-error").TextContent);
        Assert.Equal("1", panel.Find(input).GetAttribute("value"));

        module.SetupVoid("saveRetention", 1).SetVoidResult();
        module.Setup<StashPanel.Snapshot>("read").SetResult(state with { IdleMinutes = 1 });
        await panel.Find(form).SubmitAsync();
        await panel.Find("#retention-dialog .destructive-action").ClickAsync();
        Assert.Empty(panel.FindAll("#stash-retention-error"));
        Assert.Contains("Stash retention saved.", panel.Find(".toast-announcement").TextContent);
        await panel.Find(".toast .icon-button").ClickAsync();
        Assert.Empty(panel.Find(".toast-announcement").TextContent);
    }

    [Fact]
    public async Task DeadlineRefreshClosesAnExpiredDraftAndNeverCopiesIntoTheReplacement()
    {
        var clock = new UndoClock();
        var module = SetUpModule(clock);
        var state = new StashPanel.Snapshot(new(First.Id, [First, Second]), false,
            NextExpiry: clock.GetUtcNow().AddMilliseconds(100));
        module.Setup<StashPanel.Snapshot>("read").SetResult(state);
        var write = module.SetupVoid("writePairText", _ => true);
        var panel = Render<StashPanel>();
        panel.Find(".stash-key").DoubleClick(new());
        panel.Find(".edit-field").Input("will not be retargeted");

        var replacement = state with { State = new(Second.Id, [Second]), NextExpiry = null };
        module.Setup<StashPanel.Snapshot>("read").SetResult(replacement);
        await panel.InvokeAsync(() => clock.Advance(1));
        await panel.WaitForAssertionAsync(() => Assert.Empty(panel.FindAll(".edit-field")));
        Assert.Empty(panel.FindAll($".stash-row[data-stash-owner='{First.Id}']"));
        Assert.Single(module.Invocations, invocation => invocation.Identifier == "focusAfterStashRemoval");

        await panel.InvokeAsync(() => panel.Instance.CopyClickedPair(First.Id, 1, "field", "<saved value>", "value"));
        Assert.Empty(write.Invocations);
        Assert.Empty(panel.FindAll(".toast [role=alert]"));
    }

    [Fact]
    public async Task CopyRechecksTheCommittedTargetEvenBeforeTheScheduledRefresh()
    {
        var module = SetUpModule();
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(First.Id, [First, Second]), false));
        var write = module.SetupVoid("writePairText", _ => true);
        var panel = Render<StashPanel>();
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(new(Second.Id, [Second]), false));

        await panel.InvokeAsync(() => panel.Instance.CopyAllPairs(First.Id));
        Assert.Empty(write.Invocations);
        Assert.Empty(panel.FindAll($".stash-row[data-stash-owner='{First.Id}']"));
    }
}
