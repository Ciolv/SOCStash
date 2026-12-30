// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Versioning;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.JSInterop;
using SOCStash.Core.Languages;
using SOCStash.Core.Stashes;
using SOCStash.Core.Workspace;

namespace SOCStash.Browser.Firefox.Stashes;

[SupportedOSPlatform("browser")]
public static partial class StashDispatch
{
    private static readonly StashTransaction Transaction = new(TimeProvider.System);

    // The Blazor sidebar and the standalone background runtime share the same ordering.
    [JSInvokable, JSExport]
    public static int[] OrderPatterns(string[] patterns) => GroupPrecedence.Order(patterns);

    [JSExport]
    public static string NormalizeUrl(string url) => StashCommands.NormalizeUrl(url)!;

    [JSInvokable]
    public static PoolChoices[] LanguageChoices(LanguagePool[] pools) => LanguageContext.ChoiceTable(pools);

    [JSExport]
    public static string Suggest(string json, string prefix)
    {
        var keys = JsonSerializer.Deserialize(json, StashJson.Default.StringArray) ?? [];
        return JsonSerializer.Serialize(FieldKeys.Suggest(keys, prefix), StashJson.Default.StringArray);
    }

    [JSExport]
    public static string Apply(string json, string commandJson)
    {
        var state = JsonSerializer.Deserialize(json, StashJson.Default.StashState);
        var command = JsonSerializer.Deserialize(commandJson, StashJson.Default.StashRequest)
            ?? throw new JsonException("Missing stash command.");

        try
        {
            return JsonSerializer.Serialize(Transaction.Apply(state, command), StashJson.Default.StashReply);
        }
        catch (ArgumentException error)
        {
            throw new JsonException(error.Message, error);
        }
    }
}

[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(string[]))]
[JsonSerializable(typeof(StashState))]
[JsonSerializable(typeof(StashRequest))]
[JsonSerializable(typeof(StashReply))]
internal sealed partial class StashJson : JsonSerializerContext;
