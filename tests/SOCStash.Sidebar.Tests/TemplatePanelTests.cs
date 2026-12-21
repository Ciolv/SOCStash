// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;
using SOCStash.Core.Templates;
using SOCStash.Firefox.Templates;

namespace SOCStash.Sidebar.Tests;

public sealed class TemplatePanelTests : BunitContext
{
    private static readonly Stash Active = new(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch,
        [new("ip", "x", 1, 1, DateTimeOffset.UnixEpoch, "", "", "selection"),
         new("ip", "y", 2, 2, DateTimeOffset.UnixEpoch, "", "", "selection")]);

    private static readonly LanguageContext Pool = new("kql", ["kql", "lucene"]);
    private static readonly QueryTemplate Host = new("Host", "kql", "ip:{{ip}}");

    [Fact]
    public void PoolVisibilityDoesNotLimitManagementOrChangeAnOpenDraft()
    {
        Setup(Host, new("Earlier", "lucene", "source"), new("Other", "esql", "raw"));
        var panel = Render<TemplatePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Language, Pool).Add(p => p.ReadLanguage, () => Task.FromResult(Pool)));
        Assert.Equal(["Earlier", "Host"], panel.FindAll(".template-copy").Select(button => button.TextContent));
        Assert.Equal(3, panel.FindAll(".template-entry").Count);
        panel.Find("fieldset > button").Click();
        Assert.Equal("kql", panel.Find("#tpl-language").GetAttribute("value"));
        panel.Render(builder => builder.Add(p => p.Language, new LanguageContext(null, [])));
        Assert.Empty(panel.FindAll(".template-copy"));
        Assert.Equal("kql", panel.Find("#tpl-language").GetAttribute("value"));
        Assert.Contains("tplEmptyPool", panel.Markup, StringComparison.Ordinal);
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
        Setup(Host with { Body = "literal" });
        var panel = Render<TemplatePanel>(builder => builder.Add(p => p.Active, Active)
            .Add(p => p.Language, Pool).Add(p => p.ReadLanguage, () => Task.FromResult(new LanguageContext(null, []))));
        panel.Find(".template-copy").Click();
        Assert.Contains("tplIneligible", panel.Markup, StringComparison.Ordinal);
    }

    private void Setup(params QueryTemplate[] items)
    {
        var module = JSInterop.SetupModule("./js/templates/library.js");
        module.Setup<Dictionary<string, string>>("translate", _ => true).SetResult([]);
        module.SetupVoid("observe", _ => true).SetVoidResult();
        module.SetupVoid("modal", _ => true).SetVoidResult();
        module.SetupVoid("unobserve").SetVoidResult();
        module.Setup<TemplatePanel.Exchange>("exchange").SetResult(new(false, new(1, items)));
        JSInterop.SetupVoid("Blazor._internal.InputFile.init", _ => true).SetVoidResult();
    }
}
