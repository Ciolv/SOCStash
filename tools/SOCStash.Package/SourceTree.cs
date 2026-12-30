// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Package;

internal static class SourceTree
{
    // Build in a unique directory below the repository to inherit its SDK and MSBuild configuration
    // without reusing incremental outputs, instrumented files or JavaScript left by an earlier build.
    internal static void Copy(string source, string destination)
    {
        CheckDirectory(source);
        Directory.CreateDirectory(destination);
        foreach (var entry in new DirectoryInfo(source).EnumerateFileSystemInfos())
        {
            if (entry is DirectoryInfo && entry.Name is "bin" or "obj" or "node_modules")
            {
                continue;
            }

            RejectLink(entry);
            var target = Path.Join(destination, entry.Name);
            if (entry is DirectoryInfo)
            {
                if (entry.Name != "js" || Path.GetFileName(source) != "wwwroot")
                {
                    Copy(entry.FullName, target);
                }
            }
            else if (entry.Name != "validate-allowlist.js")
            {
                File.Copy(entry.FullName, target);
            }
        }
    }

    internal static void CheckDirectory(string path)
    {
        var directory = new DirectoryInfo(path);
        if (directory.Exists || directory.LinkTarget != null)
        {
            RejectLink(directory);
        }
    }

    internal static void RejectLink(FileSystemInfo entry)
    {
        if ((entry.Attributes & FileAttributes.ReparsePoint) != 0)
        {
            throw new InvalidDataException($"Unexpected link: {entry.FullName}");
        }
    }
}
