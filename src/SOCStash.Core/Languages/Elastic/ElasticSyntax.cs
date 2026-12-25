// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using Kind = SOCStash.Core.Languages.QueryTokenKind;

namespace SOCStash.Core.Languages.Elastic;

// The editor keeps verbatim tokens. Validation consumes the same scan without whitespace and comments.
internal sealed partial class ElasticSyntax(string language, string source, int[] placeholders)
{
    private readonly record struct Term(string Text, Kind Kind, int Start);
    private readonly List<Term> _terms = [];
    private readonly List<QueryToken> _tokens = [];
    private QueryIssue? _issue;
    private int _position;
    private bool Pipeline => language == "esql";
    private bool Lucene => language == "lucene";

    public static QueryAnalysis Analyze(string language, string source, int[] placeholders)
    {
        var scan = new ElasticSyntax(language, source, placeholders);
        scan.ReadTokens();
        if (scan._issue is null) scan.CheckSyntax();
        return new([.. scan._tokens], scan._issue);
    }

    private void Warn(string message, int position)
    {
        if (_issue is not null) return;
        var line = 1;
        var column = 1;
        for (int i = 0; i < position; i++)
        {
            if (source[i] is '\n' or '\r')
            {
                if (source[i] == '\r' && i + 1 < position && source[i + 1] == '\n') i++;
                line++;
                column = 1;
            }
            else if (!char.IsLowSurrogate(source[i])) column++;
        }
        _issue = new(message, line, column);
    }

    private bool At(string text) => source.AsSpan(_position).StartsWith(text, StringComparison.Ordinal);

    private void ReadTokens()
    {
        while (_position < source.Length)
        {
            var start = _position;
            var kind = ReadToken();
            var text = source[start.._position];
            if (kind != Kind.Comment && !char.IsWhiteSpace(text[0]))
            {
                var spelling = kind == Kind.Keyword ? text.ToUpperInvariant() : text;
                _terms.Add(new(spelling, kind, start));
            }

            // A quoted value can contain a placeholder whose JSON key has its own quotes.
            if (kind is Kind.Literal or Kind.Comment or Kind.Field)
            {
                for (int i = start; i < _position; i++)
                {
                    if (placeholders[i] == 0) continue;
                    if (kind != Kind.Comment) Warn("tplQueryLiteral", i);
                    if (start < i) _tokens.Add(new(source[start..i], kind));
                    start = i + placeholders[i];
                    _tokens.Add(new(source[i..start], Kind.Placeholder));
                    i = start - 1;
                }
            }
            if (start < _position) _tokens.Add(new(source[start.._position], kind));
        }
    }

    private Kind ReadToken()
    {
        if (placeholders[_position] > 0)
        {
            int start = _position;
            _position += placeholders[start];
            if (start > 0 && source[start - 1] == '\'' ||
                _position < source.Length && source[_position] == '\'')
                Warn("tplQueryLiteral", start);
            return Kind.Placeholder;
        }
        if (At("\\{{"))
        {
            _position += 3;
            int end = _position;
            while (end < source.Length && source[end] is not ('{' or '}' or '"')) end++;
            if (source.AsSpan(end).StartsWith("}}", StringComparison.Ordinal)) _position = end + 2;
            return Kind.Text;
        }
        if (Pipeline && At("//"))
        {
            while (_position < source.Length && source[_position] is not ('\r' or '\n'))
                _position += Math.Max(1, placeholders[_position]);
            return Kind.Comment;
        }
        if (Pipeline && At("/*")) return Delimited("/*", "*/", Kind.Comment);
        if (Pipeline && At("\"\"\"")) return Delimited("\"\"\"", "\"\"\"", Kind.Literal);
        var ch = source[_position];
        if (ch == '"' || (Lucene && ch == '/')) return Delimited(ch.ToString(), ch.ToString(), Kind.Literal);
        if (Pipeline && ch == '`') return Delimited(ch.ToString(), ch.ToString(), Kind.Field);
        return ReadSymbol(ch);
    }

    private Kind ReadSymbol(char ch)
    {
        if (char.IsWhiteSpace(ch))
        {
            while (_position < source.Length && char.IsWhiteSpace(source[_position])) _position++;
            return Kind.Text;
        }
        if ("()[]{}".Contains(ch) || (Pipeline && ch == ','))
        {
            _position++;
            return Kind.Punctuation;
        }
        if (IsOperator(ch))
        {
            _position += At(">=") || At("<=") || At("==") || At("!=") || At("&&") || At("||") ||
                (Pipeline && (At("::") || At("=~"))) ? 2 : 1;
            return Kind.Operator;
        }
        return Word();
    }

    private Kind Delimited(string opener, string closer, Kind kind)
    {
        int start = _position;
        _position += opener.Length;
        while (_position < source.Length)
        {
            if (placeholders[_position] > 0) _position += placeholders[_position];
            else if (At(closer))
            {
                _position += closer.Length;
                if (kind != Kind.Field || !At(closer)) return kind;
                _position += closer.Length;
            }
            else if (opener.Length == 1 && source[_position] == '\\' && _position + 1 < source.Length)
                _position += 2;
            else _position++;
        }
        Warn("tplQueryUnclosed", start);
        return kind;
    }

    private bool IsOperator(char ch) =>
        ":<>|=&!".Contains(ch) || (Pipeline && "+-*/%".Contains(ch)) || (Lucene && "+-^~".Contains(ch));

    private Kind Word()
    {
        int start = _position;
        while (_position < source.Length)
        {
            char ch = source[_position];
            if (char.IsWhiteSpace(ch) || "()[]{}\"".Contains(ch) || IsOperator(ch) ||
                (Pipeline && (ch == ',' || ch == '`')) || At("\\{{")) break;
            if (ch == '\\')
            {
                if (_position + 1 == source.Length) Warn("tplQueryUnclosed", _position);
                else _position++;
            }
            _position++;
        }
        return ClassifyWord(source[start.._position]);
    }

    private Kind ClassifyWord(string word)
    {
        var upper = word.ToUpperInvariant();
        if (Pipeline && (SourceCommand(upper) || ProcessingCommand(upper) ||
            upper is "AS" or "BY" or "IS" or "IN" or "LIKE" or "RLIKE" or "ASC" or "DESC" or
                "NULLS" or "FIRST" or "LAST" or "ON" or "METADATA" or "NULL"))
            return Kind.Keyword;
        if ((Lucene ? word : upper) is "AND" or "OR" or "NOT" || (Lucene && word == "TO") ||
            upper is "TRUE" or "FALSE") return Kind.Keyword;
        if (double.TryParse(word, System.Globalization.CultureInfo.InvariantCulture, out _)) return Kind.Number;
        var remaining = source.AsSpan(_position).TrimStart();
        return Pipeline || (!remaining.IsEmpty && ":<>".Contains(remaining[0])) ? Kind.Field : Kind.Text;
    }
}
