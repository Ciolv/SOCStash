// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using SOCStash.Browser.Common;

namespace SOCStash.Sidebar.Tests;

public sealed class DeleteConfirmationTests : BunitContext
{
    [Fact]
    public void BusyModalKeepsBothActionsFocusableWithoutFiringCallbacks()
    {
        var calls = 0;
        var view = Render<DeleteActions>(parameters => parameters
            .Add(p => p.CancelLabel, "Cancel")
            .Add(p => p.ActionLabel, "Delete stash")
            .Add(p => p.Busy, true)
            .Add(p => p.KeepFocusWhenBusy, true)
            .Add(p => p.Cancel, () => { calls++; })
            .Add(p => p.Confirm, () => { calls++; }));

        var actions = view.FindAll("button");
        Assert.Equal(2, actions.Count);
        Assert.All(actions, action =>
        {
            Assert.False(action.HasAttribute("disabled"));
            Assert.Equal("true", action.GetAttribute("aria-disabled"));
            action.Click();
        });
        Assert.Equal(0, calls);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public void ConfirmationNamesTheTargetAndOnlyCancelsWhenIdle(bool busy)
    {
        var cancelled = 0;
        var confirmed = 0;
        var view = Render<DeleteConfirmation>(parameters => parameters
            .Add(p => p.Prompt, "Delete stash?")
            .Add(p => p.Target, "Case 42")
            .Add(p => p.CancelLabel, "Cancel")
            .Add(p => p.ActionLabel, "Delete stash")
            .Add(p => p.Busy, busy)
            .Add(p => p.Cancel, () => { cancelled++; })
            .Add(p => p.Confirm, () => { confirmed++; }));

        var group = view.Find("dialog.confirmation-dialog");
        Assert.Equal("Delete stash?", view.Find("#" + group.GetAttribute("aria-labelledby")).TextContent.Trim());
        Assert.Equal("Case 42", view.Find("#" + group.GetAttribute("aria-describedby")).TextContent.Trim());
        var buttons = view.FindAll("button");
        Assert.Equal(["Cancel", "Delete stash"], buttons.Select(button => button.TextContent.Trim()));
        Assert.All(buttons, button => Assert.Equal(busy, button.HasAttribute("aria-disabled")));
        Assert.True(buttons[0].HasAttribute("autofocus"));
        Assert.True(buttons[0].HasAttribute("data-dismiss"));
        buttons[0].Click();
        Assert.Equal(busy ? 0 : 1, cancelled);
        Assert.Equal(0, confirmed);
    }
}
