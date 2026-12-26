// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text;
using System.Text.Json;

namespace SOCStash.Core.Templates;

public sealed record TemplateDocument(QueryTemplate[] Items, string? Error = null, int Invalid = 0, int Entry = 0)
{
    private const string DocumentType = "socstash-query-templates";

    public static string Export(IEnumerable<QueryTemplate> templates)
    {
        var items = templates.ToArray();
        bool multiple = items.Any(item => item.Bodies.Length != 1);
        using var buffer = new MemoryStream();
        using (var json = new Utf8JsonWriter(buffer))
        {
            json.WriteStartObject();
            json.WriteString("documentType", DocumentType);
            json.WriteNumber("schemaVersion", multiple ? 2 : 1);
            json.WriteStartArray("templates");
            foreach (var template in items)
            {
                json.WriteStartObject();
                json.WriteString("name", template.Name);
                if (multiple) json.WriteStartArray("bodies");
                foreach (var body in template.Bodies)
                {
                    if (multiple) json.WriteStartObject();
                    json.WriteString("languageId", body.LanguageId);
                    json.WriteString("body", body.Body);
                    if (multiple) json.WriteEndObject();
                }
                if (multiple) json.WriteEndArray();
                json.WriteEndObject();
            }
            json.WriteEndArray();
            json.WriteEndObject();
        }
        return Encoding.UTF8.GetString(buffer.ToArray());
    }

    public static TemplateDocument Read(string text, IEnumerable<string> supported)
    {
        try
        {
            using var json = JsonDocument.Parse(text);
            var root = json.RootElement;
            if (root.ValueKind != JsonValueKind.Object || Field(root, "documentType") != DocumentType ||
                !root.TryGetProperty("schemaVersion", out var version) || version.ValueKind != JsonValueKind.Number ||
                !version.TryGetInt32(out int number)) return new([], "tplFile");
            if (number > 2) return new([], "tplNewer");
            if (number < 1 || root.EnumerateObject().Count() != 3 ||
                !root.TryGetProperty("templates", out var templates) || templates.ValueKind != JsonValueKind.Array)
                return new([], "tplFile");
            return Validate(templates, number, supported);
        }
        catch (Exception ex) when (ex is JsonException or InvalidOperationException)
        {
            return new([], "tplFile");
        }
    }

    private static TemplateDocument Validate(JsonElement templates, int version, IEnumerable<string> supported)
    {
        List<QueryTemplate> items = [];
        HashSet<string> names = new(StringComparer.OrdinalIgnoreCase);
        int invalid = 0, index = 0, first = 0;
        string? reason = null;
        foreach (var entry in templates.EnumerateArray())
        {
            index++;
            var item = ParseEntry(entry, version);
            var issue = item is null ? "tplFile" : item.Error([], supported);
            if (item is not null && !names.Add(item.Name.Trim())) issue = "tplNameError";
            if (issue is not null)
            {
                if (invalid++ == 0) first = index;
                reason ??= issue;
            }
            else if (item is not null)
                items.Add(item with { Name = item.Name.Trim(), LocalId = Guid.NewGuid().ToString("N") });
        }
        return invalid == 0 ? new([.. items]) : new([], reason, invalid, first);
    }

    private static QueryTemplate? ParseEntry(JsonElement entry, int version)
    {
        if (entry.ValueKind != JsonValueKind.Object || Field(entry, "name") is not { } name) return null;
        if (version == 1) return ParseBody(entry, 3) is { } single ? new(name, [single]) : null;

        if (entry.EnumerateObject().Count() != 2 || !entry.TryGetProperty("bodies", out var bodies) ||
            bodies.ValueKind != JsonValueKind.Array || bodies.GetArrayLength() == 0) return null;
        List<TemplateBody> sources = [];
        foreach (var value in bodies.EnumerateArray())
        {
            if (ParseBody(value, 2) is not { } source) return null;
            sources.Add(source);
        }
        return new(name, [.. sources]);
    }

    private static TemplateBody? ParseBody(JsonElement entry, int fields) =>
        entry.ValueKind == JsonValueKind.Object && entry.EnumerateObject().Count() == fields &&
        Field(entry, "languageId") is { } id && Field(entry, "body") is { } body ? new(id, body) : null;

    private static string? Field(JsonElement entry, string property) =>
        entry.TryGetProperty(property, out var value) && value.ValueKind == JsonValueKind.String
            ? value.GetString() : null;
}
