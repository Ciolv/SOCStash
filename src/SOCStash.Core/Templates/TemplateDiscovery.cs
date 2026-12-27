// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Templates;

public static class TemplateDiscovery
{
    public static IEnumerable<T> ByName<T>(IEnumerable<T> items) where T : ITemplate<T> =>
        items.OrderBy(item => item.Name, StringComparer.CurrentCultureIgnoreCase);

    public static IEnumerable<T> Filter<T>(IEnumerable<T> items, string search) where T : ITemplate<T>
    {
        var term = search.Trim();
        return items.Where(item => item.Name.Contains(term, StringComparison.OrdinalIgnoreCase));
    }

    public static T[] Search<T>(IEnumerable<T> eligible, string search,
        IReadOnlyDictionary<T, int>? sessionCopies = null) where T : class, ITemplate<T>
    {
        var term = search.Trim();
        if (term.Length == 0)
        {
            var sorted = ByName(eligible);
            if (sessionCopies is not null)
                sorted = sorted.OrderByDescending(item => sessionCopies.GetValueOrDefault(item));
            return sorted.Take(3).ToArray();
        }

        const StringComparison comparison = StringComparison.OrdinalIgnoreCase;
        return Filter(eligible, term)
            .OrderByDescending(item => item.Name.Equals(term, comparison))
            .ThenByDescending(item => item.Name.StartsWith(term, comparison))
            .ThenBy(item => item.Name, StringComparer.CurrentCultureIgnoreCase)
            .Take(10).ToArray();
    }
}
