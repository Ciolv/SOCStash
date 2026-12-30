// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Globalization;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using SOCStash.Browser.Common;
using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Browser.Firefox.Stashes;

public abstract class WorkflowPanel : ComponentBase, IAsyncDisposable
{
    [Parameter, EditorRequired] public Stash Active { get; set; } = null!;
    [Parameter] public EventCallback<Library> OutcomesLoaded { get; set; }
    [Inject] private IJSRuntime Js { get; set; } = null!;
    [CascadingParameter] protected ToastCenter? Toasts { get; set; }

    public sealed record Library(int Revision, OutcomeTemplate[] Items, bool Prompt);
    protected Library Saved { get; private set; } = new(0, [], true);
    protected bool Busy { get; private set; } = true;
    protected string? Error { get; set; }
    protected Dictionary<string, string> Labels { get; private set; } = [];
    protected string T(string key, params object[] args) =>
        args.Length == 0 ? Labels.GetValueOrDefault(key, key) :
        string.Format(CultureInfo.CurrentCulture, Labels.GetValueOrDefault(key, key), args);
    protected IJSObjectReference Module { get; private set; } = null!;
    protected DotNetObjectReference<WorkflowPanel>? Reference { get; private set; }
    private int _listener;

    protected override async Task OnInitializedAsync()
    {
        try
        {
            Module = await Js.InvokeAsync<IJSObjectReference>("import", "./js/templates/outcomes.js");
            Labels = await Module.InvokeAsync<Dictionary<string, string>>("translate", (object)Keys);
            Reference = DotNetObjectReference.Create(this);
            _listener = await Module.InvokeAsync<int>("observeOutcomes", Reference);
            Saved = await Module.InvokeAsync<Library>("savedOutcomes");
            Busy = false;
            await OutcomesLoaded.InvokeAsync(Saved);
        }
        catch (JSException) { Error = T("tplReadError"); }
    }

    protected virtual void LibraryChanged() { }

    [JSInvokable]
    public Task ReloadOutcomes() => InvokeAsync(async () =>
    {
        try
        {
            var latest = await Module.InvokeAsync<Library>("savedOutcomes");
            if (latest.Revision > Saved.Revision)
            {
                Saved = latest;
                LibraryChanged();
                await OutcomesLoaded.InvokeAsync(Saved);
            }
            StateHasChanged();
        }
        catch (JSException) { /* Check the revision again at save time. */ }
    });

    protected async Task<bool> Update(int revision, OutcomeTemplate[]? items = null, bool? prompt = null)
    {
        Library? next;
        try { next = await Module.InvokeAsync<Library?>("changeOutcomes", revision, items, prompt); }
        catch (JSException) { Error = T("tplWriteError"); return false; }
        if (next is null)
        {
            Error = T("tplStale");
            await ReloadOutcomes();
            return false;
        }
        Saved = next;
        await OutcomesLoaded.InvokeAsync(Saved);
        return true;
    }

    protected async Task Run(Func<Task> work)
    {
        if (Busy) return;
        Busy = true;
        Error = null;
        try { await work(); }
        catch (JSException) { Error = T("tplWriteError"); }
        finally { Busy = false; }
    }

    public async ValueTask DisposeAsync()
    {
        GC.SuppressFinalize(this);
        Reference?.Dispose();
        if (Module is null) return;
        try
        {
            await Module.InvokeVoidAsync("unobserveOutcomes", _listener);
            await Module.DisposeAsync();
        }
        catch (JSException) { /* Sidebar closed. */ }
    }

    private static readonly string[] Keys = """
        outcomeTitle outcomeSearch outcomeBody outcomeHint outcomeGlobal outcomeFields
        outcomeScope outcomeAddGroup outcomeNoGroups outcomeRemoveGroup
        tplChoices tplPick subCase subUngrouped
        tplMore tplNew tplLibrarySearch tplNoResults tplResults tplSelectAll
        outcomeGroups outcomeEmpty outcomeFile outcomeSyntax outcomeIssue
        outcomeMissing outcomeBlank outcomeInsert outcomeChoose outcomeAppend
        outcomeOverwrite outcomeInserted
        outcomeUnavailable outcomeRemove outcomeTokens outcomeReview outcomeLimit
        bookmarkTitle bookmarkCurrent bookmarkManual bookmarkUrl bookmarkName
        bookmarkPrompt bookmarkPromptInfo bookmarkRename bookmarkOpen bookmarkRemove bookmarkConfirmRemove bookmarkUp
        bookmarkDown bookmarkSave bookmarkDuplicate bookmarkInvalid bookmarkUnavailable
        bookmarkFailure bookmarkDone bookmarkChanged bookmarkStored
        tplEmpty tplName tplEdit tplDelete tplSave tplCancel tplChoose tplConfirm tplImport tplExport
        tplSaved tplIncoming tplNewer
        tplConflict tplRename tplReplace tplIgnore tplNameError tplSkip tplAdd tplConfirmImport tplManual tplClose
        tplCopy tplBodyError tplImported tplStale tplWriteError tplReadError tplChanged tplCopied tplRejected
        tplExportError tplSuccess sitesDownload prefCounts prefReview settingsError tplRemoved tplLibrary
        """.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries)
        .Concat(NoteFields.Tokens.Select(field => field.Label)).ToArray();
}
