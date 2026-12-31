// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;

namespace SOCStash.Core.Templates;

public static class QueryRecommendations
{
    public static QueryTemplate[] Suggest(IEnumerable<QueryTemplate> templates, LanguageContext language, Stash stash,
        CaptureInsights? insights, string group)
    {
        var usage = (insights?.Counts ?? []).Where(row => row.Group == group && row.Query)
            .GroupBy(row => row.Key).ToDictionary(set => set.Key, set => set.Sum(row => (long)row.Total));
        var keys = stash.Pairs.Select(pair => pair.Key).ToHashSet(StringComparer.Ordinal);
        return [.. templates.Select(source =>
            {
                var bodies = source.EligibleBodies(language.PoolMembers)
                    .Where(body => LanguageRegistry.Labels.ContainsKey(body.LanguageId)).ToArray();
                var preferred = Array.Find(bodies, body => body.LanguageId == language.EffectiveId);
                var fill = preferred is null ? bodies.Select(Fill).DefaultIfEmpty().Max() : Fill(preferred);
                return (source, available: bodies.Length > 0, preferred, fill);
            })
            .Where(item => item.available)
            .OrderByDescending(item => item.fill.Complete)
            .ThenByDescending(item => item.preferred is not null)
            .ThenByDescending(item => usage.GetValueOrDefault(item.source.LocalId))
            .ThenByDescending(item => item.fill.Fraction)
            .ThenBy(item => item.source.Name, StringComparer.OrdinalIgnoreCase)
            .Take(3).Select(item => item.source)];

        (bool Complete, double Fraction) Fill(TemplateBody body)
        {
            if (body.Parse() is not { } parsed) return (false, 0);
            var fields = parsed.Where(item => item.Key is not null && !TemplateBody.IsSpecial(item.Source, item.Key))
                .Select(item => item.Key!).Distinct().ToArray();
            var matched = fields.Count(keys.Contains);
            return (matched == fields.Length, fields.Length == 0 ? 1 : (double)matched / fields.Length);
        }
    }
}
