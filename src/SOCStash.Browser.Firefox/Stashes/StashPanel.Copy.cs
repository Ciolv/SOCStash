// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.JSInterop;
using SOCStash.Core.Stashes;

namespace SOCStash.Browser.Firefox.Stashes;

public partial class StashPanel
{
    private int _copyVersion;
    private string? _pairShortcuts;
    private Guid? _copyStash;
    private int _copyRequest;

    [JSInvokable]
    public Task CopyPair(Guid stashId, int sequence) => CopyPairAsync(stashId, sequence);

    [JSInvokable]
    public Task CopyClickedPair(Guid stashId, int sequence, string key, string value, string target) =>
        CopyPairAsync(stashId, sequence, (key, value), target);

    [JSInvokable]
    public async Task RunFieldAction(Guid stashId, int sequence, string action, Guid? section = null)
    {
        if (action is "edit-key" or "edit-value" && _edit is not null && !await FinishInterruptionAsync()) return;
        if (_busy || (_state?.ActiveId != stashId && _inspectedStash != stashId) ||
            FindStash(stashId) is not { } stash ||
            stash.Pairs.FirstOrDefault(item => item.Seq == sequence) is not { } pair) return;

        switch (action)
        {
            case "delete" or "delete-all":
                await DeletePairAsync(stashId, pair);
                break;
            case "edit-key" or "edit-value":
                await BeginEdit(stash, pair, action == "edit-key", section);
                break;
            case "key" or "value" or "pair":
                await CopyPairAsync(stashId, sequence, (pair.Key, pair.Value), action);
                break;
            default:
                await Sections.OrganizePairAsync(stash, pair, action, section);
                break;
        }
        StateHasChanged();
    }

    [JSInvokable]
    public async Task CopyAllPairs(Guid stashId)
    {
        if (_state?.ActiveId != stashId || FindStash(stashId) is not { Pairs.Count: > 0 }) return;
        var request = ++_copyRequest;
        if (!await RefreshSnapshotAsync() || request != _copyRequest || _module is not { } module ||
            _state?.ActiveId != stashId || FindStash(stashId) is not { Pairs.Count: > 0 } stash)
            return;

        var count = stash.Pairs.Count;
        var success = Format(count == 1 ? "stashCopiedOne" : "stashCopiedMany", count);
        var error = Format(count == 1 ? "stashCopyFailedOne" : "stashCopyFailedMany", count);
        await WriteCopyAsync(module, stashId, PairClipboardText.FormatAll(stash.Pairs), () => success, error);
    }

    private async Task CopyPairAsync(Guid stashId, int sequence, (string Key, string Value)? clicked = null,
        string target = "pair")
    {
        if (_state?.ActiveId != stashId && _inspectedStash != stashId) return;
        var request = ++_copyRequest;
        if (!await RefreshSnapshotAsync() || request != _copyRequest || _module is not { } module ||
            (_state?.ActiveId != stashId && _inspectedStash != stashId) ||
            FindStash(stashId)?.Pairs.FirstOrDefault(pair => pair.Seq == sequence) is not { } pair ||
            (clicked is { } snapshot && (pair.Key, pair.Value) != snapshot))
            return;

        var text = target switch
        {
            "key" => pair.Key,
            "value" => pair.Value,
            _ => PairClipboardText.Format(pair)
        };
        await WriteCopyAsync(module, stashId, text, () => target switch
        {
            "key" => Format("pairNameCopied", PairClipboardText.Preview(text)),
            "value" => Format("pairValueCopied", PairClipboardText.Preview(text)),
            _ => Format("pairCopied", pair.Key, PairClipboardText.Preview(pair.Value))
        }, Label("pairCopyFailed"));
    }

    private async Task WriteCopyAsync(
        IJSObjectReference module, Guid stashId, string text, Func<string> notice, string error)
    {
        CancelCopyFeedback();
        _copyStash = stashId;
        var version = _copyVersion;
        StateHasChanged();

        try
        {
            await module.InvokeVoidAsync("writePairText", text);
        }
        catch (JSException)
        {
            if (version != _copyVersion) return;
            Toasts.Show(error, "pair-copy-error", stashId, alert: true);
            CancelCopyFeedback();
            return;
        }

        if (version != _copyVersion) return;
        Toasts.Show(notice(), owner: stashId);
        CancelCopyFeedback();
    }

    private void CancelCopyFeedback()
    {
        _copyVersion++;
        _copyStash = null;
    }
}
