// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Workspace;

internal sealed class InsightTransaction(TimeProvider clock)
{
    private readonly StashCommands _commands = new(clock);
    private DateOnly Today => DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);

    public StashReply Record(StashState? before, StashRequest command, StashReply result)
    {
        if (result.State is not { } state || command.Type is "stash-peek" or "stash-offer") return result;
        if (state.Insights is { } history && history.Current(Today) is { } current &&
            !ReferenceEquals(current, history))
            state = state with { Insights = current };
        if (result.Status == "Saved")
        {
            if (command.Type is "stash-append" or "stash-append-detected" && command.Insight is { } request)
                state = CountCapture(state, request.Group, false, command.DetectedDraft?.Alert);
            if (command.Type is "stash-edit" or "stash-delete" or "stash-delete-duplicate" or "stash-clear")
                state = RememberRemoved(before, state, command.Id);
        }
        return result with { State = state };
    }

    private static StashState RememberRemoved(StashState? before, StashState state, Guid id)
    {
        var stash = state.Stashes.FirstOrDefault(item => item.Id == id);
        var prior = before?.Stashes.FirstOrDefault(item => item.Id == id);
        if (stash is null || prior is null) return state;
        var remaining = stash.Pairs.Select(item => (item.Key, item.Value)).ToHashSet();
        var signals = stash.Signals ?? StashSignals.Empty;
        var deleted = prior.Pairs.Where(item => !remaining.Contains((item.Key, item.Value)))
            .Select(item => StashSignals.Digest(id, item.Key, item.Value));
        return Update(state, stash, signals with { Seen = [.. signals.Seen.Union(deleted)] });
    }

    private static StashState Update(StashState state, Stash stash, StashSignals signals) =>
        StashCommands.Replace(state, stash with { Signals = signals });

    private static string? Alert(Stash stash) => stash.Signals?.Alerts is [var name] ? name : null;

    private StashState CountCapture(StashState state, string group, bool automatic, string? rowAlert)
    {
        if (string.IsNullOrEmpty(group) || group == "ungrouped" || state.Insights?.Enabled == false) return state;
        var stash = state.Stashes.Single(item => item.Id == state.ActiveId);
        var pair = stash.Pairs[^1];
        var associated = StashResume.Key(pair.SourceUrl) is { } key && StashResume.Key(stash.CreationUrl) == key;
        var alert = rowAlert is not null && stash.Signals?.Alerts.Contains(rowAlert) == true ? rowAlert : Alert(stash);
        var usage = new UsageDay(Today, group, pair.Key, false, automatic, associated ? alert : null);
        return state with { Insights = (state.Insights ?? CaptureInsights.Empty).Count(usage) };
    }

    public StashReply Apply(StashState? state, StashRequest command)
    {
        if (state is null || command.Insight is not { } input) return new(state, "Missing");
        var stash = state.Stashes.FirstOrDefault(item => item.Id == state.ActiveId);
        var insights = (state.Insights ?? CaptureInsights.Empty).Current(Today);
        if (input.Action is "plan" or "observe")
            return Observe(state, stash, insights, input, command.CreationUrl);
        if (input.Action == "alerts" && stash?.Id == command.Id &&
            (stash.Signals?.Alerts ?? []).SequenceEqual(input.Expected ?? []))
        {
            var signals = (stash.Signals ?? StashSignals.Empty).Observe(input.Alerts, true);
            return new(Update(state, stash, signals), "Saved");
        }

        var updated = input.Action switch
        {
            "query" when stash?.Id == command.Id && input.Key is { Length: > 0 } key =>
                insights.Count(new(Today, input.Group, key, true, false, Alert(stash))),
            "collect" => insights with { Enabled = input.Enabled },
            "reset" => insights with { Counts = [] },
            "remove" when input.Entry is { } entry =>
                insights with { Counts = [.. insights.Counts.Where(row => row != entry)] },
            "policy" when input.Policy is { } policy && policy.Group.Length > 0 =>
                insights with { Policies = [.. insights.Policies.Where(p => p.Group != policy.Group), policy] },
            _ => null
        };
        return updated is null ? new(state, "Conflict") : new(state with { Insights = updated }, "Saved");
    }

    private static string? Token(StashState state, Stash? stash, string? url, string group)
    {
        if (stash is null || StashResume.Key(url) is not { } key || StashResume.Key(stash.CreationUrl) != key ||
            state.Stashes.Any(item => item.Id != stash.Id && StashResume.Key(item.CreationUrl) == key))
            return null;
        return StashSignals.Digest(stash.Id, group, key);
    }

    private StashReply Observe(StashState state, Stash? stash, CaptureInsights insights,
        InsightRequest input, string? url)
    {
        var plan = insights.Plan(input.Group, Token(state, stash, url, input.Group));
        if (input.Action == "plan") return new(state, Plan: plan);
        if (stash is null || plan.Token is null || input.Token != plan.Token) return new(state, "Conflict");
        var signals = stash.Signals ?? StashSignals.Empty;
        var updated = signals.Observe(input.Alerts, false);
        if (!ReferenceEquals(updated, signals)) state = Update(state, stash, updated);
        var seen = signals.Seen.ToHashSet(StringComparer.Ordinal);
        var added = 0;
        foreach (var field in (input.Fields ?? []).Take(500))
        {
            if (field.SourceUrl != url || !plan.Automatic.Contains(field.Key, StringComparer.Ordinal) ||
                seen.Contains(StashSignals.Digest(stash.Id, field.Key, field.Value.Trim()))) continue;
            var result = _commands.AppendField(state, field, automatic: true);
            if (result.Status != CaptureStatus.Saved) continue;
            state = CountCapture(result.State!, input.Group, true, field.Alert);
            added++;
        }
        return new(state, "Saved", Plan: plan with { Added = added });
    }
}
