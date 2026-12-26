// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Templates;

public enum ConflictAction { Undecided, Ignore, Rename, Replace }

public interface ITemplate<T>
{
    string Name { get; }
    T Renamed(string name);
    bool SameBodies(T other);
}

public sealed class ImportRow<T>(T source, T? target) where T : class, ITemplate<T>
{
    public T Source { get; } = source;
    public T? Target { get; } = target;
    public bool Conflict => Target is not null && !Duplicate;
    public bool Duplicate => Target is not null && Target.SameBodies(Source);
    public ConflictAction Decision { get; set; }
    public string Rename { get; set; } = source.Name;
}

public class ImportPlan<T>(T[] library, T[] incoming) where T : class, ITemplate<T>
{
    private readonly T[] _library = library;
    public ImportRow<T>[] Rows { get; } = incoming.Select(item =>
        new ImportRow<T>(item,
            library.FirstOrDefault(saved => QueryTemplate.SameName(item.Name, saved.Name)))).ToArray();

    public int Additions => Rows.Count(row => row.Target is null || row.Decision == ConflictAction.Rename);
    public int Replacements => Rows.Count(row => row.Decision == ConflictAction.Replace);
    public int Duplicates => Rows.Count(row => row.Duplicate);
    public int Ignored => Rows.Count(row => row.Decision == ConflictAction.Ignore);
    public int Conflicts => Rows.Count(row => row.Conflict);
    public bool Ready => Rows.All(row => !row.Conflict || row.Decision != ConflictAction.Undecided && ValidRename(row));

    public bool ValidRename(ImportRow<T> row) => row.Decision != ConflictAction.Rename ||
        QueryTemplate.ValidName(row.Rename) &&
        !_library.Any(saved => QueryTemplate.SameName(saved.Name, row.Rename)) &&
        !Rows.Any(other => other != row && QueryTemplate.SameName(row.Rename,
            other.Decision == ConflictAction.Rename ? other.Rename : other.Source.Name));

    public T[] Result()
    {
        if (!Ready) throw new InvalidOperationException();
        var result = _library.ToList();
        foreach (var row in Rows)
        {
            if (row.Target is null) result.Add(row.Source);
            else if (row.Decision == ConflictAction.Replace) result[result.IndexOf(row.Target)] = row.Source;
            else if (row.Decision == ConflictAction.Rename) result.Add(row.Source.Renamed(row.Rename.Trim()));
        }
        return [.. result];
    }
}

public sealed class TemplateReview(QueryTemplate[] library, QueryTemplate[] incoming)
    : ImportPlan<QueryTemplate>(library, incoming)
{
    public TemplateReview Refresh(QueryTemplate[] saved)
    {
        var next = new TemplateReview(saved, Rows.Select(row => row.Source).ToArray());
        foreach (var (old, current) in Rows.Zip(next.Rows))
        {
            if (!old.Conflict || old.Target != current.Target) continue;
            current.Decision = old.Decision;
            current.Rename = old.Rename;
        }
        foreach (var row in next.Rows.Where(row => !next.ValidRename(row)).ToArray())
            row.Decision = ConflictAction.Undecided;
        return next;
    }
}
