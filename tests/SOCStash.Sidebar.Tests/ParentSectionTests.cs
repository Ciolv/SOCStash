// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using SOCStash.Browser.Common;
using SOCStash.Core.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed class ParentSectionTests : BunitContext
{
    private static readonly DateTimeOffset Time = new(2026, 12, 24, 9, 14, 0, TimeSpan.Zero);
    private static readonly SubStash Section = new(Guid.NewGuid(), "Web");
    private static readonly CapturedPair Parent = new("source.ip", "192.0.2.1", 1, 1, Time,
        "https://example.org/case", "Case 2", "selection");
    private static readonly CapturedPair Member = Parent with
    {
        Seq = 2,
        Position = 2,
        Value = "192.0.2.2",
        Trace = new([Section.Id], [], [])
    };
    private static readonly Stash Owner = new(Guid.NewGuid(), 1, Time, [Parent, Member]) { SubStashes = [Section] };

    [Fact]
    public void ParentOffersItsOwnActionsButNeverReordering()
    {
        List<EvidenceList.Selection> actions = [];
        var list = Show(Owner, actions);

        Assert.Single(list.FindAll(".parent-section li"));
        Assert.Empty(list.FindAll(".parent-section .section-grip"));
        list.Find(".parent-section .section-toggle").Click();
        const string menu = ".parent-section .section-menu button";
        Assert.Equal(2, list.FindAll(menu).Count);
        list.Find(menu).Click();
        list.FindAll(menu)[1].Click();

        Assert.Equal(["collapse-parent", "copy", "delete-parent"], actions.Select(a => a.Action));
        Assert.All(actions, a => Assert.Null(a.Section));
    }

    [Fact]
    public void ParentCanBeExpandedWhenEveryOtherSectionIsOpen()
    {
        List<EvidenceList.Selection> actions = [];
        var list = Show(Owner with { ParentCollapsed = true, ParentUnread = true }, actions);
        var toggle = list.Find(".parent-section .section-toggle");

        Assert.Empty(list.FindAll(".parent-section li"));
        Assert.Equal("false", toggle.GetAttribute("aria-expanded"));
        Assert.Equal("subUnread", list.Find(".parent-section .section-new").TextContent.Trim());
        toggle.Click();
        list.Find(".fields-heading .section-menu button").Click();
        Assert.Equal(["expand-parent", "expand"], actions.Select(a => a.Action));
    }

    [Fact]
    public void FlatListIgnoresParentCollapseAndEmptyParentHasOnlyADropTarget()
    {
        var flat = Show(Owner with { SubStashes = [], Pairs = [Parent], ParentCollapsed = true }, []);
        Assert.Empty(flat.FindAll(".section-heading"));
        Assert.Single(flat.FindAll("li"));
        var grouped = Show(Owner with { Pairs = [Member] }, []);
        Assert.Empty(grouped.FindAll(".parent-section"));
        Assert.Single(grouped.FindAll(".temporary-target"));
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public void DeleteWarningsOnlyConsiderUnassignedReferences(bool affected)
    {
        var notes = Notebook.Literal("").Insert(affected ? Parent : Member, 0, 0);
        var dialog = Render<EvidenceDialog>(p => p.Add(c => c.Owner, Owner with { Notes = notes })
            .Add(c => c.Request, new SectionEdit("delete-parent", 0)).Add(c => c.Label, key => key)
            .Add(c => c.ParentLabel, "Case level"));

        Assert.Equal("subDeleteFields", dialog.Find(".destructive-action").TextContent.Trim());
        Assert.Equal(affected, dialog.FindAll("[role=alert]").Count > 0);
        Assert.Equal("stashCancel", dialog.Find("button[autofocus]").TextContent.Trim());
    }

    private IRenderedComponent<EvidenceList> Show(Stash owner, List<EvidenceList.Selection> actions) =>
        Render<EvidenceList>(p => p.Add(c => c.Owner, owner).Add(c => c.Label, key => key)
            .Add(c => c.ParentLabel, "Case level").Add(c => c.Select, actions.Add)
            .Add(c => c.Content, row => builder => builder.AddContent(0, row.Pair.Value)));
}
