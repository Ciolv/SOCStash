// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

using System.Text.Json;
using Bunit;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.JSInterop;
using SOCStash.Browser.Common;
using SOCStash.Browser.Firefox.Pages;

namespace SOCStash.Sidebar.Tests;

public sealed class ResumeSettingsTests : BunitContext
{
    private readonly ResumeModule _module = new();
    private readonly ToastCenter _queue = new();

    public ResumeSettingsTests() =>
        Services.AddSingleton<IJSRuntime>(_module);

    private IRenderedComponent<ResumeSettings> Open() => Render<ResumeSettings>(builder =>
        builder.AddCascadingValue(PreferenceNavigation.Resume).AddCascadingValue(_queue));

    [Fact]
    public void FailedSaveKeepsEditedDelayAndDisabledStateForRetryWithoutRestoringHosts()
    {
        var toasts = Render<ToastStack>(builder => builder.Add(x => x.Queue, _queue).Add(x => x.Label, key => key));
        var settings = Open();
        settings.Find("input[type=checkbox]").Change(false);
        settings.Find("#resume-minutes").Change("720");
        _module.Unavailable = true;
        settings.Find("form").Submit();
        Assert.Equal("resumeFailed", toasts.Find("[role=alert]").TextContent);
        Assert.Empty(toasts.FindAll(".transfer-notice"));

        _module.Unavailable = false;
        settings.Find("form").Submit();
        Assert.True(_module.Saved is [false, 720, null]);
        Assert.Equal("resumeSaved", toasts.Find(".transfer-notice").TextContent);
        Assert.Equal(2, settings.FindAll(".site-pattern").Count);
    }

    [Fact]
    public async Task StorageNotificationRecoversInitialReadAndRefreshesOnlyTheRestoredHost()
    {
        _module.Unavailable = true;
        var settings = Open();
        Assert.Empty(settings.FindAll("form"));
        Assert.Equal("resumeFailed", settings.Find("[role=alert]").TextContent);

        _module.Unavailable = false;
        await settings.InvokeAsync(_module.Listener.Value.RefreshResume);
        Assert.Empty(settings.FindAll("[role=alert]"));
        settings.FindAll(".site-pattern").Single(button => button.TextContent.Contains("b.test",
            StringComparison.Ordinal)).Click();
        Assert.True(_module.Saved is [true, 10, "b.test"]);

        _module.Hosts = ["a.test"];
        await settings.InvokeAsync(_module.Listener.Value.RefreshResume);
        Assert.Equal("Restore a.test", settings.Find(".site-pattern").TextContent.Trim());
        Assert.Single(settings.FindAll(".site-pattern"));
        await DisposeComponentsAsync();
        Assert.True(_module.Unsubscribed);
    }

    private sealed class ResumeModule : IJSObjectReference, IJSRuntime
    {
        public bool Unavailable { get; set; }
        public string[] Hosts { get; set; } = ["a.test", "b.test"];
        public object?[]? Saved { get; private set; }
        public DotNetObjectReference<ResumeSettings> Listener { get; private set; } = null!;
        public bool Unsubscribed { get; private set; }

        public ValueTask<T> InvokeAsync<T>(string method, CancellationToken token, object?[]? args) =>
            throw new NotSupportedException(method);

        public ValueTask<T> InvokeAsync<T>(string method, object?[]? args)
        {
            switch (method)
            {
                case "import" when args is ["./js/stashes/resume.js"]: return ValueTask.FromResult((T)(object)this);
                case "translate":
                    var labels = ((string[])args![0]!).ToDictionary(key => key);
                    labels["resumeRestore"] = "Restore {0}";
                    return ValueTask.FromResult((T)(object)labels);
                case "observeResumeSettings":
                    Listener = (DotNetObjectReference<ResumeSettings>)args![0]!;
                    return ValueTask.FromResult((T)(object)this);
                case "readResumeSettings" or "saveResumeSettings" when Unavailable:
                    throw new JSException("Storage unavailable");
                case "readResumeSettings":
                    var json = JsonSerializer.SerializeToElement(new { enabled = true, minutes = 10, hosts = Hosts });
                    return ValueTask.FromResult(json.Deserialize<T>(JsonSerializerOptions.Web)!);
                case "saveResumeSettings": Saved = args; break;
                case "dispose": Unsubscribed = true; break;
                default: throw new NotSupportedException(method);
            }
            return ValueTask.FromResult(default(T)!);
        }

        public ValueTask DisposeAsync() => ValueTask.CompletedTask;
    }
}
