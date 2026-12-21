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
        using var buffer = new MemoryStream();
        using (var json = new Utf8JsonWriter(buffer))
        {
            json.WriteStartObject();
            json.WriteString("documentType", DocumentType);
            json.WriteNumber("schemaVersion", 1);
            json.WriteStartArray("templates");
            foreach (var template in templates)
            {
                json.WriteStartObject();
                json.WriteString("name", template.Name);
                json.WriteString("languageId", template.LanguageId);
                json.WriteString("body", template.Body);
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
            if (number > 1) return new([], "tplNewer");
            if (number != 1 || root.EnumerateObject().Count() != 3 ||
                !root.TryGetProperty("templates", out var templates) || templates.ValueKind != JsonValueKind.Array)
                return new([], "tplFile");
            return Validate(templates, supported);
        }
        catch (Exception ex) when (ex is JsonException or InvalidOperationException)
        {
            return new([], "tplFile");
        }
    }

    private static TemplateDocument Validate(JsonElement templates, IEnumerable<string> supported)
    {
        List<QueryTemplate> items = [];
        HashSet<string> names = new(StringComparer.OrdinalIgnoreCase);
        int invalid = 0, index = 0, first = 0;
        string? reason = null;
        foreach (var entry in templates.EnumerateArray())
        {
            index++;
            var item = ParseEntry(entry);
            var issue = item is null ? "tplFile" : item.Error([], supported);
            if (item is not null && !names.Add(item.Name.Trim())) issue = "tplNameError";
            if (issue is not null)
            {
                if (invalid++ == 0) first = index;
                reason ??= issue;
            }
            else if (item is not null) items.Add(item with { Name = item.Name.Trim() });
        }
        return invalid == 0 ? new([.. items]) : new([], reason, invalid, first);
    }

    private static QueryTemplate? ParseEntry(JsonElement entry) =>
        entry.ValueKind == JsonValueKind.Object && entry.EnumerateObject().Count() == 3 &&
        Field(entry, "name") is { } name && Field(entry, "languageId") is { } id && Field(entry, "body") is { } body
            ? new(name, id, body) : null;

    private static string? Field(JsonElement entry, string property) =>
        entry.TryGetProperty(property, out var value) && value.ValueKind == JsonValueKind.String
            ? value.GetString() : null;
}
