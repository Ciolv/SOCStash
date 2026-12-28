<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Bounded visible field discovery

## Context

Kibana renders more columns and rows than fit on screen. Detection shares one budget across profiles,
generic associations and caption extraction.

## Goals and non-goals

Preserve useful visible pairs and unambiguous labels under CAP-03. Keep the existing profile format,
storage validation, stale-row checks and site permissions.

## Decisions

- Reserve time for reading visible values. Reuse shared column captions within one scan.
- Keep discovery local to the DOM because calling Core for each label would require asynchronous messages.
  Use the same Firefox validation helper for manual and detected keys and keep Core authoritative.
- Map validation rejections to dedicated CAP-07 messages. Transport failures still need a stash check.

## Risks and verification

Truncation can omit late candidates. Measure both elapsed time and useful results after layout settles.
Exercise invalid keys and genuine write failures independently.
