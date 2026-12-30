// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

#:property PublishAot=false
#:package Markdig@1.8.0
#:package Tomlyn@2.11.6

using System.Diagnostics;
using System.Text.RegularExpressions;
using Markdig;
using Markdig.Extensions.AutoIdentifiers;
using Markdig.Renderers.Html;
using Markdig.Syntax;
using Markdig.Syntax.Inlines;
using Tomlyn;
using Tomlyn.Model;

if (args is ["--self-test"]) return Examples.Check();
if (args.Length != 0 || !File.Exists("SOCStash.slnx"))
{
    Console.Error.WriteLine("Run dotnet run --file scripts/CheckDocumentation.cs from the repository root.");
    return 2;
}

var list = new ProcessStartInfo("git", "ls-files -z --cached --others --exclude-standard");
list.RedirectStandardOutput = true;
using var git = Process.Start(list)!;
var paths = git.StandardOutput.ReadToEnd().Split('\0', StringSplitOptions.RemoveEmptyEntries);
git.WaitForExit();
if (git.ExitCode != 0) return git.ExitCode;

var repository = new Documentation(paths.Where(File.Exists), File.ReadAllText);
var errors = repository.Check();
foreach (var error in errors) Console.Error.WriteLine(error);
if (errors.Count != 0) return 1;

Console.WriteLine($"Checked {repository.Pages} Markdown documents and {repository.Images} screenshots.");
var command = OperatingSystem.IsWindows()
    ? new ProcessStartInfo("cmd.exe", "/d /c openspec validate --all --strict")
    : new ProcessStartInfo("openspec", "validate --all --strict");
try
{
    using var validation = Process.Start(command)!;
    validation.WaitForExit();
    return validation.ExitCode;
}
catch (System.ComponentModel.Win32Exception error)
{
    Console.Error.WriteLine($"Install the OpenSpec CLI and check PATH. {error.Message}");
    return 2;
}

internal static class Examples
{
    internal static int Check()
    {
        Dictionary<string, string> files = new()
        {
            ["README.md"] = """
                # First Heading
                [local](#first-heading) [remote](https://example.org)
                [outside](docs/outside.md)
                [live][target] ![view](docs/images/ui/demo.png)
                [absent](missing.md) [wrong](#lost) ![image](docs/absent.png)
                CAP-01 WF-02 STAT-06 CAP-99
                ```
                [sample](ignored.md) CAP-98
                ```

                [target]: docs/reference/requirements.md#cap-01-capture
                """,
            ["docs/index.md"] = """
                [Reference][guide] [repository](../README.md)
                ![image [alt](alt.md)](image.md) [directory](reference/)
                `[example](example.md)`

                [guide]: reference/code-map.md
                [unused]: unused.md
                """,
            ["docs/reference/requirements.md"] = """
                # Requirements
                ## Definitions
                ### CAP-01: Capture
                ### WF-02: Analysis templates
                ### STAT-06: Transfer statistics
                ### WF-02: Duplicate
                [Home](../index.md)
                """,
            ["docs/reference/code-map.md"] = """
                ## STAT-99: Outside the catalogue
                `App.cs` and `Removed.cs`
                [Requirements](requirements.md#cap-01-capture)
                """,
            ["docs/reference/a.md"] = "[B](b.md)",
            ["docs/reference/b.md"] = "[A](a.md)",
            ["docs/image.md"] = "",
            ["docs/alt.md"] = "",
            ["docs/example.md"] = "",
            ["docs/unused.md"] = "",
            ["docs/outside.md"] = "",
            ["src/App.cs"] = "",
            ["docs/images/ui/demo.png"] = "",
            ["REUSE.toml"] = """
                [[annotations]]
                path = "docs/images/*/*.png"
                SPDX-FileCopyrightText = "2026 Example"
                SPDX-License-Identifier = "CC-BY-SA-4.0"
                """,
            ["LICENSES/CC-BY-SA-4.0.txt"] = "",
            ["docs/unlicensed.png"] = ""
        };
        var errors = new Documentation(files.Keys, key => files[key]).Check();
        string[] failures = [
            "missing.md", "#lost", "absent.png", "CAP-99", "Removed.cs", "unlicensed.png",
            "unknown requirement STAT-99", "duplicate requirement WF-02",
            "docs/reference/a.md:1: unreachable", "docs/reference/b.md:1: unreachable",
            "docs/image.md:1: unreachable", "docs/alt.md:1: unreachable", "docs/example.md:1: unreachable",
            "docs/unused.md:1: unreachable", "docs/outside.md:1: unreachable"
        ];
        files.Remove("docs/reference/requirements.md");
        var missing = new Documentation(files.Keys, key => files[key]).Check();
        if (errors.Count == failures.Length && failures.All(expected => errors.Any(e => e.Contains(expected)))
            && missing.Contains("docs/reference/requirements.md:1: missing requirements catalogue"))
        {
            Console.WriteLine("Documentation examples passed.");
            return 0;
        }
        foreach (var error in errors) Console.Error.WriteLine(error);
        foreach (var error in missing) Console.Error.WriteLine(error);
        return 1;
    }
}

