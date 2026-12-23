<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Preserve block boundaries in mixed selections

Under CAP-02 §2–4 a mixed range SHALL retain line breaks between selected blocks alongside live field values.

#### Scenario: Text and controls on separate lines

- **WHEN** a single selection spans adjacent rendered blocks containing text and live controls
- **THEN** the saved value separates those blocks with newlines and keeps inline content together
- **AND** internal spaces, explicit breaks and live multiline values survive
