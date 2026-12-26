// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using System.Text;
using System.Text.RegularExpressions;

namespace SOCStash.Core.Languages.Elastic;

internal static partial class ElasticOutput
{
    [GeneratedRegex(@"\A[a-zA-Z_@][a-zA-Z0-9_@]*(\.[a-zA-Z_@][a-zA-Z0-9_@]*)*\z")]
    private static partial Regex BareIdentifier();

    private static QueryField Field(string language, string key)
    {
        if (language == "esql")
        {
            var name = BareIdentifier().IsMatch(key) ? key :
                "`" + key.Replace("`", "``", StringComparison.Ordinal) + "`";
            return new(name, "==");
        }

        var reserved = language == "lucene" ? "+-=&|!(){}[]^\"~*?:\\/<> " : "\\():<>\"*{}";
        var escaped = new StringBuilder();
        foreach (var character in key)
        {
            if (reserved.Contains(character)) escaped.Append('\\');
            escaped.Append(character);
        }
        return new(escaped.ToString(), ":");
    }
}
