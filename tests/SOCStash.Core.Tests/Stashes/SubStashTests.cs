// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;
using SOCStash.Core.Workspace;

namespace SOCStash.Core.Tests.Stashes;

public sealed class SubStashTests
{
    private const string Url = "https://example.test/app/security/cases/11111111-2222-4333-a444-555555555555";
    private readonly StashTransaction _transaction = new(TimeProvider.System);
    private StashState _state;
    private Stash Active => _state.Stashes[0];

    public SubStashTests()
    {
        _state = _transaction.Apply(null, new("stash-create", CreationUrl: Url)).State!;
        Policy(true, true);
    }

    private void Policy(bool automatic, bool manual) =>
        _state = _transaction.Apply(_state, new("stash-insights", Insight: new("policy", "g",
            Policy: new("g", true, [], [], ["user"], automatic, manual)))).State!;

    private void Observe(params AlertSource[] alerts) =>
        ObserveFields([.. alerts.Select(a => new DetectedCaptureDraft("user", "sam", Url, "", null, Source: a))]);

    private void ObserveValue(string value) => ObserveFields([new("user", value, Url, "", null)]);

    private void ObserveFields(DetectedCaptureDraft[] fields)
    {
        var request = new StashRequest("stash-insights", CreationUrl: Url, Insight: new("plan", "g"));
        var plan = _transaction.Apply(_state, request).Plan!;
        _state = _transaction.Apply(_state, request with
        {
            Insight = new("observe", "g", Token: plan.Token, Fields: fields)
        }).State!;
    }

    private void Change(string action, Guid? from = null, Guid? to = null, int seq = 0, string? name = null,
        int other = 0, Stash? previous = null)
    {
        var command = new SectionEdit(action, Active.EvidenceRevision, from, to, seq, name, other, previous);
        var reply = _transaction.Apply(_state, new("stash-section", Active.Id, Section: command));
        Assert.Equal("Saved", reply.Status);
        _state = reply.State!;
    }

    private void Manual(AlertSource source, string url = Url) =>
        _state = _transaction.Apply(_state, new("stash-append", Draft: new("user", "sam", url, "", Source: source),
            Insight: new("capture", "g"))).State!;

    private static readonly AlertSource First = new("a", "alerts", "Login", "web");
    private static readonly AlertSource Second = new("b", "alerts", "Login", "db");

    [Fact]
    public void ParentDisclosureIsIndependentAndParticipatesInCollectiveActions()
    {
        Change("create", name: "Baseline");
        Manual(First, "https://example.test/discover");
        var id = Active.Sections()[0].Id;
        var revision = Active.EvidenceRevision;
        Change("collapse-parent");
        Assert.True(Active.ParentCollapsed);
        Assert.Equal(revision + 1, Active.EvidenceRevision);
        Assert.False(Active.Sections()[0].Collapsed);
        Change("collapse", id);
        Change("expand-parent");
        Assert.False(Active.ParentCollapsed);
        Assert.True(Active.Sections()[0].Collapsed);
        Change("collapse");
        Assert.True(Active.ParentCollapsed);
        Change("expand");
        Assert.False(Active.ParentCollapsed);
        Assert.False(Active.Sections()[0].Collapsed);
        Change("collapse-parent");
        Change("delete", id);
        Assert.False(Active.ParentCollapsed);
        Assert.Single(Active.Fields(null));
    }

    [Fact]
    public void AutomaticArrivalMarksCollapsedParentAndMoveRevealsIt()
    {
        Observe(First);
        _state = _transaction.Apply(_state, new("stash-append", Draft: new("host", "db", Url, ""))).State!;
        Change("collapse-parent");
        Change("create", name: "Baseline");
        Assert.False(Active.ParentUnread);
        ObserveValue("alex");
        Assert.True(Active.ParentCollapsed);
        Assert.True(Active.ParentUnread);
        var section = Active.Sections()[0];
        Change("move", section.Id, seq: 1);
        Assert.False(Active.ParentCollapsed);
        Assert.False(Active.ParentUnread);
        Assert.Single(Active.Sections());
    }

    [Theory]
    [InlineData("move")]
    [InlineData("remove")]
    public void OnlyTheLastRemovedAssociationRevealsTheParent(string action)
    {
        Observe(First, Second);
        var sections = Active.Sections();
        Change("create", name: "Baseline");
        ObserveValue("alex");
        Change("collapse-parent");
        ObserveValue("kim");

        Change(action, sections[0].Id, seq: 1);
        Assert.Equal(sections[1].Id, Assert.Single(Active.Groups(1)).Id);
        Assert.True(Active.ParentCollapsed);
        Assert.True(Active.ParentUnread);

        Change(action, sections[1].Id, seq: 1);
        Assert.Empty(Active.Groups(1));
        Assert.False(Active.ParentCollapsed);
        Assert.False(Active.ParentUnread);
    }

