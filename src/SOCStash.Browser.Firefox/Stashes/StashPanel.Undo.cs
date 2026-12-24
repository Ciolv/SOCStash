// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Components;
using SOCStash.Browser.Common;
using SOCStash.Core.Stashes;

namespace SOCStash.Browser.Firefox.Stashes;

public partial class StashPanel
{
    [Inject] private TimeProvider Clock { get; set; } = null!;
    [CascadingParameter] private ToastCenter? SidebarToasts { get; set; }

    private ToastCenter? _localToasts;
    private ToastCenter Toasts => SidebarToasts ?? (_localToasts ??= new());

    private void AddUndo(Stash stash, CapturedPair pair)
    {
        if (_module is null) return;

        string Name() => DisplayLabel(FindStash(stash.Id) ?? stash);

        async Task RestoreAsync(ToastCenter.Entry entry)
        {
            if (!await FinishInterruptionAsync() || !Toasts.Remove(entry)) return;
            var result = await RemoveAsync("restorePair", stash.Id, pair);
            if (result is not null) Toasts.Show(Format("pairRestored", Name()));
            _focusTarget = StashControlId(stash.Id);
        }

        Toasts.OfferUndo(stash.Id, () => Format("pairDeleted", pair.Key, pair.Value, Name()),
            Label("pairUndo"), EventCallback.Factory.Create<ToastCenter.Entry>(this, RestoreAsync));
    }
}
