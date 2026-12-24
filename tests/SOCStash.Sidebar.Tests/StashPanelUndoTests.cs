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
    [Fact]
    public async Task UndoExpiresIndependentlyAndHoverResetsEveryDeadline()
    {
        var clock = new UndoClock();
        var (panel, delete) = ArrangeDeletions(clock, 3);
        await delete();
        await panel.InvokeAsync(() => clock.Advance(3));
        await delete();
        await panel.InvokeAsync(() => clock.Advance(2));
        await panel.WaitForAssertionAsync(() =>
        {
            var toast = Assert.Single(panel.FindAll(".undo-toast"));
            Assert.Contains("key2", toast.TextContent, StringComparison.Ordinal);
        });

        await panel.InvokeAsync(() => clock.Advance(2));
        await delete();
        await panel.Find(".undo-stack").MouseEnterAsync();
        await panel.InvokeAsync(() => clock.Advance(10));
        Assert.Equal(2, panel.FindAll(".undo-toast").Count);
        await panel.Find(".undo-stack").MouseLeaveAsync();
        await panel.InvokeAsync(() => clock.Advance(4));
        Assert.Equal(2, panel.FindAll(".undo-toast").Count);
        await panel.InvokeAsync(() => clock.Advance(1));
        await panel.WaitForAssertionAsync(() => Assert.Empty(panel.FindAll(".undo-toast")));
    }

    [Fact]
    public async Task OverflowIsNewestFirstAndExpansionPausesUntilCollapsed()
    {
        var clock = new UndoClock();
        var (panel, delete) = ArrangeDeletions(clock, 7);
        for (var index = 0; index < 7; index++) await delete();
        Assert.Equal(5, panel.FindAll(".undo-toast").Count);
        Assert.Contains("key7", panel.Find(".undo-toast").TextContent, StringComparison.Ordinal);

        await panel.Find("#undo-expand").ClickAsync();
        await panel.WaitForAssertionAsync(() =>
            Assert.Equal(7, panel.FindAll(".undo-items-expanded .undo-toast").Count));
        await panel.InvokeAsync(() => clock.Advance(10));
        Assert.Equal(7, panel.FindAll(".undo-toast").Count);

        await panel.Find(".undo-toast button:last-child").ClickAsync();
        await panel.WaitForAssertionAsync(() =>
            Assert.Equal(6, panel.FindAll(".undo-items-expanded .undo-toast").Count));
        await panel.Find("#undo-collapse").ClickAsync();
        await panel.WaitForAssertionAsync(() => Assert.Equal(5, panel.FindAll(".undo-toast").Count));
        await panel.InvokeAsync(() => clock.Advance(4));
        Assert.Equal(5, panel.FindAll(".undo-toast").Count);
        await panel.InvokeAsync(() => clock.Advance(1));
        await panel.WaitForAssertionAsync(() => Assert.Empty(panel.FindAll(".undo-toast")));
    }

    [Fact]
    public async Task DismissingOneOrAllNeverRestoresAndUndoTargetsOnlyItsSnapshot()
    {
        var module = SetUpModule(new UndoClock());
        var (panel, delete) = ArrangeDeletions(module, 3);
        await delete();
        await delete();
        await delete();

        var original = UndoStash(3).Pairs[1] with { Position = 1 };
        var restore = module.Setup<StashPanel.Snapshot>("restorePair", First.Id.ToString(), original);
        restore.SetResult(new(new(First.Id, [First]), false, "Saved"));
        await panel.Find(".undo-toast button:last-child").ClickAsync();
        Assert.Empty(restore.Invocations);
        await panel.Find(".undo-toast button:first-child").ClickAsync();
        Assert.Single(restore.Invocations);
        Assert.Single(panel.FindAll(".undo-toast"));
        await panel.Find(".undo-stack > .site-actions button").ClickAsync();
        Assert.Empty(panel.FindAll(".undo-toast"));
        Assert.Single(restore.Invocations);
    }

    [Fact]
    public async Task PendingRestorePausesOtherOffersAndPreventsOverlappingWrites()
    {
        var clock = new UndoClock();
        var module = SetUpModule(clock);
        var (panel, delete) = ArrangeDeletions(module, 2);
        await delete();
        await delete();

        var restore = module.Setup<StashPanel.Snapshot>("restorePair", _ => true);
        const string selector = ".undo-toast button:first-child";
        await panel.Find(".undo-stack").FocusInAsync();
        var pending = panel.Find(selector).ClickAsync();
        await panel.WaitForAssertionAsync(() => Assert.True(panel.Find(selector).HasAttribute("disabled")));
        await panel.Find(".undo-stack").FocusOutAsync();
        await panel.InvokeAsync(() => clock.Advance(10));
        Assert.Single(panel.FindAll(selector));
        Assert.Single(restore.Invocations);

        restore.SetResult(new(new(First.Id, [First]), false, "Saved"));
        await pending;
        Assert.False(panel.Find(selector).HasAttribute("disabled"));
        await panel.InvokeAsync(() => clock.Advance(5));
        await panel.WaitForAssertionAsync(() => Assert.Empty(panel.FindAll(selector)));
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public void FailedDeletionDoesNotOfferUndo(bool conflict)
    {
        var clock = new UndoClock();
        var module = SetUpModule(clock);
        var state = new StashState(First.Id, [First]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var delete = module.Setup<StashPanel.Snapshot>("deletePair", _ => true);
        if (conflict) delete.SetResult(new(state, false, "Conflict"));
        else delete.SetException(new JSException("Aborted"));
        var panel = Render<StashPanel>();
        panel.Find(".stash-pairs li").KeyDown("Delete");

        Assert.Equal(conflict ? "The stash changed" : "Could not confirm", panel.Find("[role=alert]").TextContent);
        Assert.Empty(panel.FindAll(".undo-toast"));
        Assert.Single(panel.FindAll(".toast [role=alert]"));
        Assert.Equal(1, clock.Pending);
        Assert.Single(panel.FindAll(".stash-pairs li"));
    }

    [Fact]
    public async Task ClearDoesNotSilentlyUseRefreshedContents()
    {
        var module = SetUpModule(new UndoClock());
        var state = new StashState(First.Id, [First]);
        var read = module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var clear = module.Setup<StashPanel.Snapshot>("clearPairs", _ => true);
        var panel = Render<StashPanel>();
        panel.Find(".stash-clear").Click();

        var updated = state with { Stashes = [UndoStash(2)] };
        read.SetResult(new(updated, false));
        await panel.InvokeAsync(panel.Instance.RefreshStashes);
        clear.SetResult(new(updated, false, "Conflict"));
        panel.Find(".destructive-action").Click();

        Assert.Equal(First.Pairs, Assert.Single(clear.Invocations).Arguments[1]);
        Assert.Equal(2, panel.FindAll(".stash-pairs li").Count);
        Assert.Equal("The stash changed", panel.Find("[role=alert]").TextContent);
        Assert.Empty(panel.Find("[role=status]").TextContent);
        Assert.Empty(panel.FindAll(".undo-toast"));
    }

    [Fact]
    public async Task ViewsRefreshWithoutSharingUndoAndClosingCancelsTheTimer()
    {
        var clock = new UndoClock();
        var module = SetUpModule(clock);
        var (initiating, delete) = ArrangeDeletions(module, 2);
        var observing = Render<StashPanel>();
        await delete();
        await observing.InvokeAsync(observing.Instance.RefreshStashes);
        Assert.Single(observing.FindAll(".stash-pairs li"));
        Assert.Empty(observing.FindAll(".undo-toast"));
        Assert.Single(initiating.FindAll(".undo-toast"));

        await DisposeComponentsAsync();
        Assert.Equal(0, clock.Pending);
        var reopened = Render<StashPanel>();
        Assert.Single(reopened.FindAll(".stash-pairs li"));
        Assert.Empty(reopened.FindAll(".undo-toast"));
    }

    [Fact]
    public async Task RemoteDeletionRefreshesTheListWithoutDiscardingTheObserversDraft()
    {
        var module = SetUpModule(new UndoClock());
        var state = new StashState(First.Id, [First]);
        var read = module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var panel = Render<StashPanel>();
        panel.Find(".stash-key").DoubleClick(new());
        panel.Find(".edit-field").Input("recoverable draft");

        read.SetResult(new(state with { Stashes = [First with { Pairs = [] }] }, false));
        await panel.InvokeAsync(panel.Instance.RefreshStashes);

        Assert.Single(panel.FindAll(".stash-empty"));
        Assert.Equal("recoverable draft", panel.Find(".detached-edit .edit-field").GetAttribute("value"));
        Assert.Equal("The pair changed", panel.Find(".detached-edit [role=alert]").TextContent);
        Assert.Empty(panel.FindAll(".undo-toast"));
        panel.Find(".detached-edit button").Click();
        Assert.Empty(panel.FindAll(".detached-edit"));
    }

    [Fact]
    public async Task FailedUndoReportsConflictWithoutClaimingRestoration()
    {
        var module = SetUpModule(new UndoClock());
        var (panel, delete) = ArrangeDeletions(module, 1);
        await delete();
        var restore = module.Setup<StashPanel.Snapshot>("restorePair", _ => true);
        restore.SetResult(new(new(First.Id, [UndoStash(0)]), false, "Conflict"));
        await panel.Find(".undo-toast button:first-child").ClickAsync();
        Assert.Equal("The stash changed", panel.Find("[role=alert]").TextContent);
        Assert.Empty(panel.Find("[role=status]").TextContent);
        Assert.Empty(panel.FindAll(".undo-toast"));
        Assert.Empty(panel.FindAll(".stash-pairs li"));
    }

    private (IRenderedComponent<StashPanel> Panel, Func<Task> Delete) ArrangeDeletions(UndoClock clock, int count) =>
        ArrangeDeletions(SetUpModule(clock), count);

    private (IRenderedComponent<StashPanel> Panel, Func<Task> Delete) ArrangeDeletions(
        BunitJSModuleInterop module, int count)
    {
        var state = new StashState(First.Id, [UndoStash(count)]);
        var read = module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var delete = module.Setup<StashPanel.Snapshot>("deletePair", _ => true);
        var panel = Render<StashPanel>();
        var commands = new StashCommands(TimeProvider.System);
        return (panel, async () =>
        {
            var result = commands.DeletePair(state, First.Id, state.Stashes[0].Pairs[0]);
            state = result.State;
            read.SetResult(new(state, false));
            delete.SetResult(new(state, false, "Saved", result.RemovedPair));
            await panel.Find(".stash-pairs li").KeyDownAsync(
                new Microsoft.AspNetCore.Components.Web.KeyboardEventArgs { Key = "Delete" });
        }
        );
    }

    private static Stash UndoStash(int count) => First with
    {
        CaptureCount = count,
        Pairs = Enumerable.Range(1, count).Select(i => First.Pairs[0] with
        {
            Seq = i,
            Position = i,
            Key = $"key{i}"
        }).ToArray()
    };

    private sealed class UndoClock : TimeProvider
    {
        private readonly List<Timer> _timers = [];
        private TimeSpan _elapsed;

        public override ITimer CreateTimer(TimerCallback callback, object? state, TimeSpan dueTime, TimeSpan period)
        {
            Assert.Equal(Timeout.InfiniteTimeSpan, period);
            var timer = new Timer(this, callback, state, _elapsed + dueTime);
            _timers.Add(timer);
            return timer;
        }

        public int Pending => _timers.Count;

        public void Advance(int seconds)
        {
            _elapsed += TimeSpan.FromSeconds(seconds);
            foreach (var timer in _timers.Where(item => item.Deadline <= _elapsed).ToArray()) timer.Fire();
        }

        private sealed class Timer(UndoClock clock, TimerCallback callback, object? state, TimeSpan deadline) : ITimer
        {
            public TimeSpan Deadline => deadline;
            public void Fire()
            {
                Dispose();
                callback(state);
            }

            public bool Change(TimeSpan dueTime, TimeSpan period) => throw new NotSupportedException();
            public void Dispose() => clock._timers.Remove(this);
            public ValueTask DisposeAsync()
            {
                Dispose();
                return ValueTask.CompletedTask;
            }
        }
    }
}
