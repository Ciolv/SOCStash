// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.JSInterop;
using SOCStash.Browser.Common;
using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;

namespace SOCStash.Browser.Firefox.Stashes;

public partial class StashPanel
{
    public sealed record Group(string Id, string Pattern, string Label, string? Alias, Guid[] Members,
        string? PoolId = null);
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
    private sealed record Section(Group Group, Stash[] Rows)
    {
        public bool Pinned => Rows.Any(s => s.Pinned);
    }
    private sealed record Preview(string Pattern, int Count);
    private sealed record Failure(string Key, string Conflict);

    private string[] _keySuggestions = [];
    private Group[] _groups = [];
    private Section[] _sections = [];
    private string _mode = "horizontal-tabs";
    private string _selected = "";
    private string _activeGroup = "";
    private string _marker = "";
    private string _groupId = "";
    private string _pattern = "";
    private string _alias = "";
    private string? _inline;
    private string? _groupError;
    private bool _workspaceGroupAction;
    private string? _groupFocus;
    private Preview[]? _preview;
    private readonly HashSet<string> _chosen = [];
    private Review? _review;
    private bool _savingGroup;
    private TransferNotice.Result? _groupSuccess;

    private void RefreshGroups(GroupView? view)
    {
        if (_state is not { } state) return;
        RefreshLanguages(view);
        _groups = view?.Groups ?? [new("ungrouped", "", "", null, state.Stashes.Select(s => s.Id).ToArray())];
        _mode = view?.Mode ?? "horizontal-tabs";
        _selected = view?.Selected ?? "ungrouped";
        _activeGroup = view?.Active ?? "ungrouped";
        _marker = view?.Marker ?? "";
        var rows = state.Stashes.ToDictionary(s => s.Id);
        _sections = _groups.Where(g => g.Members.Length > 0)
            .Select(g => new Section(g, g.Members.Select(id => rows[id]).OrderByDescending(s => s.Pinned)
                .ThenByDescending(s => s.LastActivityAt).ThenByDescending(s => s.Number).ToArray()))
            .OrderBy(s => s.Group.Pattern.Length == 0)
            .ThenByDescending(s => s.Pinned)
            .ThenByDescending(s => s.Rows.Max(r => r.LastActivityAt)).ToArray();
        _keySuggestions = GroupView.Suggestions(state, _groups, _activeGroup);
    }

    private string GroupName(Group group) => group.Pattern.Length == 0 ? Label("groupNone") : group.Label;

    private Group? _removingGroup;

    private Task RemoveGroupAsync(Group group)
    {
        _removingGroup = null;
        return ChangeGroupAsync("remove", group.Id);
    }

    private void EditGroup(Group? group = null, bool inline = false)
    {
        _removingGroup = null;
        _groupId = group?.Id ?? "";
        _pattern = group?.Pattern ?? "";
        _alias = group?.Alias ?? "";
        _poolId = group?.PoolId ?? "";
        _inline = inline ? group?.Id : null;
        _groupError = null;
        if (inline) _groupFocus = "group-inline";
    }

    private async Task<T> GroupCallAsync<T>(string method, params object?[] parameters)
    {
        try
        {
            if (_module is not { } module) throw new JSException("Sidebar closed");
            return await module.InvokeAsync<T>(method, parameters);
        }
        catch (JSException)
        {
            _groupSuccess = null;
            throw;
        }
    }

    private async Task RunGroupAsync(Func<Task> action, bool workspace = false)
    {
        if (_module is null || _savingGroup || _edit is not null) return;
        _workspaceGroupAction = workspace;
        _savingGroup = true;
        _groupSuccess = null;
        _groupError = null;
        try
        {
            await action();
        }
        catch (JSException)
        {
            Toasts.Show(Label("stashFailed"), alert: true);
        }
        finally
        {
            _savingGroup = false;
        }
    }

