<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Capture alerts from Kibana case attachments

## Why

Analysts investigating an attached alert should be able to stash its fields without leaving the case.
The Kibana profiles currently skip the case URL.

## What Changes

- Recognize the alert table and its alert details on the Attachments tab of an authorized Security case.
- Recognize the same alert details when the analyst opens them from case Activity.
- Preserve the usual field eligibility rules, keyboard alternative, source URL and capture feedback.

## Capabilities

### Modified Capabilities

- `detected-pair-capture` covers the additional Kibana view under PLAT-02.

## Impact

Firefox route and DOM matching, synthetic tests and capture guidance change.
Storage and site access stay unchanged.
