// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using System.ComponentModel;
using System.Diagnostics;
using System.Globalization;

namespace ReuseHeaders;

internal static class Program
{
    private const int Success = 0;
    private const int Failure = 1;

    private static int Main(string[] args)
    {
        if (!CommandLine.TryParse(args, out var options, out var error))
        {
            Console.Error.WriteLine(error);
            Console.Error.WriteLine();
            Console.Error.WriteLine(CommandLine.Usage);
            return Failure;
        }

        try
        {
            var annotator = new Annotator(new ReuseAnnotationWriter(), Console.Error);
            return annotator.Run(options, DateTime.Now.Year) ? Success : Failure;
        }
        catch (Exception)
        {
            Console.Error.WriteLine("Something went wrong while adding license information. Some files may already have been updated; check them and try again.");
            return Failure;
        }
    }
}

public sealed record ToolOptions(string CopyrightHolder, string TargetPath);

public static class CommandLine
{
    public const string Usage =
        """
        Usage: reuse-headers <copyright-holder> [path]

          copyright-holder  Name for the copyright notice, for example "Jane Doe".
          path              File or folder to annotate. Defaults to the current folder.
        """;

    public static bool TryParse(IReadOnlyList<string> args, out ToolOptions options, out string error)
    {
        options = default!;
        error = string.Empty;

        if (args.Count == 0 || string.IsNullOrWhiteSpace(args[0]))
        {
            error = "A copyright holder is required, for example \"Jane Doe\".";
            return false;
        }

        if (args.Count > 2)
        {
            error = "Too many arguments were given. Put quotes around the copyright holder if it contains spaces.";
            return false;
        }

        var targetPath = args.Count == 2 && !string.IsNullOrWhiteSpace(args[1])
            ? args[1]
            : Directory.GetCurrentDirectory();

        options = new ToolOptions(args[0].Trim(), targetPath);
        return true;
    }
}

public sealed record LicenseCategory(string Description, string LicenseIdentifier, IReadOnlyList<string> Extensions);

public static class LicenseCatalog
{
    public const string ConfigurationLicense = "CC0-1.0";

    public static IReadOnlyList<LicenseCategory> Categories { get; } =
    [
        new("documentation", "CC-BY-SA-4.0",
        [
            ".md", ".markdown", ".txt", ".rst", ".adoc", ".asciidoc", ".tex", ".html", ".htm", ".xhtml",
            ".pdf", ".doc", ".docx", ".odt", ".rtf", ".textile", ".pod", ".info", ".man",
            ".1", ".2", ".3", ".4", ".5", ".6", ".7", ".8", ".9",
        ]),
        new("configuration", ConfigurationLicense,
        [
            ".yaml", ".yml", ".toml", ".json", ".tf", ".tfvars", ".hcl", ".plist", ".xml",
            ".gitignore", ".gitattributes", ".gitmodules", ".dockerignore", ".editorconfig",
            ".ini", ".cfg", ".conf", ".env", ".properties", ".lock", "dockerfile",
            ".sln", ".csproj", ".fsproj", ".vbproj", ".runsettings", ".nuspec", ".props", ".targets",
            ".slnx", ".name", ".png"
        ]),
        new("code", "EUPL-1.2",
        [
            ".sh", ".bash", ".zsh", ".py", ".rb", ".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx",
            ".java", ".c", ".h", ".cc", ".cpp", ".cxx", ".hpp", ".hh", ".cs", ".go", ".rs", ".php",
            ".swift", ".kt", ".kts", ".scala", ".pl", ".pm", ".lua", ".ps1", ".psm1", ".cshtml",
            ".razor", ".xaml", ".css", ".scss", ".sass", ".vb", ".fs", ".fsx",
        ]),
    ];

    public static IReadOnlyList<string> ConfigurationDirectories { get; } = [".devcontainer", ".github", ".vscode"];

    // Binary containers cannot carry a comment header, so the companion file is forced
    // instead of letting comment-style detection decide.
    private static readonly HashSet<string> BinaryExtensions =
        new(StringComparer.OrdinalIgnoreCase) { ".pdf", ".doc", ".docx", ".odt", ".rtf" };

    public static bool RequiresCompanionLicenseFile(string path) =>
        BinaryExtensions.Contains(Path.GetExtension(path));
}

public static class FileFinder
{
    private const string LicenseDirectory = "LICENSES";

    public static IEnumerable<string> Find(string root)
    {
        var target = Path.GetFullPath(root);
        var isFile = File.Exists(target);
        var directory = isFile ? Path.GetDirectoryName(target)! : target;
        if (IsInLicenseDirectory(directory))
            return [];

        if (HasGitWorkTree(directory))
            return EnumerateGitFiles(directory, isFile ? Path.GetFileName(target) : ".");

        return isFile ? [target] : EnumerateSkippingLicenseDirectory(directory);
    }

    private static bool HasGitWorkTree(string directory)
    {
        // A linked worktree or submodule uses a .git file instead of a directory.
        for (var parent = new DirectoryInfo(directory); parent is not null; parent = parent.Parent)
        {
            var marker = Path.Combine(parent.FullName, ".git");
            if (Directory.Exists(marker) || File.Exists(marker))
                return true;
        }

        return false;
    }

