// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json;
using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;

namespace SOCStash.Core.Templates;

public sealed record QueryCompletion(string Key, int Start, int End, string Text)
{
    public static QueryCompletion[] Suggest(string language, string source, int caret, IEnumerable<string> keys)
    {
        if (caret <= 0 || caret > source.Length || !TemplateBody.WithinSizeLimit(source)) return [];
        var start = caret;
        while (start > 0 && IsName(source[start - 1])) start--;
        if (start == caret) return [];
        var end = caret;
        while (end < source.Length && IsName(source[end])) end++;
        var prefix = source[start..caret];
        var placeholder = source.AsSpan(0, start).EndsWith("{{", StringComparison.Ordinal);
        if (placeholder)
        {
            start -= 2;
            if (source.AsSpan(end).StartsWith("}}", StringComparison.Ordinal)) end += 2;
        }
        var left = source[..start];
        if (left.EndsWith('\\') || Protected(language, left)) return [];
        var before = left.TrimEnd();
        var value = placeholder || before.Length > 0 && ":=<>".Contains(before[^1]);

        List<QueryCompletion> edits = [];
        foreach (var key in FieldKeys.Suggest(keys, prefix))
        {
            if (LanguageRegistry.Field(language, key) is not { } field) continue;
            edits.Add(value ? new(key, start, end, Placeholder(key)) : Compare(key, field, source, start, end));
        }
        return [.. edits];
    }

    private static QueryCompletion Compare(string key, QueryField field, string source, int start, int end)
    {
        var right = source.AsSpan(end);
        var after = right.TrimStart();
        var comparison = field.Identifier + " " + field.Comparison;
        if (after.StartsWith("{{", StringComparison.Ordinal))
            return new(key, start, end, comparison + (after.Length == right.Length ? " " : ""));
        if (after.IsEmpty || !":=!<>".Contains(after[0]))
            return new(key, start, end, comparison + " " + Placeholder(key));

        // Preserve the analyst's operator, spacing and any value already present.
        var suffix = after.TrimStart(":=!<>").TrimStart();
        if (!suffix.IsEmpty && suffix[0] != ')') return new(key, start, end, field.Identifier);
        var until = source.Length - suffix.Length;
        var gap = char.IsWhiteSpace(source[until - 1]) ? "" : " ";
        return new(key, start, until, field.Identifier + source[end..until] + gap + Placeholder(key));
    }

    private static bool IsName(char c) => char.IsLetterOrDigit(c) || "._@-$".Contains(c);

    private static bool Protected(string language, string left)
    {
        var last = QuerySyntax.Analyze(language, left).Tokens.LastOrDefault();
        return last is { Kind: QueryTokenKind.Literal or QueryTokenKind.Comment } ||
            last is { Kind: QueryTokenKind.Field } && last.Text.StartsWith('`');
    }

    private static string Placeholder(string key) =>
        "{{" + (key.StartsWith('"') || key.IndexOfAny(['{', '}']) >= 0 ? JsonSerializer.Serialize(key) : key) + "}}";
}
