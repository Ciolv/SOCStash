<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

Analysts repeat one investigation in several query languages. Separate names clutter search and
make it easy to paste the wrong source. Mistakes in a draft may surface only after copying it.

## What Changes

- Edit one named template with one or more language bodies. Use the effective stash language when
  eligible and offer an explicit choice when there is no match.
- Highlight KQL, Lucene and ES|QL in the editor and check all bodies locally on save. Offer
  **Save anyway** for syntax warnings while keeping structural errors blocking.
- Keep existing sources readable. Transfer multilingual entries as a unit in a versioned document.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `query-templates` covers authoring, validation, selection and source transfer.

## Impact

Updates TPL-01–03 and LANG-04, Core templates and language analysis, local library storage,
Firefox editing and copy controls, common import review, schema, documentation and tests.
No additional site permissions, network requests or query execution.
