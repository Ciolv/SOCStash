<!--
SPDX-FileCopyrightText: 2026 Ciolv
SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Align template and investigation controls

## Why

Query import repeats the transfer markup. Query and analysis editors order their actions differently.
Notes has a separate clipboard fallback and bookmark actions can look like plain text.

## What Changes

- Compose the existing transfer and manual copy controls in the remaining callers.
- Share save and cancel actions across template editors and bookmark forms.
- Verify keyboard access, responsive layout and feedback with Firefox fixtures.

## Capabilities

No requirement changes. Preserve TPL-01 to TPL-03, WF-01 to WF-05 and CAP-07.

## Impact

Common Razor components, Firefox panel composition, tests and guidance. No stored data or protocol changes.
