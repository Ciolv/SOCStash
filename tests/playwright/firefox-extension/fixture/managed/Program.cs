// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Versioning;
using System.Text.Json;
using SOCStash.Core.Tests.CaptureFoundation;

namespace SOCStash.Browser.Firefox.CaptureFoundation;

[SupportedOSPlatform("browser")]
public static partial class Program
{
    public static void Main()
    {
    }

    [JSExport]
    public static string Apply(string json, string command, string argument)
    {
        var state = JsonSerializer.Deserialize<FixtureState>(json)
            ?? throw new InvalidOperationException("Missing fixture state.");
        var buffer = new TransactionBuffer(state);
        var commands = new FixtureStashCommands(buffer);

        var operation = command switch
        {
            "append" => commands.AppendAsync(new FixturePair("field", argument)),
            "select" => commands.SelectAsync(argument),
            _ => throw new ArgumentException("Unknown fixture command.", nameof(command))
        };
        operation.GetAwaiter().GetResult();
        return JsonSerializer.Serialize(buffer.State);
    }

    private sealed class TransactionBuffer(FixtureState initial) : IFixtureStore
    {
        public FixtureState State { get; private set; } = initial;

        public Task UpdateAsync(Func<FixtureState, FixtureState> update)
        {
            State = update(State);
            return Task.CompletedTask;
        }
    }
}
