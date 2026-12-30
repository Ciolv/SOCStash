<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar already registers a TimeProvider. Existing architecture rules protect slice dependencies but do not
distinguish a direct clock read from a timestamp supplied by the caller.

## Goals / Non-Goals

Keep time explicit in Core, avoid runtime dependencies and preserve local timestamp formatting.
Leave identifier generation and browser clock scheduling unchanged.

## Decisions

Use build-only Roslyn banned symbols for host APIs. Keep a single local timestamp per resolution.
Check the transaction entry point and hidden helpers in the existing ArchUnitNET suite.

## Risks / Trade-offs

An API list covers only named operations. Extend it for new infrastructure entry points.
A formatting check must run after restore so it sees all projects.
