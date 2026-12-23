// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using System.Reflection;

namespace SOCStash.Architecture.Tests;

/// <summary>Catch new host dependencies even when ArchUnitNET has not loaded the referenced assembly.</summary>
public class AssemblyReferenceTests
{
    [Theory]
    [InlineData("SOCStash.Core")]
    [InlineData("SOCStash.Browser.Common")]
    public void SharedAssembliesCannotReferenceBrowserHosts(string assemblyName)
    {
        var references = Assembly.Load(assemblyName).GetReferencedAssemblies();
        Assert.DoesNotContain(references, reference =>
            reference.Name!.StartsWith("SOCStash.", StringComparison.Ordinal) && reference.Name != "SOCStash.Core");
    }

    [Fact]
    public void CoreCannotReferencePresentationFrameworks()
    {
        var references = Assembly.Load("SOCStash.Core").GetReferencedAssemblies();
        Assert.DoesNotContain(references, reference =>
            reference.Name!.StartsWith("Microsoft.AspNetCore.", StringComparison.Ordinal));
    }

    [Theory]
    [InlineData("SOCStash.Core")]
    [InlineData("SOCStash.Browser.Common")]
    public void SharedAssembliesCannotReferenceJavaScriptInterop(string assemblyName)
    {
        var references = Assembly.Load(assemblyName).GetReferencedAssemblies();
        Assert.DoesNotContain(references, reference =>
            reference.Name!.StartsWith("Microsoft.JSInterop", StringComparison.Ordinal) ||
            reference.Name == "System.Runtime.InteropServices.JavaScript");
    }
}
