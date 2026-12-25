// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using Kind = SOCStash.Core.Languages.QueryTokenKind;

namespace SOCStash.Core.Languages.Elastic;

internal sealed partial class ElasticSyntax
{
    private static bool SourceCommand(string name) =>
        name is "FROM" or "ROW" or "SHOW" or "TS" or "EXPLAIN" or "METRICS" or "PROMQL";

    private static bool ProcessingCommand(string name) =>
        name is "WHERE" or "KEEP" or "DROP" or "STATS" or "EVAL" or "SORT" or "LIMIT" or "RENAME" or
            "DISSECT" or "GROK" or "ENRICH" or "MV_EXPAND" or "LOOKUP" or "FORK" or "RERANK" or "COMPLETION" or
            "INLINESTATS" or "INLINE" or "CHANGE_POINT" or "SAMPLE" or "FUSE" or "JOIN" or "LEFT" or "RIGHT";

    private void CheckSyntax()
    {
        if (!Pipeline)
        {
            CheckExpression(0, _terms.Count, "");
            return;
        }

        // Separate pipeline stages only at the outer level. Strings and comments are already opaque.
        int start = 0;
        int depth = 0;
        for (int i = 0; i <= _terms.Count && _issue is null; i++)
        {
            if (i == _terms.Count || (depth == 0 && _terms[i].Text == "|"))
            {
                CheckStage(start, i);
                start = i + 1;
            }
            else if (_terms[i].Text is "(" or "[") depth++;
            else if (_terms[i].Text is ")" or "]") depth--;
        }
    }

    private void CheckStage(int start, int end)
    {
        if (start == end || !(start == 0 ? SourceCommand(_terms[start].Text) : ProcessingCommand(_terms[start].Text)))
        {
            Warn(start == 0 ? "tplQuerySource" : "tplQueryCommand", Position(start));
            return;
        }
        var command = _terms[start].Text;
        int args = start + 1;
        if (args == end)
        {
            Warn("tplQueryOperand", Position(end));
            return;
        }
        if (command == "LIMIT")
        {
            var limit = _terms[args];
            if (args + 1 != end || (limit.Kind != Kind.Placeholder && !limit.Text.All(char.IsAsciiDigit)))
                Warn("tplQueryOperand", limit.Start);
            return;
        }
        if (command is "FROM" or "TS")
        {
            CheckIndices(args, end);
            return;
        }
        CheckExpression(args, end, command);
    }

    private void CheckIndices(int args, int end)
    {
        // Index patterns allow hyphens, wildcards, remote clusters and comma-separated lists.
        for (int i = args; i < end; i++)
        {
            var term = _terms[i];
            if (term.Text == "METADATA" && i > args && i + 1 < end) continue;
            bool missingIndex = term.Text == "," && (i == args || i + 1 == end || _terms[i - 1].Text == ",");
            bool missingPipe = i > args && term.Text != "," && _terms[i - 1].Text is not ("," or "METADATA") &&
                Position(i) > Position(i - 1) + _terms[i - 1].Text.Length;
            if (missingIndex || missingPipe || (term.Kind == Kind.Punctuation && term.Text != ",") ||
                term.Text is "==" or "=" or "!=" or "||")
            {
                Warn("tplQueryOperator", term.Start);
                return;
            }
        }
        if (_terms[end - 1].Text is ":" or "METADATA") Warn("tplQueryOperand", Position(end));
    }

    private int Position(int index) => index < _terms.Count ? _terms[index].Start : source.Length;