    private Task ChangeGroupAsync(string action, string id) => RunGroupAsync(async () =>
    {
        var failure = await GroupCallAsync<Failure?>("changeGroup", new
        {
            action,
            id,
            pattern = _pattern,
            alias = _alias,
            patterns = _chosen.ToArray(),
            poolId = _poolId,
            marker = _marker
        });
        if (failure is not null)
        {
            _groupError = Format(failure.Key, failure.Conflict);
            return;
        }
        if (action is "save" or "remove" or "create")
        {
            if (_inline is not null) _groupFocus = "group-" + _inline;
            EditGroup();
            _preview = null;
            _chosen.Clear();
        }
        await RefreshStashes();
    }, workspace: action == "select" || _inline is not null);

    private Task PreviewAsync(string? pattern = null) => RunGroupAsync(async () =>
    {
        HashSet<string> selection = pattern is null ? [] : [.. _chosen];
        if (pattern is not null && !selection.Add(pattern)) selection.Remove(pattern);
        _preview = await GroupCallAsync<Preview[]>("suggestions",
            _groups.Where(g => g.Pattern.Length > 0).ToArray(),
            _state!.Stashes.Select(s => new { s.CreationUrl }).ToArray(), selection.ToArray());
        _chosen.Clear();
        _chosen.UnionWith(_preview.Select(item => item.Pattern).Where(selection.Contains));
    });

    private Task ExportGroupsAsync() => RunGroupAsync(async () =>
    {
        await GroupCallAsync<object?>("downloadGroups");
        _groupSuccess = new(Label("sitesDownload"));
    });

    private Task ReviewAsync(ElementReference file) => RunGroupAsync(async () =>
    {
        _review = await GroupCallAsync<Review?>("reviewSettings", file);
        if (_review?.Error is { } error)
        {
            _groupError = error switch
            {
                "groupFileNewer" => Label("groupFileNewer"),
                "groupInvalid" when _review.Location is { Length: > 0 } path => Format("groupFileInvalidAt", path),
                "groupInvalid" => Label("groupFileInvalid"),
                _ => Format("poolDuplicate", error)
            };
            _review = null;
        }
    });

    private Task ImportAsync() => RunGroupAsync(async () =>
    {
        var review = await GroupCallAsync<Review?>("importSettings");
        if (review is not null)
        {
            _review = review;
            _groupError = Label("poolChanged");
            return;
        }
        if (_review?.Notices is { Length: > 0 } notices) _poolNotices = notices;
        _review = null;
        _preview = null;
        EditGroup();
        await RefreshStashes();
        _groupSuccess = new(Label("groupImported"));
    });

    private Task ChooseGroupAsync(Group group)
    {
        if (_mode != "all") return ChangeGroupAsync("select", group.Id);
        return RunGroupAsync(() => GroupCallAsync<object?>("focusGroup", "section-" + group.Id, true), workspace: true);
    }

    private async Task NavigateGroupAsync(KeyboardEventArgs args, Group group)
    {
        if (args.Key == "F2" && group.Pattern.Length > 0)
        {
            EditGroup(group, true);
            return;
        }
        if (_mode == "all") return;
        var index = Array.FindIndex(_sections, s => s.Group.Id == group.Id);
        var vertical = _mode == "vertical-tabs";
        var next = args.Key switch
        {
            "Home" => 0,
            "End" => _sections.Length - 1,
            "ArrowUp" when vertical => index - 1,
            "ArrowDown" when vertical => index + 1,
            "ArrowLeft" when !vertical => index - 1,
            "ArrowRight" when !vertical => index + 1,
            _ => -1
        };
        if (next < 0 || next >= _sections.Length) return;
        _groupFocus = "group-" + _sections[next].Group.Id;
        await ChooseGroupAsync(_sections[next].Group);
    }

    private async Task AliasKeyAsync(KeyboardEventArgs args)
    {
        if (args.Key == "Enter") await ChangeGroupAsync("save", _groupId);
        if (args.Key == "Escape")
        {
            _groupFocus = "group-" + _inline;
            EditGroup();
        }
    }
}
