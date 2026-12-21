// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text;
using System.Text.Json;
using SOCStash.Core.Stashes;

namespace SOCStash.Core.Templates;

public sealed record QueryTemplate(string Name, string LanguageId, string Body)
{
    public static bool SameName(string left, string right) =>
        string.Equals(left.Trim(), right.Trim(), StringComparison.OrdinalIgnoreCase);

    public static bool ValidName(string name) =>
        name.Trim().EnumerateRunes().Count() is >= 1 and <= 64 && name == name.ReplaceLineEndings("");

    public string? Error(IEnumerable<QueryTemplate> others, IEnumerable<string> supported)
    {
        if (!ValidName(Name) || others.Any(other => SameName(Name, other.Name))) return "tplNameError";
        if (!supported.Contains(LanguageId, StringComparer.Ordinal)) return "tplLanguageError";
        if (string.IsNullOrWhiteSpace(Body) || Encoding.UTF8.GetByteCount(Body) > 65536) return "tplBodyError";
        return Parse() is null ? "tplSyntax" : null;
    }

    public bool Eligible(string[]? members) => members is null || members.Contains(LanguageId, StringComparer.Ordinal);

    public QueryPart[] Bind(IReadOnlyList<CapturedPair> pairs)
    {
        var values = pairs.OrderByDescending(pair => pair.Seq).ToLookup(pair => pair.Key, StringComparer.Ordinal);
        return (Parse() ?? throw new FormatException()).Select(part =>
            new QueryPart(part.Source, part.Key, part.Key is null ? [] : [.. values[part.Key]])).ToArray();
    }

    public (string Text, string[] Missing) Resolve(QueryPart[] parts)
    {
        var output = new StringBuilder();
        var missing = new HashSet<string>(StringComparer.Ordinal);
        foreach (var part in parts)
        {
            if (part.Key is null) output.Append(part.Source.Replace("\\{{", "{{", StringComparison.Ordinal));
            else if (part.Matches.Length == 0) missing.Add(part.Key);
            else output.Append(QueryLiteral.Format(LanguageId, part.Selected.Value));
        }
        return (output.ToString(), [.. missing]);
    }

    private List<(string Source, string? Key)>? Parse()
    {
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
            if (i == Body.Length) return null;
            var key = Body[i] == '"' ? ReadQuoted(ref i) : ReadBare(ref i);
            if (key is null || !Body.AsSpan(i).StartsWith("}}", StringComparison.Ordinal)) return null;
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

public static class QueryLiteral
{
    public static string Format(string language, string value)
    {
        var result = new StringBuilder("\"");
        foreach (var ch in value)
        {
            result.Append((language, ch) switch
            {
                (_, '"') => "\\\"",
                (_, '\\') => "\\\\",
                ("kql" or "esql", '\n') => "\\n",
                ("kql" or "esql", '\r') => "\\r",
                ("kql" or "esql", '\t') => "\\t",
                (_, _) when char.IsControl(ch) => throw new FormatException(),
                _ => ch.ToString()
            });
        }
        if (language is not ("kql" or "lucene" or "esql")) throw new FormatException();
        return result.Append('"').ToString();
    }
}
