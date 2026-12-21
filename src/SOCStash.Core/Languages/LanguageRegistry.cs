// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Collections.Frozen;
using System.Text;

namespace SOCStash.Core.Languages;

internal sealed record QueryOutput(string Id, string Label, Func<string, string> Quote);

public static class LanguageRegistry
{
    private static readonly FrozenDictionary<string, QueryOutput> Outputs =
        ElasticOutput.Formats().ToFrozenDictionary(format => format.Id, StringComparer.Ordinal);

    public static IReadOnlyDictionary<string, string> Labels { get; } =
        Outputs.Values.ToFrozenDictionary(format => format.Id, format => format.Label, StringComparer.Ordinal);

    public static string Format(string id, string value) =>
        Outputs.TryGetValue(id, out var output) ? output.Quote(value) : throw new FormatException();
}

internal static class ElasticOutput
{
    public static IEnumerable<QueryOutput> Formats()
    {
        yield return new("kql", "Kibana Query Language", value => Quote(value, true));
        yield return new("lucene", "Lucene", value => Quote(value, false));
        yield return new("esql", "ES|QL", value => Quote(value, true));
    }

    private static string Quote(string value, bool escapeWhitespace)
    {
        var result = new StringBuilder(value.Length + 2).Append('"');
        for (var index = 0; index < value.Length; index++)
        {
            var ch = value[index];
            if (char.IsSurrogatePair(value, index))
            {
                result.Append(ch).Append(value[++index]);
                continue;
            }

            switch (ch)
            {
                case '"': result.Append("\\\""); break;
                case '\\': result.Append("\\\\"); break;
                case '\n' when escapeWhitespace: result.Append("\\n"); break;
                case '\r' when escapeWhitespace: result.Append("\\r"); break;
                case '\t' when escapeWhitespace: result.Append("\\t"); break;
                default:
                    if (char.IsControl(ch) || char.IsSurrogate(ch)) throw new FormatException();
                    result.Append(ch);
                    break;
            }
        }

        return result.Append('"').ToString();
    }
}
