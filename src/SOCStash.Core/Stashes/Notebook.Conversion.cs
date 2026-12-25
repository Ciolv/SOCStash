// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using System.Text;

namespace SOCStash.Core.Stashes;

public sealed partial record Notebook
{
    // Match completed, exact tokens. In particular do not turn an IP prefix into a reference
    // while the analyst is still typing. Preserve all prior bindings, including broken ones.
    public (Notebook Note, int Caret) ConvertValues(IReadOnlyList<CapturedPair> pairs, int caret,
        bool finish, int from = 0)
    {
        if (pairs.Count == 0 || Source.Length == 0) return (this, caret);
        var candidates = pairs.OrderByDescending(pair => pair.Value.Length)
            .ThenBy(pair => pair.Position).ToLookup(pair => pair.Value[0]);
        List<NoteReference> updated = [];
        var builder = new StringBuilder();
        int next = 0, shift = 0;
        bool converted = false;
        for (int i = 0; i < Source.Length;)
        {
            var reference = next < References.Length ? References[next] : null;
            if (reference?.Start == i)
            {
                updated.Add(reference with { Start = builder.Length });
                builder.Append(Source, i, reference.Length);
                i += reference.Length;
                next++;
                continue;
            }
            var pair = i >= from && i < caret && (i == 0 || !Part(Source[i - 1]))
                ? MatchValue(candidates[Source[i]], i, Math.Min(reference?.Start ?? Source.Length, caret), finish)
                : null;
            if (pair is null)
            {
                builder.Append(Source[i++]);
                continue;
            }
            var token = Token(pair);
            updated.Add(new(builder.Length, token.Length, pair.Seq));
            builder.Append(token);
            shift += token.Length - pair.Value.Length;
            i += pair.Value.Length;
            converted = true;
        }
        return converted ? (new(builder.ToString(), [.. updated]), caret + shift) : (this, caret);
    }

    private CapturedPair? MatchValue(IEnumerable<CapturedPair> candidates, int start, int limit, bool finish)
    {
        foreach (var pair in candidates)
        {
            // A space can separate tokens or form part of a longer captured phrase.
            if (!finish && limit == Source.Length &&
                pair.Value.AsSpan().StartsWith(Source.AsSpan(start), StringComparison.Ordinal)) return null;
            if (Complete(pair.Value, start, limit, finish)) return pair;
        }
        return null;
    }

    private bool Complete(string value, int start, int limit, bool finish)
    {
        int end = start + value.Length;
        if (end > limit || !Source.AsSpan(start).StartsWith(value, StringComparison.Ordinal)) return false;
        if (end == Source.Length) return finish;
        if (Source[end] is '.' or ':')
            return end + 1 == Source.Length ? finish : char.IsWhiteSpace(Source[end + 1]);
        return !Part(Source[end]);
    }

    private static bool Part(char c) => char.IsLetterOrDigit(c) || c is '_' or '-' or '.' or ':' or '@' or '{' or '}';
}
