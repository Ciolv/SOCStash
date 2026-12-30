// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Microsoft.Extensions.DependencyInjection;
using SOCStash.Browser.Firefox.Templates;
using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;

namespace SOCStash.Sidebar.Tests;

public sealed class TemplatePanelTests : BunitContext
{
    private static readonly Stash Active = new(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch,
        [new("ip", "x", 1, 1, DateTimeOffset.UnixEpoch, "", "", "selection"),
         new("ip", "y", 2, 2, DateTimeOffset.UnixEpoch, "", "", "selection")]);

    private static readonly LanguageContext Pool = new("kql", ["kql", "lucene"]);
    private static readonly QueryTemplate Host = new("Host", "kql", "ip:{{ip}}");

    [Fact]
    public void DiscoveryLimitsMatchesAndPromotesSuccessfulCopiesWithinEligibleSources()
    {
        Setup([.. Enumerable.Range(1, 15).Select(i => new QueryTemplate($"IP {i:D2}", "kql", "source")),
            new("A IP", "kql", "source"), new("IP", "kql", "source"), new("IP excluded", "esql", "raw")]);
        var panel = Render<TemplatePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Language, Pool).Add(p => p.ReadLanguage, () => Task.FromResult(Pool)));
        string[] Names() => panel.FindAll(".template-copy").Select(button => button.TextContent.Trim()).ToArray();

        Assert.Equal(["A IP", "IP", "IP 01"], Names());
        panel.Find("#tpl-search").Input(" ip ");
        Assert.Equal(10, Names().Length);
        Assert.Equal(["IP", "IP 01", "IP 02"], Names().Take(3));
        panel.Find("#tpl-search").Input("excluded");
        Assert.Empty(Names());
        Assert.Contains("tplNoResults", panel.Markup, StringComparison.Ordinal);

        panel.Find("#tpl-search").Input("ip 15");
        panel.Find(".template-copy").Click();
        panel.Find("#tpl-search").Input("");
        Assert.Equal(["IP 15", "A IP", "IP"], Names());
    }

    [Fact]
    public void OpeningThenCancellingPickerDoesNotPromoteATemplate()
    {
        Setup(Host, new("Earlier", "lucene", "source"));
        var panel = Render<TemplatePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Language, Pool).Add(p => p.ReadLanguage, () => Task.FromResult(Pool)));
        panel.FindAll(".template-copy")[1].Click();
        panel.Find("dialog button:last-child").Click();
        Assert.Equal("Earlier", panel.Find(".template-copy").TextContent.Trim());
    }

    [Fact]
    public void ManagementFilterIncludesIneligibleSourcesAndDoesNotAffectDiscovery()
    {
        Setup(Host, new("Other", "esql", "raw"));
        var panel = Render<TemplatePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Language, Pool).Add(p => p.ReadLanguage, () => Task.FromResult(Pool)));
        panel.Find(".template-settings input[type=search]").Input("OTH");
        Assert.Contains("Other", Assert.Single(panel.FindAll(".template-entry")).TextContent, StringComparison.Ordinal);
        Assert.Equal("Host", panel.Find(".template-copy").TextContent.Trim());
    }

    [Fact]
    public void PoolVisibilityDoesNotLimitManagementOrChangeAnOpenDraft()
    {
        Setup(Host, new("Earlier", "lucene", "source"), new("Other", "esql", "raw"));
        var panel = Render<TemplatePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Language, Pool).Add(p => p.ReadLanguage, () => Task.FromResult(Pool)));
        Assert.Equal(["Earlier", "Host"], panel.FindAll(".template-copy").Select(b => b.TextContent.Trim()));
        Assert.Equal(3, panel.FindAll(".template-entry").Count);
        panel.Find("fieldset > button").Click();
        Assert.Equal("kql", panel.Find("#tpl-language").GetAttribute("value"));
        panel.Render(builder => builder.Add(p => p.Language, new LanguageContext(null, [])));
        Assert.Empty(panel.FindAll(".template-copy"));
        Assert.Equal("kql", panel.Find("#tpl-language").GetAttribute("value"));
        Assert.Contains("tplEmptyPool", panel.Markup, StringComparison.Ordinal);
    }

    [Fact]
    public void PickerShowsSharedSequenceOnceWithAllHeadingsIncludingCollapsedSections()
    {
        Setup(Host);
        SubStash first = new(Guid.NewGuid(), "Web", Collapsed: true);
        SubStash second = new(Guid.NewGuid(), "VPN");
        var pair = Active.Pairs[1] with { Trace = new([first.Id, second.Id], [], []) };
        var stash = Active with { SubStashes = [first, second], Pairs = [Active.Pairs[0], pair] };
        var panel = Render<TemplatePanel>(builder => builder.Add(p => p.Active, stash)
            .Add(p => p.Language, Pool).Add(p => p.ReadLanguage, () => Task.FromResult(Pool)));
        panel.Find(".template-copy").Click();
        var choices = panel.FindAll("dialog select option");
        Assert.Equal(3, choices.Count);
        Assert.Equal("2. y · Web, VPN", choices[1].TextContent.Trim());
        Assert.Contains("x", choices[2].TextContent, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData(true, " · VPN")]
    [InlineData(false, "")]
    public void UnlinkedCopiesShowGlobalPositionsAndKeepSequenceValues(bool grouped, string suffix)
    {
        Setup(Host);
        SubStash section = new(Guid.NewGuid(), "VPN");
        FieldTrace trace = new(grouped ? [section.Id] : [], [], [], Independent: true);
        var original = Active.Pairs[0] with { Seq = 7, Trace = trace };
        var stash = Active with
        {
            SubStashes = grouped ? [section] : [],
            Pairs = [original, original with { Seq = 11, Position = 2 }],
            CaptureCount = 11
        };
        var panel = Render<TemplatePanel>(builder => builder.Add(p => p.Active, stash)
            .Add(p => p.Language, Pool).Add(p => p.ReadLanguage, () => Task.FromResult(Pool)));
        panel.Find(".template-copy").Click();
        var choices = panel.FindAll("dialog select option");
        Assert.Equal("2. x" + suffix, choices[1].TextContent.Trim());
        Assert.Equal("11", choices[1].GetAttribute("value"));
        Assert.Equal("1. x" + suffix, choices[2].TextContent.Trim());
        Assert.Equal("7", choices[2].GetAttribute("value"));
    }

    [Fact]
    public void PickerSurvivesOnlyUnrelatedUpdates()
    {
        Setup(Host);
        var panel = Render<TemplatePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Language, Pool).Add(p => p.ReadLanguage, () => Task.FromResult(Pool)));
        panel.Find(".template-copy").Click();
        Assert.Single(panel.FindAll("dialog"));
        panel.Render(builder => builder.Add(p => p.Active, Active with { Name = "Renamed" }));
        Assert.Single(panel.FindAll("dialog"));
        panel.Render(builder => builder.Add(p => p.Active, Active with { Pairs = [] }));
        Assert.Empty(panel.FindAll("dialog"));
        Assert.Contains("tplChanged", panel.Markup, StringComparison.Ordinal);
    }

    [Fact]
    public void RejectsChangedEligibilityJustBeforeCopy()
    {
        Setup(new QueryTemplate(Host.Name, "kql", "literal"));
        var panel = Render<TemplatePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Language, Pool).Add(p => p.ReadLanguage, () => Task.FromResult(new LanguageContext(null, []))));
        panel.Find(".template-copy").Click();
        Assert.Contains("tplIneligible", panel.Markup, StringComparison.Ordinal);
    }

    [Fact]
    public void EffectiveLanguageSelectsOneBodyAndCancelsPendingValuePickerOnSwitch()
    {
        Setup(new QueryTemplate("Both", [new("kql", "ip:{{ip}}"), new("lucene", "second")]));
        var current = Pool;
        var panel = Render<TemplatePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Language, current).Add(p => p.ReadLanguage, () => Task.FromResult(current)));
        Assert.Single(panel.FindAll(".template-copy")).Click();
        Assert.Single(panel.FindAll("dialog select"));
        current = new("lucene", Pool.PoolMembers);
        panel.Render(builder => builder.Add(p => p.Language, current));
        Assert.Empty(panel.FindAll("dialog"));
        Assert.Empty(JSInterop.Invocations["writePairText"]);
        panel.Find(".template-copy").Click();
        Assert.Equal("second", Assert.Single(JSInterop.Invocations["writePairText"]).Arguments[0]);
    }

    [Fact]
    public void MissingEffectiveVersionRequestsOnlyEligibleBodiesAndRechecksOnChoice()
    {
        Setup(new QueryTemplate("Both", [new("esql", "ROW x = 1"), new("lucene", "second")]));
        var current = Pool;
        var panel = Render<TemplatePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Language, current).Add(p => p.ReadLanguage, () => Task.FromResult(current)));
        panel.Find(".template-copy").Click();
        var choice = Assert.Single(panel.FindAll("dialog .template-languages button"));
        Assert.DoesNotContain("ES|QL", panel.Find("dialog").TextContent, StringComparison.Ordinal);
        current = new("kql", ["kql"]);
        choice.Click();
        Assert.Empty(panel.FindAll("dialog"));
        Assert.Empty(JSInterop.Invocations["writePairText"]);
        Assert.Contains("tplIneligible", panel.Markup, StringComparison.Ordinal);
    }

    [Fact]
    public void EveryDraftIsCheckedAndStructuralErrorsNeverOfferOverride()
    {
        Setup(Host);
        var panel = Render<TemplatePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Language, Pool).Add(p => p.ReadLanguage, () => Task.FromResult(Pool)));
        panel.Find("[data-edit-template]").Click();
        panel.Find("#tpl-language").Change("esql");
        panel.Find("#tpl-body-esql").Input("FROM events |");
        panel.Find("#tpl-language").Change("kql");
        panel.Find("form").Submit();
        Assert.Contains("tplSaveAnyway", panel.Markup, StringComparison.Ordinal);
        Assert.Equal("esql", panel.Find("#tpl-language").GetAttribute("value"));
        panel.Find("#tpl-name").Input("Edited");
        Assert.DoesNotContain("tplSaveAnyway", panel.Markup, StringComparison.Ordinal);
        panel.Find("#tpl-body-esql").Input("FROM events | WHERE id == {{");
        panel.Find("form").Submit();
        Assert.DoesNotContain("tplSaveAnyway", panel.Markup, StringComparison.Ordinal);
        Assert.Contains("tplSyntax", panel.Markup, StringComparison.Ordinal);
        Assert.Single(JSInterop.Invocations["exchange"]);
    }

    [Fact]
    public void GroupedCopiesRecordTheTemplateIdentityAfterTheClipboardWrite()
    {
        var renamed = new QueryTemplate("Original", "kql", "ip:*").Renamed("Renamed");
        Setup(new("Earlier", "kql", "ip:*"), renamed, new("Incomplete", "kql", "x:{{missing}}"));
        var history = new CaptureInsights(true, [], [new(new(2026, 8, 1), "g", renamed.LocalId, true, false, null)]);
        var panel = Render<TemplatePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Language, Pool).Add(p => p.ReadLanguage, () => Task.FromResult(Pool))
            .Add(p => p.GroupId, "g").Add(p => p.Insights, history));
        Assert.Equal("Renamed", panel.Find(".template-copy").TextContent.Trim());
        panel.Find(".template-copy").Click();
        Assert.Single(JSInterop.Invocations["writePairText"]);
        var saved = Assert.Single(JSInterop.Invocations["updateInsights"]);
        var command = Assert.IsType<InsightRequest>(saved.Arguments[0]);
        Assert.Equal(renamed.LocalId, command.Key);
        Assert.Equal("g", command.Group);
        Assert.Equal(Active.Id, saved.Arguments[1]);
    }

    private void Setup(params QueryTemplate[] items)
    {
        Services.AddSingleton(TimeProvider.System);
        JSInterop.SetupVoid("Blazor._internal.domWrapper.focus", _ => true).SetVoidResult();
        JSInterop.SetupModule("./js/templates/editor.js").SetupVoid("setupEditor", _ => true).SetVoidResult();
        var module = JSInterop.SetupModule("./js/templates/library.js");
        module.Setup<Dictionary<string, string>>("translate", _ => true).SetResult([]);
        module.SetupVoid("observe", _ => true).SetVoidResult();
        module.SetupVoid("writePairText", _ => true).SetVoidResult();
        module.SetupVoid("updateInsights", _ => true).SetVoidResult();
        module.SetupVoid("modal", _ => true).SetVoidResult();
        module.SetupVoid("unobserve").SetVoidResult();
        module.Setup<TemplatePanel.Exchange>("exchange").SetResult(new(false, new(1, items)));
    }
}
