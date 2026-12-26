// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Browser.Firefox.Stashes;

internal sealed class StashExpiry : IDisposable
{
    private CancellationTokenSource? _expiryRefresh;

    internal void Schedule(DateTimeOffset? expiresAt, TimeProvider clock, Func<Task> refresh)
    {
        StopExpiryRefresh();
        if (expiresAt is not { } deadline) return;

        _expiryRefresh = new CancellationTokenSource();
        var lifetime = _expiryRefresh.Token;
        // The last instant of the configured duration is still eligible.
        var delay = deadline - clock.GetUtcNow() + TimeSpan.FromMilliseconds(1);
        var milliseconds = Math.Clamp(delay.TotalMilliseconds, 1, TimeSpan.FromDays(1).TotalMilliseconds);
        _ = RefreshAtExpiryAsync(TimeSpan.FromMilliseconds(milliseconds), clock, refresh, lifetime);
    }

    private static async Task RefreshAtExpiryAsync(TimeSpan delay, TimeProvider clock,
        Func<Task> refresh, CancellationToken lifetime)
    {
        try
        {
            await Task.Delay(delay, clock, lifetime);
            if (!lifetime.IsCancellationRequested) await refresh();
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

    public void Dispose() => StopExpiryRefresh();
}
