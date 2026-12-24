// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using ArchUnitNET.Fluent.Syntax.Elements.Types;
using ArchUnitNET.Loader;
using ArchUnitNET.xUnitV3;
using static ArchUnitNET.Fluent.ArchRuleDefinition;
using Assembly = System.Reflection.Assembly;

namespace SOCStash.Architecture.Tests;

/// <summary>Checks inward dependencies between application slices, shared controls and the host.</summary>
public class DependencyTests
{
    private const string CoreAssembly = "SOCStash.Core";
    private const string CommonAssembly = "SOCStash.Browser.Common";
    private const string FirefoxAssembly = "SOCStash.Browser.Firefox";
    private const string BlazorComponentsAssembly = "Microsoft.AspNetCore.Components";
    private const string BlazorWebComponentsAssembly = "Microsoft.AspNetCore.Components.Web";
    private const string BlazorHostingAssembly = "Microsoft.AspNetCore.Components.WebAssembly";
    private const string JSInteropAssembly = "Microsoft.JSInterop";

    private static readonly ArchUnitNET.Domain.Architecture Application = new ArchLoader()
        .LoadAssemblies(
            Assembly.Load(CoreAssembly),
            Assembly.Load(CommonAssembly),
            Assembly.Load(FirefoxAssembly),
            Assembly.Load(BlazorComponentsAssembly),
            Assembly.Load(BlazorWebComponentsAssembly),
            Assembly.Load(BlazorHostingAssembly),
            Assembly.Load(JSInteropAssembly))
        .Build();

    /// <summary>Core cannot call browser, UI or interop APIs.</summary>
    [Theory]
    [InlineData(CommonAssembly)]
    [InlineData(FirefoxAssembly)]
    [InlineData(BlazorComponentsAssembly)]
    [InlineData(BlazorWebComponentsAssembly)]
    [InlineData(BlazorHostingAssembly)]
    [InlineData(JSInteropAssembly)]
    public void CoreRemainsHostIndependent(string target) =>
        Forbid(TypesIn(CoreAssembly), TypesIn(target), "Core defines ports for external services");

    /// <summary>Shared components can use Blazor but cannot invoke the host or JavaScript directly.</summary>
    [Theory]
    [InlineData(FirefoxAssembly)]
    [InlineData(BlazorHostingAssembly)]
    [InlineData(JSInteropAssembly)]
    public void SharedComponentsRemainPortable(string target) =>
        Forbid(TypesIn(CommonAssembly), TypesIn(target), "the browser host supplies integration callbacks");

    /// <summary>Protect the slice order, including types in nested namespaces.</summary>
    [Theory]
    [InlineData("Stashes", "Languages")]
    [InlineData("Stashes", "Templates")]
    [InlineData("Languages", "Templates")]
    [InlineData("Stashes", "Workspace")]
    [InlineData("Languages", "Workspace")]
    [InlineData("Templates", "Workspace")]
    [InlineData("Templates", "Languages.Elastic")]
    [InlineData("Workspace", "Languages.Elastic")]
    [InlineData("Languages.Elastic", "Stashes")]
    public void CoreSlicesDependInward(string source, string target) =>
        Forbid(Slice(source), Slice(target),
            "workspace composes lower slices and templates use the registry for provider-specific output");

    private static GivenTypesConjunctionWithDescription Slice(string name) =>
        Types().That().ResideInNamespaceOrBelow($"SOCStash.Core.{name}").As(name);

    private static void Forbid(
        GivenTypesConjunctionWithDescription source,
        GivenTypesConjunctionWithDescription target,
        string reason)
    {
        Assert.NotEmpty(source.GetObjects(Application));
        Assert.NotEmpty(target.GetObjects(Application));
        Types().That().Are(source).Should().NotDependOnAny(target).Because(reason).Check(Application);
    }

    private static GivenTypesConjunctionWithDescription TypesIn(string assemblyName) =>
        Types().That().ResideInAssembly(Assembly.Load(assemblyName).FullName!).As(assemblyName);
}
