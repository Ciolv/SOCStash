// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json;
using System.Text.Json.Serialization;

namespace SOCStash.Core.Templates;

public sealed record OutcomeDocument(string DocumentType, int SchemaVersion, OutcomeTemplate[] Templates)
{
    private const string Kind = "socstash-outcome-templates";
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        PropertyNameCaseInsensitive = false,
        NumberHandling = JsonNumberHandling.Strict,
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
        AllowDuplicateProperties = false,
        RespectNullableAnnotations = true,
        RespectRequiredConstructorParameters = true,
        WriteIndented = true
    };

    public static string Export(OutcomeTemplate[] templates) =>
        JsonSerializer.Serialize(new OutcomeDocument(Kind, 1, templates), Options);

    // A future schema may change every field except its envelope.
    public static bool IsNewer(string text)
    {
        try
        {
            using var json = JsonDocument.Parse(text);
            var root = json.RootElement;
            return root.ValueKind == JsonValueKind.Object &&
                root.TryGetProperty("documentType", out var type) && type.ValueKind == JsonValueKind.String &&
                type.GetString() == Kind && root.TryGetProperty("schemaVersion", out var version) &&
                version.ValueKind == JsonValueKind.Number && version.TryGetInt32(out int number) && number > 1;
        }
        catch (JsonException)
        {
            return false;
        }
    }

    public static OutcomeDocument? Read(string text)
    {
        try
        {
            var doc = JsonSerializer.Deserialize<OutcomeDocument>(text, Options);
            if (doc is not { SchemaVersion: 1, DocumentType: Kind }) return null;
            HashSet<string> names = new(StringComparer.OrdinalIgnoreCase);
            foreach (var item in doc.Templates)
                if (item is null || item.Error() is not null || !names.Add(item.Name.Trim())) return null;
            return doc with { Templates = doc.Templates.Select(item => item.Renamed(item.Name.Trim())).ToArray() };
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
