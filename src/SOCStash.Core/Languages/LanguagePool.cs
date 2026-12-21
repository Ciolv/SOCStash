// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Collections.Frozen;

namespace SOCStash.Core.Languages;

public static class LanguageRegistry
{
    public static IReadOnlyDictionary<string, string> Labels { get; } = new Dictionary<string, string>
    {
        ["kql"] = "Kibana Query Language",
        ["lucene"] = "Lucene",
        ["esql"] = "ES|QL"
    }.ToFrozenDictionary(StringComparer.Ordinal);
}

public sealed record LanguagePool(string Id, string Name, string[] Members, string? DefaultId);

public sealed class PoolDraft(LanguagePool? saved = null)
{
    private readonly HashSet<string> _members = [.. saved?.Members ?? []];
    private string? _selected = saved?.DefaultId;

    public string Name { get; set; } = saved?.Name ?? "";
    public string? DefaultId => _members.Count == 1 ? _members.Single() : _selected;
    public IReadOnlySet<string> Members => _members;
    public LanguagePool? Original { get; } = saved;

    public void Toggle(string id, bool enabled)
    {
        if (enabled && LanguageRegistry.Labels.ContainsKey(id)) _members.Add(id);
        else if (_members.Remove(id) && _selected == id) _selected = null;
    }

    public void Select(string id)
    {
        if (_members.Contains(id)) _selected = id;
    }

    public LanguagePool? Save(IEnumerable<LanguagePool> existing)
    {
        var trimmed = Name.Trim();
        if (trimmed.Length is < 1 or > 64 || Name.ReplaceLineEndings("\n").Contains('\n') ||
            existing.Any(pool => pool.Id != Original?.Id &&
                string.Equals(pool.Name, trimmed, StringComparison.OrdinalIgnoreCase)) ||
            (_members.Count > 0 && DefaultId is null) || _members.Any(id => !LanguageRegistry.Labels.ContainsKey(id)))
            return null;

        return new(Original?.Id ?? Guid.NewGuid().ToString(), trimmed, [.. _members], DefaultId);
    }
}
