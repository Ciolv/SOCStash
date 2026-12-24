// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Browser.Common;

public sealed record ThemeOption(string Value, string Icon, string Title)
{
    public static ThemeOption Default { get; } = new("system", "monitor", "themeSystem");

    public static IReadOnlyList<ThemeOption> All { get; } =
    [
        Default,
        new("light", "sun", "themeLight"),
        new("dark", "moon", "themeDark")
    ];

    public static IEnumerable<string> TitleKeys => All.Select(option => option.Title);

    public static ThemeOption Resolve(string? value) => All.FirstOrDefault(option => option.Value == value) ?? Default;
}
