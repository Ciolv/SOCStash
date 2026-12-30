// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Globalization;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using SOCStash.Browser.Common;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Browser.Firefox.Templates;

public sealed partial class TemplatePanel : IAsyncDisposable
{
    [Parameter, EditorRequired] public Stash Active { get; set; } = default!;
    [Parameter, EditorRequired] public LanguageContext Language { get; set; } = default!;
    [Parameter, EditorRequired] public Func<Task<LanguageContext>> ReadLanguage { get; set; } = default!;
    [Inject] private TimeProvider Clock { get; set; } = null!;
    [Parameter] public string ActiveName { get; set; } = "";
    [Parameter] public CaptureInsights? Insights { get; set; }
    [Parameter] public string? GroupId { get; set; }
    [Parameter] public string[] KeySuggestions { get; set; } = [];
    [Parameter] public RenderFragment? LanguageSelector { get; set; }
    [Parameter] public EventCallback OpenSettings { get; set; }
    [Inject] private IJSRuntime Js { get; set; } = default!;

    public sealed record Library(int Revision, QueryTemplate[] Items);
    public sealed record Exchange(bool Saved, Library Library);
    private sealed record Picker(QueryTemplate Source, Stash Initial, LanguageContext Context,
        TemplateBody? Body, QueryPart[] Parts);

    private static IReadOnlyDictionary<string, string> Languages => LanguageRegistry.Labels;
    private static readonly string[] TextKeys =
    [
        .. NoteFields.Tokens.Select(field => field.Label),
        "tplTitle", "tplEmpty", "tplEmptyPool", "tplNoMatch", "tplSettings", "tplLibrary", "tplEdit", "tplDelete",
        "tplNew", "tplName", "tplLanguage", "tplChoose", "tplBody", "tplHint", "tplChoices", "tplSave",
        "tplCancel", "tplVersions", "tplConfigured", "tplRemoveVersion", "tplVersionsRemoved",
        "tplConfirmVersions", "tplPickLanguage", "tplCopyLanguage", "tplWarnings",
        "tplLocation", "tplSaveAnyway", "tplQueryUnclosed", "tplQueryDelimiter",
        "tplQueryOperand", "tplQueryOperator", "tplQuerySource", "tplQueryCommand",
        "tplQueryRange", "tplQueryLiteral",
        "tplUnavailable", "tplReviewDelete", "tplConfirmDelete", "tplConfirm", "tplExportDelete", "tplDeleteOnly",
        "tplSelectAll", "tplExport", "tplImport", "tplSaved", "tplIncoming",
        "tplConflict", "tplRename", "tplReplace", "tplIgnore", "tplNameError", "tplSkip", "tplAdd", "tplConfirmImport",
        "tplRetry", "tplManual", "tplClose", "tplPick", "tplCopy", "tplLanguageError", "tplBodyError", "tplSyntax",
        "tplFile", "tplNewer", "tplInvalid", "tplImported", "tplStale", "tplRemoved", "tplWriteError", "tplReadError",
        "tplChanged", "tplIneligible", "tplFormat", "tplBlank", "tplCopied", "tplMissing", "tplRejected",
        "tplExportError", "sitesDownload", "prefCounts", "prefReview", "settingsError",
        "tplSuccess", "tplZero", "tplSearch", "tplFrequent", "tplSuggested",
        "tplResults", "tplNoResults", "tplLibrarySearch", "tplMore", "subCase", "subUngrouped"
    ];
    private Dictionary<string, string> _strings = [];
    private string L(string key) => _strings.GetValueOrDefault(key, key);
    private string F(string key, params object[] values) => string.Format(CultureInfo.CurrentCulture, L(key), values);
    private IJSObjectReference? _module;
    private DotNetObjectReference<TemplatePanel>? _reference;
    private Library _library = new(0, []);
    private IEnumerable<QueryTemplate> Sorted => TemplateDiscovery.ByName(_library.Items);
    private IEnumerable<QueryTemplate> Eligible => _library.Items.Where(item => item.Eligible(Language.PoolMembers));
    private readonly Dictionary<QueryTemplate, int> _copies = [];
    private string _search = "";
    private string _libraryFilter = "";
    private bool Grouped => GroupId is { Length: > 0 } and not "ungrouped";

