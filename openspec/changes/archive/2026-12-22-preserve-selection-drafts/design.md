<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

Firefox exposes a control selection separately from document ranges. A background restart can also
interrupt field entry even though the same document remains authorized.

## Goals / Non-Goals

Preserve one deliberate capture across these boundaries. Exclude password values, pending submissions,
cross-document recovery and durable draft storage.

## Decisions

Read focused field offsets for pointer drags and concatenate document ranges in reading order.
Apply the existing live-control walker only to ranges containing controls. A multi-range selection
has no single type declaration.

On disconnect, tear down instrumentation and keep only unsent manual draft data in document memory
for up to five seconds. Restore after a fresh ready message. Discard on revocation, further disconnect,
timeout or intervening user interaction. Never send without another explicit save.

## Risks / Trade-offs

The bounded recovery interval may lose drafts on slow startup. An interrupted save still has an
unknown outcome. Automatic resubmission would risk a second append.
