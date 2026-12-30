// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using System.IO.Compression;
using System.Security.Cryptography;
using System.Text.Json.Nodes;

namespace SOCStash.Package.Tests;

public sealed class FirefoxPackageTests : IDisposable
{
    private readonly DirectoryInfo root = Directory.CreateTempSubdirectory();

    [Theory]
    [InlineData(false, "socstash-dev", "SOCStash Development")]
    [InlineData(true, "socstash", "__MSG_extensionName__")]
    public void ExtractsTheExactPackageWithoutChangingThePublishedManifest(bool production, string id, string name)
    {
        var published = CreatePublish();
        var original = File.ReadAllText(Path.Join(published, "manifest.json"));
        var output = Path.Join(root.FullName, "output");
        var zip = FirefoxPackage.Create(published, output, production);

        Assert.Equal($"{id}-0.1.0.zip", Path.GetFileName(zip));
        Assert.Equal(original, File.ReadAllText(Path.Join(published, "manifest.json")));
        var hash = Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(zip)));
        Assert.Equal($"{hash}  {Path.GetFileName(zip)}\n", File.ReadAllText(zip + ".sha256"));

        var staging = Path.Join(output, "staging");
        var manifest = JsonNode.Parse(File.ReadAllText(Path.Join(staging, "manifest.json")))!;
        var gecko = manifest["browser_specific_settings"]!["gecko"]!;
        Assert.Equal(name, manifest["name"]!.GetValue<string>());
        Assert.Equal($"{id}@ciolv", gecko["id"]!.GetValue<string>());
        Assert.Equal(production, gecko.AsObject().ContainsKey("update_url"));
        using var archive = ZipFile.OpenRead(zip);
        Assert.Equal(Directory.GetFiles(staging, "*", SearchOption.AllDirectories).Length, archive.Entries.Count);
        foreach (var entry in archive.Entries)
        {
            using var stream = entry.Open();
            var staged = File.ReadAllBytes(Path.Join(staging, entry.FullName));
            Assert.Equal(SHA256.HashData(staged), SHA256.HashData(stream));
            Assert.False(Path.GetExtension(entry.FullName) is ".br" or ".gz");
        }
    }

    [Fact]
    public void StableBytesIgnoreTimestampsAndGeneratedStagingLeftovers()
    {
        var published = CreatePublish();
        var output = Path.Join(root.FullName, "output");
        var first = File.ReadAllBytes(FirefoxPackage.Create(published, output, false));
        Write(output, "source/staging/README.md", "reviewer");
        var stale = Path.Join(output, "staging", "obsolete.js");
        File.WriteAllText(stale, "obsolete");
        File.SetLastWriteTimeUtc(Path.Join(published, "popup.html"), DateTime.UnixEpoch);
        var second = File.ReadAllBytes(FirefoxPackage.Create(published, output, false));
        Assert.Equal(first, second);
        Assert.False(File.Exists(stale));
        Assert.Equal("reviewer", File.ReadAllText(Path.Join(output, "source/staging/README.md")));
    }

    [Theory]
    [InlineData("manifest.json")]
    [InlineData("statistics-v1.schema.json")]
    [InlineData("js/activation/background.js")]
    [InlineData("_framework/SOCStash.Browser.Firefox.test.wasm")]
    public void RejectsIncompletePublish(string path)
    {
        var published = CreatePublish();
        File.Delete(Path.Join(published, path));
        Assert.Throws<InvalidDataException>(() =>
            FirefoxPackage.Create(published, Path.Join(root.FullName, "out"), false));
    }

    [Theory]
    [InlineData("credentials.pem")]
    [InlineData("js/trace.zip")]
    [InlineData(".playwright/profile.json")]
    public void RejectsUnexpectedFiles(string file)
    {
        var published = CreatePublish();
        Write(published, file, "unrelated");
        Assert.Throws<InvalidDataException>(() =>
            FirefoxPackage.Create(published, Path.Join(root.FullName, "out"), false));
    }

    [Theory]
    [InlineData("popup.html", "missing.html")]
    [InlineData("icons/socstash.svg", "icons/missing.svg")]
    [InlineData("\"0.1.0\"", "12")]
    public void RejectsInvalidManifestInputs(string original, string replacement)
    {
        var published = CreatePublish();
        var path = Path.Join(published, "manifest.json");
        var text = File.ReadAllText(path);
        File.WriteAllText(path, text.Replace(original, replacement, StringComparison.Ordinal));
        Assert.Throws<InvalidDataException>(() =>
            FirefoxPackage.Create(published, Path.Join(root.FullName, "out"), false));
    }

    [Fact]
    public void OnlyCopiesCleanInputs()
    {
        var source = root.CreateSubdirectory("src").FullName;
        Write(source, "wwwroot/js/stale.js", "stale");
        Write(source, "obj/test.dll", "stale");
        Write(source, "wwwroot/index.html", "kept");
        var output = Path.Join(root.FullName, "out");
        SourceTree.Copy(source, output);
        Assert.Equal(Path.Join(output, "wwwroot", "index.html"),
            Assert.Single(Directory.GetFiles(output, "*", SearchOption.AllDirectories)));
    }

    [Fact]
    public void RefusesSymbolicLinks()
    {
        if (OperatingSystem.IsWindows())
        {
            // Creating links can require administrator privileges on Windows.
            return;
        }
        var published = CreatePublish();
        File.CreateSymbolicLink(Path.Join(published, "css/link.css"), Path.Join(published, "popup.html"));
        Assert.Throws<InvalidDataException>(() =>
            FirefoxPackage.Create(published, Path.Join(root.FullName, "out"), false));
    }

    private string CreatePublish()
    {
        var published = root.CreateSubdirectory("wwwroot").FullName;
        Write(published, "manifest.json", """
            {
              "manifest_version": 3,
              "version": "0.1.0",
              "name": "__MSG_extensionName__",
              "default_locale": "en",
              "icons": { "16": "icons/socstash.svg" },
              "action": { "default_popup": "popup.html", "default_icon": "icons/socstash.svg" },
              "sidebar_action": { "default_panel": "index.html", "default_icon": "icons/socstash.svg" },
              "background": { "page": "activation-background.html" },
              "browser_specific_settings": {
                "gecko": {
                  "id": "socstash@ciolv",
                  "update_url": "https://example.org/updates.json",
                  "data_collection_permissions": { "required": ["none"] }
                }
              }
            }
            """);
        foreach (string file in FirefoxPackage.RequiredFiles)
        {
            Write(published, file, "test");
        }
        Write(published, "_framework/SOCStash.Browser.Firefox.test.wasm", "test");
        Write(published, "popup.html.gz", "unused");
        Write(published, "index.html.br", "unused");
        return published;
    }

    private static void Write(string root, string path, string value)
    {
        var full = Path.Join(root, path);
        Directory.CreateDirectory(Path.GetDirectoryName(full)!);
        File.WriteAllText(full, value);
    }

    public void Dispose() => root.Delete(true);
}
