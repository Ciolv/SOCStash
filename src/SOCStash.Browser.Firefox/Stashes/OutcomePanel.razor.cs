// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Browser.Firefox.Stashes;

public partial class OutcomePanel
{
    [Parameter, EditorRequired] public string ActiveName { get; set; } = "";
    [Parameter, EditorRequired] public string[] Groups { get; set; } = [];
    [Parameter] public string? GroupPattern { get; set; }
    [Parameter, EditorRequired] public Func<Stash, Notebook, Task<bool>> SaveNotes { get; set; } = null!;

    [CascadingParameter(Name = "OutcomeManagement")] public bool Management { get; set; }
    private bool Managing => Management || _manage;

    private const string Tokens = "{{notes}} {{stash.name}} {{stash.url}} {{alert.name}} {{bookmarks}} " +
        "{{date}} {{datetime}}";
    private IEnumerable<OutcomeTemplate> Eligible => Saved.Items.Where(item => item.Eligible(GroupPattern));
    private readonly HashSet<string> _selected = new(StringComparer.Ordinal);
    private HashSet<string> _scope = new(StringComparer.Ordinal);
    private bool _manage, _editing, _all;
    private OutcomeTemplate? _original, _remove, _insert;
    private int _revision;
    private string _name = "", _body = "";
    private string? _manual;
    private Stash? _copied;
    private ImportPlan<OutcomeTemplate>? _review;
    private (Guid Id, string? Group, long Version) _context;

    protected override void OnParametersSet()
    {
        if (Management)
        {
            _manage = false;
            _insert = null;
            _manual = null;
        }
        var next = (Active.Id, GroupPattern, Active.NoteVersion);
        if (_context != next || !ReferenceEquals(_copied, Active)) _manual = null;
        if (_insert is not null && _context != next)
        {
            Reset();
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

    private void Manage()
    {
        Reset();
        _selected.Clear();
        _manage = !_manage;
    }

    private static void Select(HashSet<string> set, string name, ChangeEventArgs args)
    {
        if (args.Value is true) set.Add(name);
        else set.Remove(name);
    }

    private void Edit(OutcomeTemplate? item)
    {
        Reset();
        _revision = Saved.Revision;
        _editing = true;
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

    private Task Export(OutcomeTemplate? item) => Run(async () =>
    {
        OutcomeTemplate[] items = item is not null ? [item] :
            [.. Saved.Items.Where(x => _selected.Count == 0 || _selected.Contains(x.Name))];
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
            if (append is null) { _insert = item; return; }
            if (append is true) draft = notes.Append(Notebook.Literal("\n\n")).Append(draft);
        }
        _insert = null;
        if (await SaveNotes(Active, draft)) Toasts?.Show(T("outcomeInserted"));
        else Error = T("tplChanged");
    });
}