    private void CheckExpression(int start, int end, string command)
    {
        var groups = new Stack<Term>();
        bool expected = true;
        bool assignment = false;
        for (int i = start; i < end && _issue is null; i++)
        {
            var term = _terms[i];
            var previous = i > start ? _terms[i - 1].Text : "";
            var next = i + 1 < end ? _terms[i + 1].Text : "";
            if (Lucene && term.Text is "[" or "{")
            {
                i = ReadRange(i, end);
                expected = false;
                continue;
            }
            if (!Pipeline && term.Kind == Kind.Placeholder && next == ":") Warn("tplQueryOperand", term.Start);
            if (Group(i, start, groups, previous, ref expected)) continue;
            if (Modifier(term, previous, ref expected)) continue;
            if (Operation(term, previous, command, ref expected, ref assignment)) continue;
            if (!expected && command == "WHERE" && !(previous.All(char.IsAsciiDigit) && term.Kind == Kind.Field))
                Warn("tplQueryOperator", term.Start);
            if (!Pipeline && !Lucene && !expected && next == ":") Warn("tplQueryOperator", term.Start);
            expected = false;
        }
        if (groups.TryPeek(out var unclosed)) Warn("tplQueryDelimiter", unclosed.Start);
        else if (expected) Warn("tplQueryOperand", Position(end));
        else if (command is "EVAL" or "ROW" && !assignment) Warn("tplQueryOperator", Position(start));
    }

    private bool Group(int i, int start, Stack<Term> groups, string previous, ref bool expected)
    {
        var term = _terms[i];
        if (term.Text is "(" or "{" or "[")
        {
            if ((term.Text == "{" && (Pipeline || previous != ":")) ||
                (term.Text == "[" && !Pipeline)) Warn("tplQueryDelimiter", term.Start);
            groups.Push(term);
            expected = true;
            return true;
        }
        if (term.Text is ")" or "}" or "]")
        {
            if (!groups.TryPop(out var open) || (open.Text, term.Text) is not
                (("(", ")") or ("{", "}") or ("[", "]"))) Warn("tplQueryDelimiter", term.Start);
            else if (expected && !(Pipeline && previous == "(" && i > start + 1 &&
                _terms[i - 2].Kind == Kind.Field)) Warn("tplQueryOperand", term.Start);
            expected = false;
            return true;
        }

        return false;
    }

    private bool Modifier(Term term, string previous, ref bool expected)
    {
        if (term.Text is "NOT" || (Lucene && term.Text is "!" or "+" or "-") ||
            (Pipeline && expected && term.Text is "+" or "-"))
        {
            expected = true;
            return true;
        }
        if (Lucene && term.Text == "~" && !expected) return true;
        if (Pipeline && term.Text == "*" && (expected || previous.EndsWith('.')))
        {
            expected = false;
            return true;
        }
        if (Pipeline && term.Text is "ASC" or "DESC" or "NULLS" or "FIRST" or "LAST")
        {
            if (expected) Warn("tplQueryOperand", term.Start);
            return true;
        }
        return false;
    }

    private bool Operation(Term term, string previous, string command, ref bool expected, ref bool assignment)
    {
        if (term.Kind == Kind.Operator || term.Text is "AND" or "OR" ||
            (Pipeline && term.Text is "BY" or "AS" or "IN" or "IS" or "LIKE" or "RLIKE" or "ON" or ","))
        {
            if (!AllowedOperator(term.Text, command)) Warn("tplQueryOperator", term.Start);
            else if (expected && !(Lucene && previous == ":" && term.Text is "<" or ">" or "<=" or ">=") &&
                !(Pipeline && previous == "NOT" && term.Text is "IN" or "LIKE" or "RLIKE"))
                Warn("tplQueryOperand", term.Start);
            if (term.Text == "=") assignment = true;
            expected = true;
            return true;
        }

        return false;
    }

    private bool AllowedOperator(string op, string command)
    {
        if (op is "AND" or "OR" or ":" or "<" or ">" or "<=" or ">=") return true;
        if (Lucene) return op is "&&" or "||" or "^" or "~";
        if (!Pipeline) return false;
        return op == "=" ? command is not ("WHERE" or "SORT" or "KEEP" or "DROP") :
            op is not ("&&" or "||" or "&" or "!" or "=~");
    }

    private int ReadRange(int start, int end)
    {
        int i = start + 1;
        bool Bound()
        {
            if (i < end && _terms[i].Text == "-") i++;
            return i < end && _terms[i].Kind is not (Kind.Operator or Kind.Punctuation) && _terms[i++].Text != "TO";
        }
        if (!Bound() || i >= end || _terms[i++].Text != "TO" || !Bound() ||
            i >= end || _terms[i].Text is not ("]" or "}"))
            Warn("tplQueryRange", Position(start));
        return i;
    }
}
