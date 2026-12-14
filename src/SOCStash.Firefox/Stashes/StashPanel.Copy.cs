// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Globalization;
using Microsoft.JSInterop;
using SOCStash.Core.Stashes;

namespace SOCStash.Firefox.Stashes;

public partial class StashPanel
{
    private static readonly TimeSpan CopyNoticeDuration = TimeSpan.FromMilliseconds(1500);
    private CancellationTokenSource? _copyLifetime;
    private string? _copyNotice;
    private string? _copyError;
    private string? _pairShortcuts;

    [JSInvokable]
    public Task CopyPair(Guid stashId, int sequence) => CopyPairAsync(stashId, sequence);

    [JSInvokable]
    public Task CopyClickedPair(Guid stashId, int sequence, string key, string value) =>
        CopyPairAsync(stashId, sequence, (key, value));

    [JSInvokable]
    public Task CopyAllPairs(Guid stashId)
    {
        if (_module is not { } module || _state?.ActiveId != stashId ||
            FindStash(stashId) is not { Pairs.Count: > 0 } stash)
        {
            return Task.CompletedTask;
        }

        var count = stash.Pairs.Count;
        var success = Format(count == 1 ? "stashCopiedOne" : "stashCopiedMany", count);
        var error = Format(count == 1 ? "stashCopyFailedOne" : "stashCopyFailedMany", count);
        return WriteCopyAsync(module, PairClipboardText.FormatAll(stash.Pairs), () => success, error);
    }

    private Task CopyPairAsync(Guid stashId, int sequence, (string Key, string Value)? clicked = null)
    {
        if (_module is not { } module || (_state?.ActiveId != stashId && _inspectedStash != stashId) ||
            FindStash(stashId)?.Pairs.FirstOrDefault(pair => pair.Seq == sequence) is not { } pair ||
            (clicked is { } snapshot && (pair.Key, pair.Value) != snapshot))
        {
            return Task.CompletedTask;
        }

        return WriteCopyAsync(module, PairClipboardText.Format(pair),
            () => Format("pairCopied", pair.Key, CopyValuePreview(pair.Value)), Label("pairCopyFailed"));
    }

    private async Task WriteCopyAsync(IJSObjectReference module, string text, Func<string> notice, string error)
    {
        CancelCopyFeedback();
        _copyLifetime = new CancellationTokenSource();
        var lifetime = _copyLifetime.Token;
        _copyNotice = _copyError = null;
        StateHasChanged();

        try
        {
            await module.InvokeVoidAsync("writePairText", text);
        }
        catch (JSException)
        {
            if (lifetime.IsCancellationRequested) return;
            _copyError = error;
            StateHasChanged();
            return;
        }

        if (lifetime.IsCancellationRequested) return;
        _copyNotice = notice();
        StateHasChanged();
        _ = ClearCopyNoticeAsync(lifetime);
    }

    private static string CopyValuePreview(string value)
    {
        const int maxElements = 48;
        var text = new StringInfo(value);
        return text.LengthInTextElements <= maxElements ? value : text.SubstringByTextElements(0, maxElements) + "…";
    }

    private async Task ClearCopyNoticeAsync(CancellationToken lifetime)
    {
        try
        {
            await Task.Delay(CopyNoticeDuration, Clock, lifetime);
            await InvokeAsync(() =>
            {
                if (lifetime.IsCancellationRequested) return;
                _copyNotice = null;
                CancelCopyFeedback();
                StateHasChanged();
            });
        }
        catch (OperationCanceledException) when (lifetime.IsCancellationRequested)
        {
            // A newer copy or a closed sidebar supersedes this notice.
        }
    }

    private void CancelCopyFeedback()
    {
        _copyLifetime?.Cancel();
        _copyLifetime?.Dispose();
        _copyLifetime = null;
    }
}
