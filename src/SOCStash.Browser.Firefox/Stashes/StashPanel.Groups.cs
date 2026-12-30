// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.JSInterop;
using SOCStash.Browser.Common;
using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Browser.Firefox.Stashes;

public partial class StashPanel
{
    public sealed record Group(string Id, string Pattern, string Label, string? Alias, Guid[] Members,
        string? PoolId = null, string? DefaultTemplate = null);
    public sealed record GroupView(Group[] Groups, string Mode, string Selected, string Active, string Marker,
        LanguagePool[]? Pools = null, PoolNotice[]? Notices = null, bool Failed = false)
    {
        internal static string[] Suggestions(StashState state, Group[] groups, string active)
        {
            var members = groups.FirstOrDefault(group => group.Id == active && group.Pattern.Length > 0 &&
                group.Members.Contains(state.ActiveId))?.Members.ToHashSet() ?? [state.ActiveId];
            return FieldKeys.ForGroup(state.Stashes.Where(s => members.Contains(s.Id)));
        }
    }

    private GroupSession? _settings;
    private GroupSession Settings => _settings ??= new(this);

    public sealed partial class GroupSession(StashPanel panel)
    {
        internal sealed record Section(Group Group, Stash[] Rows)
        {
            public bool Pinned => Rows.Any(s => s.Pinned);
        }
        internal sealed record PreviewRow(string Pattern, int Count);
        internal sealed record Failure(string Key, string Conflict);

        internal string[] KeySuggestions = [];
        internal Group[] Groups = [];
        internal Section[] Sections = [];
        internal string Mode = "horizontal-tabs";
        internal string Selected = "";
        internal string ActiveGroup = "";
        internal string Marker = "";
        internal bool EditingGroup { get; private set; }
        internal string GroupId = "";
        internal string Pattern = "";
        internal string Alias = "";
        internal string DefaultTemplate = "";
        internal WorkflowPanel.Library Library { get; private set; } = new(-1, [], true);
        private OutcomeTemplate[] _defaults = [];
        internal string? Inline;
        internal string? GroupError;
        internal bool WorkspaceGroupAction;
        internal string? GroupFocus;
        internal PreviewRow[]? Preview;
        internal readonly HashSet<string> Chosen = [];
        internal ImportData? Review;
        internal bool SavingGroup;
        internal TransferNotice.Result? GroupSuccess;

        internal void RefreshGroups(GroupView? view)
        {
            if (panel._state is not { } state) return;
            RefreshLanguages(view);
            Groups = view?.Groups ?? [new("ungrouped", "", "", null, state.Stashes.Select(s => s.Id).ToArray())];
            Mode = view?.Mode ?? "horizontal-tabs";
            Selected = view?.Selected ?? "ungrouped";
            ActiveGroup = view?.Active ?? "ungrouped";
            Marker = view?.Marker ?? "";
            var rows = state.Stashes.ToDictionary(s => s.Id);
            Sections = Groups.Where(g => g.Members.Length > 0)
                .Select(g => new Section(g, g.Members.Select(id => rows[id]).OrderByDescending(s => s.Pinned)
                    .ThenByDescending(s => s.LastActivityAt).ThenByDescending(s => s.Number).ToArray()))
                .OrderBy(s => s.Group.Pattern.Length == 0)
                .ThenByDescending(s => s.Pinned)
                .ThenByDescending(s => s.Rows.Max(r => r.LastActivityAt)).ToArray();
            KeySuggestions = GroupView.Suggestions(state, Groups, ActiveGroup);
        }

        internal string GroupName(Group group) => group.Pattern.Length == 0 ? panel.Label("groupNone") : group.Label;

        internal Group? RemovingGroup;

        internal Task RemoveGroupAsync(Group group)
        {
            RemovingGroup = null;
            return ChangeGroupAsync("remove", group.Id);
        }

        internal IEnumerable<OutcomeTemplate> DefaultChoices => _defaults.Where(item => item.Eligible(Pattern.Trim()));

        public void LoadOutcomes(WorkflowPanel.Library library)
        {
            if (library.Revision <= Library.Revision) return;
            Library = library;
            _defaults = [.. TemplateDiscovery.ByName(library.Items.Where(item => item.HasNoRequiredFields()))];
            CheckDefault();
            panel.StateHasChanged();
        }

        internal string? AvailableTemplate(string name, string pattern) =>
            _defaults.FirstOrDefault(item => item.HasName(name) && item.Eligible(pattern.Trim()))?.Name;

        internal void EditGroup(Group? group, bool inline = false)
        {
            SetDraft(group);
            Inline = inline ? group?.Id : null;
            EditingGroup = !inline;
            GroupFocus = inline ? "group-inline" : "group-pattern";
            panel.StateHasChanged();
        }

        internal void CloseGroupEditor()
        {
            if (EditingGroup) GroupFocus = GroupId.Length == 0 ? "new-group" : "edit-group-" + GroupId;
            if (Inline is not null) GroupFocus = "group-" + Inline;
            Inline = null;
            EditingGroup = false;
            SetDraft(null);
            if (!SavingGroup) panel.StateHasChanged();
        }

