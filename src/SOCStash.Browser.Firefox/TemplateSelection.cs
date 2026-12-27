// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;

namespace SOCStash.Browser.Firefox;

internal static class TemplateSelection
{
    internal static async ValueTask<bool> SetMixedAsync(this IJSObjectReference module,
        ElementReference input, bool mixed)
    {
        try
        {
            await module.InvokeVoidAsync("setIndeterminate", input, mixed);
            return true;
        }
        catch (JSException)
        {
            // The selected count still describes the scope. Retry on the next render.
            return false;
        }
    }
}