    [Fact]
    public void ParentDeletionProtectsSharedPairsAndUndoRestoresSourcesAndDisclosure()
    {
        ObserveValue("alex");
        Observe(First, Second);
        Change("collapse-parent");
        var before = Active;
        var stale = new SectionEdit("delete-parent", before.EvidenceRevision - 1);
        Assert.Equal("Conflict", _transaction.Apply(_state, new("stash-section", Active.Id, Section: stale)).Status);
        Change("delete-parent");
        Assert.Empty(Active.Fields(null));
        Assert.False(Active.ParentCollapsed);
        Assert.Equal(2, Active.CaptureCount);
        var shared = Assert.Single(Active.Pairs);
        Assert.Equal((2, 1), (shared.Seq, shared.Position));
        Assert.Equal(2, Active.Groups(shared.Seq).Length);
        ObserveValue("alex");
        Assert.Single(Active.Pairs);
        Change("undo", previous: before);
        Assert.Equal(before.Pairs, Active.Pairs);
        Assert.True(Active.ParentCollapsed);
        Assert.Equal(before.Signals, Active.Signals);
    }

    [Fact]
    public void ParentDeletionRequiresAVisibleSectionAndCurrentReferenceWarning()
    {
        ObserveValue("alex");
        StashReply Delete(long? version = null) => _transaction.Apply(_state, new("stash-section", Active.Id,
            NoteVersion: version, Section: new("delete-parent", Active.EvidenceRevision)));
        Assert.Equal("Conflict", Delete().Status);
        Change("create", name: "Baseline");
        var notes = Notebook.Parse("{{user#1}}", Active.Pairs);
        _state = _state with { Stashes = [Active with { Notes = notes, NoteVersion = 2 }] };
        Assert.Equal("Conflict", Delete(1).Status);
        _state = Delete(2).State!;
        Assert.Empty(Active.Pairs);
        Assert.Single(Active.Sections());
        Assert.Null(Active.Notes!.Resolve(Active.Pairs));
        Assert.Equal("Conflict", Delete(2).Status);
    }

    [Fact]
    public void SharingPreservesOriginsAndCountsOnce()
    {
        Observe(First, Second);
        var stash = Active;
        Observe(First, Second);
        Assert.Same(stash, Active);
        Assert.Equal(["Login · web", "Login · db"], Active.Sections().Select(s => s.Name));
        Assert.Equal(["Login"], Active.Signals!.Alerts);
        Assert.Equal(1, Assert.Single(_state.Insights!.Counts).Total);
        Assert.Single(Active.Pairs);
        Assert.Equal(2, Active.Origins(1).Length);
        Assert.Equal("Login · web\nuser: sam\n\nLogin · db\nuser: sam",
            PairClipboardText.FormatGrouped(Active, "Case"));
    }

    [Fact]
    public void ManualMoveBlocksOneAssociationUntilExplicitRecapture()
    {
        Observe(First, Second);
        var a = Active.Sections()[0];
        Change("create", a.Id, seq: 1, name: "Baseline");
        Observe(First, new AlertSource("c"));
        Assert.Empty(Active.Fields(a.Id));
        Assert.Equal(3, Active.Groups(1).Length);
        Manual(First);
        Assert.Single(Active.Fields(a.Id));
        Assert.Equal(4, Active.Groups(1).Length);
        Assert.Single(_state.Insights!.Counts);
    }

    [Fact]
    public void SplitKeepsIndependentCopiesUntilRelink()
    {
        Observe(First, Second);
        var b = Active.Sections()[1];
        Change("unlink", b.Id, seq: 1);
        Observe(First, Second);
        Assert.Equal(2, Assert.Single(Active.Fields(b.Id)).Seq);
        Assert.Single(Active.Groups(1));
        Assert.Equal(2, Active.Pairs.Count);
        Change("relink", seq: 2, other: 1);
        Assert.Equal(1, Assert.Single(Active.Pairs).Seq);
        Assert.Equal(2, Active.Groups(1).Length);
        Assert.Equal(2, Active.CaptureCount);
    }

