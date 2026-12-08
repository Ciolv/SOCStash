// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using SOCStash.Firefox.Pages;

namespace SOCStash.Sidebar.Tests;

public sealed class SiteActivationTests : BunitContext
{
    private static readonly string[] States = ["active", "unsupported", "denied", "revoked", "failed"];

    [Fact]
    public void DisplaysEachLocalizedStateAndOffersAccessOnlyForRetryableEntries()
    {
        const string prefix = "https://";
        var entries = States
            .Select(state => new Home.EntryView($"{prefix}{state}.example.test/*", state))
            .ToArray();
        SetUpModule(entries);
        var sidebar = Render<Home>();

        foreach (var entry in entries)
        {
            var article = sidebar.Find($"article[aria-label='{entry.Pattern}']");
            Assert.Equal($"localized-{entry.Status}", article.QuerySelector("p")?.TextContent);
            var expected = entry.Status is "denied" or "revoked" or "failed"
                ? new[] { "localized-grantAccess", "localized-removeSite" }
                : new[] { "localized-removeSite" };
            Assert.Equal(expected, article.QuerySelectorAll("button").Select(button => button.TextContent.Trim()));
        }
    }

    [Fact]
    public void FormSubmissionAddsAnEntryAndRemoveUsesANativeButton()
    {
        const string pattern = "https://example.test/alerts/*";
        var setup = SetUpModule([]);
        setup.Setup<Home.EntryView[]>("save", pattern).SetResult([new(pattern, "unsupported")]);
        setup.Setup<Home.EntryView[]>("remove", pattern).SetResult([]);
        var sidebar = Render<Home>();

        sidebar.Find("input").Input(pattern);
        sidebar.Find("form").Submit();
        Assert.Contains("localized-unsupported", sidebar.Find("article").TextContent, StringComparison.Ordinal);

        sidebar.Find("article button").Click();
        Assert.Empty(sidebar.FindAll("article"));
    }

    private BunitJSModuleInterop SetUpModule(Home.EntryView[] entries)
    {
        ComponentFactories.AddStub<SOCStash.Firefox.Stashes.StashPanel>();
        var module = JSInterop.SetupModule("./js/activation/sidebar.js");
        var keys = new[]
        {
            "manageSites", "activationHint", "sitePattern", "addSite", "emptySites", "active", "unsupported",
            "denied", "revoked", "failed", "grantAccess", "removeSite", "invalidPattern"
        };
        module.Setup<Dictionary<string, string>>("translate", _ => true)
            .SetResult(keys.ToDictionary(key => key, key => $"localized-{key}"));
        module.SetupVoid("observe", _ => true).SetVoidResult();
        module.Setup<Home.EntryView[]>("list").SetResult(entries);
        return module;
    }
}
