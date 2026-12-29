// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using SOCStash.Browser.Common;
using SOCStash.Core.Stashes;

namespace SOCStash.Browser.Firefox.Stashes;

public partial class StashPanel
{
    private static readonly (string Action, string Key, string Icon)[] FieldCommands =
    [
        ("details", "subDetails", "eye"), ("move", "subMove", "layers"), ("link", "subLink", "link"),
        ("unlink", "subUnlink", "link-broken"), ("relink", "subRelink", "link"),
        ("remove", "subRemove", "x")
    ];

    private SectionSession? _session;
    private SectionSession Sections => _session ??= new(this);

    [JSInvokable]
    public async Task DropEvidence(Guid id, long revision, Guid? from, Guid? to, int sequence)
    {
        if ((_state?.ActiveId != id && _inspectedStash != id) || from == to ||
            FindStash(id) is not { } stash || !await FinishInterruptionAsync()) return;
        await Sections.ExecuteSectionAsync(stash,
            new(sequence == 0 ? "reorder" : "move", revision, from, to, sequence));
        StateHasChanged();
    }

    private async Task ClearSectionsAsync(Stash stash, string action)
    {
        if (_confirmClear != stash || !await FinishInterruptionAsync()) return;
        _confirmClear = null;
        _menuOwner = null;
        await Sections.ExecuteSectionAsync(stash, new(action, stash.EvidenceRevision));
    }

    private sealed class SectionSession(StashPanel panel)
    {
        internal sealed record Prompt(Stash Owner, SectionEdit Request);
        internal Prompt? Current { get; private set; }

        internal string ParentLabel(Stash stash) => panel.Label(stash.IsCase() ? "subCase" : "subUngrouped");

        internal string Destination(Stash stash, Guid? id) =>
            stash.SubStashes.FirstOrDefault(section => section.Id == id) is { } item
                ? stash.Label(item) : ParentLabel(stash);

        internal static IEnumerable<EvidenceList.Row> VisibleRows(Stash stash)
        {
            var sections = stash.Sections();
            foreach (var section in sections.Where(item => !item.Collapsed))
                foreach (var pair in stash.Fields(section.Id))
                    yield return new(pair, section.Id);
            if (sections.Length > 0 && stash.ParentCollapsed) yield break;
            foreach (var pair in stash.Fields(null)) yield return new(pair, null);
        }

        internal void DismissPrompt()
        {
            if (Current is { } prompt) panel._focusTarget = $"fields-{prompt.Owner.Id}";
            Current = null;
        }

        internal void ObserveEvidence(StashState updated)
        {
            if (Current is { } open && (updated.ActiveId != panel._state?.ActiveId ||
                updated.Stashes.All(stash => stash.Id != open.Owner.Id))) Current = null;

            var active = updated.Stashes.FirstOrDefault(item => item.Id == updated.ActiveId);
            if (active is null || panel._state?.ActiveId != active.Id ||
                panel.FindStash(active.Id)?.ManualRevision == active.ManualRevision ||
                active.Pairs.FirstOrDefault(item => item.Seq == active.LastManualSeq) is not { } pair) return;
            var section = active.LastManualSection;
            var notice = panel.Format("subSaved", pair.Key, Destination(active, section));
            async Task OfferMove(ToastCenter.Entry entry)
            {
                if (!panel.Toasts.Remove(entry) || panel._state?.ActiveId != active.Id ||
                    panel.FindStash(active.Id) is not { } current ||
                    !current.Fields(section).Any(item => item.Seq == pair.Seq))
                    return;
                await OrganizePairAsync(current, pair, "move", section);
            }
            panel.Toasts.OfferUndo(active.Id, () => notice, panel.Label("subMove"),
                EventCallback.Factory.Create<ToastCenter.Entry>(panel, OfferMove));
        }

        internal async Task OrganizePairAsync(Stash stash, CapturedPair pair, string action, Guid? section)
        {
            if (!await panel.FinishInterruptionAsync()) return;
            var edit = new SectionEdit(action, stash.EvidenceRevision, section, Seq: pair.Seq);
            if (action is "details" or "link" or "move" or "relink")
                Current = new(stash, edit);
            else if (action is "unlink" or "remove") await ExecuteSectionAsync(stash, edit);
        }

