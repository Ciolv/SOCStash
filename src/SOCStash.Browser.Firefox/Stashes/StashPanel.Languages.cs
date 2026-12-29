// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.JSInterop;
using SOCStash.Browser.Common;
using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;

namespace SOCStash.Browser.Firefox.Stashes;

public partial class StashPanel
{
    public sealed partial class GroupSession
    {
        internal sealed record ImportData(GroupImportReview.PatternRow[] Patterns, string? Error,
            GroupImportReview.PoolRow[] Rows, PoolNotice[] Notices, bool Complete, string? Location);

        internal LanguagePool[] Pools = [];
        internal PoolDraft? PoolDraft;
        internal LanguagePool? DeletingPool;
        internal string? PoolError;
        internal string? OverrideError;
        internal PoolNotice[] PoolNotices = [];
        internal string PoolId = "";
        internal bool LanguageFailed;

        internal LanguageContext ActiveLanguage
        {
            get
            {
                var active = panel._state?.Stashes.FirstOrDefault(stash => stash.Id == panel._state.ActiveId);
                return LanguageFailed ? new(null, []) :
                    LanguageContext.Resolve(Pools, ActivePool?.Id, active?.LanguageOverrideId);
            }
        }

        internal LanguagePool? ActivePool
        {
            get
            {
                var poolId = Groups.FirstOrDefault(group => group.Id == ActiveGroup)?.PoolId;
                return Pools.FirstOrDefault(item => item.Id == poolId);
            }
        }

        internal async Task<LanguageContext> ReadLanguageAsync()
        {
            if (!await panel.RefreshSnapshotAsync()) throw new JSException("Unable to read languages.");
            return ActiveLanguage;
        }

        internal void RefreshLanguages(GroupView? view)
        {
            Pools = view?.Pools ?? [];
            LanguageFailed = view?.Failed == true;
            if (view?.Notices is { Length: > 0 } notices) PoolNotices = notices;
        }

        internal string FormatNotices(PoolNotice[] notices) =>
            string.Join(" ", notices.Select(n => panel.Format(n.Key, GroupImportReview.NoticeArgs(n))));

        internal string Registered(string? id) =>
            id is not null && LanguageRegistry.Labels.TryGetValue(id, out var value)
                ? value : panel.Label("poolNoDefault");

        internal IEnumerable<Group> Assigned(LanguagePool pool) => Groups.Where(g => g.PoolId == pool.Id);
        internal string UsedBy(LanguagePool pool) => string.Join(", ", Assigned(pool).Select(GroupDescription));
        internal string GroupDescription(Group group) =>
            group.Alias is null ? group.Pattern : $"{group.Alias} ({group.Pattern})";

        internal void EditPool(LanguagePool? pool = null)
        {
            CancelPool();
            PoolDraft = new(pool);
        }

        internal void CancelPool()
        {
            PoolDraft = null;
            DeletingPool = null;
            PoolError = null;
        }

        internal async Task SavePoolAsync()
        {
            if (PoolDraft is not { } draft) return;
            var next = draft.Save(Pools);
            if (next is null)
            {
                PoolError = panel.Label(draft.Members.Count > 0 && draft.DefaultId is null
                    ? "poolRequired" : "poolInvalid");
                return;
            }
            await WritePoolAsync(draft.Original, next);
        }

        internal Task WritePoolAsync(LanguagePool? original, LanguagePool? next) => RunGroupAsync(async () =>
        {
            try
            {
                var expected = original is null ? [] : Assigned(original).Select(g => g.Id).ToArray();
                await panel._module!.InvokeVoidAsync("changePool", original, next, expected);
                CancelPool();
                await panel.RefreshStashes();
            }
            catch (JSException)
            {
                PoolError = panel.Label("poolFailed");
            }
        });

        internal Task ChooseLanguageAsync(Stash target, string? value) => RunGroupAsync(async () =>
        {
            OverrideError = null;
            try
            {
                var saved = await panel._module!.InvokeAsync<bool>("changeLanguage", target.Id, target.CreationUrl,
                    target.LanguageOverrideId, string.IsNullOrEmpty(value) ? null : value);
                if (!saved) OverrideError = panel.Label("poolFailed");
            }
            catch (JSException)
            {
                OverrideError = panel.Label("poolFailed");
            }
            await panel.RefreshStashes();
        });

        internal Task DecideAsync(string id, string decision) => RunGroupAsync(async () =>
        {
            Review = await GroupCallAsync<ImportData>("decidePool", id, decision);
        });
    }
}
