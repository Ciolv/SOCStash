// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using SOCStash.Browser.Firefox.Pages;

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
            var article = sidebar.Find($".managed-sites article[aria-label='{entry.Pattern}']");
            Assert.Empty(article.QuerySelectorAll("h1, h2, h3, h4, h5, h6"));
            Assert.Equal(entry.Pattern, article.QuerySelector(".site-pattern")?.TextContent);
            var stateLabel = entry.Status == "active" ? "siteEnabled" : entry.Status;
            Assert.Equal($"localized-{stateLabel}", article.QuerySelector(".site-state")?.TextContent);
            var expected = entry.Status is "denied" or "revoked" or "failed"
                ? new[] { "localized-grantAccess", "localized-removeSite" }
                : new[] { "localized-removeSite" };
            var actions = article.QuerySelectorAll("button");
            Assert.Equal(expected, actions.Select(button => button.TextContent.Trim()));
            Assert.All(actions, action => Assert.Contains(entry.Pattern, action.GetAttribute("aria-label")));
        }
    }

    [Fact]
    public void QueryAdviceLeavesThePatternUnchangedAndClearsAfterSubmission()
    {
        const string pattern = "https://example.test/alerts";
        var module = SetUpModule([]);
        module.Setup<bool>("needsQueryHint", pattern).SetResult(true);
        module.Setup<Home.EntryView[]>("save", pattern).SetResult([new(pattern, "unsupported")]);
        var sidebar = Render<Home>();
        sidebar.Find("#site-pattern").Input(pattern);
        Assert.Equal("localized-siteQueryHint", sidebar.Find("#site-query-hint").TextContent);
        sidebar.Find(".managed-sites form").Submit();
        Assert.Empty(sidebar.Find("#site-query-hint").TextContent);
        Assert.Equal(pattern, sidebar.Find(".site-pattern").TextContent);
    }

    [Fact]
    public void FormSubmissionAddsAnEntryAndRemoveUsesANativeButton()
    {
        const string pattern = "https://example.test/alerts/*";
        var setup = SetUpModule([]);
        setup.Setup<bool>("needsQueryHint", pattern).SetResult(false);
        setup.Setup<Home.EntryView[]>("save", pattern).SetResult([new(pattern, "unsupported")]);
        setup.Setup<Home.EntryView[]>("remove", pattern).SetResult([]);
        var sidebar = Render<Home>();

        sidebar.Find("input").Input(pattern);
        sidebar.Find(".managed-sites form").Submit();
        Assert.Contains("localized-unsupported", sidebar.Find("article").TextContent, StringComparison.Ordinal);

        JSInterop.SetupVoid("Blazor._internal.domWrapper.focus", _ => true).SetVoidResult();
        sidebar.Find("article button").Click();
        Assert.Contains(pattern, sidebar.Find(".delete-confirmation").TextContent, StringComparison.Ordinal);
        sidebar.Find(".delete-confirmation button").Click();
        Assert.Empty(sidebar.FindAll(".delete-confirmation"));
        sidebar.Find("article button").Click();
        sidebar.Find(".delete-confirmation .destructive-action").Click();
        Assert.Empty(sidebar.FindAll("article"));
    }

    [Fact]
    public void ShortcutOfferWaitsForAnExplicitActionAndReportsActivation()
    {
        const string pattern = "https://example.test/*";
        var module = SetUpModule([]);
        module.Setup<Home.ShortcutOffer?>("readShortcutOffer").SetResult(new("offer", pattern, false));
        var request = module.Setup<Home.EntryView[]>("activateShortcutOffer", "offer");
        request.SetResult([new(pattern, "active")]);
        module.SetupVoid("dismissShortcutOffer", "offer").SetVoidResult();
        var sidebar = Render<Home>();
        var section = sidebar.Find("section[aria-label='localized-stashShortcutDescription']");
        Assert.Contains(pattern, section.TextContent, StringComparison.Ordinal);
        Assert.Empty(request.Invocations);
        section.QuerySelector("button")!.Click();
        Assert.Single(request.Invocations);
        Assert.Empty(sidebar.FindAll("section[aria-label='localized-stashShortcutDescription']"));
        Assert.Contains("localized-siteEnabled", sidebar.Find(".toast-announcement").TextContent);
    }

    [Fact]
    public void FileActionsAnnounceCountsAndValidationErrors()
    {
        var module = SetUpModule([]);
        var import = module.Setup<Home.FileResult?>("importSites", _ => true);
        var sidebar = Render<Home>();
        var selector = ".managed-sites input[type=file]";
        sidebar.Find(selector).Change("sites.json");
        Assert.True(sidebar.Find(selector).HasAttribute("disabled"));
        Assert.True(sidebar.Find("#export-sites").HasAttribute("disabled"));
        import.SetResult(new(0, 0, 0, false, null, null,
            new(new(2, 1, 3), [new("https://a.test/*", false), new("https://b.test/*", true)])));
        sidebar.WaitForAssertion(() => Assert.Contains("localized-prefActive",
            sidebar.Find(".import-review").TextContent));
        Assert.Empty(sidebar.FindAll(".toast"));
        module.Setup<Home.FileResult?>("confirmSites").SetResult(new(2, 1, 3, false, null, null));
        sidebar.Find(".import-review .primary").Click();
        sidebar.WaitForAssertion(() => Assert.Contains("2 / 1 / 3", sidebar.Find(".toast-announcement").TextContent));
    }

    [Fact]
    public void FileErrorsAndDownloadStatusAreAnnounced()
    {
        var module = SetUpModule([]);
        var import = module.Setup<Home.FileResult?>("importSites", _ => true);
        var sidebar = Render<Home>();
        var selector = ".managed-sites input[type=file]";
        import.SetResult(new(0, 0, 0, false, "sitesInvalid", "/entries/1"));
        sidebar.Find(selector).Change("bad.json");
        Assert.Contains("localized-sitesInvalid /entries/1", sidebar.Find("#site-result").TextContent);
        module.SetupVoid("exportSites").SetVoidResult();
        sidebar.Find("#export-sites").Click();
        Assert.Contains("localized-sitesDownload", sidebar.Find(".toast-announcement").TextContent);
    }

    private BunitJSModuleInterop SetUpModule(Home.EntryView[] entries)
    {
        ComponentFactories.AddStub<SOCStash.Browser.Firefox.Stashes.StashPanel>();
        ComponentFactories.AddStub<ResumeSettings>();
        var module = JSInterop.SetupModule("./js/activation/sidebar.js");
        module.Setup<string?>("theme").SetResult("system");
        module.Setup<string?>("readToastPosition").SetResult("bottom-right");
        var keys = new[]
        {
            "siteQueryHint", "prefReview", "tplCancel", "tplConfirmImport", "prefActive", "prefInactive",
            "managedSites", "activationHint", "sitePattern", "addSite", "emptySites", "siteEnabled", "unsupported",
            "denied", "revoked", "failed", "grantAccess", "removeSite", "invalidPattern",
            "stashShortcutDescription", "stashShortcutEnable", "sitesInvalid", "sitesCounts", "sitesDownload"
        };
        module.Setup<Dictionary<string, string>>("translate", _ => true)
            .SetResult(keys.Concat(["siteActionForPattern"]).ToDictionary(key => key,
                key => key == "sitesCounts" ? "{0} / {1} / {2}" :
                key == "siteActionForPattern" ? "{0}: {1}" : $"localized-{key}"));
        module.SetupVoid("observe", _ => true).SetVoidResult();
        module.Setup<Home.EntryView[]>("list").SetResult(entries);
        module.Setup<Home.ShortcutOffer?>("readShortcutOffer").SetResult(null);
        module.Setup<bool>("shortcutUnavailable").SetResult(false);
        module.SetupVoid("unobserve").SetVoidResult();
        return module;
    }
}