        internal async Task SectionActionAsync(Stash stash, EvidenceList.Selection selection)
        {
            if (!await panel.FinishInterruptionAsync()) return;
            var (action, section) = selection;
            var edit = new SectionEdit(action, stash.EvidenceRevision, section?.Id);
            switch (action)
            {
                case "open":
                    await OpenSourceAsync(stash.Id, section!);
                    break;
                case "copy" or "copy-grouped":
                    await CopySectionAsync(stash.Id, section?.Id, action == "copy-grouped");
                    break;
                case "reset":
                    await ExecuteSectionAsync(stash, edit with { Action = "rename" });
                    break;
                case "create" or "restore" or "rename" or "delete-parent":
                case "delete" when stash.Fields(section!.Id).Length > 0 || stash.Notes?.Uses(section.Id) == true:
                    Current = new(stash, edit with { Name = action == "rename" ? section?.Name : null });
                    break;
                default:
                    await ExecuteSectionAsync(stash, edit);
                    break;
            }
        }

        internal async Task OpenSourceAsync(Guid id, SubStash section)
        {
            try
            {
                if (!section.CanOpen() || panel._module is not { } module ||
                    !await panel.RefreshSnapshotAsync() ||
                    panel.FindStash(id)?.SubStashes.Contains(section) != true ||
                    !await module.InvokeAsync<bool>("openAlertSource", section.SourceUrl))
                    panel._error = panel.Label("stashUrlOpenFailed");
            }
            catch (JSException) { panel._error = panel.Label("stashUrlOpenFailed"); }
        }

        internal async Task CopySectionAsync(Guid id, Guid? section, bool grouped)
        {
            var request = ++panel._copyRequest;
            if (!await panel.RefreshSnapshotAsync() || request != panel._copyRequest ||
                panel._module is not { } module ||
                (panel._state?.ActiveId != id && panel._inspectedStash != id) ||
                panel.FindStash(id) is not { } stash) return;
            var rows = grouped ? stash.Pairs : stash.Fields(section);
            if (rows.Count == 0) return;
            var text = grouped
                ? PairClipboardText.FormatGrouped(stash, ParentLabel(stash))
                : PairClipboardText.FormatAll(rows);
            await panel.WriteCopyAsync(module, id, text,
                () => panel.Format(rows.Count == 1 ? "stashCopiedOne" : "stashCopiedMany", rows.Count),
                panel.Format(rows.Count == 1 ? "stashCopyFailedOne" : "stashCopyFailedMany", rows.Count));
        }

        internal async Task ExecuteSectionAsync(Stash stash, SectionEdit edit)
        {
            if (panel._busy) return;
            Current = null;
            var result = await panel.RemoveAsync("section", stash.Id, edit, stash.NoteVersion);
            if (result?.State.Stashes.FirstOrDefault(s => s.Id == stash.Id) is not { } saved) return;
            if (edit.Action is "expand" or "collapse" or "expand-parent" or "collapse-parent") return;
            if (edit.Action == "unlink")
            {
                await panel.BeginEdit(saved, saved.Pairs[^1], false, edit.From);
                return;
            }

            var target = edit.Action == "create" ? saved.SubStashes[^1].Id : edit.To ?? edit.From;
            var title = Destination(saved, target);
            panel._focusTarget = saved.Sections().Any(item => item.Id == target)
                ? $"section-{target}" : $"fields-{stash.Id}";
            if (edit.Action is "move" or "link" or "remove" or "delete" or "delete-fields"
                or "delete-parent" or "clear" or "clear-all"
                || edit is { Action: "create", Seq: > 0 })
            {
                var notice = edit.Action switch
                {
                    "delete" or "delete-fields" => panel.Format("subDeleted", Destination(stash, edit.From)),
                    "delete-parent" => panel.Format("subParentDeleted", ParentLabel(stash)),
                    "clear" or "clear-all" => panel.Format("stashCleared", panel.DisplayLabel(stash)),
                    "move" or "create" => panel.Format("subMoved", stash.Pairs.First(p => p.Seq == edit.Seq).Key,
                        Destination(saved, edit.Action == "move" ? edit.To : target)),
                    _ => panel.Format("subChange", panel.DisplayLabel(stash))
                };
                async Task Undo(ToastCenter.Entry entry)
                {
                    if (!await panel.FinishInterruptionAsync() || !panel.Toasts.Remove(entry)) return;
                    await ExecuteSectionAsync(saved, new("undo", saved.EvidenceRevision, Previous: stash));
                }
                panel.Toasts.OfferUndo(stash.Id, () => notice, panel.Label("pairUndo"),
                    EventCallback.Factory.Create<ToastCenter.Entry>(panel, Undo));
            }
            else panel.Toasts.Show(edit.Action == "undo" ? panel.Label("subRestored") :
                panel.Format("subChange", title), owner: stash.Id);
        }
    }
}
