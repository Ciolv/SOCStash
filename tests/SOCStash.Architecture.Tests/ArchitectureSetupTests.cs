// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using System.Reflection;
using ArchUnitNET.Loader;

namespace SOCStash.Architecture.Tests;

/// <summary>Verifies that ArchUnitNET is ready to inspect SOCStash assemblies.</summary>
public class ArchitectureSetupTests
{
    /// <summary>Confirms that the loader can inspect the core and Firefox assemblies.</summary>
    [Fact]
    public void CanLoadApplicationAssemblies()
    {
        var architecture = new ArchLoader()
            .LoadAssemblies(Assembly.Load("SOCStash.Core"), Assembly.Load("SOCStash.Firefox"))
            .Build();

        Assert.NotEmpty(architecture.Types);
    }
}
