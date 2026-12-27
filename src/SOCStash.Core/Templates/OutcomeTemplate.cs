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

    // Only the template is parsed. Existing notes keep their original sequence bindings, including dangling ones.
    public (Notebook? Draft, string? Problem) Bind(Stash stash)
    {
        var parts = new TemplateBody("", Body).ReadParts(out int length);
        if (length != Body.Length) return (null, Body[length..]);
        var groups = stash.Pairs.GroupBy(pair => pair.Key, StringComparer.Ordinal)
            .ToDictionary(g => g.Key, g => g.OrderBy(pair => pair.Position).ToArray(), StringComparer.Ordinal);
        var builder = new StringBuilder();
        List<NoteReference> references = [];
        foreach (var (source, key) in parts)
        {
            if (key is null)
            {
                builder.Append(source.Replace("\\{{", "{{", StringComparison.Ordinal));
                continue;
            }

            var quoted = source.StartsWith("{{\"", StringComparison.Ordinal);
            if (!quoted && key == "notes")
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
            if (!quoted && NoteMacros.IsKnown(key))
            {
                references.Add(new(builder.Length, source.Length, null));
                builder.Append(source);
                continue;
            }

            var separator = quoted ? -1 : key.LastIndexOf('#');
            var occurrence = 1;
            var indexed = separator >= 0;
            if (indexed && !int.TryParse(key.AsSpan(separator + 1), NumberStyles.None,
                CultureInfo.InvariantCulture, out occurrence)) return (null, source);
            var field = indexed ? key[..separator] : key;
            if (!groups.TryGetValue(field, out var matches) || (!indexed && matches.Length != 1) ||
                occurrence < 1 || occurrence > matches.Length) return (null, source);
            var pair = matches[occurrence - 1];
            var token = Notebook.Token(pair);
            references.Add(new(builder.Length, token.Length, pair.Seq));
            builder.Append(token);
        }
        return (new(builder.ToString(), [.. references]), null);
    }
}
