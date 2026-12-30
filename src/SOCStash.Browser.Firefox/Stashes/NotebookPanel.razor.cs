// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.JSInterop;
using SOCStash.Browser.Common;
using SOCStash.Core.Stashes;

namespace SOCStash.Browser.Firefox.Stashes;

public sealed partial class NotebookPanel
{
    [Inject] private TimeProvider Clock { get; set; } = null!;
    [Parameter, EditorRequired] public Stash Active { get; set; } = null!;
    [Parameter, EditorRequired] public string ActiveName { get; set; } = "";
    [Parameter, EditorRequired] public Func<string, string> Label { get; set; } = null!;
    [Parameter, EditorRequired] public IJSObjectReference Module { get; set; } = null!;
    [Parameter, EditorRequired] public Func<Stash, Notebook, Task<bool>> SaveNotes { get; set; } = null!;
    [CascadingParameter] private ToastCenter Toasts { get; set; } = null!;

    internal static readonly string[] Keys =
    [
        "noteTitle", "noteSource", "notePicker", "noteEdit", "notePreview", "noteCopy", "noteCopied", "noteUndo",
        "noteRedo", "noteBroken", "noteWarning", "noteWarningOther", "noteClearWarning",
        "noteContinue", "noteFailure", "noteSaving", "noteSaved",
        "noteRetry", "noteCopyFailed", "tplManual", "tplClose",
        "noteHelp", "noteSuggestions", .. NoteFields.All.Select(field => field.Label)
    ];

    private ElementReference _field, _copy, _insert;
    private DotNetObjectReference<NotebookPanel>? _self;
    private readonly Stack<Notebook> _undo = new();
    private readonly Stack<Notebook> _redo = new();
    private Notebook _draft = Notebook.Literal("");
    private Notebook _saved = Notebook.Literal("");
    private long _version = -1;
    private bool _open = true;
    private bool _attach = true;
    private bool _saving, _failed, _preview, _picker;
    private string? _manual;
    private Stash? _last;
    private int? _position, _start;
    private int _caret, _convertFrom, _context;
    private bool _pending;

    protected override void OnParametersSet()
    {
        if (!ReferenceEquals(_last, Active))
        {
            if (_last is not null && (!_last.Pairs.SequenceEqual(Active.Pairs) ||
                _last.EvidenceRevision != Active.EvidenceRevision)) _context++;
            _manual = null;
            _last = Active;
        }
        if (!_saving && !_failed && Active.NoteVersion > _version)
        {
            if (_version != -1 && !_draft.Refresh(Active.Pairs).SameContent(Active.Notes ?? Notebook.Literal("")))
                ClearHistory();
            _context++;
            _version = Active.NoteVersion;
            _saved = _draft = Active.Notes ?? Notebook.Literal("");
            _pending = false;
            _picker = false;
            _start = null;
            _position = null;
        }
    }

    private void ClearHistory()
    {
        _undo.Clear();
        _redo.Clear();
        _manual = null;
    }

    private void Toggle()
    {
        _start = _position = null;
        _pending = false;
        _open = !_open;
        _preview = _picker = false;
        _attach = _open;
        if (!_open) ClearHistory();
    }

