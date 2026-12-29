<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Local capture statistics and assistance

These rules cover items 35–40. Use the existing URL groups, capture permissions and Ctrl gesture.

## STAT-01: Group usage history

**Release:** v1.2 · **MoSCoW:** Must · **Depends on:** `GRP-02`, `CAP-05`, `TPL-01` ·
**Trace:** items 35, 37, 39

**Statement**

1. A successful manual or automatic capture MUST increment one field-name count for the source URL group.
   Duplicates, previews, failures, edits and undo MUST NOT increment it. Linking a new alert to a pair, moving,
   unlinking or relinking evidence MUST NOT add a count. Automatic counts MUST remain distinguishable.
2. Collection MUST default to enabled for configured URL groups only.
   Use GRP-02 precedence and the stable group identifier.
   Keep the UTC day, field name or local template ID, group, capture mode, optional alert name and count.
   Statistics MUST NOT include captured field values, source URLs, rendered queries or page titles.
3. Retain the current UTC date and preceding three calendar months, pruning older days on the next transaction.
   Stash deletion and expiry MUST leave usage intact. Transfer only by local files under STAT-06.
4. Preferences MUST present Capture assistance separately from Stash groups. Include a collection switch,
   inspection and text filtering. Confirm individual count deletion and full reset in a modal.
   Pausing collection and resetting counts MUST preserve group controls.

**Rationale**

Usage outlives the records that produced it. A limited local history gives analysts an inspectable basis
for recommendations without retaining copies of investigation values.

## STAT-02: Highlight frequently captured fields

**Release:** v1.2 · **MoSCoW:** Must · **Depends on:** `STAT-01`, `CAP-03` ·
**Trace:** item 35

**Statement**

Rank exact field names across all alerts and capture modes in the URL group by descending count, then ordinal name.
Exclude blocked fields before taking ten. Add explicit highlight names. Exclusions win over all overrides.
Each override list MUST show individual names and support adding by button or Enter and removing by name.
Blank or duplicate additions MUST leave the list unchanged. Save the rules for the selected group.
The Ctrl overlay MUST distinguish these names by shape and colour. The keyboard chooser MUST announce them in text.

**Rationale**

Consistent recommendations across alerts reduce the time required to find common fields.
A second visual cue and text in the chooser keep the distinction accessible.

## STAT-03: Suggest query templates

**Release:** v1.2 · **MoSCoW:** Must · **Depends on:** `STAT-01`, `TPL-02`, `LANG-04` ·
**Trace:** item 37

**Statement**

When the search is empty, a grouped stash MUST show at most three supported, pool-eligible templates.
Prefer complete placeholder coverage, then a matching effective language, then successful group copy count,
then partial coverage and alphabetical name. Prefer the selected body when available, otherwise evaluate
the best eligible language. A renamed template MUST retain its local ID. Cancelled or failed copies MUST NOT count.
Keep the existing name search and ungrouped session fallback.

**Rationale**

A query that can be filled from the current investigation is immediately useful. Group usage distinguishes
templates with similar coverage. Local IDs keep that history through renames.

## STAT-04: Attribute captured evidence to verified alerts

**Release:** v1.2 · **MoSCoW:** Must · **Depends on:** `CAP-01`, `CAP-03`, `STAT-01` ·
**Trace:** items 38, 39

**Statement**

1. Verify the source of each field within the active investigation. Accept a visible Kibana Security alert row
   with a document ID or a single recognized detail table with an ID from its fields or an unambiguous flyout URL.
   Check the index when available. Conflicting identities MUST prevent attribution.
   A single Kibana flyout document may use a plain or single-quoted 64-digit hexadecimal ID.
   Both spellings MUST resolve to the same alert. Preserve the source URL for authorization and navigation.
   Read `_id` metadata independently of the automatic list. Using it for attribution MUST NOT create a field
   or usage count. Capturing `_id` manually or through STAT-05 remains subject to STAT-01.
2. Collect distinct original rule names in first-seen order from captured evidence for `{{alert.name}}`.
   Derive them from the identified row, visible detail fields or the matching visible flyout title.
   A visible but uncaptured alert MUST NOT contribute a name. Use verified rules for counts independently of
   sub-stash names and grouping choices. Never use a different row or an unrelated open panel.
