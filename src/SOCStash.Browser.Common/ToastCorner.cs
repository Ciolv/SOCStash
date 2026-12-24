// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Browser.Common;

public sealed record ToastCorner(string Value, string Title)
{
    public static ToastCorner Default { get; } = new("bottom-right", "toastBottomRight");

    public static IReadOnlyList<ToastCorner> All { get; } =
    [
        new("top-left", "toastTopLeft"), new("top-right", "toastTopRight"),
        new("bottom-left", "toastBottomLeft"), Default
    ];

    public static IEnumerable<string> TitleKeys => All.Select(corner => corner.Title);

    public static ToastCorner Resolve(string? value) => All.FirstOrDefault(corner => corner.Value == value) ?? Default;
}
