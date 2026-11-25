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


    public static IEnumerable<string> Find(string root, IReadOnlyList<string> extensions)
    {
        foreach (var path in EnumerateFiles(root))
            if (extensions.Any(extension => path.EndsWith(extension, StringComparison.OrdinalIgnoreCase)))
                yield return path;
    }

    private static IEnumerable<string> EnumerateFiles(string root) =>
        File.Exists(root) ? [root] : EnumerateSkippingLicenseDirectory(root);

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

    /// <returns><see langword="null"/> on success, otherwise a user-facing error message.</returns>
    string? AnnotateDirectory(string path, string licenseIdentifier, string copyrightHolder, int year);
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

    public string? AnnotateDirectory(string path, string licenseIdentifier, string copyrightHolder, int year) =>
        Run(
            [.. BaseArguments(licenseIdentifier, copyrightHolder, year), "--recursive", "--fallback-dot-license", path],
            $"Could not add license information to the files in '{path}'. Check that the folder is writable, then try again.");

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
        var succeeded = true;

        foreach (var category in LicenseCatalog.Categories)
            if (!AnnotateCategory(category, options, year))
                succeeded = false;

        foreach (var directoryName in LicenseCatalog.ConfigurationDirectories)
            if (!AnnotateConfigurationDirectory(directoryName, options, year))
                succeeded = false;

        return succeeded;
    }

    private bool AnnotateCategory(LicenseCategory category, ToolOptions options, int year)
    {
        if (category.Extensions.Count == 0)
            return true;

        try
        {
            var succeeded = true;
            foreach (var file in FileFinder.Find(options.TargetPath, category.Extensions))
                if (!TryAnnotateFile(file, category.LicenseIdentifier, options, year))
                    succeeded = false;

            return succeeded;
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            errorOutput.WriteLine(
                $"Could not read '{options.TargetPath}' while looking for {category.Description} files. Check that the path exists and that you are allowed to read it.");
            return false;
        }
    }

    private bool AnnotateConfigurationDirectory(string directoryName, ToolOptions options, int year)
    {
        var directory = Path.Combine(options.TargetPath, directoryName);
        if (!Directory.Exists(directory))
            return true;

        var error = writer.AnnotateDirectory(directory, LicenseCatalog.ConfigurationLicense, options.CopyrightHolder, year);
        if (error is null)
            return true;

        errorOutput.WriteLine(error);
        return false;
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

