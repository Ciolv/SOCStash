// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json;
using Microsoft.JSInterop;
using SOCStash.Core.Stashes;
using SOCStash.Core.Workspace;

namespace SOCStash.Browser.Firefox.Stashes;

public partial class StashPanel
{
    private UrlDraft? _urlDraft;
    private Stash? _clearUrl;
    private bool _urlTabAvailable;
    private int _urlAvailabilityRevision;

    private static string UrlControlId(Guid id) => $"edit-stash-url-{id}";
    private static string UrlInputId(Guid id) => $"stash-url-input-{id}";
    private static string UrlHelpId(Guid id) => $"stash-url-help-{id}";
    private static UrlExpected ExpectedUrl(Stash stash) => new(stash.CreationUrl, stash.CreationUrlSource);

    private static async Task<JsonElement?> ObserveUrlAsync(IJSObjectReference module)
    {
        try
        {
            return await module.InvokeAsync<JsonElement?>("observeStashUrl");
        }
        catch (JSException)
        {
            return null;
        }
    }

    [JSInvokable]
    public async Task RefreshUrlAvailability()
    {
        if (_module is not { } module) return;
        var revision = ++_urlAvailabilityRevision;
        bool available;
        try
        {
            available = await module.InvokeAsync<bool>("canSetStashUrl");
        }
        catch (JSException)
        {
            available = false;
        }
        if (_module != module || revision != _urlAvailabilityRevision || _urlTabAvailable == available) return;
        _urlTabAvailable = available;
        await InvokeAsync(StateHasChanged);
    }

    private void AnnounceExplicitCreation(Snapshot result)
    {
        if (result.Status is null)
        {
            AnnounceCreation(result.State);
            return;
        }

        var stash = result.State.Stashes.Single(stash => stash.Id == result.State.ActiveId);
        _announcedCreation = stash.Id;
        var notice = Format(result.Status == "Reused" ? "stashUrlReused" : "stashCreated", DisplayLabel(stash));
        if (stash.CreationUrl is null) notice += " " + Label("stashUrlNotRecorded");
        if (result.RemovedCredentials) notice += " " + Label("stashUrlCredentials");
        UrlNotice(notice);
    }

    private void UrlNotice(string notice)
    {
        Toasts.Show(notice);
    }

    private string UrlError(UrlOutcome result)
    {
        return result.Status switch
        {
            "Invalid" => Label("stashUrlInvalid"),
            "Owned" => Format("stashUrlOwned",
                result.StashName ?? Format("stashLabel", result.StashNumber.GetValueOrDefault())),
            "Conflict" or "Missing" => Label("stashUrlConflict"),
            "Unavailable" => Label("stashUrlUnavailable"),
            _ => Label("stashFailed")
        };
    }

    private void RecoverUrl(UrlOutcome? recovery)
    {
        if (recovery is null) return;
        Settings.OfferDefault(recovery);
        if (recovery.Status != "Saved") Toasts.Show(Label("stashUrlReverted") + " " + UrlError(recovery), failed: true);
        else if (recovery.RemovedCredentials) UrlNotice(Label("stashUrlCredentials"));
    }

    public sealed partial class GroupSession
    {
        internal DefaultInsertion? Insertion { get; set; }
        internal string? Target => Insertion is { } pending && panel.FindStash(pending.Id) is { } owner
            ? $"{panel.DisplayLabel(owner)} · {pending.Name}" : null;

        internal void OfferDefault(UrlOutcome result)
        {
            if (result.Insertion is not { } insertion) return;
            panel._menuOwner = null;
            Insertion = insertion;
            CheckDefault();
        }

        internal void CheckDefault()
        {
            if (Insertion is not { } pending) return;
            if (panel._state?.ActiveId == pending.ActiveId && panel.FindStash(pending.Id) is { } target &&
                target.CreationUrl == pending.Url && target.NoteVersion == pending.NoteVersion &&
                target.EvidenceRevision == pending.EvidenceRevision && Library.Revision <= pending.Revision &&
                Groups.Any(group => group.Pattern == pending.Pattern && group.Members.Contains(pending.Id) &&
                    (Library.Revision < pending.Revision ||
                        AvailableTemplate(group.DefaultTemplate ?? "", group.Pattern) == pending.Name))) return;
            Insertion = null;
            panel.Toasts.Show(panel.Label("tplChanged"), failed: true);
        }
    }

    private async Task BeginUrlEditAsync(Guid id)
    {
        if (!await FinishInterruptionAsync() || FindStash(id) is not { } stash) return;
        _error = null;
        _urlDraft = new(id, ExpectedUrl(stash));
    }

    [JSInvokable]
    public async Task UrlEntered()
    {
        await SaveUrlAsync(restoreFocus: true);
        await InvokeAsync(StateHasChanged);
    }

    [JSInvokable]
    public async Task UrlCanceled()
    {
        if (_urlDraft is not { } draft) return;
        CloseUrlEditor(draft, restoreFocus: true);
        await InvokeAsync(StateHasChanged);
    }

    [JSInvokable]
    public async Task UrlCancelFailed()
    {
        if (_urlDraft is { } draft) draft.Error = Label("stashFailed");
        await InvokeAsync(StateHasChanged);
    }

