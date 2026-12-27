// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text;

namespace SOCStash.Core.Templates;

internal static class TemplateName
{
    public static bool Same(string left, string right) =>
        string.Equals(left.Trim(), right.Trim(), StringComparison.OrdinalIgnoreCase);

    public static bool IsValid(string name) =>
        name.Trim().EnumerateRunes().Count() is >= 1 and <= 64 && name == name.ReplaceLineEndings("");
}
