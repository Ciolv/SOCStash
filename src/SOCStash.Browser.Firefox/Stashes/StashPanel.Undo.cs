// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Components;
using SOCStash.Core.Stashes;

namespace SOCStash.Browser.Firefox.Stashes;

public partial class StashPanel
{
    private const int VisibleUndoCount = 5;
    private static readonly TimeSpan UndoDuration = TimeSpan.FromSeconds(5);

    [Inject] private TimeProvider Clock { get; set; } = null!;

    private readonly List<UndoEntry> _undo = [];
    private long _nextUndoId;
    private bool _undoExpanded;
    private bool _undoHovered;
    private bool _undoFocused;

    private bool UndoPaused => _undoExpanded || _undoHovered || _undoFocused;

    private void AddUndo(Stash stash, CapturedPair pair)
    {
        if (_module is null) return;
        var entry = new UndoEntry(++_nextUndoId, stash.Id, DisplayLabel(stash), pair);
        _undo.Insert(0, entry);
        if (!UndoPaused) StartUndoTimer(entry);
    }

    private void StartUndoTimer(UndoEntry entry)
    {
        var lifetime = new CancellationTokenSource();
        entry.Lifetime = lifetime;
        _ = ExpireUndoAsync(entry, lifetime.Token);
    }

    private async Task ExpireUndoAsync(UndoEntry entry, CancellationToken lifetime)
    {
        try
        {
            await Task.Delay(UndoDuration, Clock, lifetime);
            await InvokeAsync(() =>
            {
                if (lifetime.IsCancellationRequested || !RemoveUndo(entry)) return;
                StateHasChanged();
            });
        }
        catch (OperationCanceledException) when (lifetime.IsCancellationRequested)
        {
            // Pausing, consuming or dismissing an undo cancels its old deadline.
        }
    }

    private void SetUndoHover(bool hovered)
    {
        var wasPaused = UndoPaused;
        _undoHovered = hovered;
        UpdateUndoTimers(wasPaused);
    }

    private void SetUndoFocus(bool focused)
    {
        var wasPaused = UndoPaused;
        _undoFocused = focused;
        UpdateUndoTimers(wasPaused);
    }

    private void SetUndoExpanded(bool expanded)
    {
        var wasPaused = UndoPaused;
        _undoExpanded = expanded;
        UpdateUndoTimers(wasPaused);
    }

    private void UpdateUndoTimers(bool wasPaused)
    {
        if (wasPaused == UndoPaused) return;
        foreach (var entry in _undo)
        {
            if (UndoPaused) entry.StopTimer();
            else StartUndoTimer(entry);
        }
    }

    private bool RemoveUndo(UndoEntry entry)
    {
        if (!_undo.Remove(entry)) return false;
        entry.StopTimer();
        if (_undo.Count == 0) ClearUndo();
        return true;
    }

    private void ClearUndo()
    {
        foreach (var entry in _undo) entry.StopTimer();
        _undo.Clear();
        _undoExpanded = _undoHovered = _undoFocused = false;
    }

    private void ExpandUndo()
    {
        SetUndoExpanded(true);
        _focusTarget = "undo-collapse";
    }

    private void OpenOverflowEdge(bool overflowEdge)
    {
        if (overflowEdge) ExpandUndo();
    }

    private void CollapseUndo()
    {
        SetUndoExpanded(false);
        _focusTarget = _undo.Count > VisibleUndoCount ? "undo-expand" : $"undo-{_undo[0].Id}";
    }

    private void DismissUndo(UndoEntry entry)
    {
        if (RemoveUndo(entry)) FocusAfterUndo(entry.StashId);
    }

    private void DismissAllUndo()
    {
        if (_undo.Count == 0) return;
        var stashId = _undo[0].StashId;
        ClearUndo();
        FocusAfterUndo(stashId);
    }

    private void FocusAfterUndo(Guid id) =>
        _focusTarget = _undo.Count == 0 ? StashControlId(id) : $"undo-{_undo[0].Id}";

    private async Task UndoAsync(UndoEntry entry)
    {
        if (!_undo.Contains(entry) || !await FinishInterruptionAsync() || !RemoveUndo(entry)) return;
        var result = await RemoveAsync("restorePair", entry.StashId, entry.Pair);
        if (result is not null) _notice = Format("pairRestored", UndoStashLabel(entry));
        FocusAfterUndo(entry.StashId);
    }

    private string UndoStashLabel(UndoEntry entry) =>
        FindStash(entry.StashId) is { } stash ? DisplayLabel(stash) : entry.DisplayLabel;

    private sealed record UndoEntry(long Id, Guid StashId, string DisplayLabel, CapturedPair Pair)
    {
        public CancellationTokenSource? Lifetime { get; set; }

        public void StopTimer()
        {
            Lifetime?.Cancel();
            Lifetime?.Dispose();
            Lifetime = null;
        }
    }
}
