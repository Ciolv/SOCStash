// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using SOCStash.Browser.Common;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed class NotebookPanelTests : BunitContext
{
    [Fact]
    public void MarkdownEncodesUntrustedSourcesAndNeverLoadsResources()
    {
        const string unsafeValue = "<img src=https://example.test/> <script>1</script>";
        var preview = Render<MarkdownPreview>(p => p.Add(c => c.Source,
            "# Heading\n- **item**\n- *second*\n1. `code`\n```\n" + unsafeValue + "\n```"));
        Assert.Equal("Heading", preview.Find("h3").TextContent);
        Assert.Equal("item", preview.Find("ul strong").TextContent);
        Assert.Equal("second", preview.Find("ul em").TextContent);
        Assert.Equal("code", preview.Find("ol code").TextContent);
        Assert.Equal(unsafeValue, preview.Find("pre code").TextContent);
        Assert.Empty(preview.FindAll("img,script"));
    }

    [Fact]
    public async Task ExpandedNotesExposeIndependentHeaderActionsAndCollapseWithoutLosingText()
    {
        var stash = new Stash(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch, []) { Notes = Notebook.Literal("text") };
        var panel = await OpenAsync(stash, (_, _) => Task.FromResult(true));
        var toggle = panel.Find("button[aria-controls='note-body']");
        Assert.Equal("true", toggle.GetAttribute("aria-expanded"));
        Assert.NotNull(panel.Find(".note-header button[aria-label='noteCopy'] use[href$='#copy']"));
        panel.Find(".note-header button[aria-label='notePreview']").Click();
        Assert.Equal("text", panel.Find(".markdown-preview").TextContent.Trim());
        panel.Find(".note-header button[aria-label='noteEdit']").Click();
        toggle.Click();
        Assert.Equal("false", toggle.GetAttribute("aria-expanded"));
        Assert.Single(panel.FindAll("button"));
        toggle.Click();
        Assert.Equal("text", panel.Find("textarea").GetAttribute("value"));
    }

    [Fact]
    public async Task TypedSuggestionsCheckTheDraftAndBindTheChosenSequence()
    {
        var now = DateTimeOffset.UnixEpoch;
        var pair = new CapturedPair("host", "web", 7, 1, now, "https://example.test", "", "selection");
        var stash = new Stash(Guid.NewGuid(), 1, now, [pair, pair with { Seq = 11, Position = 2 }]);
        Notebook? saved = null;
        var panel = await OpenAsync(stash, (_, note) =>
        {
            saved = note;
            return Task.FromResult(true);
        });
        await panel.InvokeAsync(() => panel.Instance.Input("at {{ho", 7, false));
        Assert.Empty(panel.FindAll(".note-values"));
        Assert.Equal("note-matches", panel.Find("textarea").GetAttribute("aria-controls"));
        Assert.Empty(panel.Instance.SuggestNotes("at {{ho", 6));
        Assert.Empty(panel.Instance.SuggestNotes("at {{xx", 7));
        Assert.Equal(2, panel.Instance.SuggestNotes("at {{ho", 7).Length);
        await panel.InvokeAsync(() => panel.Instance.CompleteNote("at {{ho", 7, 11));
        Assert.Equal("at {{host#2}}", saved!.Source);
        Assert.Equal(11, Assert.Single(saved.References).Seq);
        await panel.InvokeAsync(() => panel.Instance.CompleteNote("at {{ho", 7, 7));
        Assert.Equal(11, Assert.Single(saved.References).Seq);
        await panel.InvokeAsync(() => panel.Instance.History(false));
        Assert.Equal("at {{ho", saved.Source);
    }

    [Fact]
    public async Task RapidEditsCoalesceAndStayWithTheOriginalOwner()
    {
        var gate = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
        List<(Guid Owner, long Version, string Source)> writes = [];
        var stash = new Stash(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch, []);
        var panel = await OpenAsync(stash, (expected, note) =>
        {
            writes.Add((expected.Id, expected.NoteVersion, note.Source));
            return gate.Task;
        });
        await panel.InvokeAsync(() =>
        {
            panel.Instance.Input("a", 1, false);
            panel.Instance.Input("ab", 2, false);
            panel.Instance.Input("abc", 3, false);
        });
        Assert.Single(writes);
        gate.SetResult(true);
        panel.WaitForAssertion(() => Assert.Equal(2, writes.Count));
        Assert.Equal((stash.Id, 0L, "a"), writes[0]);
        Assert.Equal((stash.Id, 1L, "abc"), writes[1]);
    }

    [Fact]
    public async Task TransientFailureKeepsTheDraftForExplicitRetry()
    {
        var stash = new Stash(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch, []);
        int count = 0;
        var panel = await OpenAsync(stash, (_, _) => Task.FromResult(++count == 2));
        await panel.InvokeAsync(() => panel.Instance.Input("text", 4, false));
        Assert.Contains("noteFailure", panel.Markup, StringComparison.Ordinal);
        panel.FindAll("button").Single(button => button.TextContent == "noteRetry").Click();
        Assert.Equal(2, count);
        Assert.Equal("noteSaved", panel.Find("small").TextContent.Trim());
    }

    private async Task<IRenderedComponent<NotebookPanel>> OpenAsync(Stash stash, Func<Stash, Notebook, Task<bool>> save)
    {
        var module = JSInterop.SetupModule("./sidebar");
        module.SetupVoid("attachNotebook", _ => true).SetVoidResult();
        module.SetupVoid("positionNotebook", _ => true).SetVoidResult();
        var reference = await JSInterop.SidebarReferenceAsync();
        var panel = Render<NotebookPanel>(p => p.Add(c => c.Active, stash).Add(c => c.ActiveName, "Fixture")
            .Add(c => c.Label, key => key).Add(c => c.Module, reference).Add(c => c.SaveNotes, save));
        return panel;
    }
}
