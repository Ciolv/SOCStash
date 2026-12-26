// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Components.Web;
using Microsoft.JSInterop;
using SOCStash.Core.Stashes;

namespace SOCStash.Browser.Firefox.Stashes;

public partial class StashPanel
{
    private Func<Task>? _removeReferenced;
    private Guid _warnedStash;
    private int _warnedSequence;
    private string? _returnAfterWarning;

    private string RemovalWarning(Stash owner, CapturedPair pair)
    {
        var current = FindStash(owner.Id) ?? owner;
        var field = current.Pairs.FirstOrDefault(p => p.Seq == pair.Seq) ?? pair;
        return owner.Id == _state?.ActiveId
            ? Format("noteWarning", field.Key, field.Position)
            : Format("noteWarningOther", DisplayLabel(current), field.Key, field.Position);
    }

    private void WarnBeforeRemoval(Stash owner, CapturedPair pair, string focus, Func<Task> action)
    {
        _warnedStash = owner.Id;
        _warnedSequence = pair.Seq;
        _returnAfterWarning = focus;
        _removeReferenced = action;
        _focusTarget = "cancel-referenced";
    }

    private void CancelWarning()
    {
        _focusTarget = _returnAfterWarning;
        _removeReferenced = null;
    }

    private void WarningKeyDown(KeyboardEventArgs args)
    {
        if (args.Key == "Escape") CancelWarning();
    }

    private Guid? _inspectedStash;
    private Stash? _confirmClear;
    private string? _focusTarget;

    private Stash? FindStash(Guid id) => _state?.Stashes.FirstOrDefault(stash => stash.Id == id);

    private static string PairId(Guid id, int seq) => $"pair-{id}-{seq}";

    private async Task InspectAsync(Guid id)
    {
        if (!await FinishInterruptionAsync() || !await RefreshSnapshotAsync() || FindStash(id) is null) return;
        _inspectedStash = _inspectedStash == id ? null : id;
    }

    private Task PairKeyDownAsync(KeyboardEventArgs args, Guid id, CapturedPair pair) =>
        args.Key == "Delete" && !args.Repeat ? DeletePairAsync(id, pair) : Task.CompletedTask;

    private async Task DeletePairAsync(Guid id, CapturedPair pair)
    {
        if (!await FinishRenameAsync()) return;
        var edit = _edit;
        if (edit is not null)
        {
            var saved = await SaveEditAsync();
            if (saved is null)
            {
                if (_edit is not null) _error = Label("editFinishFirst");
                return;
            }

            if (edit.StashId == id && edit.Pair.Seq == pair.Seq)
            {
                pair = saved.State.Stashes.Single(stash => stash.Id == id).Pairs.Single(item => item.Seq == pair.Seq);
            }
        }

        var stash = FindStash(id);
        if (stash?.Notes?.Uses(pair.Seq) == true)
        {
            WarnBeforeRemoval(stash, pair, PairId(id, pair.Seq),
                () => RemovePairAsync(id, pair, stash, stash.NoteVersion));
            return;
        }
        await RemovePairAsync(id, pair, stash, null);
    }

    private async Task RemovePairAsync(Guid id, CapturedPair pair, Stash? stash, long? noteVersion)
    {
        var result = await RemoveAsync("deletePair", id, pair, noteVersion);
        if (result?.RemovedPair is not { } deleted) return;
        if (stash is not null) AddUndo(stash, deleted);
        var next = FindStash(id)?.Pairs.ElementAtOrDefault(deleted.Position - 1);
        _focusTarget = next is null ? StashControlId(id) : PairId(id, next.Seq);
    }

    private async Task RequestClearAsync(Guid id)
    {
        if (!await FinishInterruptionAsync()) return;
        if (FindStash(id) is not { Pairs.Count: > 0 } stash) return;
        _confirmClear = stash;
        _focusTarget = "cancel-clear";
    }

    private void ClearKeyDown(KeyboardEventArgs args)
    {
        if (args.Key == "Escape") CancelClear();
    }

    private void CancelClear()
    {
        if (_confirmClear is not { } stash) return;
        _confirmClear = null;
        _focusTarget = ClearControlId(stash.Id);
    }

    private async Task ConfirmClearAsync(Stash confirmation)
    {
        if (_confirmClear != confirmation || !await FinishInterruptionAsync()) return;
        _confirmClear = null;
        _menuOwner = null;
        await RemoveAsync("clearPairs", confirmation.Id, confirmation.Pairs,
            confirmation.Notes is null ? null : confirmation.NoteVersion);
        _focusTarget = $"actions-{confirmation.Id}";
    }

    private string StashControlId(Guid id) => _state?.ActiveId == id ? $"select-{id}" : $"inspect-{id}";

    private string ClearControlId(Guid id) =>
        FindStash(id) is { Pairs.Count: > 0 } && (_state?.ActiveId == id || _inspectedStash == id)
            ? $"clear-{id}"
            : StashControlId(id);

    private async Task<bool> FinishInterruptionAsync(Guid? preserveDraftFor = null)
    {
        if (_confirmDelete is not null || _busy) return false;
        if (_rename is not null && _rename.StashId != preserveDraftFor && !await FinishRenameAsync()) return false;
        if (_urlDraft is { } urlDraft && urlDraft.Id != preserveDraftFor &&
            !await FinishUrlInterruptionAsync()) return false;
        if (_edit is null || _edit.StashId == preserveDraftFor) return true;

        await SaveEditAsync();
        if (_edit is null) return true;

        _error = Label("editFinishFirst");
        return false;
    }

    private async Task<Snapshot?> RemoveAsync(string action, Guid stashId, object expected,
        long? noteVersion = null)
    {
        if (_busy || _module is not { } module) return null;
        _busy = true;
        _error = null;
        try
        {
            var result = noteVersion is null
                ? await module.InvokeAsync<Snapshot?>(action, stashId.ToString(), expected)
                : await module.InvokeAsync<Snapshot?>(action, stashId.ToString(), expected, noteVersion);
            if (_module != module) return null;
            if (result?.Status == "Saved" && (action != "deletePair" || result.RemovedPair is not null))
                return result;
            if (result?.Status != "Missing")
                _error = Label(result?.Status == "Conflict" ? "stashRemovalConflict" : "stashFailed");
            return null;
        }
        catch (JSException)
        {
            _error = Label("stashFailed");
            return null;
        }
        finally
        {
            try
            {
                await RefreshStashes();
            }
            finally
            {
                _busy = false;
            }
        }
    }
}
