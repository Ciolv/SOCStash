// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using System.IO.Compression;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace SOCStash.Package;

internal static partial class FirefoxPackage
{
    internal static readonly string[] RequiredFiles =
    [
        "index.html", "popup.html", "activation-background.html", "_locales/en/messages.json",
        "icons/socstash.svg", "icons/lucide.svg", "css/app.css", "allowlist-v1.schema.json",
        "groups-v1.schema.json", "outcome-templates-v1.schema.json", "preferences-v1.schema.json",
        "query-templates-v1.schema.json", "query-templates-v2.schema.json", "settings-v1.schema.json",
        "statistics-v1.schema.json",
        "js/activation/background.js", "js/activation/popup.js", "js/activation/startup.js",
        "js/activation/validate-allowlist.js", "_framework/dotnet.js", "_framework/blazor.webassembly.js"
    ];

    private static readonly JsonSerializerOptions Indented = new() { WriteIndented = true, NewLine = "\n" };

    internal static string Create(string published, string output, bool production)
    {
        var files = Inventory(new DirectoryInfo(published), published).Order(StringComparer.Ordinal).ToArray();
        Validate(files);
        var manifest = JsonNode.Parse(File.ReadAllText(Path.Join(published, "manifest.json"))) as JsonObject
            ?? throw new InvalidDataException("Expected a manifest object.");
        CheckReferences(manifest, files);
        var version = Configure(manifest, production);
        var prefix = production ? "socstash" : "socstash-dev";
        var filename = $"{prefix}-{version}.zip";
        SourceTree.CheckDirectory(output);
        Directory.CreateDirectory(output);
        var zip = Path.Join(output, filename);
        var staging = Path.Join(output, "staging");
        SourceTree.CheckDirectory(staging);
        if (Directory.Exists(staging))
        {
            Directory.Delete(staging, recursive: true);
        }
        File.Delete(zip);
        File.Delete(zip + ".sha256");
        WriteArchive(published, files, manifest, zip);
        ZipFile.ExtractToDirectory(zip, staging);
        using var stream = File.OpenRead(zip);
        var hash = Convert.ToHexStringLower(SHA256.HashData(stream));
        File.WriteAllText(zip + ".sha256", $"{hash}  {filename}\n");
        return zip;
    }

    private static void CheckReferences(JsonObject manifest, string[] files)
    {
        void Require(string? path)
        {
            if (path is null || !files.Contains(path, StringComparer.Ordinal))
            {
                throw new InvalidDataException($"Missing manifest resource: {path}");
            }
        }

        Require(manifest["action"]?["default_popup"]?.ToString());
        Require(manifest["action"]?["default_icon"]?.ToString());
        Require(manifest["sidebar_action"]?["default_panel"]?.ToString());
        Require(manifest["sidebar_action"]?["default_icon"]?.ToString());
        Require(manifest["background"]?["page"]?.ToString());
        Require($"_locales/{manifest["default_locale"]}/messages.json");
        var icons = manifest["icons"] as JsonObject ?? throw new InvalidDataException("Missing manifest icons.");
        foreach (var icon in icons)
        {
            Require(icon.Value?.ToString());
        }
    }

    private static string Configure(JsonObject manifest, bool production)
    {
        var gecko = manifest["browser_specific_settings"]?["gecko"];
        var version = manifest["version"] as JsonValue;
        if (gecko?["id"]?.ToString() != "socstash@ciolv" || version is null ||
            !version.TryGetValue<string>(out var text) || !ValidVersion().IsMatch(text))
        {
            throw new InvalidDataException("Expected a SOCStash Firefox manifest with a valid numeric version.");
        }
        if (!production)
        {
            manifest["name"] = "SOCStash Development";
            gecko["id"] = "socstash-dev@ciolv";
            gecko.AsObject().Remove("update_url");
        }
        return text;
    }

    [GeneratedRegex(@"\A(?:0|[1-9][0-9]{0,8})(?:\.(?:0|[1-9][0-9]{0,8})){0,3}\z")]
    private static partial Regex ValidVersion();

    private static IEnumerable<string> Inventory(DirectoryInfo directory, string root)
    {
        SourceTree.RejectLink(directory);
        foreach (var item in directory.EnumerateFileSystemInfos())
        {
            SourceTree.RejectLink(item);
            if (item is DirectoryInfo child)
            {
                foreach (var path in Inventory(child, root))
                {
                    yield return path;
                }
            }
            else if (item.Extension is not (".br" or ".gz"))
            {
                yield return Path.GetRelativePath(root, item.FullName).Replace(Path.DirectorySeparatorChar, '/');
            }
        }
    }

    private static void Validate(string[] files)
    {
        var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var path in files)
        {
            if (!AllowedPath().IsMatch(path) || !names.Add(path))
            {
                throw new InvalidDataException($"Unexpected or duplicate Firefox package entry: {path}");
            }
        }
        foreach (var file in RequiredFiles.Prepend("manifest.json"))
        {
            if (!files.Contains(file, StringComparer.Ordinal))
            {
                throw new InvalidDataException($"Missing Firefox package entry: {file}");
            }
        }
        if (!files.Any(path => path.StartsWith("_framework/SOCStash.Browser.Firefox.", StringComparison.Ordinal)
            && path.EndsWith(".wasm", StringComparison.Ordinal)))
        {
            throw new InvalidDataException("Missing Firefox WebAssembly application.");
        }
    }

    [GeneratedRegex(@"\A(?:manifest\.json(?:\.license)?|[\w-]+\.schema\.json(?:\.license)?|" +
        @"index\.html|activation-background\.html|popup\.html|_locales/[\w-]+/messages\.json(?:\.license)?|" +
        @"css/[\w-]+\.css|icons/[\w-]+\.(?:svg|txt)|js/(?:[\w-]+/)*[\w-]+\.js|" +
        @"_framework/[\w.-]+\.(?:wasm|js|js\.map|dat))\z")]
    private static partial Regex AllowedPath();

    private static void WriteArchive(string root, string[] files, JsonNode manifest, string zip)
    {
        using var archive = ZipFile.Open(zip, ZipArchiveMode.Create);
        foreach (var path in files)
        {
            var entry = archive.CreateEntry(path, CompressionLevel.SmallestSize);
            entry.LastWriteTime = new DateTimeOffset(1980, 1, 1, 0, 0, 0, TimeSpan.Zero);
            entry.ExternalAttributes = 0x81A4 << 16; // Regular file, 0644.
            using var destination = entry.Open();
            if (path == "manifest.json")
            {
                JsonSerializer.Serialize(destination, manifest, Indented);
                destination.WriteByte((byte)'\n');
            }
            else
            {
                using var source = File.OpenRead(Path.Join(root, path));
                source.CopyTo(destination);
            }
        }
    }
}
