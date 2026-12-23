// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Components.Web;
using Microsoft.JSInterop;

namespace SOCStash.Browser.Firefox.Stashes;

public partial class StashPanel
{
    private RenameSession? _rename;

    private static string RenameControlId(Guid id) => $"rename-{id}";

    private async Task BeginRenameAsync(Guid id)
    {
        if (_rename?.StashId == id || !await FinishInterruptionAsync() || FindStash(id) is not { } stash) return;
        _error = null;
        _rename = new RenameSession(id, stash.Name, stash.Name ?? "");
    }

    private void RecoverRename(RenameRecovery? recovery)
    {
        if (recovery is null) return;

        if (recovery.Status == "InvalidName")
        {
            _notice = Label("stashRenameReverted");
        }
        else
        {
            var error = RenameError(recovery.Status);
            if (FindStash(recovery.StashId) is not null)
                _rename = new RenameSession(recovery.StashId, recovery.ExpectedName, recovery.Name) { Error = error };
            else
                _error = error;
        }
    }

    private async Task RenameKeyDown(KeyboardEventArgs args)
    {
        if (_rename is not { } rename || _busy || _confirmDelete is not null) return;
        if (args.Key == "Enter") await SaveRenameAsync(restoreFocus: true);
        if (args.Key == "Escape") await CancelRenameAsync(rename, restoreFocus: true);
    }

    [JSInvokable]
    public async Task RenameBlurred()
    {
        if (_rename is not { } rename || _busy || _confirmDelete is not null) return;
        if (await SaveRenameAsync(restoreFocus: false) == "InvalidName" &&
            await CancelRenameAsync(rename, restoreFocus: false))
        {
            _notice = Label("stashRenameReverted");
            _ = ClearNoticeAsync(++_noticeVersion);
        }
        await InvokeAsync(StateHasChanged);
    }

    private async Task<bool> FinishRenameAsync()
    {
        if (_busy) return false;
        if (_rename is null || (await SaveRenameAsync(restoreFocus: false)) is "Saved" or "Missing") return true;
        _error = Label("editFinishFirst");
        return false;
    }

    private async Task<string> SaveRenameAsync(bool restoreFocus)
    {
        if (_rename is not { } rename || _module is not { } module || _busy) return "Failed";
        _busy = true;
        _error = null;
        try
        {
            var status = await module.InvokeAsync<string>("saveRename", rename.Text);
            if (status is not ("Saved" or "Missing"))
            {
                rename.Error = RenameError(status);
                return status;
            }

            CloseRename(rename, restoreFocus: false);
            await RefreshStashes();
            if (restoreFocus && status == "Saved") _focusTarget = RenameControlId(rename.StashId);
            return status;
        }
        catch (JSException)
        {
            rename.Error = Label("stashFailed");
            return "Failed";
        }
        finally
        {
            _busy = false;
        }
    }

    private async Task<bool> CancelRenameAsync(RenameSession rename, bool restoreFocus)
    {
        if (_module is not { } module || _busy) return false;
        _busy = true;
        try
        {
            // Confirm cancellation independently of clipboard feedback, so closing cannot replay the draft.
            await module.InvokeVoidAsync("cancelRename", CancellationToken.None);
            CloseRename(rename, restoreFocus);
            return true;
        }
        catch (JSException)
        {
            rename.Error = Label("stashFailed");
            return false;
        }
        finally
        {
            _busy = false;
        }
    }

    private void CloseRename(RenameSession rename, bool restoreFocus)
    {
        _rename = null;
        _error = null;
        if (restoreFocus) _focusTarget = RenameControlId(rename.StashId);
    }

    private string RenameError(string status) => Label(status switch
    {
        "InvalidName" => "stashRenameInvalid",
        "Conflict" => "stashRenameConflict",
        _ => "stashFailed"
    });

    private sealed class RenameSession(Guid id, string? expectedName, string text)
    {
        public Guid StashId { get; } = id;
        public string? ExpectedName { get; } = expectedName;
        public string Text { get; set; } = text;
        public string? Error { get; set; }
        public bool Prepared { get; set; }
    }

    public sealed record RenameRecovery(Guid StashId, string? ExpectedName, string Name, string Status);
}
