// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Core.Workspace;

public static class StatisticsDocument
{
    private const string Kind = "socstash-statistics";
    private sealed record File(string DocumentType, int SchemaVersion, Entry[] Counts);
    private sealed record Entry(DateOnly Day, string Group, string Key, bool Query, bool Automatic, string? Alert,
        int Total, string? TemplateName = null);

    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        PropertyNameCaseInsensitive = false,
        NumberHandling = JsonNumberHandling.Strict,
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
        AllowDuplicateProperties = false,
        RespectNullableAnnotations = true,
        RespectRequiredConstructorParameters = true
    };

    // Old profiles may have non-UUID local IDs. Never use patterns or aliases as input.
    public static string GroupId(string id)
    {
        if (Guid.TryParseExact(id, "D", out var guid) && guid != Guid.Empty) return guid.ToString("D");
        if (string.IsNullOrWhiteSpace(id) || id == "ungrouped" ||
            id.Any(c => !char.IsAsciiLetterOrDigit(c) && c != '-'))
            throw new InvalidOperationException();
        var digest = SHA256.HashData(Encoding.UTF8.GetBytes("socstash/group/" + id));
        digest[6] = (byte)((digest[6] & 15) | 128);
        digest[8] = (byte)((digest[8] & 63) | 128);
        return new Guid(digest.AsSpan(0, 16), bigEndian: true).ToString("D");
    }

    public static QueryTemplate[] Destinations(TemplateReview review) =>
        [.. review.Rows.Select(row => row.Target is null ||
            row.Decision is ConflictAction.Replace or ConflictAction.Rename ? row.Source : row.Target)];

    public static string Export(CaptureInsights insights, DateOnly today, QueryTemplate[] templates)
    {
        var names = new Dictionary<string, string>();
        foreach (var template in templates)
            if (!names.TryAdd(template.LocalId, template.Name)) throw new InvalidOperationException();
        var groups = new Dictionary<string, string>();
        List<Entry> counts = [];
        foreach (var row in insights.Current(today).Counts)
        {
            var id = GroupId(row.Group);
            var entry = new Entry(row.Day, id, row.Key, row.Query, row.Automatic, row.Alert, row.Total,
                row.Query ? names.GetValueOrDefault(row.Key) ?? row.TemplateName : null);
            if (!Valid(entry, today) || !Bind(groups, id, row.Group)) throw new InvalidOperationException();
            counts.Add(entry);
        }
        return JsonSerializer.Serialize(new File(Kind, 1, [.. counts]), Options);
    }

    // Reading the original text preserves duplicate properties and number spelling for strict validation.
    public static string? Extract(string preferences)
    {
        try
        {
            using var document = JsonDocument.Parse(preferences, new() { AllowDuplicateProperties = false });
            return document.RootElement.TryGetProperty("statistics", out var section) ? section.GetRawText() : null;
        }
        catch (Exception ex) when (ex is JsonException or InvalidOperationException)
        {
            return null;
        }
    }

    public static bool IsNewer(string json)
    {
        try
        {
            using var document = JsonDocument.Parse(json);
            var root = document.RootElement;
            return root.ValueKind == JsonValueKind.Object &&
                root.TryGetProperty("documentType", out var kind) && kind.ValueKind == JsonValueKind.String &&
                kind.GetString() == Kind && root.TryGetProperty("schemaVersion", out var version) &&
                version.ValueKind == JsonValueKind.Number && version.TryGetInt32(out var number) && number > 1;
        }
        catch (Exception ex) when (ex is JsonException or InvalidOperationException)
        {
            return false;
        }
    }

    public static UsageDay[]? Read(string json, DateOnly today, QueryTemplate[] templates,
        IReadOnlyDictionary<string, string>? groupIds = null)
    {
        try
        {
            var file = JsonSerializer.Deserialize<File>(json, Options);
            if (file is not { SchemaVersion: 1, DocumentType: Kind }) return null;
            var groups = new Dictionary<string, string>();
            if (groupIds is not null)
                foreach (var (source, destination) in groupIds)
                {
                    _ = GroupId(destination);
                    if (!groups.TryAdd(GroupId(source), destination)) return null;
                }
            return Map(file.Counts, today, templates, groups);
        }
        catch (Exception ex) when (ex is JsonException or InvalidOperationException or ArgumentException)
        {
            return null;
        }
    }

    private static UsageDay[]? Map(Entry[] counts, DateOnly today, QueryTemplate[] templates,
        Dictionary<string, string> groups)
    {
        var names = templates.ToDictionary(item => item.Name, item => item.LocalId, StringComparer.OrdinalIgnoreCase);
        var ids = templates.Select(item => item.LocalId).ToHashSet(StringComparer.Ordinal);
        if (ids.Count != templates.Length) return null;
        Dictionary<string, string> owners = [], sources = [], targets = [];
        Dictionary<string, string?> labels = [];
        HashSet<UsageDay> unique = [];
        List<UsageDay> rows = [];
        foreach (var item in counts)
        {
            if (item is null || !Valid(item, today)) return null;
            var group = groups.GetValueOrDefault(item.Group, item.Group);
            if (!Bind(owners, GroupId(group), item.Group)) return null;
            var key = item.Key;
            if (item.Query)
            {
                if (!labels.TryAdd(key, item.TemplateName) && labels[key] != item.TemplateName) return null;
                if (!ids.Contains(key) && item.TemplateName is { } name) key = names.GetValueOrDefault(name, key);
                if (!Opaque(key) || !Bind(sources, item.Key, key) || !Bind(targets, key, item.Key)) return null;
            }
            var row = new UsageDay(item.Day, group, key, item.Query, item.Automatic, item.Alert);
            if (!unique.Add(row)) return null;
            if (item.Day >= today.AddMonths(-3))
                rows.Add(row with { Total = item.Total, TemplateName = ids.Contains(key) ? null : item.TemplateName });
        }
        return [.. rows];
    }

    private static bool Bind(Dictionary<string, string> map, string key, string value) =>
        map.TryAdd(key, value) || map[key] == value;

    private static bool Opaque(string id) => id.Length is 32 or 64 && id.All(char.IsAsciiHexDigit);

    private static bool Valid(Entry row, DateOnly today)
    {
        if (row.Day > today || row.Total < 1 || !Guid.TryParseExact(row.Group, "D", out var id) ||
            id == Guid.Empty || row.Group != id.ToString("D")) return false;
        if (row.Alert is { } alert && (alert.Length is 0 or > 256 || alert.Trim() != alert)) return false;
        if (row.Query) return !row.Automatic && Opaque(row.Key) &&
            (row.TemplateName is null || QueryTemplate.ValidName(row.TemplateName));
        return row.TemplateName is null && row.Key.Length is > 0 and <= 128 && row.Key.Trim() == row.Key &&
            !row.Key.Any(character => char.IsWhiteSpace(character) && character != ' ');
    }
}