    private static IEnumerable<string> EnumerateGitFiles(string directory, string pathspec)
    {
        var startInfo = new ProcessStartInfo("git")
        {
            WorkingDirectory = directory,
            RedirectStandardOutput = true,
        };
        // Ask Git for tracked files and non-ignored untracked files, scoped to the
        // target. NUL delimiters preserve names containing whitespace or newlines.
        string[] arguments =
            ["--literal-pathspecs", "ls-files", "--cached", "--others", "--exclude-standard", "--deduplicate", "-z", "--", pathspec];
        foreach (var argument in arguments)
            startInfo.ArgumentList.Add(argument);

        using var process = Process.Start(startInfo) ?? throw new IOException("Could not start Git.");
        var output = process.StandardOutput.ReadToEnd();
        process.WaitForExit();
        if (process.ExitCode != 0)
            throw new IOException("Git could not list the files to annotate.");

        foreach (var relativePath in output.Split('\0', StringSplitOptions.RemoveEmptyEntries))
        {
            var path = Path.Combine(directory, relativePath);
            if (File.Exists(path) && !IsInLicenseDirectory(Path.GetDirectoryName(path)!))
                yield return path;
        }
    }

    private static bool IsInLicenseDirectory(string directory) =>
        directory.Split(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar)
            .Contains(LicenseDirectory, StringComparer.OrdinalIgnoreCase);

    // Directory.EnumerateFiles cannot prune a subtree, so the walk is manual.
    private static IEnumerable<string> EnumerateSkippingLicenseDirectory(string directory)
    {
        foreach (var file in Directory.EnumerateFiles(directory))
            yield return file;

        foreach (var subdirectory in Directory.EnumerateDirectories(directory))
        {
            if (string.Equals(Path.GetFileName(subdirectory), LicenseDirectory, StringComparison.OrdinalIgnoreCase))
                continue;

            foreach (var file in EnumerateSkippingLicenseDirectory(subdirectory))
                yield return file;
        }
    }
}

public interface IAnnotationWriter
{
    /// <returns><see langword="null"/> on success, otherwise a user-facing error message.</returns>
    string? AnnotateFile(string path, string licenseIdentifier, string copyrightHolder, int year);
}

public sealed class ReuseAnnotationWriter : IAnnotationWriter
{
    private const string Executable = "reuse";
    private const string MissingToolMessage =
        "The REUSE tool is required to add license information but was not found. Install it from https://reuse.software and try again.";

    public string? AnnotateFile(string path, string licenseIdentifier, string copyrightHolder, int year) =>
        Run(
            [.. BaseArguments(licenseIdentifier, copyrightHolder, year), .. CompanionFlag(path), path],
            $"Could not add license information to '{path}'. Check that the file is writable, then try again.");

    private static string[] BaseArguments(string licenseIdentifier, string copyrightHolder, int year) =>
    [
        "annotate",
        "--license", licenseIdentifier,
        "--copyright", copyrightHolder,
        "--year", year.ToString(CultureInfo.InvariantCulture),
        "--skip-existing",
        // Formats without comment syntax get a "<file>.license" companion instead of failing.
        "--fallback-dot-license",
    ];

    private static string[] CompanionFlag(string path) =>
        LicenseCatalog.RequiresCompanionLicenseFile(path) ? ["--force-dot-license"] : [];

    private static string? Run(string[] arguments, string failureMessage)
    {
        var startInfo = new ProcessStartInfo(Executable) { RedirectStandardError = true };
        foreach (var argument in arguments)
            startInfo.ArgumentList.Add(argument);

        try
        {
            using var process = Process.Start(startInfo);
            if (process is null)
                return MissingToolMessage;

            // Drained before waiting so the child never blocks on a full pipe.
            process.StandardError.ReadToEnd();
            process.WaitForExit();
            return process.ExitCode == 0 ? null : failureMessage;
        }
        catch (Exception exception) when (exception is Win32Exception or InvalidOperationException)
        {
            return MissingToolMessage;
        }
    }
}

public sealed class Annotator(IAnnotationWriter writer, TextWriter errorOutput)
{
    public bool Run(ToolOptions options, int year)
    {
        try
        {
            var files = FileFinder.Find(options.TargetPath).ToArray();
            var succeeded = true;
            foreach (var file in files)
            {
                var licenseIdentifier = GetLicenseIdentifier(file, options.TargetPath);
                if (licenseIdentifier is not null && !TryAnnotateFile(file, licenseIdentifier, options, year))
                    succeeded = false;
            }

            return succeeded;
        }
        catch (Win32Exception)
        {
            errorOutput.WriteLine("Git is required to respect ignore rules in a Git worktree. Check that Git is installed and can be started.");
            return false;
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            errorOutput.WriteLine(
                $"Could not list files in '{options.TargetPath}': {exception.Message}");
            return false;
        }
    }

    private static string? GetLicenseIdentifier(string file, string targetPath)
    {
        foreach (var category in LicenseCatalog.Categories)
            if (category.Extensions.Any(extension => file.EndsWith(extension, StringComparison.OrdinalIgnoreCase)))
                return category.LicenseIdentifier;

        var relativePath = Path.GetRelativePath(targetPath, file);
        var separator = relativePath.IndexOf(Path.DirectorySeparatorChar);
        if (separator >= 0 && LicenseCatalog.ConfigurationDirectories.Contains(relativePath[..separator],
                OperatingSystem.IsWindows() ? StringComparer.OrdinalIgnoreCase : StringComparer.Ordinal))
            return LicenseCatalog.ConfigurationLicense;

        return null;
    }

    private bool TryAnnotateFile(string path, string licenseIdentifier, ToolOptions options, int year)
    {
        var error = writer.AnnotateFile(path, licenseIdentifier, options.CopyrightHolder, year);
        if (error is null)
            return true;

        errorOutput.WriteLine(error);
        return false;
    }
}
