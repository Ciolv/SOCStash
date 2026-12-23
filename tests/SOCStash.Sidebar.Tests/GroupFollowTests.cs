// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json;
using SOCStash.Browser.Firefox.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed class GroupFollowTests
{
    private static JsonElement Run(JsonElement? state, object command)
    {
#pragma warning disable CA1416
        var reply = StashDispatch.Apply(state?.GetRawText() ?? "null", JsonSerializer.Serialize(command));
#pragma warning restore CA1416
        using var json = JsonDocument.Parse(reply);
        return json.RootElement.GetProperty("state").Clone();
    }

    [Fact]
    public void ReturningToTheSameInvestigationChangesTheRevisionButReopeningDoesNot()
    {
        var original = Run(null, new { type = "stash-read" });
        var id = original.GetProperty("activeId").GetGuid();
        var other = Run(original, new { type = "stash-create" });
        var back = Run(other, new { type = "stash-select", id });
        var reopened = Run(back, new { type = "stash-read" });

        Assert.Equal(id, reopened.GetProperty("activeId").GetGuid());
        Assert.Equal(original.GetProperty("groupRevision").GetInt64() + 2,
            reopened.GetProperty("groupRevision").GetInt64());
    }

    [Fact]
    public void ActiveUndoAdvancesTheRevisionOnlyOnce()
    {
        var captured = Run(null, new
        {
            type = "stash-append",
            draft = new { key = "a", value = "b", sourceUrl = "", pageTitle = "" }
        });
        var id = captured.GetProperty("activeId").GetGuid();
        var pair = captured.GetProperty("stashes")[0].GetProperty("pairs")[0];
        var deleted = Run(captured, new { type = "stash-delete", id, pair });
        var restore = new { type = "stash-restore", id, pair };
        var restored = Run(deleted, restore);
        var rejected = Run(restored, restore);
        Assert.Equal(deleted.GetProperty("groupRevision").GetInt64() + 1,
            rejected.GetProperty("groupRevision").GetInt64());
    }
}
