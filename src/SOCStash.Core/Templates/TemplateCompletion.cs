// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json;
using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;

namespace SOCStash.Core.Templates;

public sealed record TemplateCompletion(string Key, int Start, int End, string Text, bool Special = false)
{
    public static TemplateCompletion[] Suggest(string? language, string source, int caret, IEnumerable<string> keys)
    {
        if (caret <= 0 || caret > source.Length || !TemplateBody.WithinSizeLimit(source)) return [];
        var start = caret;
        while (start > 0 && IsName(source[start - 1])) start--;
        var end = caret;
        while (end < source.Length && IsName(source[end])) end++;
        var prefix = source[start..caret];
        var placeholder = source.AsSpan(0, start).EndsWith("{{", StringComparison.Ordinal);
        if (!placeholder && (language is null || start == caret)) return [];
        if (placeholder) start -= 2;
        var left = source[..start];
        if (left.EndsWith('\\') || language is not null && Protected(language, left)) return [];
        if (placeholder)
        {
            var suffix = source.AsSpan(end);
            var next = suffix.IndexOfAny('{', '}');
            if (suffix.StartsWith("}}", StringComparison.Ordinal)) end += 2;
            // Do not split an indexed or multi-word key while editing its first word.
            else if (next >= 0 && suffix[next] == '}') return [];
            return Placeholders(keys, prefix, start, end);
        }
        if (language is null || left.LastIndexOf('{') > left.LastIndexOf('}')) return [];
        var before = left.TrimEnd();
        var value = before.Length > 0 && ":=<>".Contains(before[^1]);

        List<TemplateCompletion> edits = [];
        foreach (var key in FieldKeys.Suggest(keys, prefix))
        {
            if (LanguageRegistry.Field(language, key) is not { } field) continue;
            edits.Add(value ? new(key, start, end, Placeholder(key)) : Compare(key, field, source, start, end));
        }
        return [.. edits];
    }

    private static TemplateCompletion Compare(string key, QueryField field, string source, int start, int end)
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

    private static TemplateCompletion[] Placeholders(IEnumerable<string> keys, string prefix, int start, int end)
    {
        var fields = FieldKeys.Suggest(keys, prefix, allowEmpty: true)
            .Select(key => new TemplateCompletion(key, start, end, Placeholder(key)));
        var specials = TemplateBody.Specials.Where(key => key.Contains(prefix, StringComparison.OrdinalIgnoreCase))
            .Select(key => new TemplateCompletion(key, start, end, "{{" + key + "}}", true));
        return [.. fields, .. specials];
    }

    private static string Placeholder(string key)
    {
        var quote = key.StartsWith('"') || key.IndexOfAny(['{', '}', '#']) >= 0 || TemplateBody.Specials.Contains(key);
        return "{{" + (quote ? JsonSerializer.Serialize(key) : key) + "}}";
    }
}
