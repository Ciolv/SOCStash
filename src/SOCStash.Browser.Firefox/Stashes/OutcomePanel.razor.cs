// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using SOCStash.Browser.Common;
using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Browser.Firefox.Stashes;

public partial class OutcomePanel
{
    [Parameter, EditorRequired] public string ActiveName { get; set; } = "";
    [Parameter, EditorRequired] public StashPanel.Group[] Groups { get; set; } = [];
    [Parameter] public string? GroupPattern { get; set; }
    [Parameter, EditorRequired] public Func<Stash, Notebook, Task<bool>> SaveNotes { get; set; } = null!;

    [CascadingParameter(Name = "OutcomeManagement")] public bool Management { get; set; }
    private static readonly (string Key, string Label)[] Tokens =
    [
        ("notes", "analysisNotes"), ("stash.name", "analysisName"), ("stash.url", "analysisUrl"),
        ("alert.name", "analysisAlerts"), ("bookmarks", "analysisBookmarks"),
        ("date", "analysisDate"), ("datetime", "analysisDateTime")
    ];
    private IEnumerable<OutcomeTemplate> Sorted =>
        Saved.Items.OrderBy(item => item.Name, StringComparer.CurrentCultureIgnoreCase);
    private IEnumerable<OutcomeTemplate> Eligible => Sorted.Where(item => item.Eligible(GroupPattern));
    private readonly HashSet<string> _selected = new(StringComparer.Ordinal);
    private string _search = "", _libraryFilter = "";
    private TemplateLibrary<OutcomeTemplate>? _rows;
    private ElementReference _create, _nameField, _searchField, _append, _groupChoice;
    private bool _focusName, _mixed, _focusInsertion;
    private string? _focusAfterSave;
    private HashSet<string> _scope = new(StringComparer.Ordinal);
    private bool _editing, _all;
    private string Availability
    {
        get => _all ? "all" : "selected";
        set => _all = value == "all";
    }
    private OutcomeTemplate? _original, _remove, _insert;
    private int _revision;
    private string _name = "", _body = "";
    private string? _manual;
    private Stash? _copied;
    private ImportPlan<OutcomeTemplate>? _review;
    private (Guid Id, string? Group, long Version) _context;

    protected override void LibraryChanged()
    {
        _selected.Clear();
        _manual = null;
        if (_insert is not { } pending) return;
        _insert = Eligible.FirstOrDefault(item => item.Name == pending.Name && item.SameBodies(pending));
        if (_insert is null) Error = T("tplChanged");
    }

    protected override void OnParametersSet()
    {
        if (Management)
        {
            _insert = null;
            _focusInsertion = false;
            _manual = null;
        }
        var next = (Active.Id, GroupPattern, Active.NoteVersion);
        if (_context != next || !ReferenceEquals(_copied, Active)) _manual = null;
        if (_insert is not null && _context != next)
        {
            CancelInsertion();
            Error = T("tplChanged");
        }
        _context = next;
    }

    private void Reset()
    {
        _editing = false;
        _insert = _remove = _original = null;
        _review = null;
        Error = _manual = null;
    }

    private void CancelInsertion()
    {
        _focusInsertion = true;
        _insert = null;
        _manual = Error = null;
    }

    private OutcomeTemplate[] Matches()
    {
        var term = _search.Trim();
        const StringComparison comparison = StringComparison.OrdinalIgnoreCase;
        return Eligible.Where(item => item.Name.Contains(term, comparison))
            .OrderByDescending(item => item.Name.Equals(term, comparison))
            .ThenByDescending(item => item.Name.StartsWith(term, comparison))
            .Take(term.Length == 0 ? 3 : 10).ToArray();
    }

    private bool IsSelected(OutcomeTemplate item) => _selected.Contains(item.Name);

    private void Toggle(OutcomeTemplate item)
    {
        if (!_selected.Add(item.Name)) _selected.Remove(item.Name);
    }

    private void SelectAll(ChangeEventArgs args)
    {
        if (args.Value is true) _selected.UnionWith(Saved.Items.Select(item => item.Name));
        else _selected.Clear();
    }

    private string GroupName(string pattern)
    {
        var group = Array.Find(Groups, item => item.Pattern == pattern);
        if (group is null) return $"{pattern} · {T("outcomeUnavailable")}";
        return string.IsNullOrEmpty(group.Alias) ? pattern : $"{group.Alias} ({pattern})";
    }

    private string Describe(OutcomeTemplate item) =>
        item.Groups.Length == 0 ? T("outcomeGlobal") : string.Join(", ", item.Groups.Select(GroupName));

    private string SelectedGroup
    {
        get => "";
        set { if (Groups.Any(group => group.Pattern == value)) _scope.Add(value); }
    }

