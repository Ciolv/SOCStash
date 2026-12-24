// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Components.Web;
using Microsoft.JSInterop;
using SOCStash.Core.Stashes;

namespace SOCStash.Browser.Firefox.Stashes;

public partial class StashPanel
{
    private DeleteConfirmation? _confirmDelete;

    private static string DeleteControlId(Guid id) => $"delete-stash-{id}";

    private async Task RequestDeleteAsync(Guid id)
    {
        if (_busy || _confirmDelete is not null || !await FinishInterruptionAsync(id) ||
            !await RefreshSnapshotAsync()) return;

        if (FindStash(id) is not { } stash)
        {
            _error = Label("stashDeleteMissing");
            return;
        }

        _error = null;
        _confirmClear = null;
        _confirmDelete = new(stash.Id, DisplayLabel(stash),
            new(stash.Name, stash.Pinned, stash.Pairs, _state?.ActiveId == id,
                stash.CreationUrl, stash.CreationUrlSource));
    }

    private void DeleteKeyDown(KeyboardEventArgs args)
    {
        if (args.Key == "Escape") CancelDelete();
    }

    private void CancelDelete()
    {
        if (_busy || _confirmDelete is not { } confirmation) return;
        _confirmDelete = null;
        if (HasStashDraft(confirmation.Id)) _menuOwner = null;
        _focusTarget = DeleteReturnFocus(confirmation.Id);
    }

    private async Task ConfirmDeleteAsync(DeleteConfirmation confirmation)
    {
        if (_busy || _confirmDelete != confirmation || _module is not { } module) return;

        _busy = true;
        _error = _notice = null;
        _noticeVersion++;
        Snapshot? result = null;
        try
        {
            result = await module.InvokeAsync<Snapshot?>("deleteStash", confirmation.Id.ToString(),
                confirmation.Expected);
        }
        catch (JSException)
        {
            // A rejected reply is not proof of a failed commit. Refresh rather than retrying.
        }
        finally
        {
            _confirmDelete = null;
            try
            {
                await RefreshStashes();
            }
            finally
            {
                _busy = false;
            }
        }

        if (result?.Status == "Saved")
        {
            if (result.Initialized)
                AnnounceCreation(result.State);
            else
            {
                _notice = Format("stashDeleted", confirmation.Label);
                _ = ClearNoticeAsync(++_noticeVersion);
            }
            _focusTarget = result.Initialized && _state?.ActiveId == result.State.ActiveId
                ? $"select-{result.State.ActiveId}"
                : "stash-new";
            return;
        }

        _error = Label(result?.Status switch
        {
            "Missing" => "stashDeleteMissing",
            "Conflict" => "stashDeleteChanged",
            _ => "stashFailed"
        });
        _focusTarget = FindStash(confirmation.Id) is null ? "stash-new" : DeleteReturnFocus(confirmation.Id);
    }

    private bool HasStashDraft(Guid id) =>
        _edit?.StashId == id || _rename?.StashId == id || _urlDraft?.Id == id;

    private string DeleteReturnFocus(Guid id) =>
        _edit?.StashId == id ? "stash-pair-draft" :
        _rename?.StashId == id ? "stash-name-draft" :
        _urlDraft?.Id == id ? UrlInputId(id) : DeleteControlId(id);

    private sealed record DeleteConfirmation(Guid Id, string Label, StashDeletion Expected);
}
