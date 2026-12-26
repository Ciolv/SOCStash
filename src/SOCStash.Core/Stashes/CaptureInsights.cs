// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using System.Security.Cryptography;
using System.Text;

namespace SOCStash.Core.Stashes;

public sealed record UsageDay(DateOnly Day, string Group, string Key, bool Query, bool Automatic, string? Alert,
    int Total = 1, string? TemplateName = null);

public sealed record CapturePolicy(string Group, bool Enabled, string[] Exclude, string[] Always, string[] Auto);

public sealed record CapturePlan(string[] Highlight, string[] Automatic, string? Token, int Added = 0);

public sealed record InsightRequest(string Action, string Group = "", CapturePolicy? Policy = null,
    string? Key = null, string? Token = null, string[]? Alerts = null, DetectedCaptureDraft[]? Fields = null,
    UsageDay? Entry = null, bool Enabled = true, string[]? Expected = null);

public sealed record StashSignals(string[] Alerts, string[] Seen, string[] Ignored)
{
    internal static readonly StashSignals Empty = new([], [], []);

    internal static string Digest(Guid id, string key, string value)
    {
        var input = FormattableString.Invariant($"{id:D}/{key.Length}:{key}{value}");
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(input)));
    }

    internal StashSignals Observe(string[]? names, bool replace)
    {
        if (names is null) return this;
        var source = names.Select(name => name.Trim()).Where(name => name.Length is > 0 and <= 256)
            .Distinct(StringComparer.Ordinal).ToArray();
        if (replace)
            return this with { Alerts = source, Ignored = [.. Ignored.Union(Alerts).Except(source)] };
        var additions = source.Except(Ignored).Except(Alerts).ToArray();
        return additions.Length == 0 ? this : this with { Alerts = [.. Alerts, .. additions] };
    }
}

public sealed record CaptureInsights(bool Enabled, CapturePolicy[] Policies, UsageDay[] Counts)
{
    public static CaptureInsights Empty { get; } = new(true, [], []);

    public CaptureInsights Current(DateOnly day)
    {
        var cutoff = day.AddMonths(-3);
        return Counts.Any(row => row.Day < cutoff)
            ? this with { Counts = [.. Counts.Where(row => row.Day >= cutoff)] }
            : this;
    }

    public CapturePolicy ForGroup(string group) =>
        Array.Find(Policies, item => item.Group == group) ?? new(group, true, [], [], []);

    public CapturePlan Plan(string group, string? token)
    {
        if (string.IsNullOrEmpty(group) || group == "ungrouped") return new([], [], token);
        var policy = ForGroup(group);
        var ranked = Counts.Where(row => !row.Query && row.Group == group)
            .GroupBy(row => row.Key, StringComparer.Ordinal)
            .OrderByDescending(set => set.Sum(row => (long)row.Total)).ThenBy(set => set.Key, StringComparer.Ordinal)
            .Select(set => set.Key).Except(policy.Exclude).Take(10).ToArray();
        var auto = policy.Enabled && token is not null ? ranked.Union(policy.Auto).Except(policy.Exclude) : [];
        return new([.. ranked.Union(policy.Always).Except(policy.Exclude)], [.. auto], token);
    }

    internal CaptureInsights Count(UsageDay item)
    {
        if (!Enabled || string.IsNullOrEmpty(item.Group) || item.Group == "ungrouped") return this;
        var index = Array.FindIndex(Counts, row => row.Day == item.Day && row.Group == item.Group &&
            row.Key == item.Key && row.Alert == item.Alert &&
            row.Automatic == item.Automatic && row.Query == item.Query);
        if (index < 0) return this with { Counts = [.. Counts, item] };
        if (Counts[index].Total == int.MaxValue) return this;
        var copy = Counts.ToArray();
        copy[index] = item with { Total = copy[index].Total + 1 };
        return this with { Counts = copy };
    }
}