internal sealed class Documentation
{
    private static readonly MarkdownPipeline Pipeline = new MarkdownPipelineBuilder()
        .UsePipeTables().UseAutoIdentifiers(AutoIdentifierOptions.GitHub).Build();
    private static readonly Regex Requirement = new(@"\b[A-Z]{2,}-\d{2,}\b(?!…n)");
    private static readonly Regex FileName = new(@"^[\w./-]+\.(?:cs|csproj|ts|razor|js|css|json|md)$");
    private readonly HashSet<string> _files;
    private readonly Dictionary<string, MarkdownDocument> _pages;
    private readonly Dictionary<string, HashSet<string>> _navigation;
    private readonly Func<string, string> _read;
    private readonly HashSet<string> _errors = [];
    private readonly HashSet<string> _requirements = [];

    public int Pages => _pages.Count;
    public int Images { get; private set; }

    internal Documentation(IEnumerable<string> paths, Func<string, string> read)
    {
        _read = read;
        _files = paths.ToHashSet(StringComparer.Ordinal);
        _pages = _files.Where(IsLive).ToDictionary(path => path, Parse);
        _navigation = _pages.Keys.Where(path => path.StartsWith("docs/", StringComparison.Ordinal))
            .ToDictionary(path => path, _ => new HashSet<string>());
    }

    private MarkdownDocument Parse(string path) => Markdown.Parse(_read(path), Pipeline);

    private static bool IsLive(string path) => path.EndsWith(".md", StringComparison.Ordinal) &&
        (!path.Contains('/') || path.StartsWith("docs/", StringComparison.Ordinal) ||
        path.StartsWith("adr/", StringComparison.Ordinal) ||
        path.StartsWith("openspec/specs/", StringComparison.Ordinal));

    internal HashSet<string> Check()
    {
        const string catalogue = "docs/reference/requirements.md";
        if (!_pages.TryGetValue(catalogue, out var definitions))
            return [$"{catalogue}:1: missing requirements catalogue"];

        foreach (var heading in definitions.Descendants<HeadingBlock>())
        {
            var text = heading.Inline?.FirstChild?.ToString() ?? "";
            var match = Requirement.Match(text);
            if (match.Success && match.Index == 0 && !_requirements.Add(match.Value))
                _errors.Add($"{catalogue}:{heading.Line + 1}: duplicate requirement {match.Value}");
        }

        foreach (var (path, page) in _pages)
        {
            foreach (var link in page.Descendants<LinkInline>())
                CheckLink(path, link.Line, link.Url, navigation: IsNavigation(link));
            foreach (var definition in page.Descendants<LinkReferenceDefinition>())
                CheckLink(path, definition.Line, definition.Url, navigation: false);
            foreach (var text in page.Descendants<LiteralInline>())
                CheckIdentifiers(path, text.Line, text.Content.ToString());
            foreach (var code in page.Descendants<CodeInline>())
            {
                CheckIdentifiers(path, code.Line, code.Content);
                if (path == "docs/reference/code-map.md") CheckSource(path, code);
            }
        }
        CheckNavigation();
        CheckScreenshots();
        return _errors;
    }

    private static bool IsNavigation(LinkInline link)
    {
        for (Inline? node = link; node != null; node = node.Parent)
            if (node is LinkInline { IsImage: true }) return false;
        return true;
    }