        private void SetDraft(Group? group)
        {
            RemovingGroup = null;
            GroupId = group?.Id ?? "";
            Pattern = group?.Pattern ?? "";
            Alias = group?.Alias ?? "";
            PoolId = group?.PoolId ?? "";
            DefaultTemplate = group?.DefaultTemplate ?? "";
            GroupError = null;
        }

        private async Task<T> GroupCallAsync<T>(string method, params object?[] parameters)
        {
            try
            {
                if (panel._module is not { } module) throw new JSException("Sidebar closed");
                return await module.InvokeAsync<T>(method, parameters);
            }
            catch (JSException)
            {
                GroupSuccess = null;
                throw;
            }
        }

        internal async Task RunGroupAsync(Func<Task> action, bool workspace = false)
        {
            if (panel._module is null || SavingGroup || panel._edit is not null) return;
            WorkspaceGroupAction = workspace;
            SavingGroup = true;
            GroupSuccess = null;
            GroupError = null;
            try
            {
                await action();
            }
            catch (JSException)
            {
                panel.Toasts.Show(panel.Label("stashFailed"), alert: true);
            }
            finally
            {
                SavingGroup = false;
                // The settings component initiated this event. Refresh the parent language selector too.
                panel.StateHasChanged();
            }
        }

        internal Task ChangeGroupAsync(string action, string id) => RunGroupAsync(async () =>
        {
            var failure = await GroupCallAsync<Failure?>("changeGroup", new
            {
                action,
                id,
                pattern = Pattern,
                alias = Alias,
                patterns = Chosen.ToArray(),
                poolId = PoolId,
                defaultTemplate = Inline is null ? DefaultTemplate : null,
                marker = Marker
            });
            if (failure is not null)
            {
                GroupError = panel.Format(failure.Key, failure.Conflict);
                return;
            }
            if (action is "save" or "remove" or "create")
            {
                CloseGroupEditor();
                Preview = null;
                Chosen.Clear();
            }
            await panel.RefreshStashes();
        }, workspace: action == "select" || Inline is not null);

        internal Task PreviewAsync(string? pattern = null) => RunGroupAsync(async () =>
        {
            HashSet<string> selection = pattern is null ? [] : [.. Chosen];
            if (pattern is not null && !selection.Add(pattern)) selection.Remove(pattern);
            Preview = await GroupCallAsync<PreviewRow[]>("suggestions",
                Groups.Where(g => g.Pattern.Length > 0).ToArray(),
                panel._state!.Stashes.Select(s => new { s.CreationUrl }).ToArray(), selection.ToArray());
            Chosen.Clear();
            Chosen.UnionWith(Preview.Select(item => item.Pattern).Where(selection.Contains));
        });

        internal Task ExportGroupsAsync() => RunGroupAsync(async () =>
        {
            await GroupCallAsync<object?>("downloadGroups");
            GroupSuccess = new(panel.Label("sitesDownload"));
        });

        internal Task ReviewAsync(ElementReference file) => RunGroupAsync(async () =>
        {
            Review = await GroupCallAsync<ImportData?>("reviewSettings", file);
            if (Review?.Error is { } error)
            {
                GroupError = error switch
                {
                    "groupFileNewer" => panel.Label("groupFileNewer"),
                    "groupInvalid" when Review.Location is { Length: > 0 } path =>
                        panel.Format("groupFileInvalidAt", path),
                    "groupInvalid" => panel.Label("groupFileInvalid"),
                    _ => panel.Format("poolDuplicate", error)
                };
                Review = null;
            }
        });

        internal Task ImportAsync() => RunGroupAsync(async () =>
        {
            var review = await GroupCallAsync<ImportData?>("importSettings");
            if (review is not null)
            {
                Review = review;
                GroupError = panel.Label("poolChanged");
                return;
            }
            if (Review?.Notices is { Length: > 0 } notices) PoolNotices = notices;
            Review = null;
            Preview = null;
            CloseGroupEditor();
            await panel.RefreshStashes();
            GroupSuccess = new(panel.Label("groupImported"));
        });

        internal Task ChooseGroupAsync(Group group)
        {
            if (Mode != "all") return ChangeGroupAsync("select", group.Id);
            return RunGroupAsync(() => GroupCallAsync<object?>("focusGroup", "section-" + group.Id, true),
                workspace: true);
        }

        internal async Task NavigateGroupAsync(KeyboardEventArgs args, Group group)
        {
            if (args.Key == "F2" && group.Pattern.Length > 0)
            {
                EditGroup(group, true);
                return;
            }
            if (Mode == "all") return;
            var index = Array.FindIndex(Sections, s => s.Group.Id == group.Id);
            var vertical = Mode == "vertical-tabs";
            var next = args.Key switch
            {
                "Home" => 0,
                "End" => Sections.Length - 1,
                "ArrowUp" when vertical => index - 1,
                "ArrowDown" when vertical => index + 1,
                "ArrowLeft" when !vertical => index - 1,
                "ArrowRight" when !vertical => index + 1,
                _ => -1
            };
            if (next < 0 || next >= Sections.Length) return;
            GroupFocus = "group-" + Sections[next].Group.Id;
            await ChooseGroupAsync(Sections[next].Group);
        }

        internal async Task AliasKeyAsync(KeyboardEventArgs args)
        {
            if (args.Key == "Enter") await ChangeGroupAsync("save", GroupId);
            if (args.Key == "Escape") CloseGroupEditor();
        }
    }
}
