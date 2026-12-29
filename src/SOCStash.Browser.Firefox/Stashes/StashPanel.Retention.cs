// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Globalization;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using SOCStash.Browser.Common;
using SOCStash.Core.Stashes;

namespace SOCStash.Browser.Firefox.Stashes;

public partial class StashPanel
{
    private string _retentionText = StashCommands.DefaultIdleMinutes.ToString(CultureInfo.CurrentCulture);
    private string? _retentionError;
    private TransferNotice.Result? _retentionSuccess;
    private bool _retentionDirty;
    private int _idleMinutes = StashCommands.DefaultIdleMinutes;
    private int? _confirmRetention;
    private readonly StashExpiry _expiry = new();

    private string[] RemoveUnavailableStashControls(StashState state)
    {
        if (_state is null) return [];

        var retained = state.Stashes.Select(stash => stash.Id).ToHashSet();
        var removed = _state.Stashes.Select(stash => stash.Id).Where(id => !retained.Contains(id)).ToArray();
        if (removed.Length == 0) return [];

        if (_edit is { } edit && !retained.Contains(edit.StashId)) _edit = null;
        if (_rename is { } rename && !retained.Contains(rename.StashId)) _rename = null;
        if (_urlDraft is { } urlDraft && !retained.Contains(urlDraft.Id)) _urlDraft = null;
        if (_clearUrl is { } url && !retained.Contains(url.Id))
        {
            _clearUrl = null;
            _focusTarget = "stash-new";
        }
        if (_confirmClear is { } clear && !retained.Contains(clear.Id))
        {
            _confirmClear = null;
            _focusTarget = "stash-new";
        }
        if (_removeReferenced is not null && !retained.Contains(_warnedStash))
        {
            _removeReferenced = null;
            _focusTarget = "stash-new";
        }
        if (_confirmDelete is { } deletion && !retained.Contains(deletion.Id))
        {
            _confirmDelete = null;
            _focusTarget = "stash-new";
            if (!_busy) _error = Label("stashDeleteMissing");
        }
        if (_inspectedStash is { } inspected && !retained.Contains(inspected)) _inspectedStash = null;
        foreach (var id in removed) Toasts.Forget(id);

        if (_copyStash is { } copied && !retained.Contains(copied))
        {
            CancelCopyFeedback();
        }

        return removed.Select(id => id.ToString()).ToArray();
    }

    private static string PinControlId(Guid id) => $"pin-{id}";

    private void ReadRetention(int? minutes)
    {
        if (minutes is not { } value) return;
        _idleMinutes = value;
        if (!_retentionDirty) _retentionText = value.ToString(CultureInfo.CurrentCulture);
    }

    private void EditRetention(ChangeEventArgs args)
    {
        _retentionText = args.Value?.ToString() ?? "";
        _retentionDirty = true;
        _retentionSuccess = null;
        _retentionError = null;
    }

    private async Task SaveRetentionAsync()
    {
        if (_busy || _module is null) return;
        if (!int.TryParse(_retentionText, NumberStyles.Integer, CultureInfo.CurrentCulture, out var minutes) ||
            !StashCommands.IsValidIdleMinutes(minutes))
        {
            _retentionError = Format("stashRetentionInvalid",
                StashCommands.MinimumIdleMinutes, StashCommands.MaximumIdleMinutes);
            return;
        }
        if (!await FinishInterruptionAsync()) return;

        _retentionError = null;
        _retentionSuccess = null;
        if (minutes < _idleMinutes) _confirmRetention = minutes;
        else await ApplyRetentionAsync(minutes);
    }

    private void CancelRetention()
    {
        _confirmRetention = null;
        _focusTarget = "stash-idle-minutes";
    }

    private async Task ApplyRetentionAsync(int minutes)
    {
        if (_busy || _module is not { } module) return;
        if (_confirmRetention is not null) CancelRetention();
        _busy = true;
        try
        {
            await module.InvokeVoidAsync("saveRetention", minutes);
            _retentionDirty = false;
            ReadRetention(minutes);
            _retentionSuccess = new(Label("stashRetentionSaved"));
        }
        catch (JSException)
        {
            _retentionError = Label("stashFailed");
        }
        finally
        {
            await RefreshStashes();
            _busy = false;
        }
    }

    private async Task PinAsync(Guid id, bool pinned)
    {
        if (_busy || _module is not { } module || !await FinishInterruptionAsync() || FindStash(id) is null)
            return;

        _busy = true;
        _error = null;
        try
        {
            var result = await module.InvokeAsync<Snapshot>("pin", id.ToString(), pinned);
            if (result.Status is not ("Saved" or "Missing")) _error = Label("stashFailed");
        }
        catch (JSException)
        {
            _error = Label("stashFailed");
        }
        finally
        {
            await RefreshStashes();
            _busy = false;
            if (FindStash(id) is not null) _focusTarget = PinControlId(id);
        }
    }
}
