<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

Manual field capture currently stops at the shadow host. Detection scans only light DOM.
Firefox can expose even closed-root selections through document ranges, requiring an explicit boundary.

## What Changes

Follow focus into accessible open roots and discover visible field associations within them.
Observe open roots only while highlighting and keep existing scan limits across the document.

## Capabilities

### Modified Capabilities

- `selection-capture` under CAP-02 §1–3 and §10.
- `detected-pair-capture` under CAP-03 §3–9, §13 and CAP-04 §1–4.

## Impact

Firefox content scripts and rendered workflows change. No new permissions or durable data are needed.
