// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json;
using SOCStash.Browser.Firefox.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed class StashDispatchTests
{
    [Fact]
    public void LocalizedCreationAndCaptureRepliesAgreeAfterACollision()
    {
#pragma warning disable CA1416
        const string id = "4ac6718c-3161-4429-871b-707498727acb";
        var legacy = $$"""
            {"activeId":"{{id}}","lastIssuedNumber":15,"stashes":[{"id":"{{id}}","number":1,"name":"Fall 2",
            "lastActivityAt":"{{DateTimeOffset.UtcNow:O}}","pairs":[]}]}
            """;
        using var created = JsonDocument.Parse(StashDispatch.Apply(legacy, """
            {"type":"stash-create","labelFormat":"Fall {0}"}
            """));
        Assert.Equal(3, created.RootElement.GetProperty("stashNumber").GetInt32());
        var state = created.RootElement.GetProperty("state");
        Assert.Equal(3, state.GetProperty("stashes")[1].GetProperty("fallbackNumber").GetInt32());
        using var captured = JsonDocument.Parse(StashDispatch.Apply(state.GetRawText(), """
            {"type":"stash-append","labelFormat":"Fall {0}",
             "draft":{"key":"a","value":"b","sourceUrl":"","pageTitle":""}}
            """));
        Assert.Equal(3, captured.RootElement.GetProperty("stashNumber").GetInt32());
#pragma warning restore CA1416
    }

    [Theory]
    [InlineData(true, "Saved", true)]
    [InlineData(false, "Conflict", false)]
    public void WholeStashDeletionChecksActiveStatusAndReportsReplacement(bool active, string status, bool initialized)
    {
#pragma warning disable CA1416
        using var created = JsonDocument.Parse(StashDispatch.Apply("null", """{"type":"stash-read"}"""));
        var state = created.RootElement.GetProperty("state");
        var id = state.GetProperty("activeId").GetString();
        var request = JsonSerializer.Serialize(new
        {
            type = "stash-delete-whole",
            id,
            deletion = new { name = (string?)null, pinned = false, pairs = Array.Empty<object>(), active }
        });
        using var result = JsonDocument.Parse(StashDispatch.Apply(state.GetRawText(), request));
        var reply = result.RootElement;
        var current = reply.GetProperty("state");
        Assert.Equal(status, reply.GetProperty("status").GetString());
        Assert.Equal(initialized, reply.GetProperty("changed").GetBoolean());
        Assert.Equal(initialized, reply.GetProperty("initialized").GetBoolean());
        Assert.Equal(!initialized, id == current.GetProperty("activeId").GetString());
        Assert.Single(current.GetProperty("stashes").EnumerateArray());
#pragma warning restore CA1416
    }

    [Fact]
    public void LegacySnapshotKeepsItsNumbersAndNewCommandsPreserveTheHighWaterMark()
    {
#pragma warning disable CA1416
        const string id = "4ac6718c-3161-4429-871b-707498727acb";
        var legacy = $$"""
            {"activeId":"{{id}}","stashes":[{"id":"{{id}}","number":7,
            "lastActivityAt":"{{DateTimeOffset.UtcNow:O}}","pairs":[],"captureCount":0}]}
            """;
        using var created = JsonDocument.Parse(StashDispatch.Apply(legacy, """{"type":"stash-create"}"""));
        var state = created.RootElement.GetProperty("state");
        var stashes = state.GetProperty("stashes");
        Assert.Equal(7, stashes[0].GetProperty("number").GetInt32());
        Assert.False(stashes[0].GetProperty("pinned").GetBoolean());
        Assert.Equal(JsonValueKind.Null, stashes[0].GetProperty("name").ValueKind);
        Assert.Equal(JsonValueKind.Null, stashes[0].GetProperty("creationUrl").ValueKind);
        Assert.Equal(JsonValueKind.Null, stashes[0].GetProperty("creationUrlSource").ValueKind);
        Assert.Equal(8, stashes[1].GetProperty("number").GetInt32());
        Assert.Equal(JsonValueKind.Null, stashes[0].GetProperty("createdAt").ValueKind);
        var createdAt = stashes[1].GetProperty("createdAt").GetDateTimeOffset();
        Assert.Equal(stashes[1].GetProperty("lastActivityAt").GetDateTimeOffset(), createdAt);
        using var reloaded = JsonDocument.Parse(StashDispatch.Apply(state.GetRawText(), """{"type":"stash-read"}"""));
        var restored = reloaded.RootElement.GetProperty("state").GetProperty("stashes");
        Assert.Equal(createdAt, restored[1].GetProperty("createdAt").GetDateTimeOffset());

        var surviving = JsonSerializer.Serialize(new
        {
            activeId = id,
            stashes = new[] { stashes[0] },
            lastIssuedNumber = state.GetProperty("lastIssuedNumber").GetInt32()
        });
        using var captured = JsonDocument.Parse(StashDispatch.Apply(surviving, """
            {"type":"stash-append","draft":{"key":"a","value":"b","sourceUrl":"","pageTitle":""}}
            """));
        var afterCapture = captured.RootElement.GetProperty("state");
        Assert.Equal(8, afterCapture.GetProperty("lastIssuedNumber").GetInt32());
        using var next = JsonDocument.Parse(StashDispatch.Apply(afterCapture.GetRawText(), """
            {"type":"stash-create"}
            """));
        Assert.Equal(8, next.RootElement.GetProperty("stashNumber").GetInt32());
        Assert.Equal(9, next.RootElement.GetProperty("state").GetProperty("stashes")[1].GetProperty("number")
            .GetInt32());
#pragma warning restore CA1416
    }

    [Theory]
    [InlineData("stash-append", "draft")]
    [InlineData("stash-append-detected", "detectedDraft")]
    public void CaptureRepliesIdentifyTheCommittedNameFromTheReceivingStash(string type, string draft)
    {
#pragma warning disable CA1416
        using var created = JsonDocument.Parse(StashDispatch.Apply("null", """{"type":"stash-read"}"""));
        var state = created.RootElement.GetProperty("state");
        var id = state.GetProperty("activeId").GetString();
        var rename = JsonSerializer.Serialize(new
        {
            type = "stash-rename",
            id,
            rename = new { name = "<Investigation>" }
        });
        using var renamed = JsonDocument.Parse(StashDispatch.Apply(state.GetRawText(), rename));
        Assert.Equal("Saved", renamed.RootElement.GetProperty("status").GetString());
        var capture = JsonSerializer.Serialize(new Dictionary<string, object>
        {
            ["type"] = type,
            [draft] = new { key = "field", value = "literal", sourceUrl = "", pageTitle = "" }
        });
        using var saved = JsonDocument.Parse(StashDispatch.Apply(
            renamed.RootElement.GetProperty("state").GetRawText(), capture));
        Assert.Equal("Saved", saved.RootElement.GetProperty("status").GetString());
        Assert.Equal("<Investigation>", saved.RootElement.GetProperty("stashName").GetString());
        using var duplicate = JsonDocument.Parse(StashDispatch.Apply(
            saved.RootElement.GetProperty("state").GetRawText(), capture));
        Assert.Equal("Duplicate", duplicate.RootElement.GetProperty("status").GetString());
        Assert.Equal("<Investigation>", duplicate.RootElement.GetProperty("stashName").GetString());
#pragma warning restore CA1416
    }

    [Fact]
    public void DetectedDispatchTargetsCurrentActiveStashAndPreservesMetadata()
    {
#pragma warning disable CA1416
        var first = JsonDocument.Parse(StashDispatch.Apply("null", "{\"type\":\"stash-read\"}"));
        var created = JsonDocument.Parse(StashDispatch.Apply(first.RootElement.GetProperty("state").GetRawText(),
            "{\"type\":\"stash-create\"}"));
        var request = JsonSerializer.Serialize(new
        {
            type = "stash-append-detected",
            detectedDraft = new
            {
                key = "Source IP:",
                value = "1",
                sourceUrl = "url",
                pageTitle = "page",
                rawType = "keyword"
            }
        });
        var saved = JsonDocument.Parse(StashDispatch.Apply(
            created.RootElement.GetProperty("state").GetRawText(), request));
        Assert.Equal("Saved", saved.RootElement.GetProperty("status").GetString());
        var stashes = saved.RootElement.GetProperty("state").GetProperty("stashes");
        Assert.Empty(stashes[0].GetProperty("pairs").EnumerateArray());
        var pair = Assert.Single(stashes[1].GetProperty("pairs").EnumerateArray());
        Assert.Equal("Source IP", pair.GetProperty("key").GetString());
        Assert.Equal("click", pair.GetProperty("captureMethod").GetString());
        Assert.Equal("text", pair.GetProperty("declaredType").GetProperty("category").GetString());
#pragma warning restore CA1416
    }

    [Fact]
    public void EditDispatchRejectsStaleSnapshot()
    {
#pragma warning disable CA1416
        var created = JsonDocument.Parse(StashDispatch.Apply("null", "{\"type\":\"stash-read\"}"));
        var state = created.RootElement.GetProperty("state");
        var id = state.GetProperty("activeId").GetString();
        var appended = JsonDocument.Parse(StashDispatch.Apply(state.GetRawText(),
            "{\"type\":\"stash-append\",\"draft\":{\"key\":\"a\"," +
            "\"value\":\"b\",\"sourceUrl\":\"\",\"pageTitle\":\"\"}}"));
        var current = appended.RootElement.GetProperty("state").GetRawText();
        var request = JsonSerializer.Serialize(new
        {
            type = "stash-edit",
            id,
            edit = new { seq = 1, expectedKey = "a", expectedValue = "b", key = "a", value = "new" }
        });
        var saved = JsonDocument.Parse(StashDispatch.Apply(current, request));
        Assert.Equal("Saved", saved.RootElement.GetProperty("status").GetString());
        var stale = JsonDocument.Parse(StashDispatch.Apply(
            saved.RootElement.GetProperty("state").GetRawText(), request));
        Assert.Equal("Conflict", stale.RootElement.GetProperty("status").GetString());
        Assert.False(stale.RootElement.GetProperty("changed").GetBoolean());
#pragma warning restore CA1416
    }

    [Theory]
    [InlineData("stash-select", "Missing", 0)]
    [InlineData("stash-read", null, 0)]
    [InlineData("stash-append", "Saved", 1)]
    [InlineData("stash-append-detected", "Saved", 1)]
    public void ExpiryReplacesTheActiveStashBeforeTheCommand(string type, string? status, int pairCount)
    {
#pragma warning disable CA1416
        const string id = "4ac6718c-3161-4429-871b-707498727acb";
        const string legacy = $$"""
            {"activeId":"{{id}}","stashes":[{"id":"{{id}}","number":7,
            "lastActivityAt":"2000-01-01T00:00:00Z","pairs":[{"key":"old","value":"expired",
            "seq":1,"position":1,"captureTimestamp":"2000-01-01T00:00:00Z","sourceUrl":"","pageTitle":"",
            "captureMethod":"selection"}],"captureCount":1}]}
            """;
        var draft = new { key = "a", value = "b", sourceUrl = "", pageTitle = "" };
        var target = type == "stash-select" ? id : Guid.Empty.ToString();
        var command = JsonSerializer.Serialize(new { type, id = target, draft, detectedDraft = draft });
        using var result = JsonDocument.Parse(StashDispatch.Apply(legacy, command));
        var reply = result.RootElement;
        var state = reply.GetProperty("state");
        var replacement = Assert.Single(state.GetProperty("stashes").EnumerateArray());
        Assert.True(reply.GetProperty("changed").GetBoolean());
        Assert.True(reply.GetProperty("initialized").GetBoolean());
        Assert.Equal(status, reply.GetProperty("status").GetString());
        Assert.NotEqual(id, state.GetProperty("activeId").GetString());
        Assert.Equal(state.GetProperty("activeId").GetString(), replacement.GetProperty("id").GetString());
        Assert.Equal(8, replacement.GetProperty("number").GetInt32());
        Assert.Equal(1, replacement.GetProperty("fallbackNumber").GetInt32());
        if (pairCount == 1) Assert.Equal(1, reply.GetProperty("stashNumber").GetInt32());
        Assert.Equal(pairCount, replacement.GetProperty("pairs").GetArrayLength());
#pragma warning restore CA1416
    }
}
