// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Languages;

namespace SOCStash.Core.Templates;

public static class QuerySyntax
{
    public static QueryAnalysis Analyze(string languageId, string body)
    {
        if (!LanguageRegistry.Labels.ContainsKey(languageId) || !TemplateBody.WithinSizeLimit(body))
            return QueryAnalysis.Plain(body);

        // Template errors still block saving. Never substitute values to check the source.
        var parts = new TemplateBody(languageId, body).ReadParts(out int length);
        var placeholders = new int[body.Length];
        var offset = 0;
        foreach (var (source, key) in parts)
        {
            if (key is not null) placeholders[offset] = source.Length;
            offset += source.Length;
        }
        var result = LanguageRegistry.Analyze(languageId, body[..length], placeholders);
        return length == body.Length ? result :
            new([.. result.Tokens, new QueryToken(body[length..], QueryTokenKind.Text)], null);
    }
}
