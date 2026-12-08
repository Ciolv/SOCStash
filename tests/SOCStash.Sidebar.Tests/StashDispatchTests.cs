// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json;
using SOCStash.Firefox.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed class StashDispatchTests
{
    [Fact]
    public void EditDispatchRejectsStaleSnapshot()
    {
#pragma warning disable CA1416
        var created = JsonDocument.Parse(StashDispatch.Apply("null", "{\"type\":\"stash-read\"}"));
        var state = created.RootElement.GetProperty("state");
        var id = state.GetProperty("activeId").GetString();
        var appended = JsonDocument.Parse(StashDispatch.Apply(state.GetRawText(),
            "{\"type\":\"stash-append\",\"draft\":{\"key\":\"a\",\"value\":\"b\",\"sourceUrl\":\"\",\"pageTitle\":\"\"}}"));
        var current = appended.RootElement.GetProperty("state").GetRawText();
        var request = JsonSerializer.Serialize(new
        {
            type = "stash-edit",
            id,
            edit = new { seq = 1, expectedKey = "a", expectedValue = "b", key = "a", value = "new" }
        });
        var saved = JsonDocument.Parse(StashDispatch.Apply(current, request));
        Assert.Equal("Saved", saved.RootElement.GetProperty("status").GetString());
        var stale = JsonDocument.Parse(StashDispatch.Apply(saved.RootElement.GetProperty("state").GetRawText(), request));
        Assert.Equal("Conflict", stale.RootElement.GetProperty("status").GetString());
        Assert.False(stale.RootElement.GetProperty("changed").GetBoolean());
#pragma warning restore CA1416
    }
}
