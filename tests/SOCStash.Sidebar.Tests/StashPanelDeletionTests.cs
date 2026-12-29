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
    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task WholeStashConfirmationCanBeCanceledWithoutDeleting(bool escape)
    {
        var module = SetUpModule();
        var target = Second with { Name = "Pinned investigation", Pinned = true };
        var state = new StashState(First.Id, [First, target]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var deletion = module.Setup<StashPanel.Snapshot>("deleteStash", _ => true);
        var panel = Render<StashPanel>();
        var control = $"#delete-stash-{target.Id}";

        await panel.Find(control).ClickAsync();
        var dialog = panel.Find("dialog");
        Assert.Contains("Pinned investigation and all its pairs (0)", dialog.TextContent, StringComparison.Ordinal);
        Assert.Equal("Cancel", dialog.QuerySelector("[autofocus]")?.TextContent.Trim());
        Assert.Contains(module.Invocations, invocation => invocation.Identifier == "showStashDeletion");

        if (escape) await dialog.KeyDownAsync("Escape");
        else await panel.Find("dialog [autofocus]").ClickAsync();
        Assert.Empty(panel.FindAll("dialog"));
        Assert.Empty(deletion.Invocations);
        Assert.Equal(control[1..], module.Invocations.Last(invocation =>
            invocation.Identifier == "focusStashControl").Arguments[0]);
    }

    [Theory]
    [InlineData("Saved")]
    [InlineData("Conflict")]
    [InlineData("Missing")]
    public async Task ConfirmationReportsTheCommittedOutcomeWithoutUndo(string status)
    {
        var module = SetUpModule();
        var owner = First with
        {
            CreationUrl = "https://example.test/#one",
            CreationUrlSource = "observed",
            Notes = Notebook.Literal("Reviewed"),
            NoteVersion = 2,
            Bookmarks = [new("https://example.test/report", "Report")]
        };
        var original = new StashState(First.Id, [owner]);
        var read = module.Setup<StashPanel.Snapshot>("read");
        read.SetResult(new(original, false));
        var deletion = module.Setup<StashPanel.Snapshot>("deleteStash", _ => true);
        var panel = Render<StashPanel>();
        await panel.Find(".stash-delete").ClickAsync();
        Assert.Contains("Stash 1 and all its pairs (1)", panel.Find("dialog").TextContent, StringComparison.Ordinal);

        var saved = status == "Saved";
        var current = saved ? new StashState(Second.Id, [Second with { FallbackNumber = 1 }]) : original;
        read.SetResult(new(current, false));
        deletion.SetResult(new(current, saved, status));
        await panel.Find("dialog .destructive-action").ClickAsync();

        var command = Assert.Single(deletion.Invocations).Arguments;
        Assert.Equal(First.Id.ToString(), command[0]);
        Assert.Equal(new StashDeletion(owner.Name, owner.Pinned, owner.Pairs, true,
            owner.CreationUrl, owner.CreationUrlSource, owner.NoteVersion, owner.Bookmarks,
            owner.EvidenceRevision), command[1]);
        Assert.Empty(panel.FindAll("dialog, .undo-toast"));
        Assert.Equal(saved ? "Created and activated Stash 1" : "", panel.Find("[role=status]").TextContent);
        Assert.Equal(status switch
        {
            "Saved" => "",
            "Missing" => "This stash is no longer available.",
            _ => "This stash changed. Review it and confirm deletion again."
        }, panel.FindAll(".toast [role=alert]").SingleOrDefault()?.TextContent ?? "");
    }

    [Theory]
    [InlineData("new field", "Cancel")]
    [InlineData("", "Abort")]
    [InlineData("new field", "Saved")]
    [InlineData("", "Saved")]
    public async Task TargetPairDraftIsKeptUntilDeletionCommits(string draft, string outcome)
    {
        var module = SetUpModule();
        var state = new StashState(First.Id, [First]);
        var read = module.Setup<StashPanel.Snapshot>("read");
        read.SetResult(new(state, false));
        var edit = module.Setup<StashPanel.Snapshot>("edit", _ => true);
        var deletion = module.Setup<StashPanel.Snapshot>("deleteStash", _ => true);
        var panel = Render<StashPanel>();
        await panel.Find(".stash-key").DoubleClickAsync(new());
        await panel.Find(".edit-field").InputAsync(draft);

        await panel.Find(".stash-delete").ClickAsync();
        await panel.InvokeAsync(panel.Instance.EditorBlurred);
        Assert.Contains("unsaved edit", panel.Find("dialog").TextContent, StringComparison.Ordinal);
        Assert.Equal(draft, panel.Find(".edit-field").GetAttribute("value"));
        Assert.Empty(edit.Invocations);
        if (outcome == "Cancel")
        {
            await panel.Find("dialog [autofocus]").ClickAsync();
            Assert.Empty(deletion.Invocations);
        }
        else
        {
            if (outcome == "Saved")
            {
                var replacement = new StashState(Second.Id, [Second]);
                read.SetResult(new(replacement, false));
                deletion.SetResult(new(replacement, true, "Saved"));
            }
            else deletion.SetException(new JSException("Aborted"));
            await panel.Find("dialog .destructive-action").ClickAsync();
        }

        Assert.Empty(edit.Invocations);
        if (outcome == "Saved") Assert.Empty(panel.FindAll(".edit-field"));
        else
        {
            Assert.Equal(draft, panel.Find(".edit-field").GetAttribute("value"));
            Assert.Equal("stash-pair-draft", module.Invocations.Last(invocation =>
                invocation.Identifier == "focusStashControl").Arguments[0]);
        }
    }

    [Fact]
    public async Task DeletingTheRenameTargetDoesNotSaveTheDraft()
    {
        var module = SetUpModule();
        var read = module.Setup<StashPanel.Snapshot>("read");
        read.SetResult(new(new(First.Id, [First, Second]), false));
        var rename = module.Setup<string>("saveRename", _ => true);
        var deletion = module.Setup<StashPanel.Snapshot>("deleteStash", _ => true);
        var panel = Render<StashPanel>();
        await panel.Find($"#rename-{Second.Id}").ClickAsync();
        await panel.Find(".rename-stash-input").InputAsync("unsaved");
        await panel.Find($"#delete-stash-{Second.Id}").ClickAsync();
        await panel.InvokeAsync(panel.Instance.RenameBlurred);
        await panel.Find("dialog [autofocus]").ClickAsync();
        Assert.Equal("unsaved", panel.Find(".rename-stash-input").GetAttribute("value"));

        await panel.Find($"#delete-stash-{Second.Id}").ClickAsync();
        var remaining = new StashState(First.Id, [First]);
        read.SetResult(new(remaining, false));
        deletion.SetResult(new(remaining, false, "Saved"));
        await panel.Find("dialog .destructive-action").ClickAsync();

        Assert.Empty(rename.Invocations);
        Assert.Empty(panel.FindAll(".rename-stash-input"));
    }

    [Theory]
    [InlineData("Saved")]
    [InlineData("InvalidKey")]
    public async Task DeletingAnotherStashResolvesTheOpenEditorFirst(string status)
    {
        var module = SetUpModule();
        var state = new StashState(First.Id, [First, Second]);
        module.Setup<StashPanel.Snapshot>("read").SetResult(new(state, false));
        var edit = module.Setup<StashPanel.Snapshot>("edit", _ => true);
        edit.SetResult(new(state, false, status));
        var panel = Render<StashPanel>();
        await panel.Find(".stash-key").DoubleClickAsync(new());
        await panel.Find(".edit-field").InputAsync("draft for the surviving stash");

        await panel.Find($"#delete-stash-{Second.Id}").ClickAsync();

        Assert.Single(edit.Invocations);
        Assert.Equal(status == "Saved", panel.FindAll("dialog").Count == 1);
        if (status != "Saved")
            Assert.Equal("draft for the surviving stash", panel.Find(".edit-field").GetAttribute("value"));
    }
}
