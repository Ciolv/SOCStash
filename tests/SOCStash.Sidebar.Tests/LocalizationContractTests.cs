// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using System.Reflection;
using System.Text.Json;
using System.Text.RegularExpressions;
using SOCStash.Browser.Firefox;
using SOCStash.Browser.Firefox.Pages;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Browser.Firefox.Templates;

namespace SOCStash.Sidebar.Tests;

public sealed partial class LocalizationContractTests
{
    private static string SourceRoot
    {
        get
        {
            for (var dir = new DirectoryInfo(AppContext.BaseDirectory); dir is not null; dir = dir.Parent)
                if (File.Exists(Path.Join(dir.FullName, "SOCStash.slnx"))) return Path.Join(dir.FullName, "src");
            throw new DirectoryNotFoundException("Run the contract tests in the SOCStash checkout.");
        }
    }

    private static readonly string[] Projects = ["SOCStash.Browser.Common", "SOCStash.Browser.Firefox"];
    private static string Assets => Path.Join(SourceRoot, "SOCStash.Browser.Firefox", "wwwroot");
    private static Dictionary<string, string> ReadCatalog(string directory)
    {
        using var document = JsonDocument.Parse(File.ReadAllText(Path.Join(directory, "messages.json")));
        return document.RootElement.EnumerateObject().ToDictionary(p => p.Name,
            p => p.Value.GetProperty("message").GetString()!, StringComparer.Ordinal);
    }

    private static Dictionary<string, string> English => ReadCatalog(Path.Join(Assets, "_locales", "en"));

    [Fact]
    public void ManifestAndTranslationsMatchEnglish()
    {
        var baseline = English;
        var manifest = File.ReadAllText(Path.Join(Assets, "manifest.json"));
        using var parsed = JsonDocument.Parse(manifest);
        Assert.Equal("en", parsed.RootElement.GetProperty("default_locale").GetString());
        foreach (Match token in ManifestKey().Matches(manifest)) Assert.Contains(token.Groups[1].Value, baseline);
        foreach (var directory in Directory.EnumerateDirectories(Path.Join(Assets, "_locales")))
        {
            var messages = ReadCatalog(directory);
            Assert.Equal(baseline.Keys.Order(StringComparer.Ordinal), messages.Keys.Order(StringComparer.Ordinal));
            foreach (var (key, message) in messages)
            {
                Assert.False(string.IsNullOrWhiteSpace(message), $"{directory}: empty {key}");
                Assert.True(SameArguments(baseline[key], message), $"{directory}: changed placeholders in {key}");
            }
        }
    }

    [Theory]
    [InlineData("From {0} to {1}", "{1} von {0}", true)]
    [InlineData("From {0} to {1}", "From {0}", false)]
    [InlineData("Save $1", "Save $2", false)]
    [InlineData("Save $1", "Save {0}", false)]
    public void PlaceholderChecksAllowReordering(string original, string translation, bool valid) =>
        Assert.Equal(valid, SameArguments(original, translation));

    private static bool SameArguments(string original, string translation) =>
        Tokens(original).SequenceEqual(Tokens(translation));

    private static IEnumerable<string> Tokens(string message) =>
        Placeholder().Matches(message).Select(m => m.Value).Order(StringComparer.Ordinal);

    // Check each consumer of shared controls independently. A key loaded in a
    // sibling panel does not make it available in the invoking panel.
    [Theory]
    [InlineData(typeof(Home), "TextKeys", "Home ToastStack SiteImportReview ImportReview")]
    [InlineData(typeof(ResumeSettings), "TextKeys", "ResumeSettings")]
    [InlineData(typeof(StashPanel), "TextKeys", "StashPanel CaptureDashboard GroupSettings StatisticsTransfer " +
        "GroupImportReview StatisticsReview ImportReview NotebookPanel EvidenceChoices EvidenceList EvidenceDialog " +
        "FieldDetails FieldSummary")]
    [InlineData(typeof(PreferenceTransfer), "Keys", "PreferenceTransfer GroupImportReview SiteImportReview " +
        "TemplateImportReview StatisticsReview ImportReview")]
    [InlineData(typeof(WorkflowPanel), "Keys", "WorkflowPanel BookmarkPanel OutcomePanel TemplateChoices " +
        "TemplateImportReview TemplateLibrary ImportReview")]
    [InlineData(typeof(TemplatePanel), "TextKeys", "TemplatePanel TemplateChoices TemplateImportReview " +
        "TemplateLibrary ImportReview")]
    public void PanelsLoadTheirMessageKeys(Type owner, string field, string components)
    {
        var list = owner.GetField(field, BindingFlags.Static | BindingFlags.NonPublic);
        var loaded = Assert.IsType<string[]>(list?.GetValue(null));
        var catalog = English;
        foreach (var key in loaded) Assert.True(catalog.ContainsKey(key), $"{owner.Name} loads unknown key {key}");
        var files = Projects
            .Select(project => Path.Join(SourceRoot, project))
            .SelectMany(directory => Directory.EnumerateFiles(directory, "*", SearchOption.AllDirectories))
            .Where(file => Path.GetExtension(file) is ".razor" or ".cs")
            .Where(file => !file.Split(Path.DirectorySeparatorChar).Any(part => part is "bin" or "obj"))
            .ToLookup(file => Path.GetFileName(file).Split('.')[0], StringComparer.Ordinal);
        foreach (var component in components.Split(' '))
        {
            Assert.NotEmpty(files[component]);
            foreach (var file in files[component])
            {
                foreach (Match match in KeyRead().Matches(File.ReadAllText(file)))
                {
                    var key = match.Groups[1].Value;
                    // Query imports never render the OutcomeTemplate arm of the shared review.
                    if (owner == typeof(TemplatePanel) && component == "TemplateImportReview" && key == "outcomeGlobal")
                        continue;
                    Assert.True(loaded.Contains(key), $"{owner.Name} must load {key} for {Path.GetFileName(file)}");
                }
            }
        }
    }

    [GeneratedRegex(@"__MSG_(\w+)__")]
    private static partial Regex ManifestKey();

    [GeneratedRegex(@"(?<!\{)\{\d+\}|\$\d+")]
    private static partial Regex Placeholder();

    [GeneratedRegex("""\b(?:(?:Label|L|F|T|Format)\(|Labels\[)\s*"(\w+)"\s*(?=[,)\]])""")]
    private static partial Regex KeyRead();
}
