<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Investigation Demo Specification

## Purpose

Provide synthetic records for practicing SOCStash workflows with a local Firefox installation.

## Requirements

### Requirement: Practice with isolated data

The demo SHALL serve synthetic data on loopback without third-party resources or access to extension storage.

#### Scenario: An analyst tries the demo

- **WHEN** the analyst follows the local setup guide
- **THEN** they can try editable labelled fields, a declared table and manual selection on the training page
- **AND** the guide identifies the actions that require the installed extension

### Requirement: Practice across investigations

The demo SHALL provide directly reopenable case links, two alerts sharing evidence and typed Kibana examples.

#### Scenario: An analyst compares two alerts

- **WHEN** the analyst captures the same evidence in both alerts of one active case with default grouping
- **THEN** SOCStash can link the pair to distinct alert sections with the original source URLs
- **AND** the analyst can switch to a second case, then revisit the first by its saved URL

#### Scenario: An analyst tries templates

- **WHEN** the analyst captures a number and text from an alert detail
- **THEN** they can compare typed literals and quoted text in a query using the documented steps