    [Fact]
    public void CorrectedSplitSurvivesLaterScans()
    {
        Observe(First, Second);
        var b = Active.Sections()[1];
        Change("unlink", b.Id, seq: 1);
        _state = _transaction.Apply(_state, new("stash-edit", Active.Id,
            Edit: new(2, "user", "sam", "user", "alex"))).State!;
        Observe(First, Second);
        Assert.Equal("alex", Assert.Single(Active.Fields(b.Id)).Value);
        Assert.Equal("sam", Assert.Single(Active.Fields(Active.Sections()[0].Id)).Value);
    }

    [Fact]
    public void SectionDeletionPreservesSharedAndSuppressesDeletedAlert()
    {
        Observe(First, Second);
        var before = Active;
        Change("delete-fields", Active.Sections()[0].Id);
        Observe(First);
        Assert.Single(Active.Sections());
        Assert.Single(Active.Pairs);
        Change("undo", previous: before);
        Assert.Equal(2, Active.Sections().Length);
        Change("delete", Active.Sections()[0].Id);
        Change("delete", Active.Sections()[0].Id);
        Assert.Single(Active.Fields(null));
        Assert.Empty(Active.Sections());
    }

    [Theory]
    [InlineData("clear", 2)]
    [InlineData("clear-all", 0)]
    public void ClearKeepsCounterAndUndoRestoresEvidence(string action, int count)
    {
        Observe(First);
        Change("create", name: "Manual");
        var before = Active;
        Change(action);
        Observe(First);
        Assert.Empty(Active.Pairs);
        Assert.Equal(count, Active.SubStashes.Length);
        Assert.Equal(1, Active.CaptureCount);
        Change("undo", previous: before);
        Assert.Equal(before.SubStashes, Active.SubStashes);
        Assert.Single(Active.Pairs);
    }

    [Fact]
    public void GroupingControlsAndSourcesAreIndependent()
    {
        Policy(false, true);
        Observe(First);
        Assert.Empty(Active.Sections());
        Assert.Equal(["Login"], Active.Signals!.Alerts);
        Manual(Second, "https://example.test/app/discover");
        Assert.Empty(Active.Sections());
        Manual(Second);
        Assert.Equal("Login · db", Assert.Single(Active.Sections()).Name);
        Policy(true, false);
        Manual(First);
        Assert.Single(Active.Sections());
        Observe(First);
        Assert.Equal(2, Active.Sections().Length);
    }

    [Fact]
    public void StaleConfirmationCannotRemoveNewerEvidence()
    {
        Change("create", name: "First");
        var old = Active.EvidenceRevision;
        Observe(First);
        var command = new SectionEdit("clear-all", old);
        Assert.Equal("Conflict", _transaction.Apply(_state, new("stash-section", Active.Id, Section: command)).Status);
    }

    [Fact]
    public void DetailRequiresASingleMatchingFlyoutToBorrowAnId()
    {
        var id = new string('a', 64);
        var query = $"flyoutV2=!((documentId:{id},indexName:alerts,kind:document))";
        var view = Url + "/?tabId=attachments&" + query;
        var source = new AlertSource("", Rule: "Rule", Detail: true);
        Manual(source with { Detail = false }, view);
        Manual(source with { Id = "b" }, view);
        Manual(source, view + "&" + query);
        Assert.Empty(Active.Sections());
        Manual(source, view);
        var section = Assert.Single(Active.Sections());
        Assert.Equal(id, section.Alert!.Id);
        Assert.True(section.CanOpen());
        Assert.Equal("Rule", section.Name);
        Assert.Equal(1, Active.CaptureCount);
    }

    [Fact]
    public void DetailVerifiesTheVisibleIdentityEvenWhenTheFlyoutIsQuotedOrAbsent()
    {
        var id = new string('1', 64);
        var source = new AlertSource(id, "alerts", "Login", Detail: true);
        var view = Url + $"/?tabId=attachments&flyoutV2=!((documentId:'{id}',indexName:alerts,kind:document))";
        Manual(source with { Id = "other" }, view);
        Manual(source with { Index = "other" }, view);
        Assert.Empty(Active.Sections());
        Manual(source, Url + "/?tabId=attachments");
        var section = Assert.Single(Active.Sections());
        Assert.False(section.CanOpen());
        Manual(source, view);
        var enriched = Assert.Single(Active.Sections());
        Assert.Equal(section.Id, enriched.Id);
        Assert.True(enriched.CanOpen());
        Assert.Equal(id, enriched.Alert!.Id);
    }

