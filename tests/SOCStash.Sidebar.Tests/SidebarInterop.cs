// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using Bunit;
using Microsoft.JSInterop;

namespace SOCStash.Sidebar.Tests;

internal static class SidebarInterop
{
    internal static async Task<IJSObjectReference> SidebarReferenceAsync(this BunitJSInterop interop)
    {
        try
        {
            return await interop.JSRuntime.InvokeAsync<IJSObjectReference>("import", "./sidebar");
        }
        catch (JSException error)
        {
            throw new InvalidOperationException("The test sidebar module was not configured.", error);
        }
    }
}
