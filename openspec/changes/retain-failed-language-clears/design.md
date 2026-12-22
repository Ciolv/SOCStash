<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

LANG-04 §5 requires a failed clear to stay ineffective after reopening, even if eligibility returns.

## Goals / Non-Goals

Only failed cleanup metadata is affected. No new permission, exported setting or change to language eligibility.

## Decisions

Keep the same stash and language ID pairs under the existing lock. A fallback snapshot takes precedence
over stale retry data until the normal store can be updated. Remove recovered metadata.

## Risks / Trade-offs

If all persistence mechanisms reject writes, only the open view can retain a pending clear.
Report failures and never infer success from an unavailable store.
