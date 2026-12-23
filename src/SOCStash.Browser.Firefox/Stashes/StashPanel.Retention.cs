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
    private CancellationTokenSource? _expiryRefresh;

    private string[] RemoveUnavailableStashControls(StashState state)
    {
        if (_state is null) return [];

        var retained = state.Stashes.Select(stash => stash.Id).ToHashSet();
        var removed = _state.Stashes.Select(stash => stash.Id).Where(id => !retained.Contains(id)).ToArray();
        if (removed.Length == 0) return [];

        if (_edit is { } edit && !retained.Contains(edit.StashId)) _edit = null;
        if (_rename is { } rename && !retained.Contains(rename.StashId)) _rename = null;
        if (_urlDraft is { } urlDraft && !retained.Contains(urlDraft.Id)) _urlDraft = null;
        if (_confirmClear is { } clear && !retained.Contains(clear.Id)) _confirmClear = null;
        if (_confirmDelete is { } deletion && !retained.Contains(deletion.Id))
        {
            _confirmDelete = null;
            _focusTarget = "stash-new";
            if (!_busy) _error = Label("stashDeleteMissing");
        }
        if (_inspectedStash is { } inspected && !retained.Contains(inspected)) _inspectedStash = null;
        foreach (var entry in _undo.Where(entry => !retained.Contains(entry.StashId)).ToArray())
            RemoveUndo(entry);

        if (_copyStash is { } copied && !retained.Contains(copied))
        {
            CancelCopyFeedback();
            _copyNotice = _copyError = null;
        }

        return removed.Select(id => id.ToString()).ToArray();
    }

    private void ScheduleExpiry(DateTimeOffset? expiresAt)
    {
        StopExpiryRefresh();
        if (expiresAt is not { } deadline) return;

        _expiryRefresh = new CancellationTokenSource();
        var lifetime = _expiryRefresh.Token;
        // The last instant of the configured duration is still eligible.
        var delay = deadline - Clock.GetUtcNow() + TimeSpan.FromMilliseconds(1);
        var milliseconds = Math.Clamp(delay.TotalMilliseconds, 1, TimeSpan.FromDays(1).TotalMilliseconds);
        _ = RefreshAtExpiryAsync(TimeSpan.FromMilliseconds(milliseconds), lifetime);
    }

    private async Task RefreshAtExpiryAsync(TimeSpan delay, CancellationToken lifetime)
    {
        try
        {
            await Task.Delay(delay, Clock, lifetime);
            if (!lifetime.IsCancellationRequested) await InvokeAsync(RefreshStashes);
        }
        catch (OperationCanceledException) when (lifetime.IsCancellationRequested)
        {
            // A newer snapshot or a closed sidebar replaces this deadline.
        }
    }

    private void StopExpiryRefresh()
    {
        _expiryRefresh?.Cancel();
        _expiryRefresh?.Dispose();
        _expiryRefresh = null;
    }

    private static string PinControlId(Guid id) => $"pin-{id}";

    private void ReadRetention(int? minutes)
    {
        if (!_retentionDirty && minutes is { } value)
            _retentionText = value.ToString(CultureInfo.CurrentCulture);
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
        if (_busy || _module is not { } module) return;
        if (!int.TryParse(_retentionText, NumberStyles.Integer, CultureInfo.CurrentCulture, out var minutes) ||
            !StashCommands.IsValidIdleMinutes(minutes))
        {
            _retentionError = Format("stashRetentionInvalid",
                StashCommands.MinimumIdleMinutes, StashCommands.MaximumIdleMinutes);
            return;
        }
        if (!await FinishInterruptionAsync()) return;

        _busy = true;
        _retentionError = null;
        _retentionSuccess = null;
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
