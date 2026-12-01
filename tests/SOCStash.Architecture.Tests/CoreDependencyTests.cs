// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using ArchUnitNET.Fluent.Syntax.Elements.Types;
using ArchUnitNET.Loader;
using ArchUnitNET.xUnitV3;
using static ArchUnitNET.Fluent.ArchRuleDefinition;
using Assembly = System.Reflection.Assembly;

namespace SOCStash.Architecture.Tests;

/// <summary>Enforces the shared application's independence from the browser host.</summary>
public class CoreDependencyTests
{
    private const string CoreAssembly = "SOCStash.Core";
    private const string FirefoxAssembly = "SOCStash.Firefox";
    private const string BlazorComponentsAssembly = "Microsoft.AspNetCore.Components";
    private const string BlazorWebComponentsAssembly = "Microsoft.AspNetCore.Components.Web";
    private const string BlazorHostingAssembly = "Microsoft.AspNetCore.Components.WebAssembly";
    private const string JSInteropAssembly = "Microsoft.JSInterop";

    private static readonly ArchUnitNET.Domain.Architecture Application = new ArchLoader()
        .LoadAssemblies(
            Assembly.Load(CoreAssembly),
            Assembly.Load(FirefoxAssembly),
            Assembly.Load(BlazorComponentsAssembly),
            Assembly.Load(BlazorWebComponentsAssembly),
            Assembly.Load(BlazorHostingAssembly),
            Assembly.Load(JSInteropAssembly))
        .Build();

    private static readonly GivenTypesConjunctionWithDescription Core = TypesIn(CoreAssembly);

    /// <summary>Checks that the Firefox host cannot be used from Core.</summary>
    [Fact]
    public void CoreDoesNotDependOnFirefox()
    {
        CheckForbiddenDependency(FirefoxAssembly, "hosts depend on Core, not the other way around");
    }

    /// <summary>Checks that Core cannot bypass its ports by using host framework types.</summary>
    [Theory]
    [InlineData(BlazorComponentsAssembly)]
    [InlineData(BlazorWebComponentsAssembly)]
    [InlineData(BlazorHostingAssembly)]
    [InlineData(JSInteropAssembly)]
    public void CoreDoesNotDependOnHostFrameworks(string assemblyName)
    {
        CheckForbiddenDependency(assemblyName, "Core defines ports instead of calling host APIs directly");
    }

    private static void CheckForbiddenDependency(string assemblyName, string reason)
    {
        var forbidden = TypesIn(assemblyName);
        Assert.NotEmpty(forbidden.GetObjects(Application));

        Types().That().Are(Core).Should()
            .NotDependOnAny(forbidden)
            .Because(reason)
            .Check(Application);
    }

    private static GivenTypesConjunctionWithDescription TypesIn(string assemblyName) =>
        Types().That().ResideInAssembly(Assembly.Load(assemblyName).FullName!).As(assemblyName);
}
