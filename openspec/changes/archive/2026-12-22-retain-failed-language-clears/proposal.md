<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

LANG-04 §5 requires a failed clear to stay ineffective after reopening, even if eligibility returns.

## What Changes

Keep failed clears in extension-origin local storage if both the stash write and Firefox settings write fail.

## Capabilities

### Modified Capabilities

- `language-pools` extends the contract for fallback storage for failed clears.

## Impact

Only failed cleanup metadata is affected. No new permission, exported setting or change to language eligibility.