3. Group automatic and manual captures independently, both enabled by default for each URL group.
   Outside a configured URL group, authorized manual capture uses the enabled grouping default.
   Automatic collection still requires a matching group under STAT-05.
   Without a reliable identity, eligible evidence MUST remain available at parent level. Grouping choices MUST
   preserve existing associations and MUST NOT enable automatic collection when it is off.

**Rationale**

A case can include several alerts from the same rule. A document ID distinguishes their evidence.
An analyst can rename a section without changing the source attribution.

## STAT-05: Capture visible fields automatically

**Release:** v1.2 · **MoSCoW:** Must · **Depends on:** `STAT-02`, `STAT-04`, `GRP-01`, `CAP-07` ·
**Trace:** item 40

**Statement**

1. Automatic capture defaults on per URL group. Require a live, authorized and active top-level document in the
   focused window and a unique active stash with the matching GRP-01 record identity.
   Different Kibana cases and individual alert flyouts MUST remain separate. Recheck access and identity on write.
2. Use STAT-02's ten ranked names plus explicit automatic names, subject to exclusions. Highlight-only overrides do
   not imply automatic capture. Observe visible candidates at authorization and after scrolling or content changes.
   On Kibana Security Cases, only visible fields from a single open alert detail table qualify.
   Ignore other case content, including the Alerts grid on Attachments. Manual capture remains available.
3. Append distinct pairs through the existing capture rules. Preserve existing pairs and allow new values per key.
   Remember removed and edited key-value combinations as stash-scoped digests so automation never restores them.
   Discard this memory with the stash. Manual capture remains available.
4. Successful automatic captures MUST count as activity. Show one CAP-07 success toast per nonempty batch and
   no confirmation prompt. Record `captureMethod = "automatic"` and the complete source location.
   Do not send history, stored values or other investigation data to the page.

**Rationale**

A foreground record check limits unattended capture to the investigation on screen. Remembering removed
combinations protects manual corrections while allowing new evidence under the same key.

## STAT-06: Transfer statistics

**Release:** v1.2 · **MoSCoW:** Must · **Depends on:** `STAT-01`, `STAT-03`, `PREF-01` ·
**Trace:** item 36

**Statement**

1. Provide dedicated JSON export and import in the statistics dashboard. Include the same object in every
   complete preferences export.
   Use [the v1 schema](../../src/SOCStash.Browser.Firefox/wwwroot/statistics-v1.schema.json)
   with `documentType` = `socstash-statistics`, `schemaVersion` = `1` and a `counts` array.
2. Transfer the retained UTC day, group UUID, exact field name or opaque query ID, query and automatic flags,
   optional alert and template names and positive count. The statistics object MUST NOT contain site patterns,
   aliases, hosts, URLs, field values, query bodies, stash contents or capture settings.
   Explain the sensitivity of names and usage before export. No network transfer is permitted.
3. Preserve UUIDs. Convert legacy group IDs deterministically to opaque UUIDs using only the ID.
   Resolve groups by identifier for standalone files and through the reviewed group mapping in complete files.
   Resolve queries by stable ID or an unambiguous template name, respecting reviewed renames.
   Keep unmatched records for inspection. Never infer a group from an alert, alias or list position.
4. Reject unsupported versions, malformed documents, unexpected or duplicate properties, duplicate day buckets,
   ambiguous mappings, future dates and invalid counts before any write. Exclude expired days on export and import.
   A bucket is unique by day, group, key, query flag, automatic flag and alert.
5. Present current and incoming row counts and require explicit acknowledgement of complete replacement.
   Never add to existing counts. An explicit empty history clears all counts. A missing section in older
   preferences MUST preserve existing history. Preserve collection settings and per-group capture controls.
   Reject stale reviews. Cancellation and failed writes MUST leave saved data unchanged.

**Rationale**

A reviewed snapshot can restore recommendations without double counting. UUIDs permit matching across transfers
without placing a list of visited sites in a standalone statistics file. Names still disclose operational context.
