<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox Site Activation Specification

## Purpose

Define the Firefox activation boundary so permission to access a host does not authorize page interaction
in documents outside an enabled entry.

## Requirements

### Requirement: Verified activation scope

The Firefox binding SHALL activate an entry only through a mechanism that preserves `CAP-01 §1, §5–6`
for both already-open and newly loaded documents. On configured hosts with access, only the URL
checker MAY run outside matching routes. The checker SHALL use no page content. The binding
SHALL stop page interaction on route exit and reauthorize on entry, including same-document changes.

#### Scenario: Nonmatching document shares a granted host

- **WHEN** a new or already-open document on a granted host fails the enabled entry's path or query match
- **THEN** only the URL checker runs there and capture remains available in a matching document

#### Scenario: Document changes while activation is pending

- **WHEN** a matching document is replaced by a nonmatching one before pending activation executes
- **THEN** the replacement document is not instrumented

#### Scenario: History changes without loading a new document

- **WHEN** a matching page switches to a nonmatching path or query before Firefox reports the change
- **THEN** capture actions and deferred detection are blocked immediately and existing overlays are removed
- **AND** returning to a match requires renewed authorization

#### Scenario: Explicit port

- **WHEN** a configured entry specifies port 8443
- **THEN** the host grant permits URL checks on other ports but this entry authorizes capture only on 8443

### Requirement: Unverified entries remain inactive

The Firefox binding SHALL report a valid entry as inactive when it cannot guarantee exact activation.
It SHALL distinguish that state from missing host access under `CAP-01 §13`.

#### Scenario: Entry cannot be mapped exactly

- **WHEN** an entry is valid under `CAP-01` but no verified activation mechanism covers it
- **THEN** it remains visible and inactive with an explanation, without broad registration or attempted injection

### Requirement: Activation follows current authorization

Reconciliation SHALL enforce `CAP-01 §6, §13–14` without treating derived registrations as authorization.

#### Scenario: Startup or grant change invalidates instrumentation

- **WHEN** startup, removal, or revocation invalidates an entry's authorization
- **THEN** stale registration is removed and pending activation does not instrument the document
- **AND** already-open documents stop producing capture actions without a reload
- **AND** remaining independently authorized entries keep their coverage

### Requirement: Managed site controls are grouped by entry

The Firefox sidebar SHALL retain site management in Preferences with a direct menu shortcut. Each managed
entry SHALL group its pattern, activation state, and available actions (`CAP-01 §8, §13`).

#### Scenario: Scan multiple managed sites

- **WHEN** the sidebar shows multiple managed entries
- **THEN** the section has a clear heading and the add form belongs to the site section
- **AND** each pattern is selectable body text rather than a heading
- **AND** each entry's status, Remove action, and access recovery action when available belong to that entry

#### Scenario: Operate a narrow sidebar

- **WHEN** a managed pattern or localized label is long at Firefox's narrowest sidebar width
- **THEN** the entry reflows without horizontal scrolling and its controls remain keyboard reachable
- **AND** each activation state is identifiable without relying on color

### Requirement: Export configured sites

The sidebar SHALL export all saved site patterns locally under `CAP-01 §8–12`. The shipped version 1 JSON schema
SHALL require exactly two root properties, integer `schemaVersion` equal to 1 and `entries`, an array of strings.

#### Scenario: Move a configuration to a clean profile

- **WHEN** an analyst exports active, denied and unsupported entries and imports the file into an empty profile
- **THEN** the destination has the same patterns including path and query case
- **AND** the file contains no grant state, pending requests, stashes or unrelated settings

#### Scenario: Export an empty list

- **WHEN** no sites are configured and the analyst exports
- **THEN** the file validates with an empty entries array

### Requirement: Validate the entire file before merging

The extension SHALL validate the file against the matching packaged schema before changing any site.
It SHALL distinguish a newer version from an invalid document under `CAP-01 §9–10`.

#### Scenario: A structural error follows a valid pattern

- **WHEN** a version 1 file has a valid first string and a non-string second entry
- **THEN** the sidebar reports the second entry's location and no settings, grants or registrations change

#### Scenario: Unsupported or unreadable input

- **WHEN** the file is unreadable, malformed, missing a version or otherwise structurally invalid
- **THEN** the sidebar reports the error with a location when available and applies nothing

#### Scenario: Newer format

- **WHEN** a JSON object declares an integer version greater than 1
- **THEN** the sidebar reports that a newer version created the file and applies nothing

### Requirement: Merge patterns without transferring access

The extension SHALL merge into the latest saved list under `CAP-01 §3–5, §11–14` without requesting permissions.
It SHALL preserve existing entries and report imported, skipped and duplicate counts per expanded pattern.
Each invalid string SHALL count as one skip.

#### Scenario: Import a mixed file twice

- **GIVEN** the list already contains `https://a.example/*`
- **WHEN** the file contains `HTTPS://A.EXAMPLE/*`, `file:///x` and two copies of `https://b.example/*`
- **THEN** the first import reports one imported, one skipped and two duplicates
- **AND** repeating it reports zero imported, one skipped and three duplicates without altering existing states

#### Scenario: Expand shorthand and keep distinct constraints

- **WHEN** an empty list receives `example.org`, `https://*.example.org/*` and two patterns differing only in query case
- **THEN** both shorthand schemes and both distinct constrained patterns are saved, with one duplicate reported

#### Scenario: Assess access locally

