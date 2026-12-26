// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Collections.Frozen;
using SOCStash.Core.Languages.Elastic;

namespace SOCStash.Core.Languages;

internal sealed record QueryField(string Identifier, string Comparison);

internal sealed record QueryOutput(string Id, string Label, Func<string, string?, string> Render,
    Func<string, int[], QueryAnalysis>? Analyze = null, Func<string, QueryField>? Field = null);

internal sealed class OutputRegistry
{
    private readonly FrozenDictionary<string, QueryOutput> _outputs;

    public OutputRegistry(params IEnumerable<QueryOutput>[] providers)
    {
        var formats = new Dictionary<string, QueryOutput>(StringComparer.Ordinal);
        foreach (var format in providers.SelectMany(provider => provider))
        {
            if (string.IsNullOrWhiteSpace(format.Id) || string.IsNullOrWhiteSpace(format.Label) ||
                format.Render is null)
                throw new ArgumentException("Each query format needs an ID, label and formatter.", nameof(providers));
            formats.Add(format.Id, format);
        }

        _outputs = formats.ToFrozenDictionary(StringComparer.Ordinal);
        Labels = formats.Values.ToFrozenDictionary(format => format.Id, format => format.Label, StringComparer.Ordinal);
    }

    public IReadOnlyDictionary<string, string> Labels { get; }

    public QueryField? Field(string id, string key) => _outputs.GetValueOrDefault(id)?.Field?.Invoke(key);

    public QueryAnalysis Analyze(string id, string body, int[] placeholders) =>
        _outputs.GetValueOrDefault(id)?.Analyze?.Invoke(body, placeholders) ?? QueryAnalysis.Plain(body);

    public string Format(string id, string value, string? category = null) =>
        _outputs.TryGetValue(id, out var output) ? output.Render(value, category) : throw new FormatException();
}

public static class LanguageRegistry
{
    private static readonly OutputRegistry Outputs = new(ElasticOutput.Formats());

    public static IReadOnlyDictionary<string, string> Labels => Outputs.Labels;

    internal static QueryAnalysis Analyze(string id, string body, int[] placeholders) =>
        Outputs.Analyze(id, body, placeholders);

    internal static QueryField? Field(string id, string key) => Outputs.Field(id, key);

    public static string Format(string id, string value, string? category = null) =>
        Outputs.Format(id, value, category);
}
