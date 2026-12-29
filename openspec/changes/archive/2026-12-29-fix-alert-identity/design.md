<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Kibana displays a plain `_id` in the detail table. A digit-leading document ID can appear inside
single quotes in the RISON flyout parameter. Both representations identify the same document.

## Goals / Non-Goals

Group both representations consistently in Core without accepting arbitrary RISON structures,
relaxing URL authorization or adding a new capture source.

## Decisions

- Parse the verified ID and index once for each route check. Compare values, keeping original URLs
  for authorization, navigation and provenance. Use canonical identity for standalone alert resume.
- Keep the existing Firefox detection pass that derives metadata before applying the automatic field list.
  An ordinary pair still requires manual capture or existing automatic eligibility.

## Risks / Trade-offs

Reject unmatched quotes, duplicate parameters, contradictory visible fields and multiple documents.
This conservative policy keeps ambiguous evidence at parent level and avoids accidental cross-alert links.
