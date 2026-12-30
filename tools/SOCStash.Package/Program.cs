// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using System.Diagnostics;
using SOCStash.Package;

if (args is not (["--target", "firefox"] or ["--target", "firefox", "--production"]))
{
    Console.Error.WriteLine("Usage: dotnet run --project tools/SOCStash.Package -- --target firefox [--production]");
    return 2;
}

try
{
    var production = args.Length == 3;
    var output = Path.Combine("artifacts", "packages", "firefox", production ? "production" : "development");
    var workspace = Path.Combine("artifacts", $"package-{Guid.NewGuid():N}");
    SourceTree.CheckDirectory("artifacts");
    Directory.CreateDirectory(workspace);
    try
    {
        const string host = "src/SOCStash.Browser.Firefox";
        SourceTree.Copy("src", Path.Join(workspace, "src"));
        var scripts = Path.Join(workspace, host, "wwwroot", "js");
        if (OperatingSystem.IsWindows())
        {
            Run("cmd.exe", "/d", "/c", "npm.cmd", "run", "build:firefox:scripts", "--", "--outDir", scripts);
        }
        else
        {
            Run("npm", "run", "build:firefox:scripts", "--", "--outDir", scripts);
        }

        var publish = Path.Join(workspace, "publish");
        Run("dotnet", "publish", Path.Join(workspace, host), "-c", "Release", "-o", publish,
            "-p:CompressionEnabled=false", "-p:DebugType=none", "-p:DebugSymbols=false",
            "-p:IncludeSourceRevisionInInformationalVersion=false", "-p:ContinuousIntegrationBuild=true",
            $"-p:PathMap={Path.GetFullPath(workspace)}=/_/");

        SourceTree.CheckDirectory("artifacts/packages");
        SourceTree.CheckDirectory("artifacts/packages/firefox");
        var zip = FirefoxPackage.Create(Path.Join(publish, "wwwroot"), output, production);
        Console.WriteLine($"Unsigned Firefox package: {zip}");
        Console.WriteLine($"Staging: {Path.Join(output, "staging")}");
        Console.WriteLine($"Checksum: {zip}.sha256");
    }
    finally
    {
        Directory.Delete(workspace, recursive: true);
    }
    return 0;
}
catch (Exception error) when (error is IOException or InvalidDataException or UnauthorizedAccessException
    or System.ComponentModel.Win32Exception or System.Text.Json.JsonException)
{
    Console.Error.WriteLine($"Packaging failed: {error.Message}");
    return 1;
}

static void Run(string command, params string[] arguments)
{
    var start = new ProcessStartInfo(command) { UseShellExecute = false };
    foreach (var argument in arguments)
    {
        start.ArgumentList.Add(argument);
    }
    using var process = Process.Start(start) ?? throw new IOException($"Could not start {command}.");
    process.WaitForExit();
    if (process.ExitCode != 0)
    {
        throw new IOException($"{command} failed with exit code {process.ExitCode}.");
    }
}
