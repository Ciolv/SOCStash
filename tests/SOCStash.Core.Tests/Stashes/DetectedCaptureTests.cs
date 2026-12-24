// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json;
using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Stashes;

public sealed class DetectedCaptureTests
{
    [Fact]
    public void CaptureUsesActiveStashAndPreservesCurrentValueAndProvenance()
    {
        var clock = new FixedClock();
        var commands = new StashCommands(clock);
        var first = commands.Read(null);
        var second = commands.Create(first);
        var result = commands.AppendDetected(second,
            new(" Source IP: ", "  007\tvalue\nnext  ", "https://example.test/", "Page", "keyword"));
        Assert.Equal(CaptureStatus.Saved, result.Status);
        Assert.Empty(result.State!.Stashes[0].Pairs);
        var pair = Assert.Single(result.State.Stashes[1].Pairs);
        Assert.Equal("Source IP", pair.Key);
        Assert.Equal("007\tvalue\nnext", pair.Value);
        Assert.Equal("click", pair.CaptureMethod);
        Assert.Equal(new("keyword", "text"), pair.DeclaredType);
        Assert.Equal(clock.GetUtcNow(), pair.CaptureTimestamp);
        Assert.Equal("https://example.test/", pair.SourceUrl);
        Assert.Equal("Page", pair.PageTitle);
        Assert.Equal(1, pair.Seq);
        Assert.Equal(1, pair.Position);
    }

    [Fact]
    public void DuplicatesAndValidationDoNotChangeState()
    {
        var commands = new StashCommands(new FixedClock());
        var draft = new DetectedCaptureDraft("Source IP:", "1", "", "", null);
        var initial = commands.AppendDetected(null, draft);
        Assert.Equal(new(null, "unknown"), initial.State!.Stashes[0].Pairs[0].DeclaredType);
        Assert.Equal(CaptureStatus.Duplicate, commands.AppendDetected(initial.State, draft).Status);
        Assert.Equal(CaptureStatus.ValueTooLarge,
            commands.AppendDetected(initial.State, draft with { Value = new string('é', 4097) }).Status);
        Assert.Equal(CaptureStatus.EmptyValue,
            commands.AppendDetected(initial.State, draft with { Value = " " }).Status);
        Assert.Equal(CaptureStatus.InvalidKey,
            commands.AppendDetected(initial.State, draft with { Key = "a\tb" }).Status);
        var other = commands.Create(initial.State);
        Assert.Equal(CaptureStatus.Saved, commands.AppendDetected(other, draft).Status);
    }

    [Fact]
    public void MetadataSurvivesSerializationReloadAndEdit()
    {
        var commands = new StashCommands(new FixedClock());
        var captured = commands.AppendDetected(null, new("Source IP:", "1", "url", "page", "keyword"));
        var restored = JsonSerializer.Deserialize<StashState>(JsonSerializer.Serialize(captured.State))!;
        var saved = commands.Edit(restored, restored.ActiveId, 1, "Source IP", "1", "Source IP", "2");
        var reloaded = JsonSerializer.Deserialize<StashState>(JsonSerializer.Serialize(saved.State))!;
        var pair = Assert.Single(reloaded.Stashes[0].Pairs);
        Assert.Equal("click", pair.CaptureMethod);
        Assert.Equal(new("keyword", "text"), pair.DeclaredType);
        Assert.Equal("url", pair.SourceUrl);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public void CaptureTargetsStashActiveAtCommandOrder(bool switchFirst)
    {
        var commands = new StashCommands(new FixedClock());
        var first = commands.Read(null);
        var both = commands.Create(first);
        var state = commands.Select(both, first.ActiveId);
        var draft = new DetectedCaptureDraft("Source IP", "1", "", "", null);
        if (switchFirst) state = commands.Select(state, both.ActiveId);
        state = commands.AppendDetected(state, draft).State!;
        if (!switchFirst) state = commands.Select(state, both.ActiveId);
        Assert.Single(state.Stashes[switchFirst ? 1 : 0].Pairs);
        Assert.Empty(state.Stashes[switchFirst ? 0 : 1].Pairs);
    }

    [Theory]
    [InlineData("Number", "number")]
    [InlineData("double", "number")]
    [InlineData("range", "number")]
    [InlineData("String", "text")]
    [InlineData("IP address", "text")]
    [InlineData("Boolean", "boolean")]
    [InlineData("Date", "date")]
    [InlineData("Geo point", "unknown")]
    [InlineData(null, "unknown")]
    public void ManualSelectionPreservesTypeAndVerbatimValue(string? raw, string expected)
    {
        var commands = new StashCommands(new FixedClock());
        var draft = new CaptureDraft("literal:", " 007\t8\n9 ", "url", "page", raw);
        var saved = commands.Append(null, draft);
        var pair = Assert.Single(saved.State!.Stashes[0].Pairs);
        Assert.Equal("selection", pair.CaptureMethod);
        Assert.Equal("literal:", pair.Key);
        Assert.Equal("007\t8\n9", pair.Value);
        Assert.Equal(new(raw, expected), pair.DeclaredType);
        var click = new DetectedCaptureDraft("literal::", draft.Value, "", "", null);
        Assert.Equal(CaptureStatus.Duplicate, commands.AppendDetected(saved.State, click).Status);
    }

    private sealed class FixedClock : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => DateTimeOffset.UnixEpoch;
    }
}
