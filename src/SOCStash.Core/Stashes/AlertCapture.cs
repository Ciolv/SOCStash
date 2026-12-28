// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Stashes;

// Resolve one field, never an entire page. Only the adapter's verified row or detail identity can create a section.
internal sealed record AlertCapture(string Url, AlertSource Source, bool Group)
{
    internal static AlertCapture? Resolve(Stash stash, CaptureDraft draft, CapturePolicy policy, bool automatic)
    {
        if (draft.Source is not { } candidate ||
            !Uri.TryCreate(draft.SourceUrl, UriKind.Absolute, out var uri) ||
            !Uri.TryCreate(stash.CreationUrl, UriKind.Absolute, out var owner) ||
            uri.Scheme is not ("https" or "http") || uri.Authority != owner.Authority || uri.Scheme != owner.Scheme ||
            StashResume.Key(draft.SourceUrl) is not { } key || key != StashResume.Key(stash.CreationUrl))
            return null;
        if (KibanaCase.Root(draft.SourceUrl) is null &&
            !uri.AbsolutePath.TrimEnd('/').EndsWith("/app/security/alerts", StringComparison.Ordinal)) return null;

        if (KibanaAlert.ResolveDetail(uri, candidate) is not { } source || Clean(source.Id) is not { } id)
            return null;
        var verified = new AlertSource(id, Clean(source.Index), Clean(source.Rule), Clean(source.Host),
            Clean(source.User), Clean(source.Timestamp));
        var enabled = automatic ? policy.GroupAutomatic : policy.GroupManual;
        var capture = new AlertCapture(draft.SourceUrl, verified, enabled);
        if (verified.Index is null && capture.Ambiguous(stash)) return null;
        return capture;
    }

    private static string? Clean(string? text) => text?.Trim() is { Length: > 0 and <= 256 } value &&
        !value.Any(char.IsControl) ? value : null;

    private bool Ambiguous(Stash stash)
    {
        var known = stash.SubStashes.Concat(stash.DeletedSubStashes)
            .Select(item => (item.Alert, SourceUrl: item.SourceUrl ?? ""))
            .Concat(stash.Pairs.SelectMany(pair => pair.Trace?.Sources ?? [])
                .Select(origin => (origin.Alert, origin.SourceUrl)));
        return known.Where(item => Matches(item.Alert, item.SourceUrl))
            .Select(item => item.Alert?.Index).OfType<string>().Distinct().Take(2).Count() > 1;
    }

    private bool Matches(AlertSource? other, string? url) => SameDocument(Source, Url, other, url);

    // GRP-01 identity for standalone pages omits the scheme and port. Evidence must also match its origin.
    internal static bool SameDocument(AlertSource? source, string? sourceUrl, AlertSource? other, string? url) =>
        source is not null && other?.Id == source.Id &&
        (source.Index is null || other.Index is null || source.Index == other.Index) &&
        Uri.TryCreate(sourceUrl, UriKind.Absolute, out var current) &&
        Uri.TryCreate(url, UriKind.Absolute, out var saved) &&
        current.Scheme == saved.Scheme && current.Authority == saved.Authority &&
        StashResume.Key(url) == StashResume.Key(sourceUrl);

    internal (Stash Stash, Guid? Destination) Destination(Stash stash)
    {
        if (!Group || stash.DeletedSubStashes.Any(item => Matches(item.Alert, item.SourceUrl))) return (stash, null);
        var matches = stash.SubStashes.Where(item => Matches(item.Alert, item.SourceUrl)).Take(2).ToArray();
        if (matches.Length > 1) return (stash, null);
        if (matches.Length == 0)
        {
            var section = new SubStash(Guid.NewGuid(), Source.Heading(false), Alert: Source, SourceUrl: Url);
            return ((stash with { SubStashes = [.. stash.SubStashes, section] }).RefreshHeadings(), section.Id);
        }

        var current = matches[0];
        var enriched = current.Alert!.Enrich(Source);
        var url = !current.CanOpen() && KibanaAlert.PointsTo(Url, enriched) ? Url : current.SourceUrl;
        if (enriched == current.Alert && url == current.SourceUrl) return (stash, current.Id);
        var updated = stash with
        {
            SubStashes = stash.SubStashes.Select(item => item.Id == current.Id
                ? item with { Alert = enriched, SourceUrl = url } : item).ToArray()
        };
        return (updated.RefreshHeadings(), current.Id);
    }

    internal FieldTrace Record(FieldTrace trace, FieldOrigin origin)
    {
        var matches = trace.Sources.Where(item => Matches(item.Alert, item.SourceUrl)).Take(2).ToArray();
        if (matches.Length == 0) return trace with { Sources = [.. trace.Sources, origin] };
        if (matches.Length > 1) return trace;
        var existing = matches[0];
        var enriched = existing.Alert!.Enrich(Source);
        return enriched == existing.Alert ? trace : trace with
        {
            Sources = trace.Sources.Select(item => item == existing ? item with { Alert = enriched } : item).ToArray()
        };
    }

    internal static Stash UpdateRules(Stash stash)
    {
        var rules = stash.Pairs.SelectMany(pair => pair.Trace?.Sources ?? [])
            .Select(origin => origin.Alert?.Rule).OfType<string>().Distinct(StringComparer.Ordinal).ToArray();
        var signals = stash.Signals ?? StashSignals.Empty;
        var ordered = signals.Alerts.Intersect(rules).Union(rules).ToArray();
        return signals.Alerts.SequenceEqual(ordered) ? stash
            : stash with { Signals = signals with { Alerts = ordered } };
    }
}
