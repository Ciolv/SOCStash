// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.JSInterop;
using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;

namespace SOCStash.Firefox.Stashes;

public partial class StashPanel
{
    public sealed record PoolNotice(string Key, string[] Args);
    private sealed record Review(GroupImportReview.PatternRow[] Patterns, int? IdleMinutes, string? Error,
        GroupImportReview.PoolRow[] Rows, PoolNotice[] Notices, bool Complete, string? Location, string Mode);

    private LanguagePool[] _pools = [];
    private PoolDraft? _poolDraft;
    private LanguagePool? _deletingPool;
    private string? _poolError;
    private string? _overrideError;
    private PoolNotice[] _poolNotices = [];
    private string _poolId = "";
    private bool _languageFailed;

    private LanguageContext ActiveLanguage
    {
        get
        {
            var active = _state?.Stashes.FirstOrDefault(stash => stash.Id == _state.ActiveId);
            var poolId = _groups.FirstOrDefault(group => group.Id == _activeGroup)?.PoolId;
            return _languageFailed ? new(null, []) : LanguageContext.Resolve(_pools, poolId, active?.LanguageOverrideId);
        }
    }

    private string DefaultLanguageLabel(LanguageContext language)
    {
        var poolId = _groups.FirstOrDefault(group => group.Id == _activeGroup)?.PoolId;
        var pool = _pools.FirstOrDefault(item => item.Id == poolId);
        var label = ShortLanguage(language.EffectiveId);
        return pool is null ? label : $"{pool.Name} · {label}";
    }

    private async Task<LanguageContext> ReadLanguageAsync()
    {
        if (!await RefreshSnapshotAsync()) throw new JSException("Unable to read languages.");
        return ActiveLanguage;
    }

    private void RefreshLanguages(GroupView? view)
    {
        _pools = view?.Pools ?? [];
        _languageFailed = view?.Failed == true;
        if (view?.Notices is { Length: > 0 } notices) _poolNotices = notices;
    }

    private string FormatNotices(PoolNotice[] notices) =>
        string.Join(" ", notices.Select(n => Format(n.Key, GroupImportReview.NoticeArgs(n))));

    private string ShortLanguage(string? id) => id == "kql" ? "KQL" : Registered(id);

    private string Registered(string? id) =>
        id is not null && LanguageRegistry.Labels.TryGetValue(id, out var value) ? value : Label("poolNoDefault");

    private IEnumerable<Group> Assigned(LanguagePool pool) => _groups.Where(g => g.PoolId == pool.Id);
    private string UsedBy(LanguagePool pool) => string.Join(", ", Assigned(pool).Select(GroupDescription));
    private static string GroupDescription(Group group) =>
        group.Alias is null ? group.Pattern : $"{group.Alias} ({group.Pattern})";
    private string MemberLabels(LanguagePool pool) => string.Join(", ", pool.Members.Select(Registered));

    private void EditPool(LanguagePool? pool = null)
    {
        CancelPool();
        _poolDraft = new(pool);
    }

    private void CancelPool()
    {
        _poolDraft = null;
        _deletingPool = null;
        _poolError = null;
    }

    private async Task SavePoolAsync()
    {
        if (_poolDraft is not { } draft) return;
        var next = draft.Save(_pools);
        if (next is null)
        {
            _poolError = Label(draft.Members.Count > 0 && draft.DefaultId is null ? "poolRequired" : "poolInvalid");
            return;
        }
        await WritePoolAsync(draft.Original, next);
    }

    private Task WritePoolAsync(LanguagePool? original, LanguagePool? next) => RunGroupAsync(async () =>
    {
        try
        {
            var expected = original is null ? [] : Assigned(original).Select(g => g.Id).ToArray();
            await _module!.InvokeVoidAsync("changePool", original, next, expected);
            CancelPool();
            await RefreshStashes();
        }
        catch (JSException)
        {
            _poolError = Label("poolFailed");
        }
    });

    private Task ChooseLanguageAsync(Stash target, string? value) => RunGroupAsync(async () =>
    {
        _overrideError = null;
        try
        {
            var saved = await _module!.InvokeAsync<bool>("changeLanguage", target.Id, target.CreationUrl,
                target.LanguageOverrideId, string.IsNullOrEmpty(value) ? null : value);
            if (!saved) _overrideError = Label("poolFailed");
        }
        catch (JSException)
        {
            _overrideError = Label("poolFailed");
        }
        await RefreshStashes();
    });

    private Task DecideAsync(string id, string decision) => RunGroupAsync(async () =>
    {
        _review = await GroupCallAsync<Review>("decidePool", id, decision);
    });
}
