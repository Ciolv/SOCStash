<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Preserve eligibility across delayed delivery

Under GRP-01 §2–7 and BIND-03 §4–5, a pending event SHALL identify an eligible stash at the time
of processing. Delivery SHALL require the same eligible stash and authorized active document within
15 seconds of the event. A muted host or revoked grant SHALL invalidate pending delivery.

#### Scenario: An investigation appears after the event

- **WHEN** no investigation matched and a stash becomes eligible before the sidebar opens
- **THEN** the sidebar shows no offer for that event

#### Scenario: A different investigation takes ownership

- **WHEN** the original match is replaced during the pending interval
- **THEN** the replacement receives no offer until a new eligible event

#### Scenario: Host access is interrupted

- **WHEN** access is withdrawn and restored before the sidebar opens
- **THEN** the previous pending offer stays dismissed
