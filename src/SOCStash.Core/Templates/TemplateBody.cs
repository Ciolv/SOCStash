// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text;
using System.Text.Json;
using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;

namespace SOCStash.Core.Templates;

public sealed record TemplateBody(string LanguageId, string Body)
{
    internal static IReadOnlyList<string> Specials { get; } = ["notes", .. NoteMacros.Keys];

    internal static bool IsSpecial(string source, string key) =>
        !source.StartsWith("{{\"", StringComparison.Ordinal) && Specials.Contains(key);

    internal static bool WithinSizeLimit(string source) =>
        source.Length <= 65536 && Encoding.UTF8.GetByteCount(source) <= 65536;

    public string? Error(IEnumerable<string> supported)
    {
        if (!supported.Contains(LanguageId, StringComparer.Ordinal)) return "tplLanguageError";
        if (string.IsNullOrWhiteSpace(Body) || !WithinSizeLimit(Body)) return "tplBodyError";
        return Parse() is null ? "tplSyntax" : null;
    }

    public QueryPart[] Bind(IReadOnlyList<CapturedPair> pairs)
    {
        var values = pairs.OrderByDescending(pair => pair.Seq).ToLookup(pair => pair.Key, StringComparer.Ordinal);
        return (Parse() ?? throw new FormatException()).Select(part =>
            new QueryPart(part.Source, part.Key, part.Key is null || IsSpecial(part.Source, part.Key)
                ? [] : [.. values[part.Key]])).ToArray();
    }

    public (string Text, string[] Missing) Resolve(QueryPart[] parts, Stash stash,
        string activeName, DateTimeOffset now)
    {
        var output = new StringBuilder();
        var missing = new HashSet<string>(StringComparer.Ordinal);
        foreach (var part in parts)
        {
            if (part.Key is null) output.Append(part.Source.Replace("\\{{", "{{", StringComparison.Ordinal));
            else if (IsSpecial(part.Source, part.Key))
            {
                var value = part.Key == "notes"
                    ? stash.Notes is null ? "" : stash.Notes.Resolve(stash, activeName, now)
                    : NoteMacros.Resolve(part.Key, stash, activeName, now);
                if (value is null) missing.Add(part.Key);
                else output.Append(LanguageRegistry.Format(LanguageId, value));
            }
            else if (part.Matches.Length == 0) missing.Add(part.Key);
            else
            {
                var selected = part.Selected;
                output.Append(LanguageRegistry.Format(LanguageId, selected.Value, selected.DeclaredType?.Category));
            }
        }
        return (output.ToString(), [.. missing]);
    }

    internal List<(string Source, string? Key)>? Parse()
    {
        var parts = ReadParts(out int length);
        return length == Body.Length ? parts : null;
    }

    // Preserve completed parts when the editor is midway through typing a placeholder.
    internal List<(string Source, string? Key)> ReadParts(out int length)
    {
        length = Body.Length;
        List<(string, string?)> parts = [];
        int start = 0;
        for (int i = 0; i < Body.Length;)
        {
            if (Body.AsSpan(i).StartsWith("\\{{", StringComparison.Ordinal))
            {
                i += 3;
                continue;
            }
            if (!Body.AsSpan(i).StartsWith("{{", StringComparison.Ordinal))
            {
                i++;
                continue;
            }

            if (i > start) parts.Add((Body[start..i], null));
            int open = i;
            i += 2;
            var key = i == Body.Length ? null : Body[i] == '"' ? ReadQuoted(ref i) : ReadBare(ref i);
            if (key is null || !Body.AsSpan(i).StartsWith("}}", StringComparison.Ordinal))
            {
                length = open;
                return parts;
            }
            i += 2;
            parts.Add((Body[open..i], key));
            start = i;
        }
        if (start < Body.Length) parts.Add((Body[start..], null));
        return parts;
    }

    private string? ReadBare(ref int i)
    {
        int start = i;
        while (i < Body.Length && Body[i] is not ('{' or '}')) i++;
        return start == i ? null : Body[start..i];
    }

    private string? ReadQuoted(ref int i)
    {
        int start = i++;
        while (i < Body.Length)
        {
            char current = Body[i++];
            if (current == '\\') i++;
            if (current != '"') continue;
            try
            {
                var reader = new Utf8JsonReader(Encoding.UTF8.GetBytes(Body[start..i]));
                return reader.Read() ? reader.GetString() : null;
            }
            catch (Exception ex) when (ex is JsonException or InvalidOperationException)
            {
                return null;
            }
        }
        return null;
    }
}

public sealed record QueryPart(string Source, string? Key, CapturedPair[] Matches)
{
    public bool Ambiguous => Matches.Length > 1;
    public int? Choice { get; set; }
    public CapturedPair Selected => Ambiguous ? Matches.Single(pair => pair.Seq == Choice) : Matches.Single();
}
