// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Components;

namespace SOCStash.Browser.Common;

/// <summary>One queue per open view. Actions and their payloads live only as long as their toast.</summary>
public sealed class ToastCenter
{
    private readonly List<Entry> _entries = [];
    private long _nextId;

    internal event Action? Changed;
    internal IReadOnlyList<Entry> Entries => _entries;
    internal Entry? Announcement { get; private set; }

    public void Show(string message, string? style = null, Guid? owner = null, bool failed = false, bool alert = false)
    {
        if (!string.IsNullOrWhiteSpace(message))
            Add(new(++_nextId, () => message, style, owner, failed: failed || alert, alert: alert));
    }

    public void OfferUndo(Guid owner, Func<string> message, string label, EventCallback<Entry> undo)
        => Add(new(++_nextId, message, null, owner, label, undo));

    private void Add(Entry entry)
    {
        _entries.Insert(0, entry);
        Announcement = entry.Alert ? null : entry;
        Changed?.Invoke();
    }

    public bool Remove(Entry entry)
    {
        if (!_entries.Remove(entry)) return false;
        entry.StopTimer();
        if (Announcement == entry) Announcement = null;
        Changed?.Invoke();
        return true;
    }

    public void Forget(Guid owner)
    {
        foreach (var entry in _entries.Where(e => e.Owner == owner).ToArray()) Remove(entry);
    }

    public void Clear()
    {
        foreach (var entry in _entries) entry.StopTimer();
        _entries.Clear();
        Announcement = null;
        Changed?.Invoke();
    }

    public sealed class Entry(long id, Func<string> text, string? style, Guid? owner,
        string? action = null, EventCallback<Entry> undo = default, bool failed = false, bool alert = false)
    {
        internal bool Failed { get; } = failed;
        internal bool Alert { get; } = alert;
        internal long Id { get; } = id;
        internal Func<string> Text { get; } = text;
        internal Guid? Owner { get; } = owner;
        internal string? Style { get; } = style;
        internal string? Action { get; } = action;
        internal EventCallback<Entry> Undo { get; } = undo;
        internal CancellationTokenSource? Lifetime { get; set; }

        internal void StopTimer()
        {
            Lifetime?.Cancel();
            Lifetime?.Dispose();
            Lifetime = null;
        }
    }
}