    private async Task RemoveGroup(string pattern)
    {
        _scope.Remove(pattern);
        try { await _groupChoice.FocusAsync(); }
        catch (JSException) { /* Focus is an enhancement. */ }
    }

    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        if (!Management || _editing || _remove is not null || _review is not null) _mixed = false;
        if (Module is null) return;
        try
        {
            if (!Management)
            {
                if (_focusInsertion && !Busy)
                {
                    _focusInsertion = false;
                    await (_insert is null ? _searchField : _append).FocusAsync();
                }
                return;
            }
            if (_focusName && _editing)
            {
                _focusName = false;
                await _nameField.FocusAsync();
            }
            if (_editing || _remove is not null || _review is not null || _rows is null) return;
            var mixed = _selected.Count > 0 && _selected.Count != Saved.Items.Length;
            if (_mixed != mixed)
            {
                await Module.InvokeVoidAsync("setIndeterminate", _rows.Selection, mixed);
                _mixed = mixed;
            }
            if (_focusAfterSave is { } name)
            {
                _focusAfterSave = null;
                await Module.InvokeVoidAsync("restoreTemplateFocus", _create, name);
            }
        }
        catch (JSException) { /* Focus and native mixed state are enhancements. */ }
    }

    private void Edit(OutcomeTemplate? item)
    {
        Reset();
        _revision = Saved.Revision;
        _editing = _focusName = true;
        _original = item;
        _name = item?.Name ?? "";
        _body = item?.Body ?? "";
        _scope = new(item?.Groups ?? [], StringComparer.Ordinal);
        _all = _scope.Count == 0;
    }

    private Task Save() => Run(async () =>
    {
        OutcomeTemplate item = new(_name.Trim(), _body, _all ? [] : [.. _scope]);
        if (!_all && _scope.Count == 0) { Error = T("outcomeLimit"); return; }
        if (item.Error() is { } error) { Error = T(error); return; }
        var rest = Saved.Items.Where(x => x.Name != _original?.Name).ToArray();
        if (rest.Any(x => QueryTemplate.SameName(item.Name, x.Name))) { Error = T("tplNameError"); return; }
        if (await Update(_revision, [.. rest, item]))
        {
            _selected.Clear();
            Reset();
            _focusAfterSave = item.Name;
            Toasts?.Show(T("tplSuccess"));
        }
    });

    private void Remove(OutcomeTemplate item)
    {
        _revision = Saved.Revision;
        _remove = item;
    }

    private Task Delete(OutcomeTemplate item) => Run(async () =>
    {
        if (await Update(_revision, Saved.Items.Where(x => x.Name != item.Name).ToArray()))
        {
            Reset();
            _selected.Remove(item.Name);
            Toasts?.Show(T("tplRemoved", 1));
        }
    });

    private Task Export() => Run(async () =>
    {
        var items = Saved.Items.Where(IsSelected).ToArray();
        if (items.Length == 0) return;
        try
        {
            await Module.InvokeVoidAsync("exportFile", OutcomeDocument.Export(items), false,
                "socstash-outcome-templates-v1.json");
            Toasts?.Show(T("sitesDownload"));
        }
        catch (JSException) { Error = T("tplExportError"); }
    });

    private Task Read(ElementReference element) => Run(async () =>
    {
        string? text;
        try { text = await Module.InvokeAsync<string?>("readOutcomes", element); }
        catch (JSException) { Error = T("outcomeFile"); return; }
        if (text is null) return;
        var document = OutcomeDocument.Read(text);
        if (document is null)
        {
            Error = T(OutcomeDocument.IsNewer(text) ? "tplNewer" : "outcomeFile");
            return;
        }
        _revision = Saved.Revision;
        _review = new(Saved.Items, document.Templates);
    });

    private Task Import(ImportPlan<OutcomeTemplate> plan) => Run(async () =>
    {
        if (plan.Ready && await Update(_revision, plan.Result()))
        {
            Reset();
            _selected.Clear();
            Toasts?.Show(T("tplImported", plan.Additions, plan.Replacements));
        }
        else if (_revision != Saved.Revision)
        {
            _revision = Saved.Revision;
            _review = new(Saved.Items, plan.Rows.Select(row => row.Source).ToArray());
        }
    });

    private Notebook? Bind(OutcomeTemplate item)
    {
        _manual = null;
        if (!Eligible.Contains(item)) { Error = T("tplChanged"); return null; }
        var (draft, problem) = item.Bind(Active);
        if (problem is not null) Error = T("outcomeIssue", problem);
        return draft;
    }

    private Task Copy(OutcomeTemplate item) => Run(async () =>
    {
        if (Bind(item) is not { } draft) return;
        var now = DateTimeOffset.Now;
        var text = draft.Resolve(Active.Pairs, key => NoteMacros.Resolve(key, Active, ActiveName, now));
        if (text is null) { Error = T("outcomeMissing"); return; }
        if (string.IsNullOrWhiteSpace(text)) { Error = T("outcomeBlank"); return; }
        var context = _context;
        _copied = Active;
        try
        {
            await Module.InvokeVoidAsync("writePairText", text);
            Toasts?.Show(T("tplCopied", item.Name));
        }
        catch (JSException)
        {
            if (_context == context && ReferenceEquals(_copied, Active)) _manual = text;
            Error = T("tplRejected");
        }
    });

    private Task Insert(OutcomeTemplate item, bool? append = null) => Run(async () =>
    {
        if (append is not null && _insert != item) { Error = T("tplChanged"); return; }
        if (Bind(item) is not { } draft) { _insert = null; return; }
        if (Active.Notes is { Source.Length: > 0 } notes)
        {
            if (append is null) { _insert = item; _focusInsertion = true; return; }
            if (append is true) draft = notes.Append(Notebook.Literal("\n\n")).Append(draft);
        }
        _focusInsertion = _insert is not null;
        _insert = null;
        if (await SaveNotes(Active, draft)) Toasts?.Show(T("outcomeInserted"));
        else Error = T("tplChanged");
    });
}
