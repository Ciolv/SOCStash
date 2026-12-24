// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json;
using SOCStash.Browser.Firefox.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed class ResumeDispatchTests
{
    [Fact]
    public void OnlyTheStillMatchingOwnerCanBeSelectedAndOnlyOnAcceptance()
    {
        const string url = "https://one.test/event#abc";
        var id = Guid.NewGuid();
        var activeId = Guid.NewGuid();
        var before = DateTimeOffset.UtcNow.AddMinutes(-1);
        var state = JsonSerializer.Serialize(new
        {
            activeId,
            stashes = new object[]
            {
                new { id, number = 1, creationUrl = url, lastActivityAt = before, pairs = Array.Empty<object>() },
                new { id = activeId, number = 2, lastActivityAt = before, pairs = Array.Empty<object>() }
            }
        });
        JsonDocument Run(string type, string creationUrl, Guid target = default)
        {
            var command = JsonSerializer.Serialize(new { type, creationUrl, id = target });
#pragma warning disable CA1416
            return JsonDocument.Parse(StashDispatch.Apply(state, command));
#pragma warning restore CA1416
        }

        using var offer = Run("stash-offer", url);
        Assert.Equal(id, offer.RootElement.GetProperty("offer").GetProperty("id").GetGuid());
        Assert.False(offer.RootElement.GetProperty("changed").GetBoolean());

        using var stale = Run("stash-resume", url + "changed", id);
        Assert.False(stale.RootElement.GetProperty("changed").GetBoolean());
        using var other = Run("stash-resume", url, activeId);
        Assert.False(other.RootElement.GetProperty("changed").GetBoolean());

        using var accepted = Run("stash-resume", url, id);
        var after = accepted.RootElement.GetProperty("state");
        Assert.Equal(id, after.GetProperty("activeId").GetGuid());
        Assert.True(after.GetProperty("stashes")[0].GetProperty("lastActivityAt").GetDateTimeOffset() > before);
    }
}
