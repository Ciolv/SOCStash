// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Languages;
using SOCStash.Core.Templates;

namespace SOCStash.Browser.Firefox.Templates;

public sealed partial class TemplatePanel
{
    private sealed record Draft(string Body, QueryAnalysis Analysis);
    private readonly Dictionary<string, Draft> _drafts = [];
    private bool _editing;
    private QueryTemplate? _original;
    private string _name = "";
    private string _languageId = "";
    private QueryTemplate? _warned;
    private ElementReference _editorForm, _nameField;
    private bool _focusName;
    private ElementReference _warning;
    private bool _focusWarning;
    private IJSObjectReference? _editor;
    private bool _plainText;
    private string[] _editorKeys = [];
    private string? _editorGroup;

    private static string Label(string id) => Languages.GetValueOrDefault(id, id);

    private static string Labels(QueryTemplate item) =>
        string.Join(", ", item.Bodies.Select(body => Label(body.LanguageId)));

    private void Edit(QueryTemplate? item)
    {
        Cancel();
        _editing = _focusName = true;
        _original = item;
        _name = item?.Name ?? "";
        foreach (var body in item?.Bodies ?? [])
            UpdateBody(body.LanguageId, body.Body);
        var preferred = Language.EffectiveId ?? "";
        _languageId = item is null || _drafts.ContainsKey(preferred) ? preferred : item.Bodies[0].LanguageId;
    }

    private void CancelEditor()
    {
        _focusAfterSave = _original?.Name ?? "";
        Cancel();
    }

    private void DraftChanged()
    {
        _settingsError = null;
        _warned = null;
    }

    private void UpdateBody(string id, string value)
    {
        DraftChanged();
        _drafts[id] = new(value, QuerySyntax.Analyze(id, value));
    }

    private void RemoveBody()
    {
        DraftChanged();
        _drafts.Remove(_languageId);
    }

    [JSInvokable]
    public TemplateChoice[] SuggestFields(string id, string source, int caret) =>
        _editing && !_disposed && id == $"tpl-body-{_languageId}"
            ? NoteFields.Describe(TemplateCompletion.Suggest(_languageId, source, caret, KeySuggestions), _strings)
            : [];

    private async Task SetupEditorAsync()
    {
        if (_focusName)
        {
            _focusName = false;
            await _nameField.FocusAsync();
        }
        if (!_plainText)
        {
            try
            {
                _editor ??= await Js.InvokeAsync<IJSObjectReference>("import", "./js/templates/editor.js");
                bool changed = _editorGroup != GroupId || !_editorKeys.SequenceEqual(KeySuggestions);
                _editorGroup = GroupId;
                _editorKeys = KeySuggestions;
                await _editor.InvokeVoidAsync("setupEditor", _editorForm, _reference, changed);
            }
            catch (JSException)
            {
                // Highlighting is optional. Native editing and validation still work.
                _plainText = true;
            }
        }
        if (_focusWarning)
        {
            _focusWarning = false;
            await _warning.FocusAsync();
        }
    }

    private Task SaveAsync() => SaveDraftAsync(false);

    private async Task SaveDraftAsync(bool acceptWarning)
    {
        if (_busy) return;
        if (_original is not null && !_library.Items.Contains(_original))
        {
            _settingsError = L("tplStale");
            return;
        }
        var rest = _library.Items.Where(item => item != _original).ToArray();
        var bodies = _drafts.Select(entry => new TemplateBody(entry.Key, entry.Value.Body)).ToArray();
        var draft = new QueryTemplate(_name, bodies)
        {
            LocalId = _original?.LocalId ?? Guid.NewGuid().ToString("N")
        };
        if (draft.Error(rest, Languages.Keys) is { } error)
        {
            _warned = null;
            var invalid = bodies.FirstOrDefault(body => body.Error(Languages.Keys) == error);
            if (invalid is not null) _languageId = invalid.LanguageId;
            _settingsError = L(bodies.Length == 0 && _languageId.Length > 0 ? "tplBodyError" : error);
            return;
        }
        if ((!acceptWarning || _warned != draft) &&
            bodies.FirstOrDefault(body => _drafts[body.LanguageId].Analysis.Issue is not null) is { } problem)
        {
            _languageId = problem.LanguageId;
            _settingsError = null;
            _warned = draft;
            _focusWarning = true;
            return;
        }
        await CommitAsync([.. rest, draft with { Name = _name.Trim() }], L("tplSuccess"));
    }
}
