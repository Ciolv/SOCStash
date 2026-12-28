// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace SOCStash.Core.Stashes;

// Offsets use UTF-16, as do the browser's textarea selection APIs. Zero denotes an unknown pair.
// A null sequence identifies a dynamic, unindexed placeholder.
public sealed record NoteReference(int Start, int Length, int? Seq, Guid? SectionId = null);

public sealed partial record Notebook(string Source, NoteReference[] References)
{
    [GeneratedRegex(@"\{\{((?:\\.|[^{}\\])*)\}\}")]
    private static partial Regex Placeholders();

    public static Notebook Literal(string source) => new(source, []);

    public static string Token(CapturedPair pair)
    {
        var key = pair.Key.Replace("\\", "\\\\", StringComparison.Ordinal)
            .Replace("{", "\\{", StringComparison.Ordinal).Replace("}", "\\}", StringComparison.Ordinal);
        return "{{" + key + "#" + pair.Position.ToString(CultureInfo.InvariantCulture) + "}}";
    }

    public static Notebook Parse(string source, IReadOnlyList<CapturedPair> pairs) =>
        Literal("").Edit(source, pairs);

    public Notebook Append(Notebook extra) => new(Source + extra.Source,
        [.. References, .. extra.References.Select(r => r with { Start = r.Start + Source.Length })]);

    // A deliberate picker choice can repair a dangling token, even if its visible text has not changed.
    public Notebook Insert(CapturedPair pair, int start, int end) => Insert(Token(pair), pair.Seq, start, end);

    public Notebook InsertMacro(string key, int start, int end)
    {
        if (!NoteMacros.IsKnown(key)) throw new ArgumentException("Unknown note placeholder.", nameof(key));
        return Insert("{{" + key + "}}", null, start, end);
    }

    public Notebook InsertSection(Guid sectionId, int start, int end) =>
        Insert("{{" + NoteMacros.SectionName + "}}", null, start, end, sectionId);

    private Notebook Insert(string token, int? seq, int start, int end, Guid? sectionId = null)
    {
        var shift = token.Length - (end - start);
        return new(Source[..start] + token + Source[end..],
        [
            .. References.Where(r => r.Start + r.Length <= start),
            new(start, token.Length, seq, sectionId),
            .. References.Where(r => r.Start >= end).Select(r => r with { Start = r.Start + shift })
        ]);
    }

    public bool Uses(int seq) => References.Any(reference => reference.Seq == seq);

    public bool Uses(Guid id) => References.Any(reference => reference.SectionId == id);

    public Notebook Relink(int fromSeq, int toSeq) =>
        new(Source, [.. References.Select(r => r.Seq == fromSeq ? r with { Seq = toSeq } : r)]);

    public bool SameContent(Notebook other) => Source == other.Source && References.SequenceEqual(other.References);

    // Reparse only edited tokens. A dangling reference must stay dangling after positions are reused.
    public Notebook Edit(string source, IReadOnlyList<CapturedPair> pairs, int? caret = null)
    {
        if (source == Source) return this;
        int left = 0, right = 0;
        int common = Math.Min(source.Length, Source.Length);
        int limit = caret ?? source.Length;
        while (left < common && left < limit && Source[left] == source[left]) left++;
        while (right < common - left && Source[^(right + 1)] == source[^(right + 1)]) right++;
        var existing = References.ToDictionary(reference => reference.Start);
        List<NoteReference> updated = [];
        foreach (Match match in Placeholders().Matches(source))
        {
            int start = match.Index;
            int end = start + match.Length;
            if (end <= left || start >= source.Length - right)
            {
                var old = end <= left ? start : start + Source.Length - source.Length;
                if (existing.TryGetValue(old, out var saved) && saved.Length == match.Length)
                    updated.Add(saved with { Start = start });
                continue;
            }

            var text = match.Groups[1].Value;
            var separator = text.LastIndexOf('#');
            int? seq = null;
            if (separator >= 0)
            {
                seq = 0;
                if (int.TryParse(text.AsSpan(separator + 1), NumberStyles.None, CultureInfo.InvariantCulture,
                        out var position) && position > 0 && position <= pairs.Count &&
                    pairs[position - 1] is { } pair && Token(pair) == match.Value)
                    seq = pair.Seq;
            }
            updated.Add(new(start, match.Length, seq));
        }
        return new(source, [.. updated]);
    }

    public Notebook Refresh(IReadOnlyList<CapturedPair> pairs)
    {
        if (References.Length == 0) return this;
        var current = pairs.ToDictionary(pair => pair.Seq);
        var builder = new StringBuilder();
        List<NoteReference> updated = [];
        int offset = 0;
        foreach (var reference in References)
        {
            builder.Append(Source, offset, reference.Start - offset);
            var token = reference.Seq is { } seq && current.TryGetValue(seq, out var pair)
                ? Token(pair) : Source.Substring(reference.Start, reference.Length);
            updated.Add(reference with { Start = builder.Length, Length = token.Length });
            builder.Append(token);
            offset = reference.Start + reference.Length;
        }
        builder.Append(Source, offset, Source.Length - offset);
        return new(builder.ToString(), [.. updated]);
    }

    public string? Resolve(Stash stash, string activeName)
    {
        var now = DateTimeOffset.Now;
        return Resolve(stash.Pairs, key => NoteMacros.Resolve(key, stash, activeName, now),
            id => stash.SubStashes.FirstOrDefault(section => section.Id == id)?.Name);
    }

    public string? Resolve(IReadOnlyList<CapturedPair> pairs, Func<string, string?>? special = null,
        Func<Guid, string?>? section = null)
    {
        var current = pairs.ToDictionary(pair => pair.Seq);
        var builder = new StringBuilder();
        int offset = 0;
        foreach (var reference in References)
        {
            builder.Append(Source, offset, reference.Start - offset);
            var value = reference.Seq is { } seq ? current.GetValueOrDefault(seq)?.Value :
                reference.SectionId is { } id ? section?.Invoke(id) :
                special?.Invoke(Source.Substring(reference.Start + 2, reference.Length - 4));
            if (value is null) return null;
            builder.Append(value);
            offset = reference.Start + reference.Length;
        }
        return builder.Append(Source, offset, Source.Length - offset).ToString();
    }

    public bool Valid(int captureCount)
    {
        int offset = 0;
        foreach (var reference in References)
        {
            if (reference.Start < offset || reference.Length < 4 || reference.Seq < 0 ||
                reference.Seq > captureCount || reference.Start > Source.Length - reference.Length) return false;
            var token = Source.AsSpan(reference.Start, reference.Length);
            if (!token.StartsWith("{{", StringComparison.Ordinal) || !token.EndsWith("}}", StringComparison.Ordinal))
                return false;
            if (reference.SectionId is { } id &&
                (id == Guid.Empty || reference.Seq is not null || !token.SequenceEqual("{{substash.name}}")))
                return false;
            offset = reference.Start + reference.Length;
        }
        return true;
    }
}
