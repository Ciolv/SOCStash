// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Stashes;

namespace SOCStash.Sidebar.Tests;

public sealed class EmptyStashExpiryTests
{
    [Fact]
    public void ReopeningAnEmptyActiveStashKeepsItsMetadataAndSchedulesNoTimer()
    {
        var active = new Stash(Guid.NewGuid(), 7, DateTimeOffset.UnixEpoch, [], CaptureCount: 4,
            Name: "Case", CreationUrl: "https://example.org/", CreationUrlSource: "user", LanguageOverrideId: "kql");
        var state = new StashState(active.Id, [active], 7);
        var options = JsonSerializerOptions.Web;
#pragma warning disable CA1416
        var json = StashDispatch.Apply(JsonSerializer.Serialize(state, options), """{"type":"stash-read"}""");
#pragma warning restore CA1416
        using var doc = JsonDocument.Parse(json);
        var reply = doc.RootElement;
        Assert.False(reply.GetProperty("changed").GetBoolean());
        Assert.False(reply.GetProperty("initialized").GetBoolean());
        Assert.Equal(JsonValueKind.Null, reply.GetProperty("nextExpiry").ValueKind);
        Assert.Equal(active.Id, reply.GetProperty("state").GetProperty("activeId").GetGuid());
    }

    [Fact]
    public void OnlyEligibleStashesContributeDeadlines()
    {
        var now = DateTimeOffset.UtcNow;
        var active = new Stash(Guid.NewGuid(), 7, DateTimeOffset.UnixEpoch, []);
        var inactive = new Stash(Guid.NewGuid(), 6, now, []);
        var state = new StashState(active.Id, [active, inactive], 7);
        var options = JsonSerializerOptions.Web;
#pragma warning disable CA1416
        var json = StashDispatch.Apply(JsonSerializer.Serialize(state, options),
            """{"type":"stash-read","idleMinutes":60}""");
#pragma warning restore CA1416
        using var doc = JsonDocument.Parse(json);
        Assert.Equal(now.AddHours(1), doc.RootElement.GetProperty("nextExpiry").GetDateTimeOffset());
        Assert.Equal(active.Id, doc.RootElement.GetProperty("state").GetProperty("activeId").GetGuid());
    }
}
