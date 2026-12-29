// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

namespace SOCStash.Core.Stashes;

public sealed record CaptureDraft(
    string Key, string Value, string SourceUrl, string PageTitle, string? RawType = null,
    AlertSource? Source = null);

public sealed record DetectedCaptureDraft(
    string Key, string Value, string SourceUrl, string PageTitle, string? RawType,
    AlertSource? Source = null);

public sealed record DeclaredType(string? Raw, string Category)
{
    public static DeclaredType From(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return new(null, "unknown");
        return new(raw, raw.Trim().ToLowerInvariant() switch
        {
            "number" or "range" or "byte" or "short" or "integer" or "long" or "unsigned_long" or
                "half_float" or "float" or "double" or "scaled_float" => "number",
            "boolean" => "boolean",
            "date" or "date_nanos" or "datetime-local" or "time" or "month" or "week" => "date",
            "text" or "string" or "keyword" or "ip" or "ip address" or "search" or "email" or "url" or "tel" => "text",
            _ => "unknown"
        });
    }
}

public enum CaptureStatus
{
    Saved,
    Duplicate,
    EmptyValue,
    ValueTooLarge,
    InvalidKey
}

public sealed record CaptureResult(
    CaptureStatus Status,
    StashState? State,
    int? StashNumber = null,
    bool Initialized = false);
