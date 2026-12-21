<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

`Pages/Home.razor` renders managed sites. The Firefox activation coordinator serializes changes to
`siteActivation` in local storage and reconciles registrations. The normal Add flow can request host access
during a click. Replaying that flow for a file could prompt repeatedly and leave a partial import.

## Goals / Non-Goals

Keep one writer for site settings and one definition of pattern validity. Keep file operations inside the extension.
Leave the stash database, manual Add workflow and existing activation restrictions unchanged.

## Decisions

1. **Use a narrow file format.** Export a fresh coordinator snapshot projected to pattern strings, including
   inactive entries. Serializing storage directly would leak transient state. A sample v1 document follows.

   ```json
   {"schemaVersion":1,"entries":["https://alerts.example/*"]}
   ```

2. **Validate locally.** Ship a JSON Schema under `wwwroot`. Generate a standalone validator at build time
   from that asset and test it against the packaged schema. Use a pinned build dependency with license review.
   This avoids runtime code generation under Firefox extension CSP and drift between handwritten checks and schema.
   Detect newer integer versions before v1 validation. Use structured error codes and locations for translation.

3. **Merge in the background.** Gate both requests with `isSidebar` in `activation/background.ts`.
   Validate before mutation. Within the coordinator queue, load current settings, index existing patterns,
   expand bare hosts per `CAP-01 §3` and normalize through `plan.ts`'s parser. Check explicit pattern syntax
   before shorthand so malformed URLs cannot become host entries. Preserve path and query case.
   Count each canonical match against the growing set as a duplicate, even if another pattern covers it more broadly.
   Append new entries in input order, preserving denial flags and pending tokens on existing records.

4. **Separate persistence from activation.** Save once when additions exist, then reconcile against current
   grants including already-open documents. Use the existing storage observer to refresh other sidebars.
   A failed save leaves registrations untouched. If reconciliation fails after commit, report the saved counts
   and activation issue separately. Reuse startup reconciliation for recovery.

5. **Use browser file controls.** Connect the sidebar to a local file input and a Blob download via the Firefox
   sidebar module. Release object URLs after use. This avoids additional download permissions.
   Reset the input for repeat selection and announce localized results through a live region.

## Risks / Trade-offs

- Patterns can contain sensitive query values. Warn before export, keep files local and omit values from diagnostics.
- Large lists can delay activation. Deduplicate in one pass, skip redundant writes and avoid per-entry reconciliations.
- A broad existing grant may activate an imported site immediately. Explain this before file selection.

## Migration Plan

Package schema and validator with the controls. Verify the published extension offline in Firefox ESR.
Rolling back leaves imported sites manageable through existing controls because the storage shape stays unchanged.
