// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using ArchUnitNET.Fluent.Syntax.Elements.Types;
using ArchUnitNET.Loader;
using ArchUnitNET.xUnitV3;
using SOCStash.Browser.Common;
using SOCStash.Browser.Firefox.Pages;
using SOCStash.Browser.Firefox.Stashes;
using SOCStash.Core.Workspace;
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

    private static readonly string[] SliceOrder = ["Workspace", "Templates", "Languages", "Stashes"];
    private const string Provider = "Languages.Elastic";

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

    [Theory]
    [InlineData(typeof(Home), typeof(ActionMenu))]
    [InlineData(typeof(Home), typeof(MenuAction))]
    public void ApplicationShortcutsComposeSharedControls(System.Type caller, System.Type control) =>
        Types().That().Are(caller).Should().DependOnAny(control)
            .Because("application shortcuts share the sidebar action menu").Check(Application);

    [Theory]
    [InlineData(typeof(StashPanel), typeof(ActionMenu))]
    [InlineData(typeof(StashPanel), typeof(DeleteActions))]
    [InlineData(typeof(EvidenceList), typeof(ActionMenu))]
    [InlineData(typeof(EvidenceChoices), typeof(MenuAction))]
    [InlineData(typeof(DeleteConfirmation), typeof(DeleteActions))]
    [InlineData(typeof(DeleteConfirmation), typeof(ConfirmationDialog))]
    [InlineData(typeof(ImportReview), typeof(ConfirmationDialog))]
    [InlineData(typeof(StashPanel), typeof(ConfirmationDialog))]
    [InlineData(typeof(BookmarkPanel), typeof(DeleteConfirmation))]
    [InlineData(typeof(CaptureDashboard), typeof(DeleteConfirmation))]
    [InlineData(typeof(EvidenceDialog), typeof(DeleteActions))]
    [InlineData(typeof(EvidenceDialog), typeof(FieldSummary))]
    [InlineData(typeof(FieldDetails), typeof(FieldSummary))]
    public void EvidenceCallersComposeSharedControls(System.Type caller, System.Type control) =>
        Types().That().Are(caller).Should().DependOnAny(control)
            .Because("evidence actions and summaries share the same Razor controls").Check(Application);

    [Theory]
    [InlineData(typeof(Browser.Firefox.Templates.TemplatePanel), typeof(JsonTransferActions))]
    [InlineData(typeof(OutcomePanel), typeof(JsonTransferActions))]
    [InlineData(typeof(Browser.Firefox.Templates.TemplatePanel), typeof(EditorActions))]
    [InlineData(typeof(OutcomePanel), typeof(EditorActions))]
    [InlineData(typeof(BookmarkPanel), typeof(EditorActions))]
    [InlineData(typeof(GroupSettings), typeof(EditorActions))]
    [InlineData(typeof(Browser.Firefox.Templates.TemplatePanel), typeof(ManualCopy))]
    [InlineData(typeof(OutcomePanel), typeof(ManualCopy))]
    [InlineData(typeof(OutcomePanel), typeof(NoteInsertion))]
    [InlineData(typeof(InvestigationPanel), typeof(NoteInsertion))]
    [InlineData(typeof(NoteInsertion), typeof(DeleteConfirmation))]
    [InlineData(typeof(QueryEditor), typeof(CompletionList))]
    [InlineData(typeof(OutcomePanel), typeof(CompletionList))]
    [InlineData(typeof(NotebookPanel), typeof(CompletionList))]
    [InlineData(typeof(NotebookPanel), typeof(ManualCopy))]
    public void InvestigationPanelsComposeSharedControls(System.Type caller, System.Type control) =>
        Types().That().Are(caller).Should().DependOnAny(control)
            .Because("editors, file transfer and clipboard recovery share controls").Check(Application);

    [Theory]
    [InlineData(CoreAssembly)]
    [InlineData(CommonAssembly)]
    [InlineData(FirefoxAssembly)]
    public void EachNamespaceBelongsToItsOwnProject(string project) =>
        Types().That().ResideInNamespaceOrBelow(project).Should().ResideInAssembly(Assembly.Load(project).FullName!)
            .Because("a type must stay in the assembly that owns its namespace").Check(Application);

    [Fact]
    public void OnlyTheStashAdapterMayDispatchTransactions()
    {
        var transaction = Types().That().Are(typeof(StashTransaction)).As("the workspace transaction");
        var otherTypes = Types().That().AreNot(typeof(StashDispatch))
            .And().AreNot(TypesIn(CoreAssembly)).As("browser types outside StashDispatch");
        Forbid(otherTypes, transaction, "the sidebar and background must use the same command adapter");
    }

    [Fact]
    public void OnlyStashTransactionsMayRecordInsights()
    {
        var recorder = Assembly.Load(CoreAssembly).GetType("SOCStash.Core.Workspace.InsightTransaction", true)!;
        var insights = Types().That().Are(recorder).As("the insight recorder");
        var others = Types().That().Are(TypesIn(CoreAssembly))
            .And().AreNot(typeof(StashTransaction)).And().AreNot(recorder)
            .As("Core outside stash and insight transactions");
        Types().That().Are(insights).Should().NotBePublic()
            .Because("insights are committed with stash changes").Check(Application);
        Forbid(others, insights, "only the workspace transaction coordinates recording");
    }

    [Fact]
    public void EveryCoreTypeBelongsToAKnownSlice()
    {
        var covered = SliceOrder.SelectMany(name => Slice(name).GetObjects(Application));
        Assert.Empty(TypesIn(CoreAssembly).GetObjects(Application).Except(covered));
    }

    public static TheoryData<string, string> OutwardDependencies()
    {
        var dependencies = new TheoryData<string, string>();
        for (var index = 0; index < SliceOrder.Length; index++)
        {
            foreach (var target in SliceOrder.Take(index))
            {
                dependencies.Add(SliceOrder[index], target);
            }
        }

        return dependencies;
    }

    [Theory]
    [MemberData(nameof(OutwardDependencies))]
    public void CoreSlicesDependInward(string source, string target) =>
        Forbid(Slice(source), Slice(target), "lower slices must be usable without their callers");

    [Fact]
    public void OnlyTheRegistryCanBindTheElasticProvider()
    {
        var consumers = Types().That().Are(TypesIn(CoreAssembly))
            .And().AreNot(Slice(Provider))
            .And().AreNot(typeof(SOCStash.Core.Languages.LanguageRegistry))
            .As("Core outside the Elastic provider and language registry");
        Forbid(consumers, Slice(Provider), "the registry selects the provider for each language");
    }

    [Fact]
    public void ElasticProviderStaysInternal() =>
        Types().That().Are(Slice(Provider)).Should().NotBePublic()
            .Because("hosts use the public language registry").Check(Application);

    [Fact]
    public void ElasticProviderIsIndependentOfStashes() =>
        Forbid(Slice(Provider), Slice("Stashes"), "formatters receive values independent of stash state");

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
