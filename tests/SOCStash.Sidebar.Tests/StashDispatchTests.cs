// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json;
using SOCStash.Firefox.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed class StashDispatchTests
{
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
                rawType = "keyword",
                typeCategory = "text"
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
}