- **WHEN** imported patterns include a supported granted site, a supported site without access and a constrained site
- **THEN** the first activates, the second offers access recovery and the third keeps its exact constraints
- **AND** the same authorization checks apply after restart

#### Scenario: A write fails

- **WHEN** the merged settings cannot be saved
- **THEN** the previously saved list remains intact and the sidebar reports failure without claiming any imports

### Requirement: Accessible file actions

Managed sites SHALL offer localized keyboard-operated import and export with accessible feedback under `CAP-01 §8`.

#### Scenario: Use a narrow sidebar

- **WHEN** an analyst uses either action at 196 px width
- **THEN** controls and messages reflow without horizontal scrolling and results are announced without relying on color
- **AND** cancelling file selection leaves the list unchanged

### Requirement: Apply one site pattern language

Managed sites SHALL use the same CAP-01 §3–5 expansion for manual entry and import. The extension
SHALL match paths and queries literally except for wildcards, independently of registration support.

#### Scenario: Add a bare host

- **WHEN** an analyst adds a bare host from the sidebar
- **THEN** the browser receives one permission request covering the two expanded origins
- **AND** the analyst can manage each resulting entry independently even after denial

#### Scenario: Compare a constrained pattern

- **WHEN** the pattern is `https://*.example.org/a*b?case=Blue*`
- **THEN** `https://example.org/a/b?case=Blue#x` matches but `https://example.org/ab?case=blue` does not
- **AND** the matching result alone cannot authorize an injection

### Requirement: Restore registration and open documents

Firefox SHALL replace stale script definitions even if their IDs are current. When a grant returns
it SHALL dispatch to eligible open documents using BIND-01 §9 without requiring a page reload.

#### Scenario: Wrong scope under the right ID

- **WHEN** a registration matches a broader host set than its current entry
- **THEN** the old registration is removed before the exact replacement is installed

#### Scenario: Grant restored from Firefox

- **WHEN** Firefox restores a saved supported site's host access
- **THEN** the current matching top-level document is activated once without a page reload

### Requirement: Accessible toolbar activation popup

The Firefox toolbar popup SHALL follow the sidebar appearance preference, use Firefox before the OS in System mode,
and provide visible localized names, keyboard focus and textual feedback for site activation and sidebar access.

#### Scenario: Enable a supported site

- **WHEN** an analyst opens the popup on an eligible site
- **THEN** the site pattern wraps without exposing the current path or query
- **AND** the analyst can enable the site or open the sidebar by keyboard
- **AND** enabling closes the popup so the Firefox permission prompt is visible
- **AND** a single grant activates the confirmed site without reloading or repeating the action
- **AND** the authorized document announces success once through the configured website toast
- **AND** reopening on an active route shows the current state instead of the enable button

#### Scenario: Permission prompt closes without activation

- **WHEN** an analyst denies access or navigates away while an activation prompt is pending
- **THEN** the extension does not instrument the page or announce success
- **AND** the analyst can retry from the popup
- **AND** an unrelated grant or a narrower sidebar request cannot complete the stale confirmation

#### Scenario: Unsupported site or missing translation

- **WHEN** the current tab cannot be enabled
- **THEN** the popup explains why and keeps activation disabled
- **AND** the sidebar action remains available with a visible fallback label even if a translation is missing

### Requirement: Explain the effect of extra query parameters

For the CAP-01 trailing wildcard hint, the sidebar SHALL use only the explicit pattern draft.
It SHALL explain the effect of extra query parameters when a valid pattern lacks a trailing
wildcard, without reading tab URLs, rewriting the pattern or blocking submission.

#### Scenario: Explicit path without a final wildcard

- **WHEN** an analyst types a valid pattern with a fixed suffix
- **THEN** the input has an accessible explanation that extra query parameters can prevent a match

#### Scenario: A wildcard or shorthand covers the suffix

- **WHEN** the analyst ends the pattern with a wildcard or replaces it with host shorthand
- **THEN** the hint clears without a permission request

### Requirement: Confirm standalone site imports

Managed sites SHALL preview additions, skips, duplicates and activation under existing grants before saving.

#### Scenario: Preview and cancel

- **WHEN** an analyst selects a valid file then cancels the preview
- **THEN** no entries, permissions or registrations change

#### Scenario: Confirm an import

- **WHEN** an analyst confirms a current preview
- **THEN** merge the reviewed sites without requesting access and announce actual counts

#### Scenario: Changed outcome

- **WHEN** another edit or grant changes the reviewed outcome
- **THEN** refresh the preview and require confirmation again before writing

### Requirement: Allow a whole-host wildcard with an explicit port

Shared site and group patterns SHALL accept a whole-host wildcard followed by a valid decimal port.
Matches SHALL require the same effective port under CAP-01 §3–5 and GRP-02 §1.

#### Scenario: An analyst configures a service across hosts

- **WHEN** a managed site and a stash group each use `https://*:8443/*`
- **THEN** HTTPS URLs on port 8443 match on any host
- **AND** the Firefox grant for `https://*/*` alone cannot authorise capture or group membership on other ports

#### Scenario: The pattern specifies the default port

- **WHEN** the pattern is `https://*:443/*`
- **THEN** an HTTPS URL without a written port matches

#### Scenario: Invalid wildcard port

- **WHEN** the port after the wildcard and colon is missing, nonnumeric or larger than 65535
- **THEN** site and group validation reject the pattern
