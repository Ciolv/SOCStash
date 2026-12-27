// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Languages;

public sealed record PoolChoices(string PoolId, string[] Choices);

public sealed record LanguageContext(string? EffectiveId, string[]? PoolMembers)
{
    public string[] Choices { get; private init; } = [];
    public string? OverrideId { get; private init; }

    /// <summary>Compute choices once per settings snapshot. The empty ID denotes unassigned stashes.</summary>
    public static PoolChoices[] ChoiceTable(LanguagePool[] pools) =>
    [
        new("", Resolve(pools, null, null).Choices),
        .. pools.Select(pool => new PoolChoices(pool.Id, Resolve([pool], pool.Id, null).Choices))
    ];

    public static LanguageContext Resolve(LanguagePool[] pools, string? poolId, string? languageOverrideId)
    {
        var assigned = Array.Find(pools, pool => pool.Id == poolId);
        var choices = (assigned?.Members ?? pools.SelectMany(pool => pool.Members))
            .Where(LanguageRegistry.Labels.ContainsKey).Distinct(StringComparer.Ordinal).ToArray();
        var selected = choices.Contains(languageOverrideId) ? languageOverrideId : null;
        var inherited = choices.Contains(assigned?.DefaultId) ? assigned?.DefaultId : null;
        return new(selected ?? inherited, assigned is null ? null : choices)
        {
            Choices = choices,
            OverrideId = selected
        };
    }
}

public sealed record LanguageEdit(string? ExpectedUrl, string? ExpectedOverride, string? Id, string[] Eligible)
{
    public StashState? Apply(StashState state, Guid stashId)
    {
        var current = state.Stashes.FirstOrDefault(stash => stash.Id == stashId);
        if (current is null || current.CreationUrl != ExpectedUrl || current.LanguageOverrideId != ExpectedOverride ||
            (Id is not null && (!LanguageRegistry.Labels.ContainsKey(Id) || !Eligible.Contains(Id))))
            return null;

        if (Id == current.LanguageOverrideId) return state;
        var changed = current with { LanguageOverrideId = Id };
        return state with { Stashes = state.Stashes.Select(stash => stash.Id == stashId ? changed : stash).ToArray() };
    }
}
