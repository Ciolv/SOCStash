// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Microsoft.Extensions.DependencyInjection;
using SOCStash.Browser.Common;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed class NotebookPanelTests : BunitContext
{
    private sealed class LocalClock : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => DateTimeOffset.UnixEpoch;
        public override TimeZoneInfo LocalTimeZone { get; } =
            TimeZoneInfo.CreateCustomTimeZone("Fixture", TimeSpan.FromHours(-4), "Fixture", "Fixture");
    }

    public NotebookPanelTests() => Services.AddSingleton<TimeProvider>(new LocalClock());

    [Fact]
    public async Task PreviewUsesTheHostClockAndItsLocalOffset()
    {
        var stash = new Stash(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch, [])
        {
            Notes = Notebook.Parse("{{date}} / {{datetime}}", [])
        };
        var panel = await OpenAsync(stash, (_, _) => Task.FromResult(true));
        panel.Find("button[aria-label='notePreview']").Click();
        Assert.Equal("1969-12-31 / 1969-12-31T20:00:00-04:00", panel.Find(".markdown-preview").TextContent.Trim());
    }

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
    public void LongUnmatchedMarkdownStaysInertAndLaterLinesStillRender()
    {
        var digits = new string('9', 100_000);
        var unmatched = digits + ".<img src=x> `" + new string('*', 100_000) + "<script>x</script>";
        var preview = Render<MarkdownPreview>(p => p.Add(c => c.Source,
            unmatched + "\n12. **safe** and *visible* with `code`\n- next"));
        Assert.Equal(unmatched, preview.Find("p").TextContent);
        Assert.Empty(preview.FindAll("img,script"));
        Assert.Equal("safe", preview.Find("ol strong").TextContent);
        Assert.Equal("visible", preview.Find("ol em").TextContent);
        Assert.Equal("code", preview.Find("ol code").TextContent);
        Assert.Equal("next", preview.Find("ul li").TextContent);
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
    public async Task CompletionBindsOneSectionAndRetainsIdentityAfterTextChanges()
    {
        SubStash section = new(Guid.NewGuid(), "VPN", false, false, null, null, false);
        var stash = new Stash(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch, []) { SubStashes = [section] };
        Notebook? saved = null;
        var panel = await OpenAsync(stash, (_, note) =>
        {
            saved = note;
            return Task.FromResult(true);
        });
        const string input = "{{sub";
        await panel.InvokeAsync(() => panel.Instance.Input(input, input.Length, false));
        var option = Assert.Single(panel.Instance.SuggestNotes(input, input.Length), c => c.SectionId == section.Id);
        Assert.Equal("VPN", option.Description);
        await panel.InvokeAsync(() => panel.Instance.CompleteNote(input, input.Length, null,
            option.Macro, option.SectionId));
        Assert.Equal("{{substash.name}}", saved!.Source);
        Assert.Equal("VPN", saved.Resolve(stash, "Case", DateTimeOffset.UnixEpoch));
        await panel.InvokeAsync(() => panel.Instance.Input("See {{substash.name}}", 4, false));
        Assert.Equal("See VPN", saved.Resolve(stash, "Case", DateTimeOffset.UnixEpoch));
    }

    [Fact]
    public async Task EmptyStashOffersOnlyNonRecursiveMacrosAndPreservesUndo()
    {
        var stash = new Stash(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch, []);
        var panel = await OpenAsync(stash, (_, _) => Task.FromResult(true));
        await panel.InvokeAsync(() => panel.Instance.Input("{{", 2, false));
        var choices = panel.Instance.SuggestNotes("{{", 2);
        Assert.Equal(["stash.name", "stash.url", "alert.name", "bookmarks", "date", "datetime", "substash.names"],
            choices.Select(c => c.Macro));
        Assert.All(choices, c => Assert.Null(c.Seq));
        Assert.Equal("noteSuggestions", panel.Find("#note-matches").GetAttribute("aria-label"));
        await panel.InvokeAsync(() => panel.Instance.CompleteNote("{{", 2, null, "notes"));
        Assert.Equal("{{", panel.Find("textarea").GetAttribute("value"));
        await panel.InvokeAsync(() => panel.Instance.CompleteNote("{{", 2, null, "stash.name"));
        Assert.Equal("{{stash.name}}", panel.Find("textarea").GetAttribute("value"));
        await panel.InvokeAsync(() => panel.Instance.History(false));
        Assert.Equal("{{", panel.Find("textarea").GetAttribute("value"));
    }

    [Fact]
    public async Task CapturesAndMacrosWithIdenticalKeysStayDistinct()
    {
        var now = DateTimeOffset.UnixEpoch;
        var pair = new CapturedPair("stash.name", "web", 7, 1, now, "https://example.test", "", "selection");
        var stash = new Stash(Guid.NewGuid(), 1, now, [pair]);
        var panel = await OpenAsync(stash, (_, _) => Task.FromResult(true));
        await panel.InvokeAsync(() => panel.Instance.Input("{{STASH.N", 9, false));
        var choices = panel.Instance.SuggestNotes("{{STASH.N", 9);
        Assert.Equal(["1. stash.name = web", "{{stash.name}}", "{{substash.names}}"], choices.Select(c => c.Label));
        Assert.Equal([null, "analysisName", "analysisSections"], choices.Select(c => c.Description));
        await panel.InvokeAsync(() => panel.Instance.CompleteNote("{{STASH.N", 9, null, "date"));
        Assert.Equal("{{STASH.N", panel.Find("textarea").GetAttribute("value"));
        await panel.InvokeAsync(() => panel.Instance.CompleteNote("{{STASH.N", 9, 7));
        Assert.Equal("{{stash.name#1}}", panel.Find("textarea").GetAttribute("value"));
    }

    [Theory]
    [InlineData(7, null, "Before {{stash.name#1}} after {{date}}")]
    [InlineData(null, "stash.name", "Before {{stash.name}} after {{date}}")]
    public async Task CompletionReusesClosingBracesAndPreservesFollowingText(int? seq, string? macro, string expected)
    {
        var now = DateTimeOffset.UnixEpoch;
        var pair = new CapturedPair("stash.name", "web", 7, 1, now, "https://example.test", "", "selection");
        var stash = new Stash(Guid.NewGuid(), 1, now, [pair]);
        Notebook? saved = null;
        var panel = await OpenAsync(stash, (_, note) =>
        {
            saved = note;
            return Task.FromResult(true);
        });
        const string input = "Before {{sta}} after {{date}}";
        await panel.InvokeAsync(() => panel.Instance.Input(input, 12, false));
        await panel.InvokeAsync(() => panel.Instance.CompleteNote(input, 12, seq, macro));
        Assert.Equal(expected, saved!.Source);
        Assert.Equal(seq, saved.References[0].Seq);
        Assert.Equal(expected.IndexOf("{{date}}", StringComparison.Ordinal), saved.References[1].Start);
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
