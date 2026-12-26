// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text;
using System.Text.RegularExpressions;

namespace SOCStash.Core.Languages.Elastic;

internal static partial class ElasticOutput
{
    public static IEnumerable<QueryOutput> Formats()
    {
        yield return Format("kql", "Kibana Query Language", Render);
        yield return Format("lucene", "Lucene", RenderLucene);
        yield return Format("esql", "ES|QL", Render);
    }

    private static QueryOutput Format(string id, string label, Func<string, string?, string> render) =>
        new(id, label, render, (source, placeholders) => ElasticSyntax.Analyze(id, source, placeholders),
            key => Field(id, key));

    // Match the whole token without parsing or reformatting the captured digits.
    [GeneratedRegex(@"\A-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?\z")]
    private static partial Regex DecimalLiteral();

    private static bool IsTypedLiteral(string value, string? category) => category switch
    {
        "number" => DecimalLiteral().IsMatch(value),
        "boolean" => value is "true" or "false",
        _ => false
    };

    private static string Render(string value, string? category) =>
        IsTypedLiteral(value, category) ? value : Quote(value, true);

    private static string RenderLucene(string value, string? category)
    {
        if (!IsTypedLiteral(value, category)) return Quote(value, false);
        // A leading minus is a prohibited-clause operator in Lucene query syntax.
        return value[0] == '-' ? "\\" + value : value;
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
