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
    [Inject] private TimeProvider Clock { get; set; } = null!;
    [Parameter, EditorRequired] public string ActiveName { get; set; } = "";
    [Parameter, EditorRequired] public StashPanel.Group[] Groups { get; set; } = [];
    [Parameter] public string? GroupPattern { get; set; }
    [Parameter, EditorRequired] public Func<Stash, Notebook, Task<bool>> SaveNotes { get; set; } = null!;

    [CascadingParameter] private PreferenceNavigation.Page? SelectedPage { get; set; }
    private bool Management => SelectedPage == PreferenceNavigation.Outcomes;
    [Parameter] public string[] KeySuggestions { get; set; } = [];
    private ElementReference _source;
    private string[] _editorKeys = [];

    [JSInvokable]
    public TemplateChoice[] SuggestFields(string id, string source, int caret) =>
        _editing && Management && id == "analysis-source"
            ? NoteFields.Describe(TemplateCompletion.Suggest(null, source, caret, KeySuggestions), Labels)
            : [];

    private IEnumerable<OutcomeTemplate> Sorted => TemplateDiscovery.ByName(Saved.Items);
    private IEnumerable<OutcomeTemplate> Eligible => Saved.Items.Where(item => item.Eligible(GroupPattern));
    private readonly HashSet<string> _selected = new(StringComparer.Ordinal);
    private string _search = "", _libraryFilter = "";
    private TemplateSearch? _searchField;
    private ElementReference _create, _nameField, _groupChoice, _dialog;
    private bool _focusName, _focusInsertion;
    private string? _focusAfterSave;
    private HashSet<string> _scope = new(StringComparer.Ordinal);
    private bool _editing, _all;
    private string Availability
    {
        get => _all ? "all" : "selected";
        set => _all = value == "all";
    }
    private OutcomeTemplate? _original, _remove;
    private sealed record Pending(OutcomeTemplate Template, OutcomePlan Plan, bool Inserting);
    private Pending? _insert, _picker;
    private int _revision;
    private string _name = "", _body = "";
    private string? _manual;
    private Stash? _copied;
    private ImportPlan<OutcomeTemplate>? _review;
    private (Guid Id, string? Group, long Version, long Evidence) _context;

    protected override void LibraryChanged()
    {
        _selected.Clear();
        _manual = null;
        if ((_insert ?? _picker) is { } pending && !Available(pending.Template))
        {
            CancelInsertion();
            Error = T("tplChanged");
        }
    }

    protected override void OnParametersSet()
    {
        if (Management)
        {
            _picker = _insert = null;
            _focusInsertion = false;
            _manual = null;
        }
        var next = (Active.Id, GroupPattern, Active.NoteVersion, Active.EvidenceRevision);
        if (_context != next || !ReferenceEquals(_copied, Active)) _manual = null;
        if ((_insert ?? _picker) is not null && _context != next)
        {
            CancelInsertion();
            Error = T("tplChanged");
        }
        _context = next;
    }

    private void Reset()
    {
        _editing = false;
        _picker = _insert = null;
        _remove = _original = null;
        _review = null;
        Error = _manual = null;
    }

    private void CancelEditor()
    {
        _focusAfterSave = _original?.Name ?? "";
        Reset();
    }

    private void CancelInsertion()
    {
        _focusInsertion = true;
        _picker = _insert = null;
        _manual = Error = null;
    }

    private OutcomeTemplate[] Matches() => TemplateDiscovery.Search(Eligible, _search);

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
        if (Module is null) return;
        try
        {
            if (!Management)
            {
                if (_picker is not null)
                {
                    try { await Module.InvokeVoidAsync("modal", _dialog); }
                    catch (JSException)
                    {
                        CancelInsertion();
                        Error = T("tplReadError");
                        await InvokeAsync(StateHasChanged);
                    }
                    return;
                }
                if (_focusInsertion && !Busy)
                {
                    _focusInsertion = false;
                    if (_insert is null) await _searchField!.FocusAsync();
                }
                return;
            }
            if (_editing)
            {
                bool changed = !_editorKeys.SequenceEqual(KeySuggestions);
                _editorKeys = KeySuggestions;
                await Module.InvokeVoidAsync("attachChoices", _source, Reference, changed);
            }
            if (_focusName && _editing)
            {
                _focusName = false;
                await _nameField.FocusAsync();
            }
            if (_editing || _remove is not null || _review is not null) return;
            if (_focusAfterSave is { } name)
            {
                _focusAfterSave = null;
                await Module.InvokeVoidAsync("restoreTemplateFocus", _create, name);
            }
        }
        catch (JSException) { /* Focus is an enhancement. */ }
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
        var rest = Saved.Items.Where(x => x.Name != _original?.Name).ToArray();
        if (item.Error(rest) is { } error) { Error = T(error); return; }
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
        Error = null;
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
        try { text = await Module.InvokeAsync<string?>("readTemplates", element); }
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

    private void PickerKeyDown(Microsoft.AspNetCore.Components.Web.KeyboardEventArgs args)
    {
        if (args.Key == "Escape") CancelInsertion();
    }

    private bool Available(OutcomeTemplate template) =>
        Eligible.Any(item => item.Name == template.Name && item.SameBodies(template));

    private Task Prepare(OutcomeTemplate item, bool inserting) => Run(async () =>
    {
        _manual = null;
        if (!Available(item)) { Error = T("tplChanged"); return; }
        var plan = item.Prepare(Active);
        if (plan.Problem is { } problem) { Error = T("outcomeIssue", problem); return; }
        Pending pending = new(item, plan, inserting);
        if (plan.Parts.Any(part => part.Ambiguous)) _picker = pending;
        else await Apply(pending, null);
    });

    private Task Confirm(Pending pending, bool? append = null) => Run(async () =>
    {
        if (!ReferenceEquals(pending, append is null ? _picker : _insert) || !Available(pending.Template))
        {
            Error = T("tplChanged");
            return;
        }
        CancelInsertion();
        await Apply(pending, append);
    });

    private async Task Apply(Pending pending, bool? append)
    {
        var (draft, problem) = pending.Plan.Bind(append is true);
        if (draft is null) { Error = T("outcomeIssue", problem!); return; }
        if (!pending.Inserting)
        {
            await Copy(pending.Template, draft);
            return;
        }
        if (append is null && Active.Notes is { Source.Length: > 0 })
        {
            _insert = pending;
            _focusInsertion = true;
            return;
        }
        if (await SaveNotes(Active, draft)) Toasts?.Show(T("outcomeInserted"));
        else Error = T("tplChanged");
    }

    private async Task Copy(OutcomeTemplate item, Notebook draft)
    {
        var text = draft.Resolve(Active, ActiveName, Clock.GetLocalNow());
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
    }
}