    private void CheckNavigation()
    {
        const string index = "docs/index.md";
        if (!_navigation.ContainsKey(index))
        {
            _errors.Add($"{index}:1: missing documentation index");
            return;
        }

        HashSet<string> reached = [index];
        Queue<string> pending = new();
        pending.Enqueue(index);
        while (pending.TryDequeue(out var page))
        {
            foreach (var target in _navigation[page])
                if (reached.Add(target)) pending.Enqueue(target);
        }

        foreach (var page in _navigation.Keys.Except(reached).Order(StringComparer.Ordinal))
            _errors.Add($"{page}:1: unreachable from {index}. Add a link from a reachable documentation page.");
    }

    private void CheckIdentifiers(string path, int line, string text)
    {
        foreach (Match id in Requirement.Matches(text))
            if (!_requirements.Contains(id.Value))
                _errors.Add($"{path}:{line + 1}: unknown requirement {id.Value}");
    }

    private void CheckSource(string path, CodeInline code)
    {
        var file = code.Content;
        if (!FileName.IsMatch(file) || file == "scripts/activation/validate-allowlist.js") return;
        if (!_files.Any(candidate =>
            (candidate.StartsWith("src/", StringComparison.Ordinal) ||
             candidate.StartsWith("tests/", StringComparison.Ordinal)) &&
            (candidate == file || candidate.EndsWith("/" + file, StringComparison.Ordinal))))
            _errors.Add($"{path}:{code.Line + 1}: no source or test matches {file}");
    }

    private void CheckLink(string page, int line, string? url, bool navigation)
    {
        if (url is null || url.StartsWith("//", StringComparison.Ordinal) ||
            Regex.IsMatch(url, @"^[A-Za-z][\w+.-]*:")) return;
        var parts = url.Split('#', 2);
        var name = Uri.UnescapeDataString(parts[0].Split('?')[0]);
        var destination = name == "" ? page : name.StartsWith('/') ? name[1..] : Path.Combine(
            Path.GetDirectoryName(page) ?? "", name);
        var path = Path.GetRelativePath(".", destination).Replace('\\', '/').TrimEnd('/');
        var location = $"{page}:{line + 1}: {url}";
        if (!_files.Contains(path))
        {
            if (path != "." && !_files.Any(file => file.StartsWith(path + "/", StringComparison.Ordinal)))
                _errors.Add($"{location} has no repository target");
            return;
        }
        if (navigation && _navigation.TryGetValue(page, out var links) && _navigation.ContainsKey(path))
            links.Add(path);
        if (parts.Length < 2 || parts[1] == "" || !path.EndsWith(".md", StringComparison.Ordinal)) return;
        var anchor = Uri.UnescapeDataString(parts[1]);
        var document = _pages.TryGetValue(path, out var parsed) ? parsed : Parse(path);
        if (!document.Descendants<HeadingBlock>().Any(heading => heading.GetAttributes().Id == anchor))
            _errors.Add($"{location} has no matching heading");
    }

    private void CheckScreenshots()
    {
        var reuse = TomlSerializer.Deserialize<TomlTable>(_read("REUSE.toml"))!;
        var covered = reuse.TryGetValue("annotations", out var value) && value is TomlTableArray rules &&
            rules.Any(IsScreenshotRule);
        foreach (var image in _files.Where(f => f.StartsWith("docs/", StringComparison.Ordinal) &&
            f.EndsWith(".png", StringComparison.OrdinalIgnoreCase)))
        {
            Images++;
            if (!covered || !Regex.IsMatch(image, @"^docs/images/[^/]+/[^/]+\.png$") ||
                !_files.Contains("LICENSES/CC-BY-SA-4.0.txt"))
                _errors.Add($"{image}: missing documentation screenshot licence coverage");
        }
    }

    private static bool IsScreenshotRule(TomlTable rule) =>
        rule.TryGetValue("path", out var path) && path is "docs/images/*/*.png" &&
        rule.TryGetValue("SPDX-FileCopyrightText", out var author) && author is string { Length: > 0 } &&
        rule.TryGetValue("SPDX-License-Identifier", out var id) && id is "CC-BY-SA-4.0";
}
