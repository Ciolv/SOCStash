// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Browser.Common;

public static class PreferenceNavigation
{
    public sealed record Page(string Group, string View, string Icon, string Title, string Hint);
    public sealed record Shortcut(string Id, string View, string Icon, string Title, bool SeparatorBefore = false);

    public static Page Appearance { get; } = new("general", "appearance", "sun-moon", "appearance", "themeHint");
    public static Page Retention { get; } =
        new("investigations", "retention", "timer", "stashRetention", "retentionHint");
    public static Page Resume { get; } =
        new("investigations", "resume", "rotate-ccw-clock", "resumeHeading", "resumeHint");
    public static Page Bookmarks { get; } = new("investigations", "bookmarks", "link", "bookmarkTitle", "bookmarkHint");
    public static Page Groups { get; } = new("investigations", "groups", "folders", "groups", "groupsHint");
    public static Page Outcomes { get; } =
        new("investigations", "outcomes", "file-code", "outcomeTitle", "outcomeManage");
    public static Page Templates { get; } = new("queries", "templates", "file-code", "tplTitle", "templatesHint");
    public static Page Pools { get; } = new("queries", "pools", "languages", "languagePools", "poolsHint");
    public static Page Sites { get; } = new("captureSettings", "sites", "globe", "managedSites", "sitesHint");
    public static Page Assistance { get; } =
        new("captureSettings", "assistance", "sparkles", "insightTitle", "insightHint");

    public static IReadOnlyList<Page> Pages { get; } =
    [
        Appearance, Retention, Resume, Bookmarks, Groups, Outcomes, Templates, Pools, Sites, Assistance
    ];

    public static IReadOnlyList<Shortcut> Shortcuts { get; } =
    [
        new("manage-templates", Templates.View, Templates.Icon, "manageTemplates"),
        new("manage-outcomes", Outcomes.View, Outcomes.Icon, "outcomeManage"),
        new("manage-sites", Sites.View, Sites.Icon, Sites.Title),
        new("preferences-open", "preferences", "settings", "preferences", SeparatorBefore: true)
    ];

    public static IEnumerable<string> TextKeys => Pages
        .SelectMany(page => new[] { page.Group, page.Title, page.Hint })
        .Union(Shortcuts.Select(item => item.Title));
}