    private QueryTemplate[] Discover() =>
        string.IsNullOrWhiteSpace(_search) && Grouped && GroupId is { } group
            ? QueryRecommendations.Suggest(Eligible, Language, Active, Insights, group)
            : TemplateDiscovery.Search(Eligible, _search, _copies);

    private bool _busy;
    private bool _loaded;
    private bool _disposed;
    private string? _error;
    private string? _notice;
    private string? _manual;
    private Picker? _manualRequest;
    private Picker? _picker;
    private ElementReference _dialog;
    private ElementReference _newTemplate;
    [CascadingParameter] private ToastCenter? Toasts { get; set; }

    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        if (firstRender) await InitializeAsync();
        if (_editing) await SetupEditorAsync();
        if (_focusAfterSave is { } name && _module is not null)
        {
            _focusAfterSave = null;
            try
            {
                await _module.InvokeVoidAsync("restoreTemplateFocus", _newTemplate, name);
            }
            catch (JSException)
            {
                // A failed focus handoff does not invalidate the committed save.
            }
        }
        try
        {
            if (_picker is not null && _module is not null) await _module.InvokeVoidAsync("modal", _dialog);
        }
        catch (JSException)
        {
            CancelPicker();
            _error = L("tplReadError");
            await InvokeAsync(StateHasChanged);
        }
    }

    private async Task InitializeAsync()
    {
        try
        {
            _module ??= await Js.InvokeAsync<IJSObjectReference>("import", "./js/templates/library.js");
            _strings = await _module.InvokeAsync<Dictionary<string, string>>("translate", (object)TextKeys);
            _reference ??= DotNetObjectReference.Create(this);
            await _module.InvokeVoidAsync("observe", _reference);
            await ReadAsync();
            _loaded = true;
            _error = null;
        }
        catch (JSException)
        {
            _error = L("tplReadError");
        }
        await InvokeAsync(StateHasChanged);
    }

    [JSInvokable]
    public async Task ReloadTemplates()
    {
        try
        {
            await ReadAsync();
        }
        catch (JSException)
        {
            CancelPicker();
            _error = L("tplReadError");
        }
        await InvokeAsync(StateHasChanged);
    }

    private async Task ReadAsync()
    {
        try
        {
            var result = await _module!.InvokeAsync<Exchange>("exchange");
            Apply(result.Library);
        }
        catch (JSException)
        {
            CancelPicker();
            throw;
        }
    }

    private void Apply(Library latest)
    {
        if (latest.Revision <= _library.Revision) return;
        _library = latest;
        foreach (var removed in _copies.Keys.Except(latest.Items).ToArray()) _copies.Remove(removed);
        _selected.IntersectWith(latest.Items);
        CheckPicker();
        if (_review is not null)
        {
            _review = _review.Refresh(latest.Items);
            _settingsError = L("tplStale");
        }
        if (_removeLanguage is { } id && !_deleting.SequenceEqual(Affected(id)))
        {
            _deleting = Affected(id);
            _settingsError = L("tplStale");
        }
    }

    protected override void OnParametersSet()
    {
        CheckPicker();
    }

    private void CheckPicker()
    {
        if (_picker is { } pending && !Current(pending, Language)) CancelPicker();
        if (_manualRequest is { } manual && !Current(manual, Language)) CloseManual();
    }

    private bool Current(Picker pending, LanguageContext language)
    {
        var item = pending.Source;
        if (!_library.Items.Contains(item) || pending.Initial.Id != Active.Id ||
            !pending.Initial.Pairs.SequenceEqual(Active.Pairs))
            _error = L("tplChanged");
        else if (!item.Eligible(language.PoolMembers)) _error = L("tplIneligible");
        else if (!Available(item, language).Any()) _error = L("tplUnavailable");
        else if (pending.Context.EffectiveId != language.EffectiveId ||
            !Available(item, pending.Context).SequenceEqual(Available(item, language)))
            _error = L("tplChanged");
        else return true;
        return false;
    }

    private void PickerKeyDown(Microsoft.AspNetCore.Components.Web.KeyboardEventArgs args)
    {
        if (args.Key == "Escape") CancelPicker();
    }

    private void CancelPicker() => _picker = null;

    private void CloseManual()
    {
        _manualRequest = null;
        _manual = null;
    }

    private static IEnumerable<TemplateBody> Available(QueryTemplate item, LanguageContext context) =>
        item.EligibleBodies(context.PoolMembers).Where(body => Languages.ContainsKey(body.LanguageId));

    private async Task CopyAsync(QueryTemplate source, Picker? pending = null, TemplateBody? choice = null)
    {
        if (_busy || _module is null) return;
        _busy = true;
        CloseManual();
        _notice = _error = null;
        try
        {
            var request = pending ?? new Picker(source, Active, Language, null, []);
            await ReadAsync();
            var language = await ReadLanguage();
            if (_disposed || pending is not null && _picker != pending) return;
            if (!Current(request, language) || !Current(request, Language))
            {
                CancelPicker();
                return;
            }
            if (request.Body is null)
            {
                var body = choice ?? source.SelectBody(language);
                if (body is null)
                {
                    _picker = request;
                    return;
                }
                if (!Available(source, language).Contains(body))
                {
                    CancelPicker();
                    _error = L("tplUnavailable");
                    return;
                }
                request = request with { Body = body, Parts = body.Bind(request.Initial.Pairs) };
            }
            if (request.Parts.Any(part => part.Ambiguous && part.Choice is null))
            {
                _picker = request;
                return;
            }
            CancelPicker();
            var (text, missing) = request.Body.Resolve(request.Parts, Active, ActiveName, Clock.GetLocalNow());
            if (string.IsNullOrWhiteSpace(text)) _error = L("tplBlank");
            else await WriteAsync(request, text, missing);
        }
        catch (Exception ex) when (ex is JSException or FormatException or InvalidOperationException)
        {
            CancelPicker();
            _error = L(ex is FormatException ? "tplFormat" : "tplReadError");
        }
        finally
        {
            _busy = false;
        }
    }

    private async Task WriteAsync(Picker request, string text, string[] missing)
    {
        var item = request.Source;
        try
        {
            await _module!.InvokeVoidAsync("writePairText", text);
            if (!Grouped) _copies[item] = _copies.GetValueOrDefault(item) + 1;
            _notice = F("tplCopied", item.Name);
            if (missing.Length > 0) _notice += " " + F("tplMissing", string.Join(", ", missing));
            Toasts?.Show(_notice);
            if (GroupId is { Length: > 0 } group && group != "ungrouped" && Insights?.Enabled != false)
            {
                try
                {
                    await _module!.InvokeVoidAsync("updateInsights",
                        new InsightRequest("query", group, Key: item.LocalId), request.Initial.Id);
                }
                catch (JSException)
                {
                    // Recording usage must never turn a completed clipboard write into a failed copy.
                }
            }
        }
        catch (JSException)
        {
            if (Current(request, Language))
            {
                _manualRequest = request;
                _manual = text;
            }
        }
    }

    public async ValueTask DisposeAsync()
    {
        _disposed = true;
        _reference?.Dispose();
        if (_module is not null)
        {
            try
            {
                await _module.InvokeVoidAsync("unobserve");
                await _module.DisposeAsync();
                if (_editor is not null) await _editor.DisposeAsync();
            }
            catch (JSDisconnectedException)
            {
                // Sidebar teardown already closed the channel.
            }
        }
    }
}
