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

    [Fact]
    public void FilteredExportKeepsHiddenSelectionsButExcludesUncheckedQueries()
    {
        var hidden = new QueryTemplate("Web", "lucene", "host:*");
        var module = Setup(Host, hidden);
        var export = module.Setup<bool>("exportFile", _ => true).SetResult(true);
        var panel = Manage();
        panel.Find(".template-selection input").Change(true);
        panel.Find(".template-settings input[type=search]").Input("Host");
        Assert.Single(panel.FindAll(".template-entry"));
        panel.Find(".template-entry input").Change(false);
        panel.Find(".file-actions button").Click();

        var args = Assert.Single(export.Invocations).Arguments;
        var file = TemplateDocument.Read(Assert.IsType<string>(args[0]), LanguageRegistry.Labels.Keys);
        Assert.Equal(hidden.Name, Assert.Single(file.Items).Name);
        Assert.True(hidden.SameBodies(file.Items[0]));
        Assert.Equal(false, args[1]);
        panel.Find(".template-selection input").Change(false);
        Assert.True(panel.Find(".file-actions button").HasAttribute("disabled"));
    }

    [Fact]
    public void FailedBackupBlocksDeletionOfUnsupportedVersionsUntilExplicitRetry()
    {
        var mixed = new QueryTemplate("Mixed", [new("former", "obsolete"), new("kql", "keep")]);
        var old = new QueryTemplate("Old", "former", "old");
        var kept = new QueryTemplate("Mixed", "kql", "keep");
        var module = Setup(mixed, old, Host);
        var export = module.Setup<bool>("exportFile", _ => true).SetResult(false);
        var save = module.Setup<TemplatePanel.Exchange>("exchange", call => call.Arguments.Count == 1);
        save.SetResult(new(true, new(2, [kept, Host])));
        var panel = Manage();
        panel.FindAll("button").Single(button => button.TextContent.Contains("tplReviewDelete",
            StringComparison.Ordinal)).Click();
        panel.FindAll("dialog button").Single(button => button.TextContent.Trim() == "tplExportDelete").Click();

        Assert.Contains("tplExportError", panel.Find("dialog").TextContent, StringComparison.Ordinal);
        Assert.Empty(save.Invocations);
        var backup = Assert.Single(export.Invocations).Arguments;
        Assert.Equal(TemplateDocument.Export([mixed, old]), backup[0]);
        Assert.Equal(true, backup[1]);
        panel.FindAll("dialog button").Single(button => button.TextContent.Trim() == "tplDeleteOnly").Click();

        var next = Assert.IsType<TemplatePanel.Library>(Assert.Single(save.Invocations).Arguments[0]);
        Assert.Equal(1, next.Revision);
        Assert.Equal(["Mixed", "Host"], next.Items.Select(item => item.Name));
        Assert.True(kept.SameBodies(next.Items[0]));
        Assert.Equal(Host, next.Items[1]);
        Assert.Empty(panel.FindAll("dialog"));
    }

    [Fact]
    public void ReviewedImportPreservesBothQueriesWhenAConflictIsRenamed()
    {
        var incoming = new QueryTemplate("Host", "lucene", "ip:*");
        var module = Setup(Host);
        module.Setup<string?>("readTemplates", _ => true).SetResult("\uFEFF" + TemplateDocument.Export([incoming]));
        var save = module.Setup<TemplatePanel.Exchange>("exchange", call => call.Arguments.Count == 1);
        save.SetResult(new(true, new(2, [Host, incoming.Renamed("Other")])));
        var panel = Manage();
        panel.Find("#query-file").Change("queries.json");

        Assert.Empty(save.Invocations);
        Assert.True(panel.Find("dialog .primary").HasAttribute("disabled"));
        panel.Find("dialog select").Change("Rename");
        panel.Find("dialog input").Input("Other");
        panel.Find("dialog .primary").Click();

        var next = Assert.IsType<TemplatePanel.Library>(Assert.Single(save.Invocations).Arguments[0]);
        Assert.Equal(["Host", "Other"], next.Items.Select(item => item.Name));
        Assert.Equal(Host, next.Items[0]);
        Assert.True(incoming.SameBodies(next.Items[1]));
        Assert.Empty(panel.FindAll("dialog"));
        Assert.Single(panel.FindAll("[data-edit-template=Other]"));
    }

    private IRenderedComponent<TemplatePanel> Manage() => Render<TemplatePanel>(builder =>
        builder.Add(p => p.Active, Active).Add(p => p.Language, Pool)
            .Add(p => p.ReadLanguage, () => Task.FromResult(Pool)));

    private BunitJSModuleInterop Setup(params QueryTemplate[] items)
    {
        Services.AddSingleton(TimeProvider.System);
        JSInterop.SetupVoid("Blazor._internal.domWrapper.focus", _ => true).SetVoidResult();
        JSInterop.SetupModule("./js/templates/editor.js").SetupVoid("setupEditor", _ => true).SetVoidResult();
        var module = JSInterop.SetupModule("./js/templates/library.js");
        string[] labels = ["settingsError", "tplCancel", "prefReview"];
        module.Setup<Dictionary<string, string>>("translate", _ => true).SetResult(labels.ToDictionary(key => key));
        module.SetupVoid("setIndeterminate", _ => true).SetVoidResult();
        module.SetupVoid("observe", _ => true).SetVoidResult();
        module.SetupVoid("writePairText", _ => true).SetVoidResult();
        module.SetupVoid("updateInsights", _ => true).SetVoidResult();
        module.SetupVoid("modal", _ => true).SetVoidResult();
        module.SetupVoid("unobserve").SetVoidResult();
        module.Setup<TemplatePanel.Exchange>("exchange").SetResult(new(false, new(1, items)));
        return module;
    }
}
