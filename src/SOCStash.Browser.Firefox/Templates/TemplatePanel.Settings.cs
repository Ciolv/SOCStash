// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;
using Microsoft.JSInterop;
using SOCStash.Browser.Common;
using SOCStash.Core.Templates;

namespace SOCStash.Browser.Firefox.Templates;

public sealed partial class TemplatePanel
{
    private TransferNotice.Result? _settingsSuccess;
    private TransferNotice.Result? _transferSuccess;
    private string? _settingsError;
    private readonly HashSet<QueryTemplate> _selected = [];
    private TemplateLibrary<QueryTemplate>? _rows;
    private bool _mixed;
    private bool ShowingLibrary => !_editing && _deleting.Length == 0 && _review is null;
    private bool AllSelected => _selected.Count > 0 && _selected.Count == _library.Items.Length;
    private string? _focusAfterSave;
    private QueryTemplate[] _deleting = [];
    private string? _removeLanguage;
    private int _fileKey;
    private TemplateReview? _review;

    private void SelectAll(ChangeEventArgs args)
    {
        if (args.Value is true) _selected.UnionWith(_library.Items);
        else _selected.Clear();
    }

    private void Toggle(QueryTemplate item)
    {
        if (!_selected.Add(item)) _selected.Remove(item);
    }

    private void Cancel()
    {
        _editing = false;
        _original = null;
        _name = _languageId = "";
        _drafts.Clear();
        _warned = null;
        _focusWarning = false;
        _deleting = [];
        _transferSuccess = _settingsSuccess = null;
        _removeLanguage = _settingsError = null;
        _review = null;
    }

    private void AskDelete(QueryTemplate item)
    {
        Cancel();
        _deleting = [item];
    }

    private QueryTemplate[] Affected(string id) =>
        _library.Items.Where(item => item.Bodies.Any(body => body.LanguageId == id)).ToArray();

    private void AskRemoveLanguage(string id)
    {
        Cancel();
        _removeLanguage = id;
        _deleting = Affected(id);
    }

    private async Task DeleteAsync(bool export)
    {
        var reviewed = _deleting;
        var id = _removeLanguage;
        if (_busy || reviewed.Length == 0) return;
        _busy = true;
        try
        {
            if (export && !await _module!.InvokeAsync<bool>("exportFile", TemplateDocument.Export(reviewed), true))
            {
                _settingsError = L("tplExportError");
                return;
            }
            await ReadAsync();
            if (id is not null && (Languages.ContainsKey(id) || !reviewed.SequenceEqual(Affected(id))) ||
                reviewed.Except(_library.Items).Any())
            {
                _settingsError = L("tplStale");
                return;
            }
            var items = id is null
                ? _library.Items.Except(reviewed)
                : _library.Items.Select(item => item.Without(id)).OfType<QueryTemplate>();
            await CommitAsync(items.ToArray(), F(id is null ? "tplRemoved" : "tplVersionsRemoved", reviewed.Length));
        }
        catch (JSException)
        {
            _settingsError = L(export ? "tplExportError" : "tplReadError");
        }
        finally
        {
            _busy = false;
        }
    }

    private async Task ExportAsync()
    {
        if (_busy || _selected.Count == 0) return;
        _transferSuccess = _settingsSuccess = null;
        _settingsError = null;
        try
        {
            var file = TemplateDocument.Export(_library.Items.Where(_selected.Contains));
            await _module!.InvokeAsync<bool>("exportFile", file, false);
            _transferSuccess = new(L("sitesDownload"));
        }
        catch (JSException)
        {
            _settingsError = L("tplExportError");
        }
    }

    private async Task ImportAsync(InputFileChangeEventArgs args)
    {
        if (_busy) return;
        Cancel();
        _busy = true;
        try
        {
            await using var stream = args.File.OpenReadStream(long.MaxValue);
            using var reader = new StreamReader(stream, new UTF8Encoding(false, true), false);
            var file = TemplateDocument.Read((await reader.ReadToEndAsync()).TrimStart('\uFEFF'), Languages.Keys);
            if (file.Error is { } key)
            {
                var reason = file.Invalid > 0 ? F("tplInvalid", file.Invalid, file.Entry) : L("tplZero");
                _settingsError = reason + " " + L(key);
                return;
            }
            await ReadAsync();
            _review = new(_library.Items, file.Items);
        }
        catch (Exception ex) when (ex is JSException or IOException or DecoderFallbackException)
        {
            _settingsError = L("tplZero") + " " + L("tplFile");
        }
        finally
        {
            _fileKey++;
            _busy = false;
        }
    }

    private async Task MergeAsync(TemplateReview plan)
    {
        if (_busy || _review != plan || !plan.Ready) return;
        var result = F("tplImported", plan.Additions, plan.Replacements);
        if (plan.Additions + plan.Replacements == 0)
        {
            _settingsError = null;
            _error = null;
            await ReloadTemplates();
            if (_error is not null) _settingsError = _error;
            if (_review != plan || _settingsError is not null) return;
            Cancel();
            _transferSuccess = new(result);
            return;
        }
        await CommitAsync(plan.Result(), result, imported: true);
    }

    private async Task CommitAsync(QueryTemplate[] items, string success, bool imported = false)
    {
        _busy = true;
        _transferSuccess = _settingsSuccess = null;
        _settingsError = null;
        try
        {
            var next = new Library(_library.Revision, items);
            var result = await _module!.InvokeAsync<Exchange>("exchange", next);
            if (result.Saved)
            {
                if (_editing) _focusAfterSave = _original is null ? "" : _name.Trim();
                Cancel();
                if (imported) _transferSuccess = new(success);
                else _settingsSuccess = new(success);
            }
            else _settingsError = L("tplStale");
            Apply(result.Library);
        }
        catch (JSException)
        {
            _settingsError = L("tplWriteError");
        }
        finally
        {
            _busy = false;
        }
    }
}
