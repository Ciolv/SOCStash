// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Languages;

public enum QueryTokenKind { Text, Field, Keyword, Operator, Literal, Number, Placeholder, Comment, Punctuation }

public sealed record QueryToken(string Text, QueryTokenKind Kind);

public sealed record QueryIssue(string MessageKey, int Line, int Column);

public sealed record QueryAnalysis(QueryToken[] Tokens, QueryIssue? Issue)
{
    internal static QueryAnalysis Plain(string source) => new([new(source, QueryTokenKind.Text)], null);
}
