// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using SOCStash.Browser.Common;
using SOCStash.Core.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed class EvidenceDialogTests : BunitContext
{
    private static readonly DateTimeOffset Time = new(2026, 12, 24, 9, 14, 0, TimeSpan.Zero);
    private static readonly CapturedPair Pair = new("event.dataset", "sample_web_logs", 4, 3,
        Time, "https://example.org/case", "Case 2", "selection");

    [Fact]
    public void DetailsDistinguishMembershipsFromOriginalSources()
    {
        var sections = new[] { new SubStash(Guid.NewGuid(), "Web"), new SubStash(Guid.NewGuid(), "Database") };
        var first = new FieldOrigin(4, Pair.SourceUrl, Pair.PageTitle, "automatic", Time,
            new("abc", Rule: "Same rule"));
        var second = first with { Alert = new("123", Rule: "Same rule"), SourceUrl = Pair.SourceUrl + "?id=123" };
        var trace = new FieldTrace([sections[0].Id, sections[1].Id], [], [first, second]);
        var owner = new Stash(Guid.NewGuid(), 1, Time, [Pair with { Trace = trace }]) { SubStashes = sections };
        var dialog = Show(owner, new("details", 0, Seq: Pair.Seq));

        Assert.Contains("3. event.dataset", dialog.Find(".field-summary").TextContent, StringComparison.Ordinal);
        Assert.Equal(Pair.Value, dialog.Find(".field-summary code").TextContent);
        Assert.Equal("subShared", dialog.Find(".shared-label").TextContent.Trim());
        Assert.Equal(["Web", "Database"], dialog.FindAll(".field-sections li").Select(item => item.TextContent.Trim()));
        var sources = dialog.FindAll(".field-source");
        Assert.Equal(2, sources.Count);
        foreach (var (source, origin) in sources.Zip(trace.Sources))
        {
            Assert.Equal(origin.PageTitle, source.QuerySelector("h4")!.TextContent.Trim());
            Assert.Equal("subAutomatic", source.QuerySelector(".field-method")!.TextContent.Trim());
            Assert.Equal(origin.Alert!.Id, source.QuerySelector("dd code")!.TextContent);
            Assert.Equal(origin.SourceUrl, source.QuerySelector("details bdi")!.TextContent);
            Assert.False(source.QuerySelector("details")!.HasAttribute("open"));
            Assert.NotNull(source.QuerySelector("time[datetime]"));
        }
        Assert.Empty(dialog.FindAll("a"));
        Assert.Equal("subClose", dialog.Find(".site-actions button.primary").TextContent.Trim());
    }

    [Fact]
    public void UngroupedSelectionHasNoAlertOrSharingBadges()
    {
        var owner = new Stash(Guid.NewGuid(), 1, Time, [Pair with { PageTitle = "" }]);
        var dialog = Show(owner, new("details", 0, Seq: Pair.Seq));
        Assert.Empty(dialog.FindAll(".field-source h4"));
        Assert.Empty(dialog.FindAll(".shared-label, dd code"));
        Assert.Equal("Ungrouped", dialog.Find(".field-sections li").TextContent.Trim());
        Assert.Equal("subSelection", dialog.Find(".field-method").TextContent.Trim());
    }

    [Theory]
    [InlineData("create", "subCreate")]
    [InlineData("rename", "pairSave")]
    [InlineData("move", "subCreateMove")]
    public void NameEditorUsesDistinctSubmitAndCancelActions(string action, string label)
    {
        JSInterop.SetupVoid("Blazor._internal.domWrapper.focus", _ => true).SetVoidResult();
        var owner = new Stash(Guid.NewGuid(), 1, Time, [Pair]);
        var dialog = Show(owner, new(action, 0, Seq: action == "move" ? Pair.Seq : 0));
        if (action == "move") dialog.FindAll("button").Single(b => b.TextContent.Contains("subNewMove")).Click();

        Assert.Equal(label, dialog.Find(".site-actions button.primary[type=submit]").TextContent.Trim());
        Assert.Equal("stashCancel", dialog.Find(".site-actions button[type=button]").TextContent.Trim());
        dialog.Find("input").Input("  ");
        Assert.True(dialog.Find("button.primary").HasAttribute("disabled"));
        dialog.Find("input").Input("New name");
        Assert.False(dialog.Find("button.primary").HasAttribute("disabled"));
    }

    private IRenderedComponent<EvidenceDialog> Show(Stash owner, SectionEdit edit) =>
        Render<EvidenceDialog>(p => p.Add(c => c.Owner, owner).Add(c => c.Request, edit)
            .Add(c => c.Label, key => key).Add(c => c.ParentLabel, "Ungrouped"));
}