    [JSInvokable]
    public async Task UrlBlurred()
    {
        if (_busy || _confirmDelete is not null || _urlDraft is not { } draft || _module is not { } module) return;
        var result = await SaveUrlAsync(restoreFocus: false);
        if (_urlDraft == draft && result is not null)
        {
            try
            {
                await module.InvokeVoidAsync("cancelStashUrl");
                CloseUrlEditor(draft, restoreFocus: false);
                Toasts.Show(Label("stashUrlReverted") + " " + UrlError(result), failed: true);
            }
            catch (JSException)
            {
                draft.Error = Label("stashFailed");
            }
        }
        await InvokeAsync(StateHasChanged);
    }

    private async Task<bool> FinishUrlInterruptionAsync()
    {
        if (await SaveUrlAsync(restoreFocus: false) is { Status: "Saved" or "Missing" }) return true;
        _error = Label("editFinishFirst");
        return false;
    }

    private async Task<UrlOutcome?> SaveUrlAsync(bool restoreFocus)
    {
        if (_busy || _urlDraft is not { } draft || _module is not { } module) return null;
        _busy = true;
        try
        {
            var result = await module.InvokeAsync<UrlOutcome>("saveStashUrl");
            if (_urlDraft != draft) return result;
            if (result.Status is "Saved" or "Missing")
            {
                CloseUrlEditor(draft, restoreFocus);
                await RefreshStashes();
                Settings.OfferDefault(result);
                if (result.Status == "Missing") _error = UrlError(result);
                if (result.RemovedCredentials) UrlNotice(Label("stashUrlCredentials"));
            }
            else
            {
                draft.Error = UrlError(result);
            }
            return result;
        }
        catch (JSException)
        {
            draft.Error = Label("stashFailed");
            return new("Failed");
        }
        finally
        {
            _busy = false;
        }
    }

    private void CloseUrlEditor(UrlDraft draft, bool restoreFocus)
    {
        _urlDraft = null;
        _error = null;
        if (restoreFocus) _focusTarget = FindStash(draft.Id) is null ? "stash-new" : UrlControlId(draft.Id);
    }

    private async Task SetUrlFromTabAsync(Guid id)
    {
        if (_module is not { } module || _busy) return;
        var observed = await ObserveUrlAsync(module);
        if (FindStash(id) is { } stash && await FinishInterruptionAsync())
            await ChangeUrlAsync(stash, "setStashUrlFromTab", observed);
    }

    private async Task RequestUrlRemovalAsync(Guid id)
    {
        if (await FinishInterruptionAsync() && FindStash(id) is { CreationUrl: not null } stash)
            _clearUrl = stash;
    }

    private void CancelUrlRemoval() => _clearUrl = null;

    private async Task RemoveUrlAsync(Stash reviewed)
    {
        if (_busy || _clearUrl != reviewed) return;
        _clearUrl = null;
        await ChangeUrlAsync(reviewed, "clearStashUrl");
    }

    private async Task ChangeUrlAsync(Stash stash, string action, params object?[] parameters)
    {
        if (_module is not { } module) return;
        var id = stash.Id;
        _busy = true;
        _error = null;
        try
        {
            var result = await module.InvokeAsync<UrlOutcome>(action,
                [id.ToString(), ExpectedUrl(stash), .. parameters]);
            if (result.Status != "Saved") _error = UrlError(result);
            await RefreshStashes();
            if (result.RemovedCredentials) UrlNotice(Label("stashUrlCredentials"));
            Settings.OfferDefault(result);
            if (action == "clearStashUrl" && result.Status == "Saved") _focusTarget = UrlControlId(id);
        }
        catch (JSException)
        {
            _error = Label("stashFailed");
        }
        finally
        {
            _busy = false;
        }
    }

    private async Task UseUrlAsync(Guid id, string url, bool copy)
    {
        if (_module is not { } module || _busy) return;
        if (copy && _menuOwner == id)
        {
            _menuOwner = null;
            _focusTarget = $"actions-{id}";
        }
        _busy = true;
        _error = null;
        try
        {
            var done = await module.InvokeAsync<bool>(copy ? "copyStashUrl" : "openStashUrl", id.ToString(), url);
            if (!done) _error = Label(copy ? "stashUrlCopyFailed" : "stashUrlOpenFailed");
            else if (copy) UrlNotice(Label("stashUrlCopied"));
        }
        catch (JSException)
        {
            _error = Label(copy ? "stashUrlCopyFailed" : "stashUrlOpenFailed");
        }
        finally
        {
            _busy = false;
        }
    }

    private sealed class UrlDraft(Guid id, UrlExpected expected)
    {
        public Guid Id { get; } = id;
        public UrlExpected Expected { get; } = expected;
        public bool Prepared { get; set; }
        public string? Error { get; set; }
    }

    private sealed record UrlExpected(string? ExpectedUrl, string? ExpectedSource, string? Url = null);

    public sealed record UrlOutcome(
        string? Status, int? StashNumber = null, string? StashName = null, bool RemovedCredentials = false)
    {
        public DefaultInsertion? Insertion { get; init; }
    }
}