    private void SwitchView()
    {
        _start = _position = null;
        _pending = false;
        _preview = !_preview;
        _attach = !_preview;
        _picker = false;
    }

    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        if (!_open || _preview) return;
        try
        {
            if (_attach)
            {
                _attach = false;
                _self ??= DotNetObjectReference.Create(this);
                await Module.InvokeVoidAsync("attachNotebook", _field, _self);
            }
            if (_position is { } position)
            {
                _position = null;
                await Module.InvokeVoidAsync("positionNotebook", _field, position);
            }
        }
        catch (JSException)
        {
            _failed = true;
            StateHasChanged();
        }
    }

    [JSInvokable]
    public void Input(string text, int caret, bool pasted)
    {
        if (_draft.Source == text) return;
        int prefix = 0;
        while (prefix < caret && prefix < _draft.Source.Length && text[prefix] == _draft.Source[prefix]) prefix++;
        _convertFrom = _pending ? Math.Min(prefix, _convertFrom) : prefix;
        _caret = caret;
        _pending = true;
        Change(_draft.Edit(text, Active.Pairs, caret));
        var open = text[..caret].LastIndexOf("{{", StringComparison.Ordinal);
        _start = open >= 0 && !text.AsSpan(open + 2, caret - open - 2).ContainsAny('{', '}', '\n') ? open : null;
        _picker = false;
        if (!_start.HasValue) Convert(pasted, true);
        StateHasChanged();
    }

    private void Complete()
    {
        if (_pending && !_start.HasValue) Convert(true, false);
    }

    private void Convert(bool finish, bool focus)
    {
        var (note, caret) = _draft.ConvertValues(Active.Pairs, _caret, finish, _convertFrom);
        if (!ReferenceEquals(note, _draft))
        {
            Change(note);
            if (focus) _position = caret;
            _caret = caret;
            _convertFrom = caret;
        }
        if (finish) _pending = false;
    }

    private void TogglePicker()
    {
        _picker = !_picker;
        _start = null;
    }

    private async Task DismissPickerAsync(KeyboardEventArgs args)
    {
        if (!_picker || args.Key != "Escape") return;
        _picker = false;
        await _insert.FocusAsync();
    }

    public sealed record NoteChoice(int? Seq, string Label, string? Description = null,
        string? Macro = null, Guid? SectionId = null);

    [JSInvokable]
    public NoteChoice[] SuggestNotes(string text, int caret)
    {
        if (_start is not { } start || text != _draft.Source || caret != _caret) return [];
        var filter = text[(start + 2)..caret];
        bool Matches(string key) => key.Contains(filter, StringComparison.OrdinalIgnoreCase);
        return
        [
            .. Active.Pairs.Where(p => Matches(p.Key))
                .Select(p => new NoteChoice(p.Seq, PairLabel(p))),
            .. NoteFields.All.Where(field => Matches(field.Key))
                .Select(field => new NoteChoice(null, $"{{{{{field.Key}}}}}", Label(field.Label), field.Key)),
            .. Active.Sections().Where(_ => Matches(NoteMacros.SectionName))
                .Select(s => new NoteChoice(null, "{{substash.name}}", Active.Label(s),
                    NoteMacros.SectionName, s.Id))
        ];
    }

    [JSInvokable]
    public void CompleteNote(string text, int caret, int? seq, string? macro = null, Guid? sectionId = null)
    {
        if (_start is not { } start || !SuggestNotes(text, caret)
            .Any(c => c.Seq == seq && c.Macro == macro && c.SectionId == sectionId)) return;
        int end = text.AsSpan(caret).StartsWith("}}", StringComparison.Ordinal) ? caret + 2 : caret;
        if (sectionId is { } id)
            Insert(_draft.InsertSection(id, start, end), end);
        else if (macro is not null)
            Insert(_draft.InsertMacro(macro, start, end), end);
        else if (Active.Pairs.FirstOrDefault(p => p.Seq == seq) is { } pair)
            Insert(_draft.Insert(pair, start, end), end);
        StateHasChanged();
    }

    private IEnumerable<NoteReference> Broken() => _draft.References.Where(r => r.Seq is { } seq
        ? Active.Pairs.All(p => p.Seq != seq)
        : r.SectionId is { } id ? Active.SubStashes.All(s => s.Id != id)
        : !NoteMacros.IsKnown(_draft.Source.Substring(r.Start + 2, r.Length - 4)));

    private async Task InsertAsync(CapturedPair pair)
    {
        int[] selection;
        try
        {
            selection = await Module.InvokeAsync<int[]>("positionNotebook", _field);
        }
        catch (JSException)
        {
            Toasts.Show(Label("stashFailed"), failed: true);
            return;
        }
        int start = selection[0], end = selection[1];
        if (start < 0 || end < start || end > _draft.Source.Length || !Active.Pairs.Contains(pair)) return;
        Insert(_draft.Insert(pair, start, end), end);
    }

    private void Insert(Notebook result, int end)
    {
        _position = end + result.Source.Length - _draft.Source.Length;
        _pending = _picker = false;
        _start = null;
        Change(result);
    }

    [JSInvokable]
    public void History(bool redo)
    {
        if (!(redo ? _redo : _undo).TryPop(out var previous)) return;
        (redo ? _undo : _redo).Push(_draft);
        _pending = _picker = false;
        _start = null;
        Set(previous.Refresh(Active.Pairs));
        _position = _draft.Source.Length;
        StateHasChanged();
    }

    private void Change(Notebook next)
    {
        if (_draft.SameContent(next)) return;
        Remember(_draft);
        _redo.Clear();
        Set(next);
    }

    private void Remember(Notebook previous)
    {
        // Keep only an editing session's recent history, even after a large paste.
        int max = Math.Clamp(1_000_000 / Math.Max(1, previous.Source.Length), 1, 100);
        if (_undo.Count >= max)
        {
            var recent = _undo.Take(max - 1).Reverse().ToArray();
            _undo.Clear();
            foreach (var item in recent) _undo.Push(item);
        }
        _undo.Push(previous);
    }

    private Task RetryAsync()
    {
        _failed = false;
        return FlushAsync();
    }

    private void Set(Notebook next)
    {
        _draft = next;
        _manual = null;
        if (!_saving && !_failed) _ = FlushAsync();
    }

    // One writer per editor. Save only the newest pending snapshot while a write is in flight.
    private async Task FlushAsync()
    {
        _saving = true;
        while (!_saved.SameContent(_draft))
        {
            var pending = _draft;
            if (!await SaveNotes(Active with { NoteVersion = _version }, pending))
            {
                _failed = true;
                break;
            }
            _saved = pending;
            _version++;
        }
        _saving = false;
        OnParametersSet();
        StateHasChanged();
    }

    private string? ResolveDraft() => _draft.Resolve(Active, ActiveName, Clock.GetLocalNow());

    private string PairLabel(CapturedPair pair) =>
        $"{pair.Position}. {pair.Key} = {pair.Value}" + EvidenceContext.Suffix(Active, pair, Label);

    private async Task CloseManualAsync()
    {
        _manual = null;
        try { await _copy.FocusAsync(); }
        catch (JSException) { /* The sidebar closed. */ }
    }

    private async Task CopyAsync()
    {
        if (ResolveDraft() is not { } text) return;
        var source = _draft;
        var owner = Active;
        try
        {
            await Module.InvokeVoidAsync("writePairText", text);
            Toasts.Show(Label("noteCopied"));
            _manual = null;
        }
        catch (JSException)
        {
            if (!_open || !ReferenceEquals(owner, Active) || !ReferenceEquals(source, _draft)) return;
            _manual = text;
            Toasts.Show(Label("noteCopyFailed"), failed: true);
        }
    }

    public void Dispose() => _self?.Dispose();
}
