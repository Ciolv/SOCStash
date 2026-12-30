// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;
using SOCStash.Core.Workspace;

namespace SOCStash.Core.Tests.Stashes;

public sealed class GroupDefaultTests
{
    private const string Pattern = "example.test";
    private const string Url = "https://example.test/a";
    private static readonly OutcomeTemplate Template = new("Brief", "# {{stash.name}} {{date}} {{notes}}", [Pattern]);
    private static readonly GroupDefault Default = new(Pattern, null, " brief ", 7, [Template]);
    private readonly StashTransaction _transaction = new(TimeProvider.System);

    [Theory]
    [InlineData("Plain text", true)]
    [InlineData("{{notes}} {{stash.url}} {{datetime}} {{alert.name}}", true)]
    [InlineData(@"\{{address}}", true)]
    [InlineData("{{address}}", false)]
    [InlineData("{{address#1}}", false)]
    [InlineData("{{\"notes\"}}", false)]
    [InlineData("{{unfinished", false)]
    public void DefaultsRequireNoEvidenceAndRespectScope(string body, bool eligible)
    {
        var item = Template with { Body = body };
        Assert.Equal(eligible, item.CanDefault(Pattern));
        Assert.False(item.CanDefault("other.test"));
        Assert.Equal(eligible, (item with { Groups = [] }).CanDefault("other.test"));
    }

    [Fact]
    public void CreationInitializesLiveMetadataOnce()
    {
        var create = new StashRequest("stash-create", CreationUrl: Url, GroupDefault: Default);
        var created = _transaction.Apply(null, create);
        var stash = Assert.Single(created.State!.Stashes);
        Assert.Equal("# Case 1970-01-01 ", stash.Notes!.Resolve(stash, "Case", DateTimeOffset.UnixEpoch));
        var cleared = _transaction.Apply(created.State,
            new("stash-note", stash.Id, Notes: Notebook.Literal(""), NoteVersion: stash.NoteVersion));
        var reused = _transaction.Apply(cleared.State, create);
        Assert.Equal("Reused", reused.Status);
        Assert.Equal("", Assert.Single(reused.State!.Stashes).Notes!.Source);
        Assert.Null(reused.Insertion);
    }

    [Fact]
    public void EmptyNotebookInitializesOnlyWhenEnteringGroup()
    {
        var state = _transaction.Apply(null, new("stash-read")).State!;
        var edit = new StashRequest("stash-url-edit", state.ActiveId, UrlEdit: new(null, null, Url),
            GroupDefault: Default);
        var saved = _transaction.Apply(state, edit);
        Assert.Null(saved.Insertion);
        Assert.Equal("# {{stash.name}} {{date}} ", Assert.Single(saved.State!.Stashes).Notes!.Source);
        var same = _transaction.Apply(saved.State, edit with
        {
            UrlEdit = new(Url, "user", Url + "b"),
            GroupDefault = Default with { PreviousPattern = Pattern }
        });
        Assert.Null(same.Insertion);
        Assert.Equal(1, Assert.Single(same.State!.Stashes).NoteVersion);
    }

    [Theory]
    [InlineData(false, "# {{stash.name}} {{date}} {{date}}")]
    [InlineData(true, "{{date}}\n\n# {{stash.name}} {{date}} {{date}}")]
    public void OfferProtectsInactiveNotebookAndRechecksDecision(bool append, string expected)
    {
        var state = _transaction.Apply(null, new("stash-read")).State!;
        var id = state.ActiveId;
        var note = Notebook.Parse("{{date}}", []);
        var written = _transaction.Apply(state, new("stash-note", id, Notes: note, NoteVersion: 0));
        var another = _transaction.Apply(written.State, new("stash-create"));
        var result = _transaction.Apply(another.State,
            new("stash-url-edit", id, UrlEdit: new(null, null, Url), GroupDefault: Default));
        var before = result.State!.Stashes.Single(s => s.Id == id);
        Assert.Equal(Url, before.CreationUrl);
        Assert.Equal(note.Source, before.Notes!.Source);
        Assert.NotNull(result.Insertion);
        var confirm = new StashRequest("stash-note", id, GroupDefault: Default,
            Insertion: result.Insertion, Append: append);
        var applied = _transaction.Apply(result.State, confirm);
        Assert.Equal("Saved", applied.Status);
        Assert.Equal(another.State!.ActiveId, applied.State!.ActiveId);
        var after = applied.State.Stashes.Single(s => s.Id == id);
        Assert.Equal(expected, after.Notes!.Source);
        Assert.Equal(append ? 4 : 3, after.Notes.References.Length);
        Assert.Equal("Conflict", _transaction.Apply(applied.State, confirm).Status);
        Assert.Equal("Conflict", _transaction.Apply(result.State, confirm with { GroupDefault = null }).Status);
        Assert.Equal("Conflict", _transaction.Apply(result.State, confirm with
        {
            GroupDefault = Default with { Revision = 8 }
        }).Status);
    }
}