    [Fact]
    public void MetadataNeverCountsAsEvidenceUnlessTheAnalystCapturesTheField()
    {
        var id = new string('1', 64);
        var source = new AlertSource(id, "alerts", "Login", Detail: true);
        var view = Url + $"/?tabId=attachments&flyoutV2=!((documentId:'{id}',indexName:alerts,kind:document))";
        Manual(source, view);
        Assert.Equal(id, Assert.Single(Active.Sections()).Alert!.Id);
        Assert.Equal("user", Assert.Single(_state.Insights!.Counts).Key);
        _state = _transaction.Apply(_state, new("stash-append-detected",
            DetectedDraft: new("_id", id, view, "", null, Source: source), Insight: new("capture", "g"))).State!;
        Assert.Equal(["user", "_id"], Active.Pairs.Select(item => item.Key));
        var stat = Assert.Single(_state.Insights!.Counts, entry => entry.Key == "_id");
        Assert.False(stat.Automatic);
        Assert.Equal(1, stat.Total);
    }

    [Fact]
    public void RenameAndVisibilityAreIndependentOfMetadataAndSharing()
    {
        Observe(First);
        var section = Active.Sections()[0];
        Change("rename", section.Id, name: "Team");
        Change("collapse", section.Id);
        var enriched = First with { Timestamp = "2026-01-02T03:04:05Z" };
        Observe(enriched);
        Assert.Equal("Team", Active.Sections()[0].Name);
        Assert.Equal("Login", NoteMacros.Resolve("alert.name", Active, "", DateTimeOffset.UnixEpoch));
        Assert.True(Active.Sections()[0].Collapsed);
        Assert.False(Active.Sections()[0].Unread);
        Change("rename", section.Id);
        Assert.StartsWith("Login · web · ", Active.Sections()[0].Name, StringComparison.Ordinal);
        Change("create", name: "Section");
        var manual = Active.SubStashes[^1];
        Change("up", manual.Id);
        Assert.Equal(manual, Active.Sections()[0]);
        Change("link", section.Id, manual.Id, 1);
        Assert.Equal(2, Active.Groups(1).Length);
        Change("remove", section.Id, seq: 1);
        Assert.Equal(manual, Assert.Single(Active.Sections()));
        Observe(First);
        Assert.Single(Active.Sections());
        Manual(First);
        Assert.Equal(section.Id, Active.Sections()[1].Id);
    }

    [Fact]
    public void DistinctIndexesDoNotShareSectionIdentity()
    {
        Observe(First, First with { Index = "new" });
        Assert.Equal(2, Active.Groups(1).Length);
        Assert.Equal(2, Active.Origins(1).Length);
        Assert.NotEqual(Active.Label(Active.Sections()[0]), Active.Label(Active.Sections()[1]));
    }

    [Fact]
    public void SectionReferencesRequireVersionedConfirmationAndSurviveUndo()
    {
        Change("create", name: "Investigate");
        var id = Active.SubStashes[0].Id;
        var notes = new Notebook("{{substash.name}}", [new(0, 17, null, id)]);
        _state = _transaction.Apply(_state, new("stash-note", Active.Id, Notes: notes, NoteVersion: 0)).State!;
        Assert.True(Active.Notes!.Uses(id));
        var before = Active;
        var delete = new StashRequest("stash-section", Active.Id, Section: new("delete", Active.EvidenceRevision, id));
        Assert.Equal("Conflict", _transaction.Apply(_state, delete).Status);
        _state = _transaction.Apply(_state, delete with { NoteVersion = Active.NoteVersion }).State!;
        Assert.Empty(Active.SubStashes);
        Change("undo", previous: before);
        Assert.True(Active.Notes!.Uses(Assert.Single(Active.SubStashes).Id));
    }

    [Fact]
    public void SerializedUndoOfPairRemovalPreservesIntentionalDuplicatesAndSources()
    {
        Observe(First, Second);
        Change("unlink", Active.Sections()[1].Id, seq: 1);
        var json = System.Text.Json.JsonSerializer.Serialize(Active.Pairs[1]);
        var snapshot = System.Text.Json.JsonSerializer.Deserialize<CapturedPair>(json);
        var deleted = _transaction.Apply(_state, new("stash-delete", Active.Id, Pair: snapshot));
        Assert.Equal("Saved", deleted.Status);
        _state = _transaction.Apply(deleted.State, new("stash-restore", Active.Id, Pair: deleted.RemovedPair)).State!;
        Assert.Equal(2, Active.Pairs.Count);
        Assert.Equal(2, Assert.Single(Active.Fields(Active.Sections()[1].Id)).Seq);
        Assert.Equal("db", Assert.Single(Active.Origins(2)).Alert!.Host);
    }

