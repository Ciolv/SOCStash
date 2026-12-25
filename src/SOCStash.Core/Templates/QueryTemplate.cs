// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Serialization;
using SOCStash.Core.Languages;

namespace SOCStash.Core.Templates;

[method: JsonConstructor]
public sealed record QueryTemplate(string Name, TemplateBody[] Bodies) : ITemplate<QueryTemplate>
{
    // Older libraries have no ID. Give each existing name a repeatable local identity until its next write.
    public string LocalId { get; init; } = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Name)));

    public QueryTemplate Renamed(string name) => this with { Name = name };

    public QueryTemplate(string name, string languageId, string body) : this(name, [new(languageId, body)]) { }

    public static bool SameName(string left, string right) =>
        string.Equals(left.Trim(), right.Trim(), StringComparison.OrdinalIgnoreCase);

    public static bool ValidName(string name) =>
        name.Trim().EnumerateRunes().Count() is >= 1 and <= 64 && name == name.ReplaceLineEndings("");

    public string? Error(IEnumerable<QueryTemplate> others, IEnumerable<string> supported)
    {
        if (!ValidName(Name) || others.Any(other => SameName(Name, other.Name))) return "tplNameError";
        if (Bodies.Length == 0) return "tplLanguageError";
        HashSet<string> ids = new(StringComparer.Ordinal);
        foreach (var body in Bodies)
        {
            if (!ids.Add(body.LanguageId)) return "tplLanguageError";
            if (body.Error(supported) is { } error) return error;
        }
        return null;
    }

    public bool Eligible(string[]? members) => Bodies.Any(body => Included(body, members));

    public TemplateBody[] EligibleBodies(string[]? members) =>
        Bodies.Where(body => Included(body, members)).ToArray();

    private static bool Included(TemplateBody body, string[]? members) =>
        members is null || members.Contains(body.LanguageId, StringComparer.Ordinal);

    public TemplateBody? SelectBody(LanguageContext context)
    {
        var eligible = EligibleBodies(context.PoolMembers);
        if (context.EffectiveId is null) return eligible.Length == 1 ? eligible[0] : null;
        return Array.Find(eligible, body => body.LanguageId == context.EffectiveId);
    }

    public QueryTemplate? Without(string languageId)
    {
        var remaining = Bodies.Where(body => body.LanguageId != languageId).ToArray();
        return remaining.Length == 0 ? null : this with { Bodies = remaining };
    }

    private IOrderedEnumerable<TemplateBody> Ordered() =>
        Bodies.OrderBy(body => body.LanguageId, StringComparer.Ordinal);

    public bool SameBodies(QueryTemplate other) => Ordered().SequenceEqual(other.Ordered());

    public bool Equals(QueryTemplate? other) => other is not null && Name == other.Name && SameBodies(other);

    public override int GetHashCode()
    {
        var hash = new HashCode();
        hash.Add(Name);
        foreach (var body in Ordered()) hash.Add(body);
        return hash.ToHashCode();
    }
}
