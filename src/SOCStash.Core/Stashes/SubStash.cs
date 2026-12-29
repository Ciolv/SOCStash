// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using System.Globalization;

namespace SOCStash.Core.Stashes;

public sealed record AlertSource(string Id, string? Index = null, string? Rule = null, string? Host = null,
    string? User = null, string? Timestamp = null, bool Detail = false)
{
    internal string ShortId => Id[..Math.Min(Id.Length, 8)];

    internal DateTime? LocalTime => DateTimeOffset.TryParse(Timestamp, CultureInfo.InvariantCulture,
        DateTimeStyles.AssumeUniversal, out var time) ? time.LocalDateTime : null;

    internal string Heading(bool showDate)
    {
        if (Rule is null) return $"Alert · {ShortId}";
        var time = LocalTime?.ToString(showDate ? "g" : "t", CultureInfo.CurrentCulture);
        return string.Join(" · ", new[] { Rule, Host ?? User, time }.OfType<string>());
    }

    internal AlertSource Enrich(AlertSource source) => this with
    {
        Index = Index ?? source.Index,
        Rule = Rule ?? source.Rule,
        Host = Host ?? source.Host,
        User = User ?? source.User,
        Timestamp = Timestamp ?? source.Timestamp
    };
}

public sealed record SubStash(Guid Id, string Name, bool Collapsed = false, bool Unread = false,
    AlertSource? Alert = null, string? SourceUrl = null, bool Renamed = false)
{
    public bool CanOpen() => KibanaAlert.PointsTo(SourceUrl, Alert);
}

public sealed record FieldOrigin(int Seq, string SourceUrl, string PageTitle, string CaptureMethod,
    DateTimeOffset Timestamp, AlertSource? Alert);

public sealed record FieldTrace(Guid[] Members, Guid[] Blocked, FieldOrigin[] Sources, bool Independent = false)
{
    // Only former members of a deleted alert can return on explicit restoration. A moved pair stays moved.
    public Guid[] Detached { get; init; } = [];

    internal FieldTrace Detach(Guid id, bool restorable) => this with
    {
        Members = [.. Members.Where(item => item != id)],
        Detached = restorable ? [.. Detached, id] : Detached
    };

    // Commands compare optimistic snapshots after a JSON round trip.
    public bool Equals(FieldTrace? other) => other is not null && Independent == other.Independent &&
        Members.SequenceEqual(other.Members) && Blocked.SequenceEqual(other.Blocked) &&
        Sources.SequenceEqual(other.Sources) && Detached.SequenceEqual(other.Detached);

    public override int GetHashCode() => HashCode.Combine(Independent, Members.Length, Blocked.Length, Sources.Length);

    internal static FieldTrace Of(CapturedPair pair) => pair.Trace ?? new([], [],
        [new(pair.Seq, pair.SourceUrl, pair.PageTitle, pair.CaptureMethod, pair.CaptureTimestamp, null)]);

    internal FieldTrace Merge(FieldTrace source, int seq, bool restoring = false)
    {
        // A later explicit move wins over the membership from a stale deletion snapshot.
        var retained = restoring ? Members.Except(source.Blocked) : Members;
        var members = retained.Union(source.Members).ToArray();
        return new(members, [.. Blocked.Union(source.Blocked).Except(members)],
            [.. Sources.Union(source.Sources.Select(item => item with { Seq = seq }))])
        {
            Detached = [.. Detached.Union(source.Detached)]
        };
    }

    internal FieldTrace Add(Guid id) => this with
    {
        Detached = [.. Detached.Where(item => item != id)],
        Members = [.. Members.Union([id])],
        Blocked = [.. Blocked.Where(item => item != id)]
    };

    internal FieldTrace Remove(Guid id) => this with
    {
        Members = [.. Members.Where(item => item != id)],
        Blocked = [.. Blocked.Union([id])]
    };
}

public sealed partial record Stash
{
    public SubStash[] SubStashes { get; init; } = [];
    public SubStash[] DeletedSubStashes { get; init; } = [];
    public bool ParentCollapsed { get; init; }
    public bool ParentUnread { get; init; }
    public long EvidenceRevision { get; init; }
    public long ManualRevision { get; init; }
    public int? LastManualSeq { get; init; }
    public Guid? LastManualSection { get; init; }

    public bool IsCase() => KibanaCase.Root(CreationUrl) is not null;
    public bool IsUnlinked(int seq) => Pairs.Any(pair => pair.Seq == seq && pair.Trace?.Independent == true);

    public SubStash[] Sections()
    {
        var occupied = Pairs.SelectMany(pair => pair.Trace?.Members ?? []).ToHashSet();
        return Array.FindAll(SubStashes, item => item.Alert is null || occupied.Contains(item.Id));
    }

    internal bool ShowsParent() => Pairs.Any(IsUnassigned) && Sections().Length != 0;

    internal static bool IsUnassigned(CapturedPair pair) => pair.Trace is null or { Members.Length: 0 };

    public CapturedPair[] Fields(Guid? id) => Pairs.Where(pair => id.HasValue
        ? pair.Trace?.Members.Contains(id.Value) == true
        : IsUnassigned(pair)).ToArray();

    public SubStash[] Groups(int seq)
    {
        var members = Pairs.FirstOrDefault(pair => pair.Seq == seq)?.Trace?.Members;
        return members is null ? [] : Array.FindAll(SubStashes, item => members.Contains(item.Id));
    }

    public FieldOrigin[] Origins(int seq) => Pairs.FirstOrDefault(pair => pair.Seq == seq) is { } pair
        ? FieldTrace.Of(pair).Sources : [];

    public string Label(SubStash section)
    {
        var matches = Array.FindAll(SubStashes, item => item.Name == section.Name);
        if (matches.Length <= 1) return section.Name;
        var suffix = section.Alert?.ShortId;
        if (suffix is null || matches.Count(item => item.Alert?.ShortId == suffix) > 1)
            suffix = section.Id.ToString("N")[..8];
        return $"{section.Name} · {suffix}";
    }

    internal Stash Expand(Guid? id) => id is null ? this with { ParentCollapsed = false, ParentUnread = false }
        : this with
        {
            SubStashes = SubStashes.Select(item => item.Id == id
                ? item with { Collapsed = false, Unread = false } : item).ToArray()
        };

    internal Stash RefreshHeadings()
    {
        var days = SubStashes.Select(item => item.Alert?.LocalTime?.Date).OfType<DateTime>().Distinct().Take(2);
        var showDate = days.Count() == 2;
        return this with
        {
            SubStashes = SubStashes.Select(item => item.Alert is { } alert && !item.Renamed
                ? item with { Name = alert.Heading(showDate) } : item).ToArray()
        };
    }
}
