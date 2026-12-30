// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Architecture.Tests;

public class RazorControlTests
{
    [Theory]
    [InlineData("<button @onclick=\"() => Save()\"><Icon Name=\"save\" /></button>", "accessible name")]
    [InlineData("<button aria-label=\"\"><Icon Name=\"trash\" /></button>", "accessible name")]
    [InlineData("<input id=\"entry\" placeholder=\"@Hint\" />", "label")]
    [InlineData("<textarea></textarea>", "label")]
    [InlineData("<select><option>@Value</option></select>", "label")]
    [InlineData("<div class=\"@Extra toast-stack\"></div>", "ToastStack")]
    [InlineData("<section class=\"action-menu @Mode\"></section>", "ActionMenu")]
    [InlineData("<div popover=\"auto\"></div>", "ActionMenu")]
    [InlineData("<div class='field-summary'></div>", "FieldSummary")]
    [InlineData("<div class='delete-actions'></div>", "DeleteActions")]
    [InlineData("<div class='evidence-options'></div>", "EvidenceChoices")]
    [InlineData("<dialog class='confirmation-dialog'></dialog>", "ConfirmationDialog")]
    [InlineData("<label><input /></label>", "label")]
    [InlineData("<dialog aria-label=\"@Title\"></dialog>", "ConfirmationDialog")]
    [InlineData("<ConfirmationDialog LabelledBy=\"title\"><button>@Delete</button></ConfirmationDialog>", "dismiss")]
    [InlineData("<ConfirmationDialog><DeleteActions /></ConfirmationDialog>", "LabelledBy")]
    [InlineData("<ConfirmationDialog LabelledBy='id'><DeleteActions /></ConfirmationDialog>", "dismiss")]
    [InlineData("<i style='display:none'></i>", "stylesheet")]
    [InlineData("<svg><path /></svg>", "Icon")]
    [InlineData("<button>Delete</button>", "Localize")]
    [InlineData("<button aria-label=\"Delete\"></button>", "Localize")]
    [InlineData("<p>@Name has been saved</p>", "Localize")]
    [InlineData("<style>p { color: red }</style>", "stylesheet")]
    [InlineData("<button @onclick=\"() => Save()\" style=\"@Color\">@Save</button>", "stylesheet")]
    public void ReportsLocationOfViolation(string markup, string reason)
    {
        var findings = RazorControls.Check("Demo.razor", "@* Ignore <dialog> *@\n" + markup);
        Assert.Contains(findings, message => message.StartsWith("Demo.razor:2:", StringComparison.Ordinal)
            && message.Contains(reason, StringComparison.Ordinal));
    }

    [Fact]
    public void AcceptsLocalizedMarkupAndIgnoresCommentsAndCode()
    {
        const string example = """
            @* <svg></svg> *@
            <ConfirmationDialog LabelledBy="id">
                <h2 id="id">@Title</h2>
                <label for="key">@Label("key")</label><input id="key" />
                <label>@Value<textarea></textarea></label>
                <button type="button" data-dismiss autofocus @onclick="Close" aria-label="@Cancel">
                    <Icon Name="x" />
                </button>
            </ConfirmationDialog>
            @code { const string Text = "<dialog>"; }
            """;
        Assert.Empty(RazorControls.Check("Demo.razor", example));
    }

    [Fact]
    public void BrowserComponentsFollowSharedControlContracts()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory != null && !File.Exists(Path.Join(directory.FullName, "SOCStash.slnx")))
            directory = directory.Parent;
        Assert.NotNull(directory);
        var root = Path.Join(directory.FullName, "src");
        var files = Directory.EnumerateDirectories(root, "SOCStash.Browser.*")
            .SelectMany(folder => Directory.EnumerateFiles(folder, "*.razor", SearchOption.AllDirectories))
            .Select(file => Path.GetRelativePath(root, file).Replace('\\', '/'))
            .Where(file => !file.Split('/').Any(part => part is "bin" or "obj"))
            .Order(StringComparer.Ordinal).ToArray();
        foreach (var required in RazorControls.RequiredFiles) Assert.Contains(required, files);
        Assert.Contains("SOCStash.Browser.Firefox/Stashes/StashPanel.razor", files);
        var errors = files.SelectMany(file => RazorControls.Check(file, File.ReadAllText(Path.Join(root, file))))
            .ToArray();
        Assert.True(errors.Length == 0, string.Join(Environment.NewLine, errors));
    }
}