    [Fact]
    public void RestoringDeletedAlertDoesNotReclaimPreviouslyMovedFields()
    {
        Observe(First);
        Manual(Second);
        var section = Active.Sections()[0];
        _state = _transaction.Apply(_state, new("stash-append",
            Draft: new("host", "web", Url, "", Source: First))).State!;
        Change("remove", section.Id, seq: 1);
        Change("delete", section.Id);
        Change("restore-section", section.Id);
        Assert.Equal("host", Assert.Single(Active.Fields(section.Id)).Key);
        Observe(First);
        Assert.Equal("host", Assert.Single(Active.Fields(section.Id)).Key);
    }

    private CapturedPair DeleteOnlyPair()
    {
        var deleted = _transaction.Apply(_state, new("stash-delete", Active.Id, Pair: Assert.Single(Active.Pairs)));
        _state = deleted.State!;
        return deleted.RemovedPair!;
    }

    [Fact]
    public void UndoAfterRecaptureKeepsOriginalSequenceAndAllNewAlertLinksAndSources()
    {
        Observe(First);
        var original = DeleteOnlyPair();
        Manual(Second);
        _state = _transaction.Apply(_state, new("stash-restore", Active.Id, Pair: original)).State!;
        Assert.Equal(1, Assert.Single(Active.Pairs).Seq);
        Assert.Equal(["a", "b"], Active.Groups(1).Select(section => section.Alert!.Id));
        Assert.Equal(["a", "b"], Active.Origins(1).Select(origin => origin.Alert!.Id));
        Assert.All(Active.Origins(1), origin => Assert.Equal(1, origin.Seq));
        Observe(new AlertSource("c", Rule: "Third"));
        Assert.Equal(3, Active.Groups(1).Length);
        Assert.Equal(2, Active.CaptureCount);
    }

    [Fact]
    public void UndoReenablesNewAutomaticAssociationsButKeepsPriorMoves()
    {
        Observe(First, Second);
        Change("remove", Active.Sections()[0].Id, seq: 1);
        var original = DeleteOnlyPair();
        _state = _transaction.Apply(_state, new("stash-restore", Active.Id, Pair: original)).State!;
        Observe(First, Second, new AlertSource("c"));
        Assert.Equal(["b", "c"], Active.Groups(1).Select(section => section.Alert!.Id));
        Assert.Equal(1, Assert.Single(_state.Insights!.Counts).Total);
    }

    [Fact]
    public void StaleOrganizationUndoCannotDiscardUnlinkedOrRelinkedCopies()
    {
        Observe(First, Second);
        var before = Active;
        Change("create", name: "One");
        var undo = new StashRequest("stash-section", Active.Id,
            Section: new("undo", Active.EvidenceRevision, Previous: before));
        Change("unlink", Active.Sections()[1].Id, seq: 1);
        Assert.Equal("Conflict", _transaction.Apply(_state, undo).Status);
        Change("relink", seq: 2, other: 1);
        Assert.Equal("Conflict", _transaction.Apply(_state, undo).Status);
    }

    [Fact]
    public void StandaloneAlertsWithSameHostAndDifferentPortsNeverShareIdentity()
    {
        const string firstUrl = "https://example.test/app/security/alerts";
        const string secondUrl = "https://example.test:8443/app/security/alerts";
        _state = _transaction.Apply(null, new("stash-create", CreationUrl: firstUrl)).State!;
        Manual(First, firstUrl);
        _state = _transaction.Apply(_state, new("stash-url-edit", Active.Id,
            UrlEdit: new(firstUrl, "observed", secondUrl))).State!;
        Manual(First, secondUrl);
        Assert.Equal(2, Active.Groups(1).Length);
        Assert.Equal([firstUrl, secondUrl], Active.Origins(1).Select(origin => origin.SourceUrl));
        Change("unlink", Active.Sections()[1].Id, seq: 1);
        Assert.Equal(secondUrl, Assert.Single(Active.Origins(2)).SourceUrl);
    }

    [Fact]
    public void AmbiguousIndexCannotEnrichAnArbitraryOrigin()
    {
        Observe(new("shared", "one"), new("shared", "two"));
        Observe(new AlertSource("shared", Rule: "Ambiguous"));
        Assert.Equal(2, Active.Origins(1).Length);
        Assert.All(Active.Origins(1), origin => Assert.Null(origin.Alert!.Rule));
        Assert.Empty(Active.Signals?.Alerts ?? []);
    }
}
