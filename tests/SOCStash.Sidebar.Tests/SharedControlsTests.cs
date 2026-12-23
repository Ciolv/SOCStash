// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Microsoft.AspNetCore.Components;
using SOCStash.Browser.Common;

namespace SOCStash.Sidebar.Tests;

public sealed class SharedControlsTests : BunitContext
{
    [Fact]
    public void EmptyRegionReceivesEscapedStatusAndCanBeCleared()
    {
        var notice = Render<Notification>(p => p.Add(n => n.Message, null));
        var region = notice.Find("p.feedback[role=status]");
        Assert.Empty(region.TextContent);
        notice.Render(p => p.Add(n => n.Message, "<strong>Copied</strong>"));
        Assert.Equal("<strong>Copied</strong>", region.TextContent);
        Assert.Empty(region.Children);
        notice.Render(p => p.Add(n => n.Message, null));
        Assert.Empty(region.TextContent);
    }

    [Fact]
    public void ErrorStylingDoesNotRequireInterruptingTheAnalyst()
    {
        var notice = Render<Notification>(p => p.Add(n => n.Message, "Unavailable")
            .Add(n => n.Failed, true));
        Assert.Equal("Unavailable", notice.Find(".feedback-error[role=status]").TextContent);
    }

    [Fact]
    public void AlertPreservesItsFieldAssociationAndScope()
    {
        var notice = Render<Notification>(p => p.Add(n => n.Message, "Invalid")
            .Add(n => n.Alert, true).Add(n => n.Id, "field-error").Add(n => n.Class, "workspace-only"));
        Assert.Equal("Invalid", notice.Find("#field-error.workspace-only.feedback[role=alert]").TextContent);
    }

    [Fact]
    public void JsonActionsDescribeBothControlsAndForwardTheSelectedInput()
    {
        ElementReference? file = null;
        var exports = 0;
        var actions = Render<JsonTransferActions>(p => p.Add(a => a.InputId, "site-file")
            .Add(a => a.ImportLabel, "Read sites").Add(a => a.ExportLabel, "Save sites")
            .Add(a => a.DescribedBy, "privacy").Add(a => a.Import, input => file = input)
            .Add(a => a.Export, () => exports++));
        Assert.Equal("Read sites", actions.Find("label[for=site-file]").TextContent.Trim());
        var input = actions.Find("input#site-file[type=file][aria-describedby=privacy]");
        input.Change("sites.json");
        Assert.NotNull(file);
        Assert.NotEmpty(file.Value.Id);
        var button = actions.Find("button[aria-describedby=privacy]");
        Assert.Equal("Save sites", button.TextContent.Trim());
        button.Click();
        Assert.Equal(1, exports);
        actions.Render(p => p.Add(a => a.Disabled, true));
        Assert.True(input.HasAttribute("disabled"));
        Assert.True(button.HasAttribute("disabled"));
    }

    [Theory]
    [InlineData("light", "themeLight")]
    [InlineData("dark", "themeDark")]
    [InlineData("system", "themeSystem")]
    [InlineData("invalid", "themeSystem")]
    public void ReviewUsesTheSameLabelsAsTheThemeSelector(string value, string label)
    {
        Assert.Equal(label, ThemeOption.Resolve(value).Title);
        Assert.Contains(ThemeOption.Resolve(value), ThemeOption.All);
    }
}
