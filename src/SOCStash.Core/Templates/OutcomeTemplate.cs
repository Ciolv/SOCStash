// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Globalization;
using System.Text;
using SOCStash.Core.Stashes;

namespace SOCStash.Core.Templates;

public sealed record OutcomeTemplate(string Name, string Body, string[] Groups) : ITemplate<OutcomeTemplate>
{
    public OutcomeTemplate Renamed(string name) => this with { Name = name };
    public bool SameBodies(OutcomeTemplate other) =>
        Body == other.Body &&
        Groups.Order(StringComparer.Ordinal).SequenceEqual(other.Groups.Order(StringComparer.Ordinal));

    public bool Eligible(string? pattern) =>
        Groups.Length == 0 || !string.IsNullOrEmpty(pattern) && Groups.Contains(pattern, StringComparer.Ordinal);

    public bool HasNoRequiredFields() =>
        Error() is null && Prepare(new(Guid.Empty, 0, default, [])).Problem is null;

    public bool CanDefault(string pattern) => Eligible(pattern) && HasNoRequiredFields();

    public bool HasName(string name) => TemplateName.Same(Name, name);

    public bool MatchesDefault(string? name, string pattern) =>
        name is not null && HasName(name) && CanDefault(pattern);

    public string? Error(IEnumerable<OutcomeTemplate>? others = null)
    {
        if (Name is null || !TemplateName.IsValid(Name)) return "tplNameError";
        if (Groups is null || Groups.Any(string.IsNullOrWhiteSpace) ||
            Groups.Distinct(StringComparer.Ordinal).Count() != Groups.Length) return "outcomeFile";
        if (string.IsNullOrWhiteSpace(Body) || !TemplateBody.WithinSizeLimit(Body)) return "tplBodyError";
        _ = new TemplateBody("", Body).ReadParts(out int length);
        if (length != Body.Length) return "outcomeSyntax";
        return others?.Any(other => TemplateName.Same(Name, other.Name)) == true ? "tplNameError" : null;
    }

    public (Notebook? Draft, string? Problem) Bind(Stash stash) => Prepare(stash).Bind();

    public OutcomePlan Prepare(Stash stash)
    {
        var parts = new TemplateBody("", Body).ReadParts(out int length);
        if (length != Body.Length) return new(stash, [], Body[length..]);
        var groups = stash.Pairs.GroupBy(pair => pair.Key, StringComparer.Ordinal)
            .ToDictionary(g => g.Key, g => (
                Display: g.OrderBy(pair => pair.Position).ToArray(),
                Newest: g.OrderByDescending(pair => pair.Seq).ToArray()), StringComparer.Ordinal);
        List<QueryPart> choices = [];
        foreach (var (source, key) in parts)
        {
            var quoted = source.StartsWith("{{\"", StringComparison.Ordinal);
            if (key is null || (!quoted && (key == "notes" || NoteMacros.IsKnown(key))))
            {
                choices.Add(new(source, key, []));
                continue;
            }

            var separator = quoted ? -1 : key.LastIndexOf('#');
            var occurrence = 1;
            var indexed = separator >= 0;
            if (indexed && !int.TryParse(key.AsSpan(separator + 1), NumberStyles.None,
                CultureInfo.InvariantCulture, out occurrence)) return new(stash, [], source);
            var field = indexed ? key[..separator] : key;
            if (!groups.TryGetValue(field, out var matches) || occurrence < 1 || occurrence > matches.Display.Length)
                return new(stash, [], source);
            // Indexed references count in display order, while the chooser lists the latest capture first.
            choices.Add(new(source, key, indexed ? [matches.Display[occurrence - 1]] : matches.Newest));
        }
        return new(stash, [.. choices], null);
    }
}

public sealed class OutcomePlan(Stash stash, QueryPart[] parts, string? problem)
{
    public QueryPart[] Parts { get; } = parts;
    public string? Problem { get; } = problem;

    // Only the template is parsed. Existing notes keep their original sequence bindings, including dangling ones.
    public (Notebook? Draft, string? Problem) Bind(bool append = false)
    {
        if (Problem is not null) return (null, Problem);
        var builder = new StringBuilder();
        List<NoteReference> references = [];
        foreach (var part in Parts)
        {
            var (source, key, matches) = part;
            if (key is null)
            {
                builder.Append(source.Replace("\\{{", "{{", StringComparison.Ordinal));
                continue;
            }

            if (matches.Length == 0 && key == "notes")
            {
                if (stash.Notes is { } notes)
                {
                    if (builder.Length + notes.Source.Length > 1_048_576) return (null, source);
                    foreach (var note in notes.References)
                        references.Add(note with { Start = builder.Length + note.Start });
                    builder.Append(notes.Source);
                }
                continue;
            }
            if (matches.Length == 0)
            {
                references.Add(new(builder.Length, source.Length, null));
                builder.Append(source);
                continue;
            }

            if (part.Ambiguous && !matches.Any(match => match.Seq == part.Choice)) return (null, source);
            var pair = part.Selected;
            var token = Notebook.Token(pair);
            references.Add(new(builder.Length, token.Length, pair.Seq));
            builder.Append(token);
        }
        Notebook draft = new(builder.ToString(), [.. references]);
        if (append && stash.Notes is { Source.Length: > 0 } original)
            draft = original.Append(Notebook.Literal("\n\n")).Append(draft);
        return (draft, null);
    }
}
