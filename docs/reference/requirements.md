<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Requirements

## Implementation status

Select an ID for the requirement or a scenario link for its OpenSpec contract.
[The code map](code-map.md) lists owners and regression tests. The [roadmap](../../ROADMAP.md) lists proposals.

- **Implemented** means the current build supports the requirement in the documented scope.
- **Partial** means only part of the requirement has been implemented or verified.
  For example, capture assistance can show a group alias without its pattern (GRP-03 §3).
  Remaining checks include native permission prompts, editor teardown, multi-window delivery and macOS copy.
  See [Firefox checks](../how-to-guides/check-firefox-integration.md) for the manual procedure.

| Requirement | Scope                   | Status      | OpenSpec scenarios                |
| ----------- | ----------------------- | ----------- | --------------------------------- |
| [CAP-01]    | Site activation         | Partial     | [Sites]                           |
| [CAP-02]    | Manual selection        | Implemented | [Selection]                       |
| [CAP-03]    | Field detection         | Partial     | [Detection], [Assistance]         |
| [CAP-04]    | Click capture           | Partial     | [Detection], [Feedback]           |
| [CAP-05]    | Value fidelity          | Implemented | [Selection], [Detection]          |
| [SUB-01]    | Sub-stashes             | Implemented | [Sections]                        |
| [CAP-06]    | Field editing           | Partial     | [Editing]                         |
| [CAP-07]    | Delete, clear and undo  | Implemented | [Removal], [Feedback]             |
| [STASH-01]  | Stash list              | Implemented | [Stashes], [Groups]               |
| [STASH-02]  | Investigation isolation | Implemented | [Stashes]                         |
| [STASH-03]  | Active stash            | Implemented | [Stashes], [Selection]            |
| [STASH-04]  | Stash creation          | Implemented | [Stashes]                         |
| [STASH-05]  | Keyboard shortcut       | Implemented | [Stashes]                         |
| [STASH-06]  | Stash names             | Implemented | [Stashes]                         |
| [STASH-07]  | Expiry                  | Implemented | [Stashes]                         |
| [STASH-08]  | Pinning                 | Implemented | [Stashes]                         |
| [STASH-09]  | Stash deletion          | Implemented | [Stashes]                         |
| [STASH-10]  | Creation URL            | Implemented | [Stashes]                         |
| [GRP-01]    | Resume offers           | Partial     | [Resume]                          |
| [GRP-02]    | URL patterns and editor | Implemented | [Groups], [Sites], [Settings]     |
| [GRP-03]    | Group aliases and files | Partial     | [Groups], [Assistance]            |
| [GRP-04]    | Group layouts           | Partial     | [Groups], [Sidebar]               |
| [USE-01]    | Sidebar                 | Partial     | [Sidebar], [Stashes]              |
| [USE-02]    | Copy a field or pair    | Partial     | [Copy]                            |
| [USE-03]    | Copy all                | Implemented | [Copy]                            |
| [TPL-01]    | Query templates         | Implemented | [Queries], [Adapters], [Query UI] |
| [TPL-02]    | Language filtering      | Implemented | [Queries], [Languages]            |
| [TPL-03]    | Query transfer          | Implemented | [Queries]                         |
| [LANG-01]   | Language pools          | Implemented | [Languages]                       |
| [LANG-02]   | Pool defaults           | Implemented | [Languages]                       |
| [LANG-03]   | Group assignments       | Implemented | [Languages], [Groups]             |
| [LANG-04]   | Stash overrides         | Implemented | [Languages], [Queries]            |
| [PREF-01]   | Preferences transfer    | Implemented | [Settings], [Transfer]            |
| [BIND-01]   | Firefox site access     | Partial     | [Sites]                           |
| [BIND-02]   | Firefox sidebar         | Partial     | [Stashes], [Copy]                 |
| [BIND-03]   | Firefox tab events      | Partial     | [Resume], [Stashes]               |
| [PLAT-01]   | Output registry         | Implemented | [Adapters], [Detection]           |
| [PLAT-02]   | Elastic and Kibana      | Implemented | [Adapters], [Detection], [Resume] |
| [WF-01]     | Investigation notes     | Implemented | [Notes]                           |
| [WF-02]     | Analysis templates      | Implemented | [Reports], [Groups], [Report UI]  |
| [WF-03]     | Analysis transfer       | Implemented | [Reports]                         |
| [WF-04]     | Bookmarks               | Implemented | [Reports]                         |
| [WF-05]     | Bookmark naming         | Implemented | [Reports]                         |
| [STAT-01]   | Local history           | Implemented | [Assistance]                      |
| [STAT-02]   | Field highlighting      | Implemented | [Assistance]                      |
| [STAT-03]   | Query suggestions       | Implemented | [Assistance], [Queries]           |
| [STAT-04]   | Alert attribution       | Implemented | [Assistance], [Sections]          |
| [STAT-05]   | Automatic capture       | Implemented | [Assistance], [Detection]         |
| [STAT-06]   | Statistics transfer     | Implemented | [Transfer], [Settings]            |

[CAP-01]: #cap-01-activation-on-configured-sites
[CAP-02]: #cap-02-selection-capture-with-field-name-prompt
[CAP-03]: #cap-03-field-detection-and-highlighting
[CAP-04]: #cap-04-click-capture-of-a-detected-key-value-pair
[CAP-05]: #cap-05-accumulation-and-non-interpretation
[SUB-01]: #sub-01-organize-fields-in-sub-stashes
[CAP-06]: #cap-06-edit-a-key-or-value
[CAP-07]: #cap-07-delete-pairs-clear-a-stash-and-deletion-toasts
[STASH-01]: #stash-01-multiple-stashes-visible-at-once
[STASH-02]: #stash-02-parallel-investigations-are-isolated
[STASH-03]: #stash-03-selecting-the-active-stash
[STASH-04]: #stash-04-creating-a-stash
[STASH-05]: #stash-05-keyboard-shortcut-for-a-new-stash
[STASH-06]: #stash-06-naming-a-stash
[STASH-07]: #stash-07-automatic-removal-of-temporary-stashes
[STASH-08]: #stash-08-pinning-a-stash
[STASH-09]: #stash-09-deleting-a-stash
[STASH-10]: #stash-10-creation-url-as-a-stash-property
[GRP-01]: #grp-01-offer-to-resume-a-stash-on-return-to-its-site
[GRP-02]: #grp-02-grouping-stashes-by-url-pattern
[GRP-03]: #grp-03-group-aliases
[GRP-04]: #grp-04-group-display-modes
[USE-01]: #use-01-stash-view-in-the-browser-sidebar
[USE-02]: #use-02-click-to-copy-a-key-value-pair
[USE-03]: #use-03-copy-every-pair-of-a-stash
[TPL-01]: #tpl-01-create-save-and-copy-query-templates
[TPL-02]: #tpl-02-filter-templates-by-the-active-stashs-group-language-pool
[TPL-03]: #tpl-03-import-and-export-query-templates
[LANG-01]: #lang-01-manage-language-pools-and-select-an-active-stash-language
[LANG-02]: #lang-02-set-the-default-language-of-a-pool
[LANG-03]: #lang-03-assign-a-language-pool-to-a-url-group
[LANG-04]: #lang-04-inherit-and-override-a-stashs-query-language
[PREF-01]: #pref-01-import-and-export-all-preferences
[BIND-01]: #bind-01-firefox-binding
[BIND-02]: #bind-02-firefox-sidebar-and-clipboard-binding
[BIND-03]: #bind-03-firefox-tab-observation-binding
[PLAT-01]: #plat-01-adapter-contract-and-output-format-registry
[PLAT-02]: #plat-02-elastic-and-kibana-reference-adapter
[WF-01]: #wf-01-keep-investigation-notes
[WF-02]: #wf-02-analysis-templates
[WF-03]: #wf-03-transfer-of-analysis-templates
[WF-04]: #wf-04-per-stash-bookmarks
[WF-05]: #wf-05-optional-name-prompt
[STAT-01]: #stat-01-group-usage-history
[STAT-02]: #stat-02-highlight-frequently-captured-fields
[STAT-03]: #stat-03-suggest-query-templates
[STAT-04]: #stat-04-attribute-captured-evidence-to-verified-alerts
[STAT-05]: #stat-05-capture-visible-fields-automatically
[STAT-06]: #stat-06-transfer-statistics

[Sites]: ../../openspec/specs/firefox-site-activation/spec.md
[Selection]: ../../openspec/specs/selection-capture/spec.md
[Detection]: ../../openspec/specs/detected-pair-capture/spec.md
[Stashes]: ../../openspec/specs/analyst-stashes/spec.md
[Sections]: ../../openspec/specs/sub-stashes/spec.md
[Editing]: ../../openspec/specs/pair-editing/spec.md
[Removal]: ../../openspec/specs/pair-removal/spec.md
[Feedback]: ../../openspec/specs/toast-feedback/spec.md
[Groups]: ../../openspec/specs/stash-groups/spec.md
[Resume]: ../../openspec/specs/stash-resume/spec.md
[Sidebar]: ../../openspec/specs/sidebar-rendering/spec.md
[Copy]: ../../openspec/specs/pair-copy/spec.md
[Queries]: ../../openspec/specs/query-templates/spec.md
[Query UI]: ../../openspec/specs/query-templates/spec.md#scenario-write-a-query-after-a-stash-expires
[Languages]: ../../openspec/specs/language-pools/spec.md
[Settings]: ../../openspec/specs/sidebar-preferences/spec.md
[Adapters]: ../../openspec/specs/query-adapters/spec.md
[Notes]: ../../openspec/specs/stash-notebook/spec.md
[Reports]: ../../openspec/specs/outcome-workflows/spec.md
[Report UI]: ../../openspec/specs/outcome-workflows/spec.md#scenario-write-or-edit-a-reusable-report
[Assistance]: ../../openspec/specs/capture-insights/spec.md
[Transfer]: ../../openspec/specs/statistics-transfer/spec.md

## Requirement definitions

### Conventions

- **Keywords** per RFC 2119: MUST, MUST NOT, SHOULD, SHOULD NOT, MAY.
- **Priorities** per MoSCoW: Must, Should, Could, Won't.
- **IDs are immutable.** A deprecated requirement keeps its ID and is marked deprecated; IDs are
  never reused.
- **Vendor neutrality.** Groups other than `BIND` and `PLAT` are vendor-agnostic and MUST NOT name
  browser brands, browser specific behaviour (e.g. extension API names, manifest keys, or storage
  keys), SIEM names, SIEM-specific behaviour (like e.g. APIs, manifest keys, permission model, and
  pattern language). Where a `BIND-*` block cannot express a distinction the `CAP-*` block requires,
  the binding MUST widen the platform-level match and the runtime check MUST narrow it.
- **Read-only constraint.** The extension MUST NOT write to the host page: no DOM mutation, no
  programmatic clicks, no synthetic events, no auto-scrolling, and no triggered navigation.
  Everything the extension draws is extension-owned (shadow-root isolated).
- **Two ordering values per pair.** `seq` is the immutable capture sequence. `position` is the
  user-visible, contiguous display number, assigned and maintained by the extension; the user never
  sets it. Defined in `CAP-07 §5`.
- **Traceability.** Every requirement names the original wish-list item it derives from.
  Requirements without a trace line are marked as derived.
- **"Stash view".** The extension-owned document rendered in the browser's sidebar surface
  (`USE-01`). Wherever `CAP-06`, `CAP-07`, `STASH-01`, or `STASH-06` say "the sidebar" or "the stash
  view", this is the surface meant. The stash view is a _view_: it never captures and never reads
  host-page content.
- **"Group".** A user-visible collection of stashes defined by exactly one URL pattern in the
  `CAP-01` entry format (`GRP-02 §1`). A group is configuration plus a derived view; it never stores
  stash membership.
- **"Unassigned".** The single group holding stashes whose `creationUrl` is `null` or matches no
  pattern (`GRP-02 §6`). It has no pattern and no alias.
- **"Query template".** A locally saved name with one or more language-specific source bodies, distinct from the
  resolved query text produced for a single copy action (`TPL-01`). Template import and export
  exchange only these source fields in a separate document (`TPL-03`).
- **"Registered language".** A query language identified by an ID in the current `PLAT-01`
  registry. A **language pool** is a user-managed, named set of language IDs, not a provider of
  query syntax or formatters (`LANG-01`). A pool default belongs to that pool (`LANG-02`).
- **"Effective stash language".** The stash's eligible explicit override, otherwise its assigned
  pool's current default, otherwise no language (`LANG-04`).

#### Stash record

| Field                | Rule                                                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `stashId`            | immutable, assigned at creation, never reused                                                                         |
| `name`               | optional, editable by the analyst, initially from a case under STASH-04 §2                                            |
| `createdAt`          | immutable                                                                                                             |
| `creationUrl`        | the stash's site; full URL minus userinfo, `null` if unrecorded; changeable only by explicit user action (`STASH-10`) |
| `creationUrlSource`  | `observed` \| `user`; set with `creationUrl` (`STASH-10 §1`, `§6`)                                                    |
| `groupId`            | **not stored** - derived from `creationUrl` and the group patterns on every evaluation (`GRP-02 §3`)                  |
| `languageOverrideId` | nullable registered language ID, default `null`; stores an explicit choice, not an inherited language (`LANG-04`)     |
| `lastActivityAt`     | updated by every activity (`STASH-07 §3`)                                                                             |
| `pinned`             | boolean, default `false` (`STASH-08`)                                                                                 |
| `counter`            | next `seq` = counter + 1 (`CAP-07 §5`)                                                                                |
| `pairs`              | ordered by `seq`                                                                                                      |

Query templates, picker choices, and resolved queries are not stash record fields (`TPL-01`).
The visible template list (`TPL-02`), available override choices (`LANG-01`), and effective stash
language (`LANG-04`) are derived, not stored on the stash.

### CAP-01: Activation on configured sites

**MoSCoW:** Must · **Depends on:** - · **Trace:** item 1

> _Original:_ "Plugin is active only on user configurable websites/domains."

**Statement**

1. **Inertness.** On unconfigured hosts and hosts without current access the extension MUST NOT
   run page scripts. On an explicitly configured and granted host a minimal URL checker MAY run
   on other routes. Outside an exact allowlist match the extension MUST NOT inspect page content,
   detect fields, capture data or render page UI. A route change MUST invalidate page interaction
   immediately and remove any existing capture UI.
2. **Source of truth and ownership.** The allowlist MUST be stored in extension-owned persistent
   settings, MUST be maintained exclusively through the extension's own UI, and MUST be evaluated at
   runtime by the extension. Host access sufficient to instrument an entry MUST additionally be held
   per entry; where the allowlist and the host access disagree, the **runtime check wins**.
3. **Entry forms.**
    - _Pattern entry_: `<scheme>://<host>[:<port>]/<path>`. `*` MAY appear anywhere in the path, including
      mid-path and multiple times, but only as `*` or `*.`-prefix in the host. The path component
      MUST be matched against **path + query string including `?`**; the fragment MUST be ignored.
    - _Host shorthand_: a bare host MUST expand to two entries, `https://*.<host>/*` and
      `http://*.<host>/*`.
4. **Scheme restriction.** Only `http` and `https` entries MAY be created. Any other scheme MUST be
   rejected at input with an inline error and MUST NOT create an entry.
5. **Matching.** A URL is allowed if at least one entry matches it. Scheme and host MUST match
   case-insensitively. Path and query MUST match case-sensitively. An explicit port MUST match
   the effective port, including the default for the scheme. An omitted port imposes no restriction.
6. **Activation without reload.** Adding an entry MUST (a) acquire the host access for that entry,
   (b) instrument the entry's URLs for future documents, and (c) activate documents already open at
   a matching URL. Removing an entry MUST de-instrument it and release the host access it required.
   No page reload MUST be required for either direction.
7. **First run.** The allowlist MUST start empty. An "Enable on this site" action MUST be available
   in the sidebar/popup.
8. **Management surface.** The settings list MUST support: add current site, add by pattern, remove,
   import, and export. There MUST NOT be a pause toggle. There MUST NOT be an entry-count limit.
9. **Import validation (structural).** A schema for the export/import document MUST be shipped with
   the extension and versioned; the document root MUST carry `schemaVersion`. An imported file MUST
   be validated against the matching schema **before any change is applied**.
10. **Invalid-file rejection.** A file failing schema validation MUST be ignored **in full** - no
    entry added, removed, or modified - and an error MUST be shown to the user, naming the failing
    location when the validator reports one. A file whose `schemaVersion` is newer than the extension
    supports MUST be rejected with a distinct "created by a newer version" error.
11. **Per-entry validity.** Within a schema-valid file, entries that are semantically invalid
    (non-`http(s)` scheme, malformed pattern) MUST be skipped, exact duplicates ignored, and valid
    entries merged. The outcome MUST report counts: imported / skipped / duplicates. Import MUST NOT
    require host access as a precondition, and MUST NOT fail for lack of it; entries without host
    access land in the §13 state. Standalone import MUST preview proposed additions, existing
    access for each addition, skips and duplicate counts before saving. Cancel MUST leave the list
    and registrations unchanged. Confirm MUST recheck the proposed outcome and request a fresh
    confirmation if it changed. Import MUST NOT request Firefox access.
12. **Export.** Export MUST emit a document conforming to the same schema, so that export→import is
    lossless.
13. **Absent or revoked host access.** An entry whose host access is absent, denied, or revoked MUST
    be retained and shown as inactive with a re-grant action; no capture MUST occur until it is
    re-granted. The entry MUST NOT be deleted, and MUST NOT be silently demoted to "working" on the
    strength of an installation-time grant alone.
14. **Derived activation state.** Activation and instrumentation MUST be reconstructible from the
    allowlist plus the currently held host access at every startup. Instrumentation MUST NOT be
    authoritative persisted state: a registration that does not correspond to a current entry with
    current host access MUST NOT survive a reconciliation.
15. **Conformance.** A conforming implementation MUST satisfy this block and exactly one `BIND-*`
    block. No `BIND-*` block MAY relax §1, §2, §5, or §13.

**Rationale:** Vendor consoles can switch tenants or records without loading another document.
Checking the URL on authorized hosts lets capture follow those changes while preserving limits on
content access. Rebuilding registrations at startup removes stale access.

**Parameters**

| Parameter                | Default                                                                        | Reason                                                                    |
| ------------------------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Wildcard semantics       | `*` = any char sequence, incl. `/` and `?`                                     | Mirrors host pattern path behaviour, so UI documentation and engine agree |
| Trailing-wildcard hint   | explain extra query parameters for patterns without a final `*`                | Uses the draft alone without reading tab URLs                             |
| Default allowlist        | empty                                                                          | No silent activation, e.g. on a local install                             |
| Import mode              | validate → merge, duplicates ignored, invalid entries skipped, counts reported | Non-destructive; replace-all would be a separate explicit action          |
| Schema asset             | shipped, versioned; `schemaVersion` mandatory at root                          | Validation must not depend on the extension's own version string          |
| Case sensitivity         | scheme/host insensitive, path/query sensitive                                  | Query values are tokens; hostnames are not                                |
| Entry limit              | none                                                                           | Human-managed list; a cap would only obstruct                             |
| Grant granularity        | per entry; host-wide where the host cannot narrow                              | The runtime check must be able to narrow, so the grant may be wider       |
| Absent/revoked access    | inactive + re-grant action                                                     | Silent failure is the worst outcome                                       |
| Existing tabs on add     | activated, no reload                                                           | Otherwise "no reload required" is false                                   |
| Instrumentation lifetime | derived, rebuilt each startup                                                  | Registration must never outlive its justification                         |

### CAP-02: Selection capture with field-name prompt

**MoSCoW:** Must · **Depends on:** `CAP-01`, `STASH-01`, `STASH-03` ·
**Trace:** item 2

> _Original:_ "Capture information by holding a modifier key (e.g. ALT) and selecting any text on a
> website. User is asked for a field name and selected text is stored as value."

**Statement**

1. **Trigger.** The flow MUST start when the configured modifier is held at the start of a selection
   gesture and the gesture yields a non-empty selection. Without the modifier, the gesture MUST
   remain an ordinary selection.
2. **One value per gesture.** A selection MAY span multiple elements; its entire content MUST be
   captured as **exactly one** value, producing **exactly one** pair. A selection MUST NOT ever
   yield several pairs.
3. **Value fidelity.** The stored value MUST be the complete content the user visually selected, in
   reading order, with no visible part omitted. _How that content is obtained - in particular for
   selections intersecting rendered form controls or widgets - is an implementation decision and is
   deliberately not specified here_.
4. **Normalisation.** The value MUST be normalised by trimming leading and trailing whitespace only.
   Internal whitespace, tabs, and newlines MUST be preserved verbatim; no collapsing MUST occur. A
   value empty after trimming MUST abort without prompting and without storing.
5. **Size cap.** A value exceeding 8 KiB (UTF-8) MUST NOT be stored and MUST NOT be truncated. The
   prompt MUST stay open with an error, saving MUST be blocked, and the capture MUST be dismissible.
   No pair MUST be stored.
6. **Prompt.** An extension-owned overlay input MUST be anchored to the selection and MUST show a
   truncated single-line preview of the value. `Enter` saves, dismissal discards the capture
   entirely. The prompt MUST NOT pre-fill or guess a key.
7. **Key rules.** Trimmed at both ends; ≤128 characters; internal spaces are permitted, while other
   whitespace is rejected inline with saving blocked. Empty MUST NOT be saved. Duplicate keys MUST be permitted.
8. **No key inference.** The key MUST come only from user input in this path. The extension MUST NOT
   derive it from surrounding labels, `name`, or `id` attributes - that is `CAP-04`'s path.
9. **Ordering.** Each pair MUST receive the next `seq` and the last `position` (`CAP-07 §5`).
10. **Metadata.** `captureTimestamp`, `sourceUrl`, `pageTitle`, `captureMethod = "selection"`, and
    `declaredType` where the source exposes one (`CAP-05 §5`).
11. **Field name suggestions.** After trusted, nonblank input, offer up to ten distinct keys starting
    with that text, ignoring case. Search retained stashes in the active stash's configured URL group only
    when the current authorized page belongs to that same group. Suggestions MUST exclude stored values and
    remain private from page scripts. Hide stale results when the group changes and recheck before insertion.
    Arrow keys highlight a choice. Enter on a highlighted choice or a pointer selection inserts the name.
    Enter without a highlighted choice saves the typed name. Escape dismisses the list before the prompt.
    No name is preselected and a failed lookup MUST leave free typing available.
12. **Storage.** On save the pair MUST be appended to the active stash, whose name MUST be stated in
    the website toast even when the sidebar is closed (`CAP-07 §6–10`).
    An exact duplicate within that stash (same key and same trimmed value)
    MUST reuse the pair under `CAP-04 §6` and `SUB-01`. Pairs in other stashes MUST NOT be
    consulted (`STASH-02 §4`).

**Rationale:** The prompt exists only because the key is unknown; preserving spaces allows recognizable
field labels, and capturing everything the user selected is what makes a capture
trustworthy without review.

**Parameters**

| Parameter                | Default                                                 | Reason                                                               |
| ------------------------ | ------------------------------------------------------- | -------------------------------------------------------------------- |
| Selection modifier       | `Ctrl`                                                  | Hold when starting a selection gesture                               |
| Modifier latching        | latched at gesture start; early release still completes | Releasing mid-gesture is the commonest fumble                        |
| Keyboard alternate       | `Ctrl+Shift+X` on the live selection                    | Keyboard-only alternative to modifier drag                           |
| Value cap                | 8 KiB, hard abort                                       | Covers stack traces; stops an accidental select-all bloating storage |
| Oversize UX              | prompt stays open, error shown, saving blocked          | Closing would read as a successful capture                           |
| Key max length           | 128 characters                                          | Bounds UI width and query insertion size                             |
| Key whitespace           | spaces allowed internally, other whitespace rejected    | Preserve labels while keeping keys on one line                       |
| Dismiss on click-outside | discard, same as explicit dismissal                     | Consistent transient UI                                              |

**Exact duplicate.** Reuse the pair in the same stash, just as a click does.

**Selection notes**

1. **Selections intersecting form controls.** Use selected live text in supported controls.
   See [selection capture](../../openspec/specs/selection-capture/spec.md).
2. **Multi-line values.** Trim-only normalisation preserves newlines from block elements, which
   conflicts with single-line paste into a query field. Resolution belongs to `USE-01` / `PLAT-01`.
3. **Selection over a candidate.** A selection lying exactly on a `CAP-03` candidate uses this path
   (key prompted). Confirmed consistent with `CAP-04 §1`.

### CAP-03: Field detection and highlighting

**MoSCoW:** Must · **Depends on:** `CAP-01`, read-only constraint · **Trace:**
item 3

> _Original:_ "When ALT is pressed, highlight potential selection candidates (Discover, alert table
> cells, event detail flyout, where field/value pairs like `event.id 3` are visible)."

**Statement**

1. **Trigger.** Holding the configured modifier without a preceding selection gesture MUST trigger a
   candidate scan and a highlight per detected pair. Releasing the modifier MUST remove all
   highlights immediately.
2. **Highlight surface.** Highlights MUST be extension-owned elements layered above the page. The
   extension MUST NOT mutate page-owned DOM, inject stylesheets, or scroll the page.
3. **Candidate definition.** A candidate is a rendered label plus the value element associated with
   it. A candidate MUST carry exactly one label and one value element; detection MUST NOT produce a
   candidate covering several pairs.
4. **Association precedence.** The key MUST be the label the page explicitly associates with the
   value element; proximity MUST be used only when no explicit association exists. First hit wins:
    1. explicit association declared by the page (`label[for]` → the element with that `id`);
    2. implicit association (control nested inside its label);
    3. accessibility-labelled association (`aria-labelledby`);
    4. proximity - a label element immediately preceding the control, within 2 sibling levels. A
       value element with no resolvable label MUST NOT become a candidate. _The concrete mechanism
       for each step is an implementation decision._
5. **Value source.** The value MUST be the content currently displayed for that element - never the
   initial value as authored in the markup. The `name` and `id` attributes MUST NOT be used as the
   key, even when they equal the label text.
6. **Highlight geometry.** Each candidate MUST render an outline over the label and the value
   element. When the two regions are contiguous, one outline MUST encompass both; when they are
   separated by more than 32 px, two outlines MUST be rendered belonging to the same click target.
   For a profile that associates cells with a column header, the header MUST have a separate
   outline and only each value MUST act as its pair's click target. A header alone MUST NOT select a row.
7. **Candidate scope.** Scanning MUST be limited to the currently rendered viewport. Labels and
   values inside result tables, record/detail views, and key-value lists MUST all be eligible. Link
   values MUST remain eligible.
8. **Detection order.** Site-profile rules MUST take precedence over heuristics for matching URLs; a
   profile miss MUST fall back silently. Detection MUST NOT prompt, block the page, or alter page
   behaviour.
9. **Snapshot and refresh.** Candidates MUST be snapshotted at modifier press; while held, the
   extension MUST re-scan on DOM change observation (read-only, debounced to 100 ms).
10. **Empty values.** A pair whose value is empty or empty-after-trimming MUST NOT receive a
    highlight.
11. **No candidates.** No candidate → no UI, no message.
12. **No splitting.** A value containing delimiters (`4, 5, 6`) MUST be treated as one value and MUST
    NOT be decomposed into further candidates.
13. **Budget.** Extension discovery MUST complete within 50 ms on a layout-settled fixture and yield
    ≤500 candidates; traversal depth ≤12, label search ≤2 sibling levels. Browser style and layout
    work caused by a dirty page MUST be measured separately and is excluded from that discovery budget.
    The budget does not guarantee end-to-end latency on a page requiring layout. Exceeding the cap
    MUST truncate the candidate set, not degrade scan time.
14. **Profiles are data.** Profiles MUST be declarative (URL pattern → structural selectors) and MUST
    NOT contain executable logic. The platform requirements define which profiles ship.
    For a matched profile, the depth limit in §13 starts at its structural container. The time
    and candidate limits apply across all profiles and ordinary detection together.
15. **Re-anchoring.** Highlights MUST re-anchor on scroll and resize, throttled to one animation
    frame; highlights whose target leaves the viewport MUST be removed.

**Rationale:** Explicit association declared by the page is more reliable than any heuristic, so it
is primary and proximity is the last resort; forbidding attribute-derived keys keeps the key
identical to what the user reads.

**Parameters**

| Parameter               | Default                                                        | Reason                                                                           |
| ----------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Association order       | explicit → implicit → accessibility → proximity                | Explicit declaration is unambiguous; proximity is the only heuristic left        |
| Proximity radius        | 2 sibling levels                                               | Covers label/value siblings; wider produces false pairs                          |
| Split-outline threshold | 32 px                                                          | Below this one box reads as a unit; above, a union box would cover half the page |
| Scan scope              | viewport only                                                  | Off-screen content is not capturable                                             |
| Re-scan debounce        | 100 ms                                                         | Tables re-render in bursts                                                       |
| Scan budget             | ≤50 ms after layout settles, ≤500 candidates                   | Bounds extension work without claiming browser layout latency                    |
| Traversal depth         | ≤12                                                            | Deep wrapper chains add cost without pairs                                       |
| Overlap resolution      | smallest candidate wins                                        | Most specific pairing is intended                                                |
| Layering                | top of the extension's own stacking context, fixed positioning | Above page content without touching it                                           |
| Profile precedence      | longest literal URL prefix → specificity → document order      | Deterministic, no user arbitration                                               |

**MVP capture scope**

Manual selection, detection and click capture (`CAP-02` through `CAP-04`) MUST include accessible
open shadow roots in the authorized top-level document. Traversal MUST be read-only and share the
document scan limits. Frames, closed shadow roots and opaque widgets are outside MVP scope.

**Detection notes**

1. **Ambiguous association.** Two labels resolving to one value (or the reverse) → candidate
   discarded, no intermediary UI.
2. **Navigation suppression.** Suppressing link navigation on modifier+click. _Suggested: allowed -
   no page state changes._
3. **Column-header keys.** Recognize unambiguous table headers and supported result grids.
   See [detected pairs](../../openspec/specs/detected-pair-capture/spec.md).
4. **Frequent-field highlight.** See `STAT-02` for overlay and chooser behavior.

### CAP-04: Click capture of a detected key-value pair

**MoSCoW:** Must · **Depends on:** `CAP-01`, `CAP-03`, `STASH-03` ·
**Trace:** item 4

> _Original:_ "Clicking a highlighted field stores the key-value pair in the stash table
> (`event.id` → `3`), with the key being the field name, so the user is no longer asked for a field
> name."

**Statement**

1. **Precondition.** A pair MUST have been identified by `CAP-03` and exposed as a single click
   target. One click MUST produce exactly one pair.
2. **Trigger.** The configured modifier MUST be held at click time. Highlights MUST NOT persist after
   release, so a click without a held modifier MUST NOT trigger click capture. Independent
   automatic observation under `STAT-05` MUST preserve the authorization rules of `CAP-01`.
3. **Key extraction.** Key = text of the resolved label, trimmed at both ends, with exactly one
   trailing `:` removed; internal `.` and `_` preserved. The key MUST NOT be prompted for, and MUST
   NOT be taken from `name`/`id`.
4. **Value.** The value MUST be the currently displayed content (`CAP-03 §5`), then the trim-only
   normalisation and the 8 KiB cap from `CAP-02 §4–5`, including its abort behaviour: oversize MUST
   NOT be stored, MUST NOT be truncated, MUST produce an error notice.
5. **Empty values.** Empty or empty-after-trimming values MUST NOT be captured: the click MUST be a
   no-op with a brief notice, and `CAP-03 §10` MUST suppress the highlight.
6. **Duplicates and ordering.** Pairs MUST be appended with the next `seq` and the last `position`
   (`CAP-07 §5`). An exact duplicate MUST reuse the existing pair and notify the analyst. A verified
   source can add provenance and a section link under `SUB-01`. Other stashes MUST NOT be consulted.
7. **Granularity.** The unit MUST be the pair, never the row. On overlap the smallest candidate MUST
   win. A click MUST NOT capture adjacent pairs.
8. **Confirmation.** A website toast MUST identify the key, value and destination stash without
   moving focus or requiring the sidebar (`CAP-07 §6–10`). Keep detected targets available for
   the next click while Ctrl remains held. Do not wait for the previous confirmation to expire.
9. **Read-only.** No clause may write to the page; capture MUST read only rendered content.
10. **Metadata.** `captureTimestamp`, `sourceUrl`, `pageTitle`, `captureMethod = "click"`,
    `declaredType` where available (`CAP-05 §5`).
11. **Profiles.** Where a site profile supplies detection rules, those MUST win for that URL and MUST
    fall back silently.

**Rationale:** Removing the prompt is only safe when the key is authoritative - hence label-derived
keys, the ban on attribute-derived keys, suppression of uncapturable highlights, and an explicit
notice instead of a silent failure.

**Parameters**

| Parameter             | Default                                           | Reason                                                              |
| --------------------- | ------------------------------------------------- | ------------------------------------------------------------------- |
| Highlight lifetime    | only while modifier held                          | Prevents stale overlays and accidental double-capture               |
| Post-capture state    | highlight while the modifier stays down           | Allow consecutive clicks on different rows                          |
| Trailing colon        | strip exactly one                                 | A second colon may belong to the label                              |
| Empty-value highlight | not rendered                                      | No dead click targets                                               |
| Oversize handling     | error notice, nothing stored                      | Truncating would silently corrupt the query field                   |
| Notice duration       | 5 s                                               | Readable at a glance, non-blocking                                  |

**Duplicate policy.** Append or reuse an identical pair under SUB-01. Preserve distinct values.

**MVP capture scope**

Click capture follows the top-level document and open shadow root scope in `CAP-03`.

**Open points**

1. **Ambiguous association.** Discard, no UI (`CAP-03` detection note 1).

### CAP-05: Accumulation and non-interpretation

**MoSCoW:** Must · **Depends on:** `CAP-02`, `CAP-03`, `CAP-04` · **Trace:**
item 5

> _Original:_ "Store multiple variable values during analysis for an alert, usable later in queries."

**Statement**

1. **Accumulation.** Pairs MUST accumulate in the active stash across an unlimited number of
   captures. There MUST NOT be a pair-count limit.
2. **One pair per gesture.** Each selection MUST append exactly one pair (`CAP-02`); each click on a
   candidate MUST append exactly one pair (`CAP-04`). A gesture MUST NOT append zero pairs silently,
   nor more than one. `STAT-05` automatic collection operates independently of a gesture and
   MAY collect several eligible fields as individual pairs.
3. **No merging.** Distinct captures MUST NOT be combined into one value, even under an identical
   key. `event.id` → `3` followed by `event.id` → `4` MUST remain two pairs; `event.id` → `3, 4` MUST
   NOT be produced.
4. **No splitting.** A value that appears to contain a list MUST be stored verbatim as one value
   (`"4, 5, 6"` stays `"4, 5, 6"`). The extension MUST NOT split on any delimiter, whitespace
   pattern, or regex.
5. **No coercion, but type is recorded.** Values MUST be stored as strings with no interpretation: no
   numeric, boolean, or date parsing, no reformatting, no unit conversion, and no reordering. Where
   the source exposes a data type for a captured value, that original type MUST be recorded in the
   pair's metadata as `declaredType`: the raw declared form plus exactly one normalised category
   (`text`, `number`, `boolean`, `date`, `unknown`). `declaredType` MUST NOT be used to alter,
   validate, or coerce the stored value. Only unambiguous declarations for that field qualify.
   Never infer the type from a field name or its contents. When no type is exposed, `declaredType`
   MUST be `unknown` and MUST NOT be displayed. Template output follows `TPL-01 §7`.
6. **Deduplication.** For an exact match within one stash, reuse the pair instead of appending one.
   Record verified origins and links under `SUB-01` without increasing usage counts. Notify on manual capture.
   Automatic scans MUST respect removals, edits and detached links without repeating notices.
7. **Query usability.** Pairs accumulated here MUST be individually addressable and selectable for
   query output (`USE-01`). "Usable later in queries" MUST NOT imply pre-processing at capture time.

**Rationale:** Triage means collecting many fragments over minutes; auto-splitting or type coercion
produces pairs the analyst never saw, while recording the declared type preserves information
without inventing it.

**Parameters**

| Parameter                  | Default                                                   | Reason                                                  |
| -------------------------- | --------------------------------------------------------- | ------------------------------------------------------- |
| Pair count limit           | none                                                      | Triage volume is unpredictable; a cap only obstructs    |
| Merging across captures    | forbidden                                                 | Silent combination destroys provenance of each fragment |
| Delimiter splitting        | forbidden                                                 | `"4, 5, 6"` may be one identifier elsewhere             |
| Type coercion              | none; all values are strings                              | Prevents `007` → `7` corruption                         |
| `declaredType` categories  | `text`, `number`, `boolean`, `date`, `unknown` + raw form | Small enough to be useful, lossless enough not to guess |
| `declaredType` when absent | `unknown`, not displayed                                  | No fabricated type                                      |
| Duplicate scope            | within one stash only                                     | Cross-stash duplicates are legitimate (`STASH-02 §4`)   |

**Duplicate handling.** Reuse the pair and preserve its verified origins. Only unlinking creates an independent copy.

**Open points**

1. **Retention interaction.** Retention applies to stashes, never to individual pairs - `STASH-07`.
   _Suggested: confirmed; pair count is unbounded._

### SUB-01: Organize fields in sub-stashes

**Trace:** derived.

1. **Ownership.** The parent stash MUST persist its ordered sections, identities, names, expansion state,
   field memberships and capture sources together. Sections MUST NOT nest or expire separately. They share
   the stash's Notes, templates, bookmarks and numbering. The switcher lists only parents.
2. **Identity.** Associate a field only with a verified alert in the matching investigation under
   [STAT-04] and [STAT-05]. If uncertain, save eligible fields at parent level.
   Manual sections are available in any stash. Section names MAY repeat and MUST NOT act as identifiers.
3. **Sharing.** Moving changes only the chosen membership. Linking MUST preserve the others. A shared
   field has one sequence and edits apply everywhere. Removing the last link returns it to parent level.
   Automatic scans MUST respect manual placement. A different alert can establish a new link.
4. **Independence.** Only explicit Unlink creates an independent duplicate with a fresh sequence and
   position. Preserve source and time even if editing is cancelled. Existing references remain on the
   original. Explicit relinking of identical pairs combines memberships and origins and redirects Notes
   references to the selected survivor.
5. **Removal.** Before deleting a nonempty section, show counts and offer to keep exclusive fields at
   parent level, delete them or cancel. Preserve fields linked elsewhere. Warn about affected references,
   even for empty sections. Suppress automatic recreation of deleted alert sections until restored.
   Offer Undo for moves, membership changes and section deletion, rejecting stale evidence revisions.
6. **Reuse.** Copy all and template pickers MUST include each sequence once, including collapsed sections.
   Copy grouped repeats shared fields under each heading. Use global capture order within each section.
   Show all associated labels in value choices and preserve explicit choice for ambiguous query values.
7. **Controls.** Captured fields and section actions MUST share the stash menu's icon, type and divider styles.
   A field MUST move when dropped anywhere in another expanded section, including on an existing row,
   or on a collapsed heading. Section reordering MUST remain separate from field transfers.
   Field actions MUST use the same menu styles. Move, link and relink MUST reuse the field details summary.
   Show destinations and restorable alerts as keyboard-accessible buttons with icons and labels.
   Deletion dialogs MUST focus Cancel and distinguish destructive actions from keeping fields.
8. **Field details.** Distinguish the numbered field and value, sharing status and current sections from
   the original sources. Each source MUST label the capture time, method and available alert name and ID.
   The full URL MUST be selectable through an independent keyboard disclosure without navigating.
   Keep **Close** visible when scrolling long records.
9. **Naming.** New sub-stash, Rename and Create and move MUST focus the labeled name input and present
   a clear primary action and a separate Cancel button, including at the minimum sidebar width.
10. **Parent section.** With visible sub-stashes, show unassigned fields last under **Case level** for
    Kibana cases or **Ungrouped** elsewhere. Keep this section fixed. All section headings MUST share
    the compact parent label size and horizontal alignment, with disclosure controls beside any drag handles.
    Persist parent expansion, include it in Expand all and Collapse all, and expand on drop.
    Hide the empty parent heading except as a drop target. With no visible sub-stashes, show a flat list.
    The parent menu MUST copy unassigned fields in capture order or delete only those fields after
    confirmation, even when collapsed. Show the count and warn about affected Notes references.
    Preserve grouped fields. Reject stale confirmation and offer Undo after deletion.

### CAP-06: Edit a key or value

**MoSCoW:** Must · **Depends on:** `CAP-02`, `CAP-04`, `STASH-03` · **Trace:**
item 6

> _Original:_ "Double-click on the key or value to edit either the key or the value"

**Statement**

1. **Trigger.** A double click on the key or on the value of a pair in the stash view MUST enter edit
   mode for exactly that field. No modifier MUST be required. The gesture applies only to
   extension-owned UI; content in the page MUST remain unaffected.
2. **Scoping.** Only the field in edit mode MUST visually change. The other field of the pair, and
   every other pair, MUST remain static and visible. The editor MUST stay in its field's column.
   Save and Cancel MUST sit beside the input when they fit. Wrapped values keep their original row height
   when editing starts. Allow additional room for validation, duplicate prompts and accessible controls.
3. **Keyboard traversal.** While edit mode is active, `Tab` MUST save the current field's changes and
   move edit mode to the next field; `Shift+Tab` MUST save and move to the previous field. Traversal
   order MUST follow `position` order, visiting key then value within each pair. Traversal MUST wrap
   around within the same stash: after the last field, edit mode MUST move to the first field of the
   stash; before the first field, to the last. Focus MUST follow edit mode.
4. **Traversal failure.** If the current field's content violates §6 or §7, traversal MUST be
   blocked: the error MUST be shown on that field, edit mode MUST stay on it, and no move or wrap
   MUST occur.
5. **Exit.** Edit mode MUST be exitable without traversal, by `Enter` or `Esc` (§9), and MUST NOT trap
   focus in the stash view.
6. **Key rules.** An edited key MUST satisfy `CAP-02 §7` in full: trimmed at both ends, ≤128
   characters, internal spaces allowed, other whitespace rejected, and non-empty. A violation MUST be reported
   inline, MUST block saving,
   and MUST NOT discard the user's text silently.
7. **Value rules.** An edited value MUST be trimmed at both ends only (no internal collapsing,
   `CAP-02 §4`), MUST be non-empty after trimming, and MUST be subject to the 8 KiB cap. Exceeding
   the cap MUST be reported inline and MUST block saving without truncating.
8. **Duplicates on edit.** Saving MUST be blocked if the resulting key and trimmed value equal those
   of another pair in the same stash. A prompt MUST explain the duplication and offer exactly two
   actions: **Discard change** (revert this field to its previous text; both pairs unchanged) or
   **Delete this pair** (delete the pair being edited; the pre-existing pair remains). This deletion
   is final and MUST NOT offer undo. Include the reference warning under `WF-01 §5`. A duplicate
   MUST NOT be saveable by any route. Pairs in other stashes MUST NOT be considered.
9. **Commit and cancel.** `Enter` MUST save the field and exit edit mode for it. `Esc` MUST revert the
   field to the text it had at the start of this field's edit and exit edit mode for it. `Tab`/
   `Shift+Tab` save and move per §3.
10. **Focus loss.** Losing keyboard focus other than by traversal - pointer click elsewhere, focus
    moving to browser chrome, or the sidebar being closed - MUST save the field if its content is
    valid, otherwise revert it and show a notice. An invalid edit MUST NOT persist.
11. **Ordering.** A save MUST NOT change the pair's `position` or `seq`, and MUST NOT renumber other
    pairs. Deletion under §8 removes the pair and recomputes `position` per `CAP-07 §5`.
12. **Metadata.** `captureTimestamp`, `sourceUrl`, `pageTitle`, `captureMethod`, and `declaredType`
    MUST be preserved unchanged; a successful save MUST set `modifiedAt`. A save MUST count as
    activity for the stash (`STASH-07 §3`).
13. **Persistence.** A saved edit MUST be durable across reload and sidebar close, and visible in the
    stash view without manual refresh.
14. **Pinned stashes.** Editing MUST be permitted in pinned stashes exactly as in unpinned ones.
15. **Templates.** The pair editor MUST NOT show, pre-fill or preview template output. Substitution
    occurs only in the explicit template-copy flow (`TPL-01`). Templates bind to the exact keys
    currently stored in the stash. If renaming a key leaves no pair under the old key, a placeholder
    for that key MUST contribute zero characters as specified in `TPL-01`.
16. **User ordering prohibited.** The user MUST NOT be able to change display order, and the extension
    MUST NOT offer manual sorting. Display order is always `position` ascending, which the extension
    maintains itself (§11, `CAP-07 §5`).
17. **Interruption.** An edit that is open when another action begins - creating or deleting a stash,
    switching the active stash, or renaming a stash - MUST either be saved automatically when valid,
    or block that action with an error requiring the user to correct or abort the edit. An open edit
    MUST NOT be discarded silently.

**Rationale:** Keys come from page labels (`CAP-04 §3`) and will occasionally be wrong; editing in
place is the only correction path short of re-capturing, and keyboard traversal is what makes
correcting a dozen fields bearable without leaving the keyboard.

**Parameters**

| Parameter                  | Default                                                   | Reason                                                                             |
| -------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Trigger                    | double-click, no modifier                                 | The stash is extension-owned; no page gesture to disambiguate                      |
| `Enter`                    | save and exit                                             | Matches the rename editor (`STASH-06 §4`) and common in-place editing              |
| `Esc`                      | revert and exit                                           | The one way out that never persists anything                                       |
| Traversal                  | `Tab`/`Shift+Tab`, `position` order, key before value     | Predictable direction across the whole stash                                       |
| Traversal boundary         | wraps to the first / last field of the same stash         | Stash is a fixed working set; leaving it on boundary hides the natural next target |
| Focus loss (pointer/other) | save if valid, otherwise revert with notice               | Consistent with traversal saving, while never persisting invalid text              |
| Invalid content            | inline error, save blocked, no move                       | Silent reverting would look like a successful save                                 |
| Duplicate on edit          | blocked; two-action prompt                                | A stash must never silently contain an exact duplicate                             |
| Templates in editor        | never shown                                               | Filling on click is the only substitution point                                    |
| Metadata                   | preserve capture fields, add `modifiedAt`                 | Ordering and provenance depend on capture time                                     |
| Ordering                   | `position` and `seq` immutable on save; no manual sorting | Display order is extension-maintained, not a user preference                       |

**Open points**

1. **Undo of an edit.** No undo is specified for edits, unlike deletion (`CAP-07`). _Suggested: none
   in MVP - re-editing is the correction path._
2. **Edit history.** See the [roadmap](../../ROADMAP.md).

### CAP-07: Delete pairs, clear a stash, and deletion toasts

**MoSCoW:** Must · **Depends on:** `STASH-03` · **Trace:** item 7

> _Original:_ "Data can be removed from the stash. Possible for each key-value pair individually, or
> a full clear of all stash values."

**Statement**

1. **Granularity.** Allow deleting one pair, clearing a stash, deleting only unassigned fields or deleting
   exclusive fields when removing a section (`SUB-01`). There MUST NOT be a multi-select delete.
2. **Single delete.** Except for the reference warning under `WF-01 §5`, deletion MUST be immediate
   and MUST show an undo toast for ~5 s (§6–§12), except duplicate-resolution deletion under
   `CAP-06 §8`, which MUST NOT offer undo.
3. **Undo of a single delete.** Undo MUST restore the pair with its original `seq` and all original
   metadata, ordering pairs by `seq` and recomputing contiguous positions. For an identical pair
   in the same stash, Undo MUST replace the duplicate with the original, except for intentional splits.
   Each toast MUST undo only its own deletion, except for that replacement. A later deletion MUST NOT
   displace or expire an earlier toast's undo.
4. **Clear all.** Clearing MUST require modal confirmation naming the stash and the pair count
   ("Clear N pairs from \<stash>?") with a destructively styled confirm action. If sections exist,
   offer to keep or remove their structure and provide Undo while the evidence revision still matches.
   Without sections, clearing MUST NOT be undoable and MUST NOT produce a toast.
5. **Ordering and counters.** Each pair MUST carry two ordering values:
   6. `position` - contiguous within the stash starting at 1, shown to the user as the pair's number.
      It MUST be assigned and maintained by the extension only; the user MUST NOT be able to set,
      drag or otherwise change it.
   7. `seq` - the capture sequence, assigned at capture as the stash counter + 1, then incremented.
      `seq` MUST never be reordered, renumbered or reused, including after deletion.
      On deletion, `position` MUST be recomputed so remaining pairs stay contiguous with their
      relative order preserved. `seq` values and the stash's capture counter MUST remain unchanged,
      so the next capture receives counter + 1. A deleted `seq` MUST NOT be reissued to any later
      capture. Undo (§3) MUST restore the deleted pair's exact `seq`, order pairs by `seq`, and
      recompute their positions. Replacing a recaptured duplicate MUST NOT decrease the counter.
6. **Toast stacking.** Apply §6–10 to transient notifications on each surface, including Undo.
   Show website results in the configured viewport corner even when the sidebar is open. Keep sidebar
   results in a fixed location in the sidebar. Stack newest first vertically without overlap and keep
   primary actions accessible. Announce results without moving focus. Keep actionable validation
   and decisions available without a deadline.
7. **Stack overflow.** At most 5 toasts MUST be fully visible. Beyond that, additional toasts MUST
   collapse into a Z-axis stack with a slight Y-axis offset between layers, so further messages are
   indicated by a layered edge.
8. **Expanding the stack.** Clicking the collapsed area - anywhere except the undo action of the
   fully visible toast - MUST open a scrollable view listing all pending toasts. The view MUST
   provide a control to collapse them back into the Z-axis stack.
9. **Timer pause.** The ~5 s timers MUST pause together while the pointer hovers a toast, keyboard
   focus is in the stack or the expanded view is open. On pause, all timers MUST reset, so
   resumption grants the full ~5 s again.
10. **Manual dismissal.** Each toast MUST be individually dismissible, and a control MUST exist to
    clear all currently shown toasts. Dismissal and clear-all MUST forfeit the corresponding undo and
    MUST NOT alter the stash beyond the deletions already applied.
11. **Undo availability.** Undo MUST remain available only while its toast exists. Undo availability
    MUST NOT survive reload, sidebar close, or navigation; a reopened stash MUST show the deletions
    as final.
12. **Empty stash.** Clearing the last pair MUST leave the stash in existence and empty, with its name
    and pin state unchanged.
13. **Scope.** Deletion MUST be possible for any stash visible in the UI, not only the active stash.
14. **Persistence.** Both operations MUST persist immediately and MUST survive reload. Both MUST count
    as activity for the affected stash (`STASH-07 §3`).
15. **Pinned stashes.** Explicit deletion and clearing MUST be permitted in pinned stashes exactly as
    in unpinned ones. Pinning protects only against automatic removal, never against an explicit user
    action.
16. **Read-only.** Neither operation may affect page content; both act on extension-owned data only.

**Rationale:** An immediate delete with an undo window is faster than per-pair confirmation, and
clearing a whole stash warrants explicit confirmation. Separating `position` from `seq` keeps the list
gap-free after deletions while preserving the history needed to restore a deletion exactly.

**Parameters**

| Parameter            | Default                                                         | Reason                                                               |
| -------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------- |
| Undo window          | ~5 s per toast, paused and reset on hover or expand             | Long enough to catch a misclick, short enough not to linger          |
| Undo scope           | per toast, independent undo                                     | A later deletion must not cancel an earlier undo                     |
| Fully visible toasts | 5                                                               | Beyond that the stack dominates the sidebar                          |
| Z-stack offset       | ~4 px per layer                                                 | Reads as "more messages", not as separate buttons                    |
| Stack click target   | collapsed area, excluding the top toast's undo action           | Keeps undo one click away                                            |
| Expanded view        | scrollable list plus collapse control                           | Scales to any number of deletions                                    |
| `position`           | contiguous from 1, recomputed on deletion, extension-maintained | Keeps the visible order gap-free while staying out of the user's way |
| `seq`                | monotonic, never reused                                         | Makes exact restoration possible after any deletion                  |
| Pinned stashes       | deletion allowed                                                | Pinning is an auto-removal guard, not write-protection               |

**Clear-all.** Confirm before clearing fields and offer Undo for grouped clearing to prevent accidental loss.

**Open points**

1. **`position` vs. `seq` redundancy.** Because pairs cannot be sorted manually, `position` order always
   equals `seq` order, so `position` is currently derivable from `seq`. Whether it is stored or
   computed is an implementation decision; the requirement only fixes the displayed numbering.
2. **Statistics impact.** Under `STAT-01`, deletion does not decrement local capture counts.
3. **Clear-all scope.** Pinning protects a stash from expiry. Clearing removes all its pairs.
4. **Keyboard deletion.** `Del` on a focused pair - keyboard-only operation requirement; _suggested:
   yes, same toast._
5. **Expanded view height.** Whether the expanded toast list is capped and scrolls internally, or
   pushes the stash list - _suggested: capped, internal scroll._

### STASH-01: Multiple stashes visible at once

**MoSCoW:** Must · **Trace:** item 8

> _Original:_ "Multiple stashes can be created and are visible at once."

**Statement**

1. **Multiplicity.** Any number of stashes MUST be able to exist simultaneously, each with its own
   pairs, ordering, name, and pin state. There MUST NOT be a stash-count limit.
2. **Identity.** Each stash MUST carry an immutable `stashId`, assigned at creation and never reused
   after removal.
3. **Visibility.** All stashes MUST be reachable from the active stash's dropdown.
   When the dropdown is open in the `all` group display mode every stash is listed in one
   scrollable region; in a tab mode, every group is visible and the selected group's stashes are
   listed (`GRP-04 §2–3`). Each entry MUST show its label, pin state, pair count, and last activity.
4. **Single active.** Exactly one stash MUST be active at any time; the stash view shows its pairs
   (`STASH-03`).
5. **Ordering of the list.** Within a group, pinned stashes MUST be listed before unpinned ones, and
   within each set the most recently active first; groups themselves are ordered per `GRP-02 §10`
   and their labels show a pinned indicator. Neither order MUST be user-adjustable in MVP.
6. **Independence.** Any operation on one stash MUST leave every other stash's pairs, ordering, name,
   and pin state unchanged - except for that other stash's position in the list, which MUST change
   when §5 requires it.
7. **Persistence.** Stashes and all their metadata MUST survive reload, sidebar close, and browser
   restart.

**Rationale:** Parallel alert triage only works if all stashes are reachable in one glance; ordering
by recency puts the working set first, and pinning-first keeps long-lived investigations from
drifting down the list.

**Parameters**

| Parameter             | Default                                                                          | Reason                                                    |
| --------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Stash count limit     | none                                                                             | Expiry (`STASH-07`) already bounds lifetime               |
| List order            | pinned first, then `lastActivityAt` desc, within groups ordered per `GRP-02 §10` | Working set and long-lived stashes both stay near the top |
| List order adjustable | no                                                                               | One deterministic order; no drag targets to mis-hit       |
| Entry content         | label, pin, pair count, and last activity                                        | Enough to pick the right stash without opening it         |

### STASH-02: Parallel investigations are isolated

**MoSCoW:** Must · **Depends on:** `STASH-01`, `STASH-03` · **Trace:** item 9

> _Original:_ "Store information in temporary stashes so multiple alerts can be analysed in parallel
> (e.g. a higher-priority alert arrives) without losing context."

**Statement**

1. **All stashes are temporary.** Every stash MUST be subject to expiry by default; there MUST NOT be
   a separate "permanent" stash kind in MVP. Pinning (`STASH-08`) is the only exemption.
2. **Switching preserves state.** Activating another stash MUST NOT modify the previously active
   stash's pairs, ordering, name, or pin state.
3. **Capture isolation.** A captured pair MUST be appended only to the active stash. No capture MUST
   reach an inactive stash, and no capture MUST be duplicated into several stashes.
4. **Cross-stash duplicates are legitimate.** The same key-value pair MAY exist in any number of
   stashes. Capture MUST NOT check other stashes for duplicates, MUST NOT warn about them, and MUST
   NOT merge or link them. Duplicate suppression applies only within the target stash.
5. **Restoration.** Reactivating a stash MUST present it exactly as it was left: same pairs, same
   order, same metadata, same name, and pin state. Switching MUST NOT lose, reorder or renumber
   anything.
6. **No merging.** Stashes MUST NOT be combinable in MVP. There MUST NOT be an operation that moves,
   merges or copies pairs between stashes.

**Rationale:** "Without losing context" is the whole point of parallel stashes: an interrupted
investigation must be resumable byte-for-byte, and the strongest guarantee against
cross-contamination is that a capture has exactly one possible destination.

**Parameters**

| Parameter                   | Default                                   | Reason                                                        |
| --------------------------- | ----------------------------------------- | ------------------------------------------------------------- |
| Stash kinds                 | one (temporary); pinning is the exemption | Two kinds would need two lifecycles and a choice at creation  |
| Capture destinations        | exactly one (active stash)                | Removes any ambiguity about where a pair went                 |
| Cross-stash duplicate check | none                                      | The same value legitimately appears in several investigations |
| Cross-stash operations      | none                                      | Copy/merge semantics belong to a later release, if ever       |

### STASH-03: Selecting the active stash

**MoSCoW:** Must · **Depends on:** `STASH-01` · **Trace:** item 10

> _Original:_ "The active stash can be manually selected and newly captured data is added to the
> active stash."

**Statement**

1. **Exactly one active stash.** There MUST never be zero or several active stashes.
2. **Always present.** An active stash MUST always exist. If none exists - first use, or the previous
   active stash was removed or expired - an empty stash MUST be created and activated before the next
   capture. Capture MUST NOT be blocked for lack of an active stash. The creation MUST be announced
   per `STASH-04 §7`.
3. **Manual selection.** The user MUST be able to activate any listed stash with a single action.
4. **Capture target.** Every captured pair MUST be appended to the active stash (`CAP-02 §12`,
   `CAP-04 §6`).
5. **Selection persistence.** The active stash MUST persist across reload, sidebar close, and browser
   restart. Restoring it MUST NOT itself count as activity and MUST NOT update `lastActivityAt`; only
   an action listed in `STASH-07 §3` does. If the persisted active stash no longer exists, §2 MUST
   apply.
6. **Switch while editing.** An open field edit MUST be resolved by `CAP-06 §17` before the switch
   completes; the edit MUST NOT be silently discarded with the outgoing stash.
7. **Active indicator.** The active stash MUST be visually distinguishable in the list without
   opening it.

**Rationale:** Making the active stash unconditional removes an entire failure class - a capture can
never be refused because the user forgot to create a stash, and "where did my value go" has exactly
one answer.

**Parameters**

| Parameter             | Default                                                      | Reason                                                                            |
| --------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Zero-active state     | prevented; auto-create empty                                 | Capture must never fail for missing configuration                                 |
| Auto-created stash    | empty, unnamed, unpinned                                     | Identical to a user-created stash (`STASH-04 §2`)                                 |
| Selection persistence | across reload and restart, without touching `lastActivityAt` | Resuming work must not require re-selecting, and must not keep a dead stash alive |
| Switch cost           | one action                                                   | Switching is the core gesture of parallel triage                                  |

### STASH-04: Creating a stash

**MoSCoW:** Must · **Depends on:** `STASH-01`, `STASH-03` · **Trace:** item 11

> _Original:_ "Creating a new stash makes it the active stash."

**Statement**

1. **Creation activates.** Creating a stash MUST make it the active stash immediately. The previously
   active stash MUST remain in the list, inactive and unmodified (`STASH-02 §2`).
2. **Initial state.** A new stash MUST be empty and unpinned, with its capture counter at 0.
   On explicit creation from an authorized Kibana Security case (PLAT-02 §9), use the case name
   from the stable tab title, trimmed and limited to 64 Unicode scalars. Leave the stash unnamed
   for other URLs, automatic creation or an unavailable or unrecognized title. Reuse and URL edits
   MUST preserve the current name, including when the analyst has cleared it.
3. **No prompt.** Creation MUST NOT ask for a name and MUST NOT show a creation dialogue
   (`STASH-06 §1`).
4. **Deterministic, subject to URL uniqueness.** Creation MUST produce a new stash, regardless of the
   state of the current one, and MUST NOT replace, reuse or empty an existing stash. The single
   exception is `STASH-10 §7`: when the initiating tab's URL already belongs to a stash, that stash
   MUST be activated instead of a new one being created, and the confirmation MUST say so.
5. **Open edit.** If a field edit is open when creation is attempted, the edit MUST be resolved first:
   when it satisfies `CAP-06 §6–7` it MUST be saved automatically, and creation MUST then proceed;
   when it does not, creation MUST be refused with an error stating that the edit must be corrected
   or aborted first.
6. **Entry points.** Creation MUST be reachable from the sidebar and from the keyboard shortcut
   (`STASH-05`).
7. **Feedback.** Creation MUST produce a brief non-modal confirmation naming the new stash and stating
   that it is active.

**Rationale:** A creation flow with no dialogue and no name prompt is what makes switching possible
mid-thought; requiring confirmation or a name would interrupt exactly the moment the user is trying
to preserve.

**Parameters**

| Parameter          | Default                                                 | Reason                                                  |
| ------------------ | ------------------------------------------------------- | ------------------------------------------------------- |
| Creation dialog    | none                                                    | Any interruption defeats the purpose                    |
| Name prompt        | none; naming is deferred                                | The user often does not know the name yet               |
| Empty-active case  | still creates a new stash, unless `STASH-10 §7` applies | Predictable; the alternative invites silent data loss   |
| Open edit, valid   | saved, then created                                     | Preserves the user's work without asking                |
| Open edit, invalid | creation refused with error                             | Never silently discard or silently persist invalid text |
| Confirmation       | ~5 s, non-modal                                         | Confirms the target stash without blocking              |

### STASH-05: Keyboard shortcut for a new stash

**MoSCoW:** Must · **Depends on:** `STASH-04` · **Trace:** item 12

> _Original:_ "A keyboard shortcut is present to create a new stash."

**Statement**

1. **Default shortcut.** A single default shortcut MUST be provided (`Alt+Shift+N`). It MUST NOT use
   the capture modifier gesture (`CAP-02 §1`) and MUST NOT collide with the extension's other
   shortcuts.
2. **Effect on an active site.** After verifying that the initiating page is active under `CAP-01`,
   the shortcut MUST use the `STASH-04` creation flow, including the `STASH-10 §7` uniqueness rule.
3. **Availability and inactive sites.** The shortcut MUST work from page content with the sidebar
   open or closed, whether or not the current site is active. If the initiating site is inactive
   and eligible for activation, the sidebar MUST offer to enable that site or restore its access.
   If the page cannot be activated, the sidebar MUST explain why no action is available. The
   shortcut MUST NOT itself request host access, add an allowlist entry, inject UI into an inactive
   page, or change the stash selection or create a stash for that page. Activating the site MUST
   require a separate user action and MUST NOT replay the original stash creation.
4. **Sidebar and focus.** Invoking the shortcut MUST open the sidebar in the initiating window
   before checking activation, or leave it open if already visible. It MUST NOT move keyboard focus
   out of the page. A successful creation MUST be reflected in the sidebar.
5. **Feedback.** A visible notification confirming the creation and activation MUST always be shown
   for keyboard-initiated creation, whether the sidebar was open or not.
6. **Registration failure.** If the browser refuses or drops the shortcut registration, the sidebar
   control MUST remain available, and the user MUST be informed once that the shortcut is
   unavailable.
7. **Not reconfigurable in MVP.** The shortcut MUST NOT be user-editable in MVP; collision resolution
   is left to the browser's own shortcut settings.

**Rationale:** The lower-priority-alert scenario is time-critical: the shortcut exists, so a new
stash can be created without leaving the page, and it must confirm itself visibly because the user's
attention stays on the page content.

**Parameters**

| Parameter               | Default                    | Reason                                                                  |
| ----------------------- | -------------------------- | ----------------------------------------------------------------------- |
| Default shortcut        | `Alt+Shift+N`              | Mnemonic, unused by common browsers, disjoint from the capture modifier |
| Requires an active site | for stash creation only    | The sidebar can offer activation without touching the page              |
| Opens sidebar           | yes                        | Shows the new stash or the site activation option                       |
| Moves focus             | no                         | The point is not to interrupt page work                                 |
| Reconfigurable          | no in MVP                  | One default; browser settings remain the escape hatch                   |
| Failure handling        | notify once, control stays | A dead shortcut must not be a silent dead end                           |

**Open points**

1. **Conflict with OS/browser layout.** `Alt+Shift+N` is a keyboard-layout-dependent combination on
   some platforms - _accepted for MVP; revisit together with user-configurable shortcuts._

### STASH-06: Naming a stash

**MoSCoW:** Must · **Depends on:** `STASH-01` · **Trace:** item 13

> _Original:_ "Each stash can be named, but the user is not forced to do so, and are not asked for a
> name during its creation."

**Statement**

1. **Optional name.** `name` MUST be optional. Creation MUST NOT prompt for it (`STASH-04 §3`); the
   stash MUST be usable while unnamed.
2. **Derived label.** Each new stash MUST reserve a localized fallback `Stash N`. Start at one above
   the highest fallback number among surviving stashes, including named stashes, or 1 if none survive.
   Apply this rule after deletion and expiry, including automatic replacement. If a custom name occupies
   a fallback label, the unnamed stash MUST take the next free label above all current fallback numbers.
   Removing a stash MUST NOT renumber survivors. The internal creation counter MUST remain monotonic.
3. **Rename triggers.** Renaming MUST be possible by double-clicking the stash's label in the list,
   and by an explicit control on the stash's entry. Double-click on the label is used consistently
   with in-place field editing (`CAP-06 §1`) and with group alias editing (`GRP-04 §8`).
4. **Rename editor.** Renaming MUST use an inline editor on the label. `Enter` MUST save and exit the
   editor. `Esc` MUST revert the label to its text at the start of the edit and exit the editor.
   Focus loss other than by `Enter`/`Esc` MUST be handled per `CAP-06 §10`.
5. **Constraints.** A name MUST be trimmed at both ends, MUST be 1–64 characters after trimming, and
   MUST NOT contain line breaks. An empty or whitespace-only input MUST return the stash to unnamed
   rather than storing an empty name. Duplicate names MUST be permitted.
6. **Interruption.** A rename that is open when another action begins - creating, deleting, or
   switching a stash - MUST be resolved by `CAP-06 §17`: saved when valid, otherwise the action MUST
   be refused with an error.
7. **Effect of renaming.** A rename MUST preserve pairs, `seq`, `position`, pair order, pin state and
   the active stash. It MUST take effect immediately and persistently. Changing a name updates
   activity (§9), so the stash and its group MAY move under `STASH-01 §5` and `GRP-02 §10–11`.
8. **Use in UI.** Everywhere a stash is referenced - list entry, stash view header, capture
   confirmation (`CAP-04 §8`), clear-all prompt (`CAP-07 §4`) - the label MUST be the user-assigned
   name when one is set, and the derived label otherwise.
9. **Activity.** A rename MUST count as activity for expiry (`STASH-07 §3`).

**Rationale:** Forcing a name at creation taxes the exact moment the user is protecting context; a
stable derived label keeps unnamed stashes distinguishable without inventing identity from content.

**Parameters**

| Parameter          | Default                                                    | Reason                                                                      |
| ------------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------- |
| Name required      | no                                                         | Naming mid-triage is friction                                               |
| Derived label      | `Stash N`, above the highest surviving fallback            | Stable surviving labels and short numbers after expiry                      |
| Rename trigger     | double-click on the label, or the entry's explicit control | Consistent with field editing, and discoverable without knowing the gesture |
| Rename editor keys | `Enter` saves and exits; `Esc` reverts and exits           | Same keys as `CAP-06 §9`                                                    |
| Name length        | 1–64 chars                                                 | Fits the list column without truncation games                               |
| Line breaks        | rejected                                                   | Single-line list entry                                                      |
| Duplicate names    | allowed                                                    | Identity is `stashId`; names are labels, not keys                           |
| Empty input        | returns to unnamed                                         | Prevents an unlabelled, unidentifiable entry                                |

### STASH-07: Automatic removal of temporary stashes

**MoSCoW:** Must · **Depends on:** `STASH-02`, `STASH-08` · **Trace:** item 14

> _Original:_ "Temporary stashes are removed automatically after a configurable time period (3 hours
> as default)."

**Statement**

1. **Expiry rule.** Except for the empty active stash (§8), an unpinned stash MUST be removed
   automatically once the time since its last activity exceeds the configured duration.
2. **Default and range.** The duration MUST default to 180 minutes and MUST be configurable in whole
   minutes within 1 minute to 1440 minutes.
3. **Activity definition.** Activity MUST be any of: capturing a pair, saving an edit, deleting a pair
   or undoing a deletion, renaming, activating the stash, pinning or unpinning, accepting a resume
   offer (`GRP-01 §8`), or changing notebook content (`WF-01`). Restoring the persisted active stash
   on reload or restart MUST NOT count as
   activity; neither does viewing, copying (`USE-02 §13`), editing or clearing `creationUrl`
   (`STASH-10 §6`), setting or clearing a language override (`LANG-04`), or declining a resume offer.
4. **Global setting.** The duration MUST be a single extension-wide setting and MUST NOT be per stash.
   Increasing it MUST take effect immediately for all stashes; decreasing it MUST remove stashes
   already beyond the new duration at the next evaluation.
5. **No expired stash is observable.** Expiry MUST be enforced before any stash is listed, activated
   or used as a capture target, so an expired stash MUST NEVER be visible or receive a pair.
   Enforcement MUST occur at the latest on the next extension interaction after the period elapses.
6. **Permanent removal.** Removal MUST delete the stash and all its pairs and metadata. It MUST NOT be
   undoable and MUST NOT produce an undo toast.
7. **No notice.** Automatic removal MUST NOT produce any user-facing notice, banner, or interruption.
   Stashes are removed silently.
8. **Empty active stash.** While the active stash has zero pairs, it MUST keep its identity, number,
   activity time and metadata across idle periods and restarts. This includes named stashes and
   stashes with a URL or language override. Clearing the final pair restores the exemption.
   Capture starts a new idle period. Switching away ends the exemption without renewing activity.
   Normal expiry then applies at the next evaluation. Manual deletion remains available.
   When a populated active stash expires, `STASH-03 §2` MUST apply before the next capture.
9. **Retention applies to stashes, not pairs.** A stash MUST NOT be removed for its pair count,
   however large. Pair accumulation is unbounded (`CAP-05 §1`).
10. **Pinned stashes.** Pinned stashes MUST never be removed by this requirement (`STASH-08 §2`).
11. **No browser requirement.** Expiry MUST NOT depend on the browser or extension running
    continuously; the rule is evaluated against `lastActivityAt`, so a closed browser delays
    enforcement but never invalidates it.
12. **Read-only.** Expiry acts on extension-owned data only and MUST NOT affect page content.

**Rationale:** Idle-time expiry matches how triage actually goes - an investigation that is still
receiving captures must not vanish under the user, while one abandoned hours ago should clear
itself. Silently, because a stash that has been idle for hours is one the user has already left.

**Parameters**

| Parameter          | Default                 | Reason                                                          |
| ------------------ | ----------------------- | --------------------------------------------------------------- |
| Clock base         | `lastActivityAt` (idle) | Creation-based expiry would kill long investigations mid-work   |
| Default duration   | 180 min                 | Matches the original intent                                     |
| Configurable range | 1–1440 min              | Allows short idle periods and caps temporary retention at a day |
| Granularity        | whole minutes           | Fine enough, no seconds field                                   |
| Scope              | extension-wide          | Per-stash retention would need a lifecycle editor               |
| Removal notice     | none                    | Removal is silent by decision                                   |
| Removal undo       | none                    | A backup path would have to persist beyond the session          |
| Counted unit       | stashes only            | Pairs are unbounded                                             |

**Open points**

1. **Pre-expiry warning.** A warning shortly before removal would reduce surprise at the cost of an
   interruption - deferred to a later release. When implemented, the lead time MUST be
   user-configurable.

### STASH-08: Pinning a stash

**MoSCoW:** Must · **Depends on:** `STASH-01`, `STASH-07` · **Trace:** item 15

> _Original:_ "Option to pin a stash, so it is not removed automatically."

**Statement**

1. **Toggle.** Every stash MUST offer a pin toggle, defaulting to unpinned. Pinning MUST be reversible
   at any time.
2. **Effect.** A pinned stash MUST be exempt from automatic removal (`STASH-07 §1`). It MUST NOT
   receive any other protection: explicit pair deletion, clearing, and stash deletion MUST remain
   permitted (`CAP-07 §15`, `STASH-09`).
3. **Unpinning restarts the clock.** Unpinning MUST reset `lastActivityAt` to the moment of unpinning,
   so an unpinned stash MUST NOT be removed before a full idle period has elapsed.
4. **No cap.** Any number of stashes MAY be pinned.
5. **Visibility.** The pin state MUST be shown in the list entry, and pinned stashes MUST be listed
   before unpinned ones within their group (`STASH-01 §5`).
6. **Persistence.** The pin state MUST survive reload, sidebar close, and browser restart.
7. **Activity.** Pinning and unpinning MUST count as activity (`STASH-07 §3`).

**Rationale:** Pinning is the only lasting state the model allows, so it must protect against the one
thing the user cannot control - the clock - and nothing else, otherwise pinning becomes a
write-protect users do not expect.

**Parameters**

| Parameter          | Default                | Reason                                     |
| ------------------ | ---------------------- | ------------------------------------------ |
| Default state      | unpinned               | Temporary is the default per `STASH-02 §1` |
| Protects against   | automatic removal only | Explicit actions stay explicit             |
| Unpin clock        | restarts at unpin      | Prevents instant disappearance on unpin    |
| Pinned count limit | none                   | The user decides what is worth keeping     |
| List placement     | pinned group first     | Long-lived stashes stay reachable          |

### STASH-09: Deleting a stash

**MoSCoW:** Should · **Depends on:** `STASH-01` · **Trace:** derived - not in the
original wish list

> _Derived:_ the wish list specifies clearing a stash's contents (`CAP-07`) and automatic removal
> (`STASH-07`), but no manual removal of a stash.

**Statement**

1. **Explicit deletion.** The user MUST be able to delete any listed stash, including a pinned one.
2. **Confirmation.** Deletion MUST require confirmation naming the stash and its pair count, with a
   destructively styled confirm action. Deletion MUST NOT be undoable.
3. **Consequence for the active stash.** If the deleted stash was active, `STASH-03 §2` MUST apply.
4. **Destructive scope.** Deletion MUST remove the stash, its pairs, and its metadata, and MUST NOT
   affect any other stash.
5. **Open edit.** An open field edit in the stash being deleted MUST be discarded with it, after the
   confirmation has been accepted.
6. **Activity.** Deletion of a stash MUST NOT be recorded as activity for any remaining stash.

**Rationale:** Without explicit deletion, an unwanted or mistaken stash is only removable by waiting
out its expiry, and pinning would make it effectively permanent.

**Parameters**

| Parameter    | Default                       | Reason                                      |
| ------------ | ----------------------------- | ------------------------------------------- |
| Availability | any stash, pinned or not      | Same principle as `CAP-07 §15`              |
| Confirmation | required, names stash + count | Irreversible bulk loss                      |
| Priority     | Should                        | Workable without it; expiry is the fallback |

### STASH-10: Creation URL as a stash property

**MoSCoW:** Should · **Depends on:** `STASH-04`, `CAP-01` · **Trace:** item 18

> _Original:_ "Stash creation saves the URL on which the stash was created as a visible, clickable
> stash property."

**Statement**

1. **Recorded at creation.** When the analyst explicitly creates a stash through the sidebar or
   shortcut, the extension MUST read the initiating window's active tab URL at that moment and
   store it as `creationUrl` with `creationUrlSource = "observed"`, subject to §2–4 and §7.
   Automatic creation on first use, capture, expiry or deletion MUST leave both fields null.
   It MUST NOT claim an existing URL owner or infer a URL from the tab or a captured pair.
2. **Normalisation.** A URL MUST be normalised before storage by removing userinfo (`user:password@`)
   and preserving the remaining URL verbatim except for Kibana case links (`PLAT-02 §9`).
   For those links, keep the URL only through the case UUID.
   Normalisation MUST apply identically to every path that sets `creationUrl`: observation (§1),
   set-from-current-tab and manual entry (§6). It MUST be applied before validation (§3) and before
   the uniqueness comparison (§7). Where userinfo was removed, the UI MUST state that a credential
   was removed and MUST NOT display it. Userinfo MUST be removed because §6 lets the user paste a URL
   into this field and a credential MUST NOT reach storage, the UI, or a copied string, whatever the
   source. Outside the case exception, fragments and queries can carry record IDs or filters.
3. **Validation.** A value MUST be accepted only if (a) the platform's URL parser accepts it, and (b)
   its scheme is `http` or `https` (`CAP-01 §4`). There MUST NOT be a separate length cap: the stored
   value is bounded by the browser's own URL limit and by the origin's storage quota. Rejection MUST
   be reported inline and MUST NOT truncate.
4. **Unavailable.** Explicit creation MUST proceed even when `creationUrl` cannot be determined, with
   `creationUrl = null`, and creation MUST NOT be blocked or delayed. The user MUST be notified that
   no creation URL was recorded, that the field can be set in the stash view, and which route to use
   (§6). The notification MUST NOT be a prompt for a URL at creation time, and MUST NOT block the
   creation flow.
5. **No automatic backfill.** A null `creationUrl` MUST NOT be filled in implicitly - not on the next
   capture, not from a pair's `sourceUrl`, not on re-visiting the site. Only an explicit user action
   (§6) may set it.
6. **User editing.** `creationUrl` MUST be settable and removable by explicit action in the stash
   view, in exactly these ways:
   7. **Set from the current tab** - a one-click action that sets `creationUrl` to the active tab's
      URL, normalised per §2–§3, with `creationUrlSource = "user"`. It MUST be unavailable where the
      extension cannot read the tab's URL (`BIND-03 §1`), and MUST then explain that the site must be
      enabled first (`CAP-01 §7`).
   8. **Edit by hand** - an inline editor accepting a URL, normalised per §2 and validated per §3,
      saved on `Enter`, reverted on `Esc` (`CAP-06 §9–10`), producing `creationUrlSource = "user"`.
      The normalisation notice of §2 MUST be shown in the editor when a credential was removed.
   9. **Remove** - setting the field to `creationUrl = null`, after which §4 applies to the
      notification and §5 to backfill.
   No other path may change it.
7. **Uniqueness.** At most one stash MUST exist per non-null `creationUrl`, compared as the exact
   normalised string after §2, including query and fragment outside the case exception.
   11. Explicitly creating a stash while the initiating tab's URL already equals an existing stash's
       `creationUrl` MUST activate that existing stash instead of creating a new one, and MUST state
       which stash was activated. `STASH-04 §4` is amended accordingly.
   12. An edit under §6 that would equal another stash's `creationUrl` MUST be rejected with an inline
       error naming that stash.
   13. Stashes with `creationUrl = null` MUST NOT be compared, and the comparison MUST be made on the
       normalised value (§2) - so two inputs differing only in userinfo MUST be treated as the same
       URL and MUST NOT produce a second stash.
   14. This rule MUST NOT be enforced by deleting or merging stashes. When older case links
       share an owner key, explicit creation MUST prefer an active owner, then an exact original
       link, then the first retained owner. Do not rewrite existing stashes on load.
8. **Visible.** The stash view MUST show the complete `creationUrl` in the stash header, truncated
   with an ellipsis where the width requires it, and MUST offer a copy action yielding the complete
   URL. The list entry MUST NOT show the full URL; it shows the group label (`GRP-02 §12`).
9. **Clickable.** Activating the URL MUST open it in one new foreground tab of the same window. It
   MUST NOT navigate the tab the user is working in, MUST NOT replace the page being triaged, and
   MUST NOT open more than one tab per activation.
10. **Not page data.** `creationUrl` MUST be taken from the browser's tab metadata or from user input.
    Obtaining it MUST NOT read page content.
11. **Dependency on host access.** Where the extension holds no host access for the creating tab,
    `creationUrl` MUST be `null` (`BIND-03 §1–2`). Enabling the site after creation MUST NOT
    retroactively populate it (§5).
12. **Lifecycle.** `creationUrl` and `creationUrlSource` MUST persist with the stash, MUST be removed
    with it (`STASH-07 §6`, `STASH-09 §4`), and MUST NOT be shared, copied or moved to another stash
    (`STASH-02 §6`). Changing `creationUrl` MAY change the stash's group (`GRP-02 §3`) and MUST NOT
    change its `stashId`, `seq` or `position`.
13. **Read-only.** Rendering, editing or opening the URL MUST NOT write to the host page.

**Rationale:** The creation URL is what lets an interrupted investigation be re-found hours later,
and an explicit user-set URL is the honest fallback where the extension cannot observe the tab - so
the field is creatable-empty, never guessed, and never silently populated.

**Parameters**

Query and fragment defaults below have one exception for Kibana case links under `PLAT-02 §9`.

| Parameter           | Default                                         | Reason                                                         |
| ------------------- | ----------------------------------------------- | -------------------------------------------------------------- |
| Recorded            | on explicit creation, from the active tab       | Avoid URL claims during automatic creation                     |
| User-settable       | yes: from current tab, by hand, or cleared      | The only fix for an unobservable tab                           |
| `creationUrlSource` | `observed` / `user`                             | Distinguishes a fact from a declaration                        |
| Fragment            | kept                                            | Hash-routed consoles put the record id there                   |
| Query               | kept                                            | Filters and record ids live there                              |
| Userinfo            | stripped on every path, notice shown            | Credentials must not reach storage or the clipboard            |
| Length cap          | none                                            | The browser's URL limit and the storage quota already bound it |
| Unavailable         | `creationUrl = null`, notice, creation proceeds | Grouping and capture must never be blocked                     |
| Automatic backfill  | never                                           | A later URL is a different fact                                |
| Uniqueness          | one stash per exact normalised non-null URL     | Two stashes cannot claim the same record                       |
| Duplicate attempt   | activate the existing stash + notice            | Least destructive way to honour uniqueness                     |
| Click target        | new foreground tab, same window                 | "Go look at it"; the triage tab stays                          |
| `tabs` permission   | never requested                                 | Keeps the watch set inside the allowlist (`BIND-03 §1`)        |
| Priority            | Should                                          | Everything else works without it                               |

**Open points**

1. **State-in-memory consoles.** A single-page console that keeps the record id only in memory exposes
   one URL for every record, so §7 forces all its stashes onto one stash. _Suggested: accept in MVP;
   per-host prompt suppression and manual URL editing are the escape hatches, and a `PLAT-*` profile
   can refine the key later._

### GRP-01: Offer to resume a stash on return to its site

**MoSCoW:** Should · **Depends on:** `STASH-10`, `STASH-03`, `STASH-07` ·
**Trace:** item 19

> _Original:_ "Re-opening a page / switching to a tab that is a known stash creation URL asks the
> user whether they want to select the stash as active."

**Statement**

1. **Master switch.** The feature MUST be disableable extension-wide in settings. When disabled, no
   offer MUST be made on any site and no listener work MUST be observable.
2. **Trigger.** On a tab activation and on a new-document navigation, the extension MUST compare the
   tab's URL match key (§3) against the match key of every stash and offer to activate the matching
   stash when one is eligible (§4).
3. **Match key.** Match the host case-insensitively and the path and fragment case-sensitively.
   Ignore scheme, port and query by default. Apply `PLAT-02 §8–9` for Kibana alert and case
   identities, including the origin for case links. Apply the same rule to the offer,
   acceptance and temporary suppression.
   The allowlist (`CAP-01 §3`) still determines access independently of record identity.
4. **Eligibility.** An offer MUST NOT be made when: (a) the matching stash is the active stash; (b)
   `creationUrl` is `null`; (c) the match key has no distinguishing path - path is `/` or empty and
   there is no fragment - since it would match every page of that site; (d) the tab was opened by the
   extension itself via `STASH-10 §9`, until a different URL commits in that tab; (e) the change
   was a same-document navigation, including a fragment change or a history update; (f) the user
   answered for this tab and match key within the suppression window (§9); (g) prompts are suppressed
   for that host (§8).
   Expiry MUST NOT be tested here: an expired stash is already unobservable (`STASH-07 §5`).
5. **Delivery.** The offer MUST appear only in the SOCStash sidebar for the active tab in its
   Firefox window. The extension MUST NOT open the sidebar to deliver an offer (`USE-01 §4`)
   or send the offer to the website. If the sidebar opens within 15 seconds of an eligible event,
   the extension MUST recheck the active document before showing the pending offer.
6. **Non-blocking.** The banner MUST leave keyboard focus and the website's tab order unchanged.
   It MUST disappear after 15 seconds, on navigation or when the tab ceases to be active.
7. **Cardinality.** At most one offer MUST be outstanding per tab and per match key, and it MUST name
   a single stash by its label (`STASH-06 §8`), pair count and last activity. Different exact URLs
   under `STASH-10 §7` can share a match key. If multiple retained stashes match, including the
   active stash, there MUST be no offer. The banner MUST NOT disclose any pair key, value,
   match key or full `creationUrl`.
8. **Answers.** Exactly two decline actions MUST exist:
   9. _Not now_ - dismisses the banner and suppresses further offers for that tab and match key for
      the suppression window (§9) only. It MUST NOT affect other tabs or the host.
   10. _Don't ask on this site_ - suppresses offers for that host until reversed in settings, and MUST
       be revocable there with the suppressed hosts listed.
   _Activate_ MUST activate that stash (`STASH-03 §3`) and MUST count as activity. Neither decline
   action MUST count as activity or modify the stash.
9. **Suppression window.** The window MUST default to 10 minutes and MUST be configurable in whole
   minutes within 1–720. It applies per tab and match key, is reset by answering _Not now_, and MUST
   NOT be reset by navigation alone.
10. **Expiry interaction.** Offers MUST NOT extend any stash's life. Only accepting one does
    (`STASH-07 §3`).
11. **Keyboard.** The banner's actions MUST be operable by keyboard and `Esc` MUST dismiss it when it
    holds focus. The sidebar MUST include the actions in its normal tab order (`BIND-03 §5`).
12. **Read-only.** The banner MUST NOT mutate page-owned DOM, inject stylesheets, scroll, focus page
    elements, or dispatch synthetic events.
13. **Windows.** The offer is per tab and per window; accepting it changes the single global active
    stash, so every other open view updates (`USE-01 §8`).
14. **Failure.** Where the banner cannot be delivered, the offer MUST be dropped silently and MUST NOT
    be retried in a loop.

**Rationale:** The user returning to an alert is exactly the moment they want their earlier fragments
back, and asking costs one click; a timed suppression is enough to stop the offer following the user
around without permanently silencing a site they are still working in.

**Parameters**

| Parameter                | Default                                  | Reason                                 |
| ------------------------ | ---------------------------------------- | -------------------------------------- |
| Enabled                  | yes, switchable in settings              | Analysts can opt out                   |
| Match key                | host, path, fragment, optional record ID | Ignore volatile filters                |
| Record-id-less URLs      | never offered                            | A root path alone identifies no record |
| Offered stashes          | exactly one                              | Skip an ambiguous record               |
| Auto-dismiss             | 15 s                                     | Keep the banner temporary              |
| _Not now_                | tab and match key                        | Postpone just this record              |
| Suppression window       | 10 min, configurable 1–720 min           | Avoid repeated offers                  |
| _Don't ask on this site_ | per host, revocable in settings          | Mute offers on a busy site             |
| Counts as activity       | only on accept                           | Offers alone cannot extend retention   |
| Sidebar opening          | never                                    | `USE-01 §4`                            |

**Open points**

1. **Other query-encoded record IDs.** Where no platform rule distinguishes records, unrelated
   records can share one match key. Analysts can mute offers on the host and select a stash manually.

### GRP-02: Grouping stashes by URL pattern

**MoSCoW:** Should · **Depends on:** `STASH-10`, `STASH-01` · **Trace:** item 20
(partial - see §7 and the trace note)

> _Original:_ "Stashes are grouped based on website domains."

**Statement**

1. **Group identity is a pattern.** A group MUST be defined by exactly one URL pattern, validated and
   matched by exactly the same rules as an allowlist entry (`CAP-01 §3–§5`): scheme restricted to
   `http`/`https`, wildcards only where `CAP-01 §3` permits, host shorthand expanding to the
   `https://*.<host>/*` + `http://*.<host>/*` pair, and matching on path + query with the fragment
   ignored. Grouping MUST use one matching engine, not a second implementation.
2. **Default granularity is the domain.** A pattern created from a bare host MUST use the host
   shorthand, which covers the host and all its subdomains. Tenant separation MUST be achieved by
   creating an explicit fully-qualified host pattern (`https://tenant-a.console.example.com/*`), which
   wins by §5. There MUST NOT be a fixed granularity hidden in the code, and the extension MUST NOT
   derive, seed or add a pattern itself (§7).
3. **Membership is derived.** A stash's group MUST be computed from its `creationUrl` and the current
   set of group patterns on every evaluation, and MUST NOT be stored as a fact about the stash.
   Editing `creationUrl` (`STASH-10 §6`) or adding, changing, or removing a pattern MAY therefore
   re-home existing stashes. Membership MUST NOT be user-assignable.
4. **Uniqueness.** Each group pattern MUST be unique. Before a pattern is accepted, it MUST be
   expanded (host shorthand) and canonicalised (scheme and host lowercased), and the resulting entry
   set MUST be compared against the expanded entry set of every existing group. An exact duplicate
   entry MUST be rejected with an error naming the conflicting group, and MUST NOT create a group.
   Overlapping but non-identical patterns - a narrower path, a specific subdomain - MUST be permitted.
   Duplicates MUST be rejected identically on import.
5. **Precedence.** When a `creationUrl` matches several patterns, the group MUST be the most specific
   match: most literal (non-wildcard) characters in host, then in path, then fewest wildcards, then
   lexicographic order of the canonical pattern. Precedence MUST be deterministic and MUST NOT require
   user arbitration.
6. **Unmatched and unrecorded.** A stash whose `creationUrl` is `null`, or which matches no group
   pattern, MUST belong to a single distinct group labelled as ungrouped. That group MUST be listed
   last, MUST NOT carry a pattern, MUST NOT be aliasable, and MUST be omitted when it holds no
   stashes. It is the default home of every stash while no pattern matches, including before any
   pattern exists; the extension MUST NOT invent a group to avoid it.
7. **No automatic creation.** Stash creation, capture, and setting or editing `creationUrl` MUST NOT
   create, alter or remove a group or a group pattern. A stash matching no pattern MUST fall to §6,
   including on first use. Groups MUST come into existence only through an explicit action in settings
   (§8), and that action MUST NOT be taken on the user's behalf. Removing a pattern MUST NOT
   auto-create a replacement; the affected stashes fall to §6.
8. **Group lifecycle.** Settings MUST allow creating, editing and removing groups.
   The [group editor](../../openspec/specs/stash-groups/spec.md#requirement-open-the-group-editor-on-demand)
   MUST open only on **Add group** or **Edit group**, with focus on the pattern. Add starts a blank draft.
   Edit loads the saved group. A failed save MUST keep the draft open for correction. Cancel MUST discard
   the draft. Cancel and successful submission MUST restore the list and focus the originating control.
   Removing a group MUST delete only its pattern, alias, and pool assignment (`LANG-03`).
   It MUST NOT delete its pool or delete, merge, or modify any stash, and those stashes MUST
   re-home per §3–§6. A group MUST NOT exist without a pattern, except the §6 group.
9. **Existence.** A group MUST be rendered if and only if at least one stash belongs to it, and MUST
   become non-rendered when its last stash is removed or expires. A group defined in settings with no
   stashes MUST NOT be rendered and MUST NOT be selectable, and MUST remain editable and removable in
   settings.
10. **Group order.** Groups containing at least one pinned stash MUST be listed before those
    containing none; within each set, groups MUST be ordered by the most recent activity among their
    stashes, descending. The order MUST NOT be user-adjustable.
11. **Within a group.** `STASH-01 §5` applies unchanged: pinned stashes first, then most recently
    active first.
12. **Label and badge.** A group MUST be labelled with its alias when one is set (`GRP-03`), otherwise
    with its pattern's display form (host, or the pattern when it is not a bare host). Every group
    MUST show its stash count and MUST indicate when it contains a pinned stash.
13. **No stash-moving group operations.** MVP MUST NOT offer group-level clear, delete-stashes, merge,
    copy, or reorder. Grouping MUST NOT move, merge or copy pairs between stashes (`STASH-02 §6`
    unchanged).
14. **Grouping is a view.** Grouping MUST NOT create a second identity for a stash: `stashId` remains
    identity, `position` remains per stash, and the only capture target remains the active stash.
15. **Bootstrap from existing stashes** _(MoSCoW: Could)_.
    [Host suggestions](../../openspec/specs/stash-groups/spec.md#requirement-suggest-groups-when-adding-a-group)
    MUST be available only after **Add group** and MUST work without entering a manual pattern.
    Cancel MUST clear the preview and all selected hosts. The user-initiated action MUST propose one
    pattern per distinct host among existing stashes' `creationUrl` values. It MUST
    show a preview naming each proposed pattern and the number of stashes it would capture, MUST let
    the user select which to create, MUST validate each per §4, and MUST create nothing until the
    user confirms.
16. **No pattern is authoritative for activation.** Group patterns MUST NOT grant host access, MUST
    NOT add to the allowlist, and MUST NOT affect `CAP-01` in any way. The two pattern lists are
    separate and MUST NOT be kept in sync.

**Rationale:** A pattern per group keeps one matching engine for activation and grouping, lets a
single host be split per tenant without inventing a second mechanism, and deriving membership means
grouping can never disagree with the URL a stash was created on - while leaving every grouping
decision in the user's hands means the extension never guesses which sites belong together.

**Parameters**

| Parameter            | Default                                                                    | Reason                                                                |
| -------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Group key            | one `CAP-01`-format pattern                                                | One engine, two lists                                                 |
| Pattern creation     | settings only, explicit user action                                        | No grouping decision made on the user's behalf                        |
| Bare-host pattern    | expands to `https://*.<host>/*` + `http://*.<host>/*`                      | Domain grouping when the user asks for it                             |
| Subdomains           | included in a bare-host pattern                                            | Item 20 groups by site; tenants are split by an explicit FQDN pattern |
| Unmatched stashes    | the ungrouped group                                                        | One honest default instead of invented groups                         |
| Existence            | rendered only while non-empty                                              | An empty group is a dead tab                                          |
| Membership           | derived on every evaluation                                                | Cannot drift from `creationUrl` or from pattern edits                 |
| Duplicate pattern    | rejected, names the conflicting group                                      | Two groups for one pattern is ambiguity                               |
| Overlapping patterns | allowed, resolved by §5                                                    | Needed to split a host per tenant or path                             |
| Precedence           | longest literal host, then path, then fewest wildcards, then lexicographic | Deterministic without asking the user                                 |
| Unassigned group     | one, listed last, no pattern, no alias                                     | Unrecorded and unmatched stashes need an honest home                  |
| Group deletion       | pattern + alias only                                                       | Bulk stash loss must never be a side effect of a rename-level action  |
| Allowlist coupling   | none                                                                       | Grouping must never widen what the extension can read                 |
| Bootstrap action     | preview + explicit confirm, `Could`                                        | Thirty stashes must not mean thirty typed patterns                    |
| Priority             | Should                                                                     | Triage works flat; grouping is what makes many stashes navigable      |

### GRP-03: Group aliases

**MoSCoW:** Should · **Depends on:** `GRP-02` · **Trace:** item 21

> _Original:_ "Aliases for domains can be configured, so that group names show that alias instead of
> the domain."

**Statement**

1. **Alias property.** Each group MAY carry one alias, stored on the group in extension settings,
   maintained exclusively through the extension's own UI, and evaluated when a label is rendered.
   There MUST NOT be more than one alias per group.
2. **Effect.** Wherever a group is named - group header, group tab, stash entry, resume offer, and
   settings list - the alias MUST be shown instead of the pattern's display form.
3. **Pattern must stay discoverable.** The group's pattern MUST remain obtainable wherever an alias
   appears, so an alias cannot conceal which site a group holds.
4. **Constraints.** An alias MUST be trimmed at both ends, MUST be 1–64 characters after trimming,
   and MUST NOT contain line breaks - the same rules as a stash name (`STASH-06 §5`).
5. **Duplicates.** Two groups MAY share an alias. The collision MUST be reported when the alias is
   entered, and while it persists the pattern's display form MUST be shown alongside the alias
   wherever either group is named. A duplicate MUST NOT be silently rendered as two identical labels.
6. **Clearing.** Clearing an alias MUST return the group to its pattern's display form immediately.
7. **Pre-configuration.** A group MAY be created with a pattern and no stashes, carrying an alias, in
   order to prepare a site list before use - this is the only way a group comes into existence
   (`GRP-02 §7–8`). Such a group MUST NOT be rendered until it holds a stash (`GRP-02 §9`), and its
   alias MUST survive re-homing of stashes into and out of it.
8. **Survival of edits.** An alias MUST survive any change to the group's pattern. Changing the
   pattern MUST NOT clear the alias, and MUST NOT carry the alias to any other group.
9. **No data effect.** Setting or clearing an alias MUST NOT alter membership, group order, stash
   data, `creationUrl`, or capture behaviour.
10. **Matching.** Patterns MUST be matched per `GRP-02 §4`; the alias text MUST be stored and displayed
    verbatim apart from trimming, and MUST NOT participate in matching.
11. **Persistence and export.** Aliases MUST survive reload, sidebar close, and browser restart, and
    MUST be included in the extension's settings export. Aliases, group patterns, group mode, selected
    group, the resume-offer switch and its suppression window, per-host suppression, and the expiry
    duration, as well as language pools and their group assignments (`LANG-03`), MUST be persisted
    in a single extension settings document, separate from the allowlist document and using the
    same versioned schema mechanism (`CAP-01 §9–12`), so that the allowlist's lossless round-trip
    promise (`CAP-01 §12`) is not widened to cover unrelated settings. The complete export under
    `PREF-01` embeds this document unchanged alongside the separate allowlist document.
    **Export groups** MUST include only group IDs, patterns, aliases, optional pool references,
    optional default analysis template names under `WF-02` and the referenced pool definitions
    in a versioned file (`groups-v1.schema.json`). **Import groups**
    MUST limit the merge to these fields even when reading an older settings export.

**Rationale:** A tenant hostname such as `acme-prod.siem.example.com` is unreadable at sidebar width,
and an alias is the cheapest way to make the group list scannable without letting the user invent a
second identity for the data.

**Parameters**

| Parameter                    | Default                                              | Reason                                                   |
| ---------------------------- | ---------------------------------------------------- | -------------------------------------------------------- |
| Alias scope                  | one per group                                        | Two names for one group is ambiguity, not flexibility    |
| Length                       | 1–64 chars, trimmed, no line breaks                  | Matches `STASH-06 §5`                                    |
| Duplicates                   | allowed, warned, pattern shown                       | Users legitimately reuse a customer name for two tenants |
| Pattern visibility           | always obtainable                                    | An alias must not hide the site                          |
| Pattern edit                 | alias retained                                       | The alias names the investigation, not the string        |
| Alias on the ungrouped group | forbidden                                            | It has no site to name                                   |
| Export                       | separate settings document, `CAP-01 §9–12` mechanism | Keeps the allowlist schema unchanged                     |
| Priority                     | Should                                               | Host labels work; aliases make them readable             |

### GRP-04: Group display modes

**MoSCoW:** Should · **Depends on:** `GRP-02`, `USE-01` · **Trace:** item 22

> _Original:_ "Group visibility can be configured to show all grouped stashes at once, in a vertically
> scrollable order, or to have vertical, or horizontal group tabs."

**Statement**

1. **Setting.** Exactly one group display mode MUST be selectable, extension-wide, from three values:
   `all` - every group rendered as a section in one vertically scrollable list; `vertical-tabs` - a
   group column beside the stash list; `horizontal-tabs` - a group strip above the stash list. The
   default MUST be `horizontal-tabs`.
2. **Groups in the open switcher.** In every mode and at every width, every rendered group MUST be
   visible simultaneously - its label, count, and pinned indicator (`GRP-02 §12`) - so that any group
   is reachable without hunting. This is achieved by §5 in the horizontal strip and by §6 in the
   vertical column; where the width budget of §6 is exhausted, the group region scrolls as one region,
   and that is the only case in which a group is reachable by scrolling rather than visible in place.
   No mode may hide a group behind a "more" control or an overflow menu.
3. **Tab modes.** In `vertical-tabs` and `horizontal-tabs`, exactly one group's stashes MUST be shown,
   ordered per `STASH-01 §5`. Selecting a group MUST NOT change the active stash.
4. **Following the active stash.** Whenever the active stash changes - capture, creation, activation,
   or undo - the selected group MUST become the group of the active stash, so the destination of a
   capture is always visible. If the user selected another group, the active stash's group MUST remain
   marked as containing the active stash even while it is not selected.
5. **Horizontal strip.** The strip MUST NOT scroll horizontally. At narrow widths it MUST wrap into
   additional rows so that every group stays visible and selectable, and MUST NOT compress a tab below
   a legible width. `USE-01 §9`'s ban on horizontal scrolling therefore holds without exception.
6. **Vertical column.** The column MUST use vertically-set, browser-style rotated labels rather than
   horizontal labels, so more groups fit in the available height. When the available height cannot
   show all groups, the column MUST grow on the horizontal axis - additional columns of rotated labels
   - and MUST NOT scroll vertically while it remains within its width budget. The column MUST NOT take
   more than half the view's width; only when the required width exceeds that budget MUST the group
   region scroll vertically as a single region, and the stash region MUST NOT be narrowed further to
   avoid it.
7. **Group activation gesture.** A single click on a group label MUST, in a tab mode, select that
   group; in `all` mode it MUST scroll that group's section into view, scrolling only within the
   extension's own view. The gesture MUST take effect immediately and MUST NOT be deferred, because it
   has no destructive effect.
8. **Group rename gesture.** A double-click on a group label MUST open the inline editor for that
   group's alias (`GRP-03 §4–§6`), `Enter` saving and `Esc` reverting per `STASH-06 §4`. The single
   click of the double gesture MAY select the group first; that is accepted, because selection is
   reversible and cheap.
9. **Keyboard.** In tab modes, `Up`/`Down` (vertical) or `Left`/`Right` (horizontal) MUST move the
   group selection, and `Home`/`End` MUST jump to the first and last group. In `all` mode, group
   navigation MUST be reachable by keyboard and MUST scroll the target section into view. Group
   navigation MUST NOT be reachable while a field edit is open without first resolving that edit
   (`CAP-06 §10`). The rename gesture MUST be reachable by keyboard.
10. **Display only.** Changing the mode MUST NOT alter stash data, membership, pattern, alias, order,
    `position`, the active stash, pin state, or expiry. It MUST take effect immediately without a
    reload.
11. **Same everywhere.** Every open view MUST show the same mode; the setting is extension-wide, not
    per window.
12. **Selection persistence.** The mode and the selected group MUST persist across reload and sidebar
    close. The selected group MUST fall back to the active stash's group when the persisted group no
    longer exists.
13. **Group vanishing while selected.** A group whose stashes are all removed MUST disappear from the
    group list (`GRP-02 §9`) and the selection MUST move to the active stash's group. `USE-01 §13`
    continues to govern an empty stash.

**Rationale:** Tabs keep the group list in a fixed place and put the scrollable region where it is
actually needed; keeping every group visible is what stops a pinned investigation from becoming
unreachable when a site is busy, and letting the single click act immediately - while the double click
is the only thing that edits - keeps the common gesture instant.

**Parameters**

| Parameter                      | Default                                          | Reason                                                       |
| ------------------------------ | ------------------------------------------------ | ------------------------------------------------------------ |
| Modes                          | `all`, `vertical-tabs`, `horizontal-tabs`        | The three arrangements the wish list names                   |
| Default                        | `horizontal-tabs`                                | Keeps the group list visible without eating the list's width |
| Scope                          | extension-wide                                   | One layout, consistent across windows                        |
| Groups visible                 | all, simultaneously, in every mode               | A hidden group is an unreachable stash                       |
| Horizontal strip overflow      | wrap to more rows, never scroll                  | Every group stays selectable                                 |
| Vertical column overflow       | grow on the x-axis, then scroll the group region | Rotated labels make height the scarce axis                   |
| Vertical column width cap      | 50% of the view                                  | Past that the pair list stops being usable                   |
| Single click                   | select (tab modes) / scroll to (all)             | Instant, reversible, no deferral needed                      |
| Double click                   | edit the alias                                   | The only label-editing gesture                               |
| Selection follows active stash | yes                                              | A capture must never land in an invisible stash              |
| Persistence                    | mode and selected group                          | Restoring the layout is not an unrequested change            |
| Priority                       | Should                                           | `all` alone satisfies the working case                       |

### USE-01: Stash view in the browser sidebar

**MoSCoW:** Must · **Depends on:** `CAP-07`, `STASH-01`, `STASH-03` ·
**Trace:** item 16

> _Original:_ "View the stash in the Browser sidebar / side panel."

**Statement**

1. **Surface.** The stash view MUST be rendered by the browser's own sidebar / side-panel mechanism as
   an extension-owned document. It MUST NOT be rendered as an overlay on the host page, and MUST NOT
   require the host page to be a configured site in order to be viewable.
2. **View only.** The stash view MUST NOT read host-page content, MUST NOT perform captures and MUST
   NOT require host access for any site. All capture happens in the page (`CAP-02`, `CAP-04`); the
   view exists to inspect and manage what was captured. The view MUST therefore be fully usable with
   an empty allowlist.
3. **Contents.** The view MUST present: the stash list with its active indicator (`STASH-01 §3`,
   `STASH-03 §7`); the active stash's pairs in `position` order with their displayed numbers
   (`CAP-07 §5`); each pair's key and value; and the controls for every explicit action specified
   elsewhere - pair deletion (`CAP-07 §2`), clear-all (`CAP-07 §4`), pin toggle (`STASH-08 §1`),
   rename (`STASH-06 §3`), stash creation (`STASH-04 §6`), stash deletion (`STASH-09 §1`), copy-all
   (`USE-03 §1`), template copy and the link to template settings (`TPL-01`), the active stash's
   language control (`LANG-01`), and editing or clearing `creationUrl` (`STASH-10 §6`, `§8`).
   The active stash name opens the stash list with its groups (`GRP-02`) in the configured
   display mode (`GRP-04 §1`). Stash and field menus expose secondary actions. The application
   menu links to template management, managed sites and Preferences.
4. **No self-opening.** The extension MUST NOT open the sidebar on its own initiative, and MUST NOT
   open it at install. Invoking the new-stash shortcut (`STASH-05 §4`) is an explicit request to open
   the sidebar, even if stash creation cannot proceed. Other notices, confirmations, errors, and toasts
   MUST NOT cause the sidebar to open.
5. **Open state is browser-owned.** Whether the sidebar is open MUST remain the user's and the
   browser's decision. The extension MUST NOT persist, restore, force or override that state.
6. **Rehydration.** The view MUST treat persisted state as authoritative and reconstruct itself every
   time it is shown. It MUST NOT hold authoritative state or depend on having been continuously
   alive. Transient interactions such as the template picker (`TPL-01 §6`) MAY be discarded on close.
7. **Liveness.** Captures, edits, deletions, undos, renames, pin changes, stash creation, stash
   removal, group changes, and `creationUrl` changes MUST appear in every open view without a manual
   reload.
8. **One stash set, one active stash.** Every open view, in every window, MUST show the same stashes
   and the same active stash. The active stash MUST NOT be per window or per view (`STASH-03 §1`).
9. **Narrow widths.** The view MUST remain fully operable at the narrowest width the browser permits
   for its sidebar: no horizontal scrolling of the pair list or of the group region, every control
   reachable, and long keys or values truncated with an ellipsis in place while remaining copyable in
   full (`USE-02`). Horizontal overflow MUST be absorbed by wrapping or by growth along the other axis
   (`GRP-04 §5–6`).
10. **Large stashes.** The view MUST stay responsive - scrolling and interaction without visible stalls
    - with at least 1000 pairs in one stash. It MUST NOT paint rows that are outside the visible
    region by more than one screen.
11. **Keyboard operability.** Every action in §3 MUST be reachable and operable by keyboard alone:
    pairs focusable in `position` order, `Del` deleting the focused pair (`CAP-07`), `Ctrl`/`Cmd`+`C`
    copying it (`USE-02`), and `Tab`/`Shift+Tab` traversing fields in edit mode (`CAP-06 §3`).
12. **Text selection.** Text in a pair MUST remain selectable by dragging so a partial value can be
    copied by the platform's own means. A drag that yields a selection MUST NOT trigger `USE-02`'s pair
    copy.
13. **Empty states.** An empty stash MUST show an explicit empty-state message rather than an empty
    region. A state with no stashes at all MUST NOT be rendered, because `STASH-03 §2` prevents it.
14. **No page effect.** Opening, resizing, scrolling or closing the view MUST NOT scroll,
    reflow-attack, focus or otherwise write to the host page. Layout changes the browser itself causes
    by resizing the viewport are outside the extension's control and MUST NOT be compensated for by
    scripting.
15. **Destructive confirmations.** Block other actions in this sidebar while the analyst decides.
    Require a labelled modal for permanent removals, shorter retention, replacing Notes and import reviews.
    Use the same interaction for all clear variants and referenced field warnings. Start on a safe choice.
    Escape MUST cancel an idle prompt without changing stored data. Keep the existing Undo rules.

**Rationale:** A sidebar view keeps the working set beside the page being triaged, and keeping it a
pure view means it never needs host access - which is what lets the whole extension stay inert on
unconfigured sites while the view still works everywhere.

**Parameters**

| Parameter                     | Default                                              | Reason                                                      |
| ----------------------------- | ---------------------------------------------------- | ----------------------------------------------------------- |
| Rendering surface             | browser sidebar, extension-owned document            | Stays beside the page; no page injection needed             |
| Requires host access          | no                                                   | A view of stored data needs none                            |
| Opens itself                  | never without a user action                          | Notices do not open the panel                               |
| Open state                    | browser/user-owned, never persisted by the extension | Forcing it open is a layout change the user did not ask for |
| State source                  | persisted, rehydrated on every show                  | The document may not survive being closed                   |
| Multi-window                  | same stashes, same active stash                      | One profile, one working set                                |
| Minimum width                 | browser minimum, fully operable                      | The sidebar is narrow by default                            |
| Pair count before degradation | 1000                                                 | Bounds the view, not the model (`CAP-05 §1`)                |
| Off-screen rendering          | bounded to one screen beyond the fold                | Keeps large stashes interactive                             |
| Empty stash                   | explicit message                                     | An empty box reads as a bug                                 |

See [sidebar preferences](../../openspec/specs/sidebar-preferences/spec.md) for access to settings,
[site activation](../../openspec/specs/firefox-site-activation/spec.md) for the toolbar popup and
[sidebar rendering](../../openspec/specs/sidebar-rendering/spec.md) for the narrow layout.

### USE-02: Click to copy a key-value pair

**MoSCoW:** Must · **Depends on:** `USE-01`, `CAP-05`, `CAP-06` · **Trace:**
item 17

> _Original:_ "Click on the key or value to copy the key-value pair."

**Statement**

1. **Trigger.** Clicking the name MUST copy the stored key alone. Clicking the value MUST copy the stored
   value alone. A dedicated row button MUST copy the whole pair immediately. The field actions menu MUST
   offer all three operations along with editing and deletion.
2. **Pair output.** A whole pair MUST be exactly `<key>` + `": "` + `<value>` - one colon, one space,
   nothing else: no leading or trailing whitespace, no trailing newline, no quoting, no escaping, no
   line number, and no stash label.
3. **Verbatim value.** The value MUST be copied exactly as stored (`CAP-05 §5`): no type coercion, no
   reformatting, and no re-quoting. Embedded newlines and tabs MUST be preserved; the copied text MAY
   therefore be multi-line, and MUST NOT be collapsed to one line.
4. **No template substitution.** A pair copy MUST NOT resolve templates or placeholders; filling
   occurs only in the explicit template-copy flow (`CAP-06 §15`, `TPL-01`).
5. **No metadata.** `declaredType`, timestamps, `position`, and provenance MUST NOT appear in the
   copied text.
6. **Single-click disambiguation.** A browser-reported first click on a field MUST defer copying by
   500 ms. A second primary press on the same field before the delay ends MUST cancel the pending
   copy. A browser-reported repeat click MUST NOT schedule another copy. Native double-click MUST
   enter edit mode (`CAP-06 §1`). The fixed delay does not track the system setting. Firefox can
   classify the same click sequence differently depending on system settings, and a double-click
   recognized after the delay can open the editor after the first click has already copied.
7. **Control clicks excluded.** Activating a row control MUST NOT also trigger delayed field copy.
8. **Drags excluded.** A press-and-release that produced a text selection MUST NOT copy (`USE-01 §12`).
9. **Feedback.** A successful copy MUST show a toast in the shared sidebar stack (`CAP-07 §6–10`).
   It MUST identify the chosen field or pair, abbreviate long values and leave focus unchanged.
10. **Failure.** A rejected clipboard write MUST NOT be reported as success. The user MUST be shown an
    error, and the pair's key and value MUST remain selectable so the copy can be completed manually.
11. **Keyboard equivalent.** With a pair focused in the view, `Ctrl`+`C` (`Cmd`+`C` on macOS) MUST copy
    with the identical output of §2 and MUST NOT defer, since no double-click ambiguity exists on that
    path. The platform's own copy of a text selection MUST take precedence when a selection exists.
12. **Scope.** Exactly one pair per action. Copying several pairs or a whole stash is not part of this
    requirement.
13. **Activity.** Copying MUST NOT count as activity for expiry (`STASH-07 §3`): reading a stash MUST
    NOT extend its life.
14. **No page effect.** Copying MUST NOT alter page content or the page's own selection.

**Rationale:** Analysts alternate between inserting a full query term and replacing a single value.
Each action should take one click.
Deferring dispatch gives a second press time to cancel the copy while keeping the wait bounded.

**Parameters**

| Parameter            | Default                                                   | Reason                                            |
| -------------------- | --------------------------------------------------------- | ------------------------------------------------- |
| Copy target          | name, value or pair                                       | Support substitutions and whole terms             |
| Pair output          | `key: value`, no trailing newline                         | Pastes into a query field unchanged               |
| Space after colon    | exactly one                                               | Consistent with the `key: value` output rationale |
| Value transformation | none                                                      | `CAP-05 §5` forbids interpretation                |
| Dispatch             | 500 ms after the first click, cancelled by a second press | Bounded delay without relying on system settings  |
| Feedback             | ~5 s sidebar toast                                        | Confirms the right pair without interrupting      |
| Keyboard path        | `Ctrl`/`Cmd`+`C`, no deferral                             | No gesture ambiguity to resolve                   |
| Failure              | error + manually selectable text                          | A failed copy must not look like a success        |
| Expiry activity      | none                                                      | Copy is a read                                    |

**Open points**

1. **Paste-into-field shortcut.** Whether a focused edit field offers a copy-paste pair action -
   _suggested: no; the platform clipboard already covers it._

### USE-03: Copy every pair of a stash

**MoSCoW:** Should · **Depends on:** `USE-02`, `STASH-01` · **Trace:** derived -
not in the original wish list

> _Derived:_ item 17 copies one pair per click. A stash is the unit the user works with, so copying
> all of it is the same operation applied to the natural scope.

**Statement**

1. **Action.** The active stash MUST offer a single "copy all pairs" action.
2. **Output.** Each pair MUST be emitted as `key: value` (`USE-02 §2`) in `position` order, joined by a
   single `\n`, with no trailing newline.
3. **Fidelity.** Every pair MUST be emitted, including several pairs sharing a key, and including
   values that themselves contain `,`, newlines, or the separator - the output is therefore not
   guaranteed to be one line per pair. The batched output MUST NOT be treated as machine-parseable:
   splitting it on `,` MUST NOT be relied on to recover the pairs. Recovering pairs from output is a
   `PLAT-*` concern, not a property of this block.
4. **Empty stash.** With no pairs, the action MUST be unavailable rather than copying an empty string.
5. **Feedback and failure.** `USE-02 §9` and `§10` MUST apply, reporting the pair count.
6. **Activity and page effect.** `USE-02 §13` and `§14` MUST apply.

**Rationale:** Twenty clicks to move twenty pairs into a query field is the friction the extension
exists to remove.

**Parameters**

| Parameter            | Default                          | Reason                                                                                                                                                |
| -------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Order                | `position` ascending             | Same order the user sees                                                                                                                              |
| Separator            | single `\n`, no trailing newline | Drops straight into a multi-line field                                                                                                                |
| Scope                | active stash only                | Cross-stash copy is `STASH-02 §6`'s forbidden merge                                                                                                   |
| Round-trip guarantee | none, by decision                | Values may contain the separator (`CAP-05 §4` forbids splitting them out); this is paste-into-a-field output, so a parseable form belongs to `PLAT-*` |
| Priority             | Should                           | `USE-02` is usable without it                                                                                                                         |

### TPL-01: Create, save, and copy query templates

**MoSCoW:** Must · **Depends on:** `CAP-05`, `CAP-06`, `STASH-03`, `STASH-07`,
`USE-01`, `PLAT-01` · **Trace:** item 23

> _Original:_ "Create and save query templates, with available stash values filled in automatically."

**Statement**

1. **Management.** The analyst MUST be able to create, edit, and delete saved templates in a
   **Templates** section of extension settings linked from the stash view. Templates MUST be stored
   locally, independently of stashes, and MUST survive closing the view, reload, and browser
   restart. First run MUST have no templates. There MUST NOT be a template-count limit.
2. **Save validation.** A template MUST have a name and at least one source body. Each body
   MUST use a distinct supported language. A new template's language preselection MUST follow `LANG-04 §6`.
   The name MUST be trimmed at both ends, contain 1–64 characters with no line breaks, and be
   unique under case-insensitive comparison with other templates.
   Each body MUST NOT be empty or whitespace-only, MUST be at most 64 KiB in UTF-8, and MUST be
   saved verbatim without trimming or truncation. A body with no placeholders MUST be valid.
   Validation errors MUST be shown inline, block saving, and preserve the draft. Cancel MUST
   discard the draft without changing saved data. Deleting a saved template MUST require explicit
   confirmation. If a save or delete fails, the prior saved state MUST remain unchanged; the
   extension MUST show an error and offer retry, preserving any save draft.
   Switching languages in the same editor MUST retain the drafts. The editor MUST highlight KQL,
   Lucene and ES|QL syntax and placeholders. On save, it MUST check all authored bodies locally,
   treating placeholders as values without substituting stash data. A query syntax warning MUST
   identify the language and location and prevent that save. **Save anyway** MUST permit an explicit
   override only for the unchanged draft. The override MUST NOT bypass name, language, size,
   nonblank source or placeholder rules. Neither highlighting nor validation may execute queries.
3. **Placeholder syntax.** Each body MUST be read left to right. Outside placeholders, `\{{` MUST
   emit literal `{{` without starting a placeholder; other text outside placeholders MUST be
   preserved verbatim. An unescaped `{{` MUST start a placeholder. If the first character after
   `{{` is `"`, the content MUST be one JSON string immediately followed by `}}`; its decoded
   string MUST be the key. Otherwise, the content MUST be a non-empty bare key containing neither
   `{` nor `}`, immediately followed by `}}`. Both forms MUST match keys exactly and
   case-sensitively, with no trimming or normalisation. For example, `{{event.id}}` addresses
   `event.id` and `{{"a}b"}}` addresses `a}b`. The quoted form MUST be able to address every
   capturable key. Empty bare placeholders, malformed quoted placeholders, and unclosed
   placeholders MUST block saving with an inline error.
   Reserve the eight unquoted special names in [WF-02] for live values.
   Use `{{"date"}}` for a captured field called `date` and `{{date}}` for the local calendar date.
4. **Copy trigger and scope.** The stash view MUST apply `TPL-02` before ranking saved templates.
   With a blank search show up to three names. For a stash in a configured URL group, rank them
   under `STAT-03`. Otherwise rank by descending count of successful clipboard writes during
   this sidebar session. A trimmed search MUST show up to ten matching names, ignoring
   case and ranking exact matches before prefixes and other substrings. Both lists MUST break ties
   alphabetically. Searching MUST leave the clipboard untouched and distinguish no matching name
   from an empty library or pool. A click or keyboard activation of an eligible template MUST start one
   copy attempt using the active stash's pairs at activation, after enforcing expiry (`STASH-07`).
   Each eligible template MUST appear once. Copy MUST use its eligible body matching the effective
   stash language. If unset, copy MUST use the sole eligible body when there is exactly one.
   Otherwise the analyst MUST explicitly choose an eligible language before substitution.
   A choice for this copy MUST NOT change the stash language.
   The extension MUST NOT consult any other stash or the host page. Resolve special placeholders at copy
   using one local clock reading. Format each result as text, expanding `{{notes}}` once with its bindings.
   For each captured field occurrence,
   a single matching pair supplies its value automatically; no match contributes zero characters.
   More than one matching pair MUST invoke the picker in §5. An empty stash MUST follow the same rules.
5. **Duplicate-value picker.** The stash view MUST open one dialog showing the source template and
   visually highlighting every placeholder occurrence with multiple matches. Each such occurrence
   MUST require its own explicit choice with no preselection, including repeated occurrences of
   the same key. Each occurrence's menu MUST list all matching captures in descending `seq`
   order. Show each sequence once with all applicable section names, including collapsed sections.
   Display the global field position for grouped values and independent copies, including those with
   identical labels. The selected value MUST appear below the occurrence in the displayed
   template. Activating the placeholder or its selected value MUST reopen that occurrence's menu
   without changing other choices. All picker actions MUST be keyboard-operable. The dialog's
   **Copy** action MUST be unavailable until every ambiguous occurrence has a choice, and
   choosing or changing a value MUST NOT itself write to the clipboard.
6. **Cancellation and invalidation.** Cancel or `Esc` MUST dismiss the language or value picker and
   leave the clipboard untouched. If the active stash, its pairs or its effective language change,
   or the selected template is edited or deleted while it is open, the extension MUST dismiss the picker, leave the
   clipboard untouched, and show a notice to activate the template again. A stash rename or a
   change to an unrelated template MUST NOT invalidate the picker. Closing the view MUST discard
   any pending choices without writing to the clipboard.
7. **Rendering.** Each present value MUST be passed as stored to the selected language's formatter
   with the selected pair's declared category. The formatter renders a whole literal and owns quoting
   and escaping. Authors MUST place placeholders where a complete literal belongs, without adding surrounding
   quotes. The extension MUST NOT split or coerce the value, infer a type, or fall back to raw
   insertion. If a required formatter is unavailable or cannot render a value, the extension MUST
   show an error and MUST NOT write to the clipboard. Language-specific literal rules belong to
   `PLAT-*`.
8. **Clipboard and feedback.** If there is no ambiguity, the extension MUST attempt the write on
   activation; otherwise it MUST wait for the picker’s **Copy** action. The resolved text MUST be
   written to the system clipboard as plain text. If it is empty or whitespace-only, the extension
   MUST skip the write and explain why. After a successful write, the stash view MUST show a brief
   non-modal confirmation naming the template; if any keys were missing, it MUST also warn and name
   those keys. If a write is rejected, the view MUST show an error, MUST NOT report success or retry
   automatically, and MUST make the exact resolved text selectable for manual copy without
   persisting it.
9. **No other effects.** Template use MUST NOT modify a stash or reset its expiry timer, persist
   picker choices or resolved query text, or automatically paste, navigate, or execute a query.
   There MUST NOT be a live substituted preview. The source template and per-occurrence choice
   display in §5 are not a resolved query preview.
10. **Unregistered language.** The extension MUST mark any unregistered language unavailable
    without changing saved sources. The template MUST remain editable, deletable and exportable.
    If otherwise eligible under `TPL-02`, it MUST remain discoverable under §4. Copy MUST be
    disabled with an explanation when no eligible supported body remains. The extension MUST
    dismiss a picker for an unavailable body and MUST NOT write that body to the clipboard.
    The analyst can edit the template or use the export and deletion flow in `TPL-03 §8`.
11. **Field completion.** While creating or editing a source, offer up to ten matching field names from
    retained stashes and STAT-01 field counts in the active URL group. For an ungrouped stash, use that stash
    alone. Match a prefix without regard to case and include exact matches. After `{{`, allow an empty prefix
    and also offer matching WF-02 special placeholders with descriptions. Never expose values in suggestions.
    Choosing `source.ip` after typing `sou` MUST insert `source.ip : {{source.ip}}` in KQL or Lucene and
    `source.ip == {{source.ip}}` in ES|QL. Preserve existing comparisons and respect placeholder delimiters.
    Escape the identifier and placeholder separately. Show matches beside the caret without moving the editor
    or covering the typed line. Keep the list inside the sidebar, above the line when needed. Track wrapping,
    scrolling and resizing while the caret is visible. Keep focus in the editor. Up and Down MUST highlight
    a choice, Enter MUST accept a highlighted choice and a click MUST accept the clicked choice. Dismiss on
    Escape, caret movement, focus loss or a change of editing context. Preserve native undo and free typing.
    No edit may occur without explicit acceptance.

**Rationale:** Local templates turn captured values into reusable queries without changing stash
data. Requiring a choice for each ambiguous occurrence lets an analyst use different captures under
the same key in one query, without silently guessing which value belongs where.

**Parameters**

| Parameter             | Default or fixed rule                       | Reason                                |
| --------------------- | ------------------------------------------- | ------------------------------------- |
| Initial template list | empty                                       | No unsolicited templates              |
| Name                  | 1–64 characters, unique ignoring case       | Distinguishes templates               |
| Body                  | non-blank, at most 64 KiB UTF-8 per body    | Bounds each source without truncation |
| Template count        | no limit                                    | Keeps library size flexible           |
| Language              | one language per body, see `LANG-04 §6`     | Selects its formatter                 |
| Placeholder binding   | exact, case-sensitive active stash key      | No guessing or cross-stash lookup     |
| Multiple matches      | choose per occurrence, descending `seq`     | Avoids guessing which value to use    |
| Missing key           | zero characters, warn with the missing keys | Keeps the missing input visible       |
| Copy success notice   | brief, non-modal                            | Confirms copy without interruption    |
| Stash expiry          | unchanged                                   | Copy is a read                        |

**Open points**

1. **Supported formats.** The registry and literal-rendering rules are for `PLAT-*`.
2. **Alphabetical collation.** The exact collation for display order is not yet specified.

### TPL-02: Filter templates by the active stash's group language pool

**MoSCoW:** Must · **Depends on:** `TPL-01`, `STASH-03`, `GRP-02`, `LANG-01`,
`LANG-03` · **Trace:** item 24 (revised)

> _Original:_ "Define which URL Groups a query template is visible for."
>
> _Revised scope:_ Derive visibility from the template's language and the active stash's group
> language pool, not from a list of groups configured on each template.

**Statement**

1. **Context.** The stash view MUST use the active stash (`STASH-03`) and its derived group
   (`GRP-02 §3–§6`) to determine which templates to show. This MUST apply in every group display
   mode. Browsing or selecting another group without activating a different stash MUST NOT affect
   template eligibility or the stash used for substitution.
2. **Eligibility.** If the active stash belongs to a configured group with an assigned language
   pool, a saved template MUST be eligible if and only if at least one saved body uses a
   member language. Only bodies in that pool may be copied. The filter MUST consider all pool members,
   including non-default languages. If the stash is Unassigned or its group has no pool, every saved template
   MUST be eligible. An invalid pool reference MUST behave as no assignment (`LANG-03 §5`). With
   no pool assignments configured, no language-pool filtering applies. The workspace MUST apply
   the search, ranking and result limits of `TPL-01 §4` to the eligible templates.
3. **Management and empty state.** Template settings MUST continue to list every saved template
   and allow editing or deletion regardless of the active stash's group or pool. There MUST NOT
   be a separate per-template group restriction. If templates exist but none are eligible for
   the active stash, the stash view MUST show a message that no saved templates match the group's
   language pool and retain the link to template settings. This MUST be distinguishable from
   having no saved templates at all. If the assigned pool has no members, the message MUST
   explain that the pool is empty and MUST appear even if no templates have been saved.
4. **Live updates.** Every open stash view MUST recompute eligibility without a manual reload when
   the active stash, its derived group, the group's pool assignment, the pool's language membership,
   or the saved template set or languages change. Changes that leave the inputs to eligibility
   unchanged, such as renaming a group alias or changing only the pool's default language, MUST NOT
   change which templates are eligible.
5. **Copy enforcement.** The extension MUST recheck eligibility when the analyst activates a copy
   action and before writing to the clipboard. A request for a now-ineligible body MUST NOT
   write to the clipboard; the view MUST explain that the template is no longer available for
   this stash. If eligibility is lost while the duplicate-value picker is open, the view MUST
   dismiss the picker with the same explanation and leave the clipboard untouched. The other
   cancellation rules in `TPL-01 §6` still apply.
6. **Display and copy only.** Filtering MUST NOT edit or delete templates, change their assigned
   language, change a pool assignment or membership, or change stash data.

**Rationale:** Filtering by the same stash that supplies the values avoids showing templates for
unrelated query languages. With no pool configured, analysts can use their full library.

**Parameters**

| Parameter             | Default or fixed rule                         | Reason                                       |
| --------------------- | --------------------------------------------- | -------------------------------------------- |
| Group context         | active stash's derived group                  | The list and substitution use the same stash |
| Assigned pool         | all of its member languages, not default only | Keeps alternatives in that pool available    |
| No pool or Unassigned | all saved templates                           | No pool means no language restriction        |
| Settings library      | all saved templates                           | A filter must not hide management controls   |
| Eligibility lost      | block copy; dismiss open picker and explain   | Prevents copying outside the current scope   |

### TPL-03: Import and export query templates

**MoSCoW:** Must · **Depends on:** `TPL-01`, `PLAT-01` · **Trace:** item 25

> _Original:_ "Import / export query templates."

**Statement**

1. **Document.** The extension MUST ship a versioned schema for a dedicated UTF-8 JSON document,
   separate from the allowlist and extension settings exports. The initial schema MUST require
   exactly three root fields: `documentType` = `"socstash-query-templates"`, `schemaVersion` = `1`,
   and a `templates` array.
   Each array entry MUST contain only the saved `name`, `languageId`, and source `body`, all as
   strings. Export MUST use version 1 for selections containing only single-body templates.
   If any exported template has multiple bodies, export MUST use version 2 with the same root
   fields and each template containing only its string `name` and a nonempty `bodies` array.
   Each body MUST contain only string fields `languageId` and `body`. Both versions MUST be
   accepted on import. The operation MUST be local. The extension MUST NOT add stash data, captured values,
   resolved queries, URL groups, or language pools to the file. Literal text already in a saved
   template body MUST be exported verbatim. `PREF-01` embeds this dedicated document unchanged
   as a section of the complete preferences file.
2. **Export.** The Templates settings page MUST offer one **Export templates** action. It MUST be disabled
   when no templates are checked and export exactly the checked templates otherwise. **Select all templates**
   MUST check or clear the whole library, including entries hidden by search or pagination. It MUST show
   the selected and total counts and reflect partial selection. Search MUST preserve checked templates.
   Export MUST be independent of the active stash or group and use the shipped
   schema and preserve the saved name, exact language identifier, and source body. If preparing
   or handing off the file for saving fails, the extension MUST show an error and MUST NOT
   report success. Canceling the save MUST NOT change the library or be reported as success.
   An unavailable language ID MUST NOT block exporting a saved template; export does not resolve
    templates or call a formatter. Import still requires a supported ID (§3).
3. **Whole-file validation.** The analyst MUST start standalone import by choosing a local file in Templates
   settings. The extension MUST reject unreadable files, malformed JSON, the wrong document
   type, unsupported schema versions, and documents that fail the matching shipped schema.
   A newer schema version MUST produce a distinct error. The extension MUST also validate
   every entry against `TPL-01`'s field and placeholder rules, including that its language
   identifier is supported. If two entries in the file have names that collide under `TPL-01`'s
   trimmed, case-insensitive comparison, the extension MUST reject the file even if the entries
   are otherwise identical. Any validation failure MUST leave the entire library unchanged,
   MUST prevent confirmation, and MUST report the reason and the failing entry or field when
   known. An unsupported language MUST NOT be changed or registered implicitly. There MUST NOT
   be a fixed file-size or template-count cap beyond `TPL-01`'s per-template limits.
4. **Merge plan.** For a valid file, the extension MUST show a review of the proposed additions,
   replacements and skipped entries before changing saved data. The comparison MUST use
   `TPL-01`'s trimmed, case-insensitive name rule. A new name MUST be proposed as an addition.
   A matching saved name with identical language IDs and verbatim bodies in any order MUST be
   skipped as a duplicate. Any other matching name MUST be flagged as a conflict.
   Existing templates outside an explicit replacement MUST remain unchanged.
5. **Conflict decisions.** The analyst MUST explicitly choose **Rename**, **Replace**, or
   **Ignore** for each conflict. There MUST be no preselected action. Rename MUST open an
   editable name field initially containing the imported name; the resulting template MUST be
   added under the new name without changing the saved template it conflicted with. Replace
   MUST update the conflicting saved template with the imported name and all its bodies.
   It counts as a saved-template edit under `TPL-01 §6`. Ignore MUST leave the saved template
   unchanged and skip the incoming entry. Confirmation MUST be unavailable while any conflict
   lacks a decision or any renamed name violates `TPL-01` or collides in the resulting library.
   A bad rename MUST be reported inline without discarding the name draft.
6. **Stale review.** If the saved library or supported language list changes before the merge
   commits, the extension MUST NOT apply the stale review. It MUST explain the change,
   revalidate the whole file, and, if still valid, present the updated plan for confirmation.
   It MUST retain only conflict decisions whose incoming entry, saved conflict target, and
   resulting name are unchanged and whose result is still valid in the updated plan. It MUST
   clear affected decisions for the analyst to make again.
7. **Confirmation and outcome.** Canceling the review MUST leave the library unchanged.
   Confirming a valid current review MUST apply all planned additions and replacements as one
   operation, or perform no writes if there are none. If saving fails, the extension MUST
   report the failure, apply no part of the merge, and MUST NOT report success. The review MUST
   show counts of proposed additions, replacements, automatic duplicates, ignored entries, and
   conflicts; the outcome MUST report actual additions and replacements separately. A rejected
   file MUST report zero imports and the invalid-entry count when entry validation was possible.
   A successful merge MUST update the visible template lists without a reload (`TPL-02`).
8. **Export before removing an unregistered language.** In template settings, the
   extension MUST offer a review naming the unregistered language and every affected template.
   It MUST preserve bodies in other languages and delete a name only when no bodies remain.
   The analyst MUST be able to postpone removal, export all affected templates as one source
   file before removal, or explicitly remove that language without export. If the analyst
   chooses export, deletion MUST wait until the file is successfully saved, not merely generated
   or handed off. A failed or canceled export MUST leave all templates unchanged. Before deleting,
   the extension MUST check that the language is still unregistered and that the affected saved
   templates match the review. If support returns, the action MUST stop without deleting. If the
   templates changed, it MUST present a refreshed review and require a new decision. Deletion
   MUST remove only the reviewed language bodies in one operation. It MUST report the result and update
   all open views without reload. If deletion fails, it MUST leave all templates unchanged and
   show an error. This flow MUST NOT change any pool or group assignment.

**Rationale:** A separate source-only file makes templates shareable without including investigation
data. Reviewing conflicts before committing protects existing templates from accidental replacement.

**Parameters**

| Parameter             | Default or fixed rule                       | Reason                                       |
| --------------------- | ------------------------------------------- | -------------------------------------------- |
| Format                | dedicated UTF-8 JSON, schemas v1 and v2     | Makes validation independent of app versions |
| Export scope          | one or more checked templates               | Supports backup and sharing                  |
| Invalid import        | reject entire file                          | Prevents partially applying an invalid file  |
| Repeated name in file | reject entire file, including exact repeats | Each name can have only one incoming entry   |
| Saved duplicate       | skip automatically                          | A repeated import need not rewrite templates |
| Saved name conflict   | no default; Rename, Replace, or Ignore      | No unintended overwrites                     |
| Commit                | explicit confirmation; all planned writes   | Keeps the saved library consistent           |

### LANG-01: Manage language pools and select an active stash language

**MoSCoW:** Must · **Depends on:** `PLAT-01`, `STASH-03`, `GRP-02` ·
**Trace:** item 26

> _Original:_ "Selectable query language. Language pools can be created for the technologies / SIEMs
> used."

**Statement**

1. **Language source.** Analysts MUST be able to choose only registered languages when adding a
   language to a pool or setting a stash override. The extension MUST store and compare language
   IDs, not display labels. The UI MUST show the registered display label for each language when
   the analyst views or edits a language pool. Settings MUST NOT allow analysts to define a new
   language or formatter. MVP registry contents belong to `PLAT-*`.
2. **Pool creation and editing.** A **Language pools** section in extension settings MUST let the
   analyst create and edit pools, showing which groups use each pool. A pool's name MUST be trimmed
   at both ends, be 1–64 characters long with no line breaks, and be unique among pools under
   case-insensitive comparison. Each pool MUST allow zero or more distinct language IDs. First
   run MUST have no saved pools, and a new pool draft MUST start with no members selected.
   Invalid edits MUST be flagged inline, block saving, and preserve the draft. Cancel MUST discard
   draft changes. Pools MUST persist locally across reload and restart; successful edits MUST take
   effect in every open view without reload or a separate confirmation for a membership edit.
   A failed save MUST leave the saved pool and group assignments unchanged, preserve the draft,
   and show an error.
3. **Empty pools and ordinary membership edits.** An empty pool MUST be saveable and assignable.
   Removing the last language from an assigned pool MUST leave the pool and all its group
   assignments in place. Ordinary membership edits MUST NOT change or delete templates or stashes.
   `TPL-02` MUST apply to the updated membership; an assigned empty pool yields no visible
   templates and the empty-pool explanation. Changing an assigned pool's membership MUST update
   all of its groups, not create per-group copies.
4. **Pool deletion.** The analyst MUST be able to delete a pool in settings. Confirmation MUST name
   the pool and any groups using it. Confirming MUST delete the pool and clear all of its group
   assignments as one operation; those groups then have no pool for `TPL-02`. Cancel or a failed
   deletion MUST leave the pool and all assignments unchanged. A failure MUST be reported, and no
   template or stash MUST be deleted by pool deletion.
5. **Stash override choices.** The active stash's controls in the stash view MUST include a
   keyboard-operable language selector. If the stash's group has an assigned pool, only registered
   members of that pool MUST be available. If there is no assigned pool, including for an
   Unassigned stash, the choices MUST be the union of registered languages in all saved pools,
   without duplicate IDs. The control MUST remain visible but disabled when there is no selectable
   language, with an explanation distinguishing an assigned pool with no selectable languages from
   no saved pool supplying any. If the assigned pool is empty, the control MUST NOT fall back to
    other pools. `LANG-04` defines how a choice is saved, reset, and used. The choice MUST NOT
    filter the template list or change any saved body. It selects a body under `TPL-01 §4`.
6. **Automatic pool reconciliation.** Before rendering saved pools, the extension MUST compare
   their member IDs with the current language registry. It MUST repeat this check if the registry
   changes while a pool is displayed. The extension MUST automatically remove IDs no longer in
   the registry from affected pools before rendering their memberships. Cleanup MUST NOT require
   analyst action.
7. **Cleanup scope.** The extension MUST persist the reconciled memberships and keep the affected
   pools and their group assignments, even if a pool becomes empty. If a removed member is the
   pool's default, the extension MUST reconcile the default with the membership (`LANG-02 §5`).
8. **Cleanup outcome.** After a successful cleanup, the extension MUST notify the analyst which
   languages were removed and from which pools, and update affected open views without a reload.
   If persisting the cleanup fails, it MUST leave saved memberships unchanged, show an error rather
   than report success, and MUST NOT render the affected memberships until reconciliation succeeds.

**Rationale:** Pools make a shared set of languages available across URL groups. Keeping group
assignments when a pool becomes empty avoids turning a deliberate restriction into an unfiltered list.

**Parameters**

| Parameter            | Default or fixed rule                                | Reason                                              |
| -------------------- | ---------------------------------------------------- | --------------------------------------------------- |
| First-run pools      | none                                                 | The analyst defines which technologies to group     |
| New pool members     | none; empty pools can be saved and assigned          | An empty assigned pool deliberately matches nothing |
| Pool name            | user-set; 1–64 characters; case-insensitively unique | Pools stay distinguishable in settings              |
| Override choices     | assigned pool, otherwise union of all saved pools    | Respects the group's pool when one is assigned      |
| No override choices  | visible disabled control with an explanation         | Shows why language selection is unavailable         |
| Delete pool          | confirm and clear its group assignments together     | Does not leave references to a deleted pool         |
| Unavailable language | automatic pool cleanup before render; notify         | Keeps pool membership aligned with the registry     |

**Open points**

1. **Pool library limits and order.** The maximum number of saved pools, if any, and their settings
   display order are not yet specified.

### LANG-02: Set the default language of a pool

**MoSCoW:** Must · **Depends on:** `LANG-01` · **Trace:** item 27

> _Original:_ "Each language pool has a default language."

**Statement**

1. **Default and identity.** A pool MUST store at most one default language ID. When set, it MUST
   be a registered member of that pool. An empty pool MUST have no default. A saved pool with
   members MUST have a default except when automatic reconciliation clears it under §5.
2. **Display and edit.** The pool editor MUST provide a keyboard-operable **Default language**
   dropdown with only the draft pool's selected members, shown by their registered display
   labels. When no members are available, the dropdown MUST be disabled and show **No language available**.
   The settings list MUST show each saved pool's default display label or indicate that none is
   set. The analyst MUST be able to replace the default with another member but MUST NOT be able
   to clear it manually while retaining one or more members.
3. **First default and manual removal.** For a new or previously empty pool, if the resulting
   membership contains exactly one language, the editor MUST select it automatically. If the
   resulting membership contains several languages, the analyst MUST explicitly choose one
   before saving. A saved default that remains a member MUST stay selected unless the analyst
   chooses another. When a manual edit removes the saved default, the editor MUST automatically
   select the sole remaining member if there is one; if several remain, the analyst MUST
   explicitly choose a replacement before saving. In both cases, an automatic selection MUST
   NOT count as an explicit choice if the draft later contains several members. Removing the
   last member MUST clear the default and leave group assignments in place.
4. **Save and feedback.** Saving the editor MUST persist the membership and default together.
   A non-empty draft that requires an explicit default MUST show an inline validation error if
   the analyst attempts to save without one; saving MUST be blocked and the draft preserved.
   Cancel or a failed save MUST leave the saved membership and default unchanged under
   `LANG-01 §2`. A successful save MUST update the saved default in every open view without
   a reload.
5. **Default removed by reconciliation.** If automatic pool cleanup (`LANG-01 §6–§8`) removes
   the saved default, it MUST clear that default in the same operation and MUST NOT choose a
   replacement, if more than one member remains. The cleanup notice MUST say that the default
   was cleared, or replaced if only one member remains. If the pool still has members, settings
   MUST mark the pool as needing a default.
   On the next edit save with any members, the analyst MUST explicitly select a default, if more
   than one choice remains. An empty resulting pool MUST still be saveable without a default.
6. **Scope.** A pool with no default MUST remain assignable. A change to the default alone MUST NOT
   change pool membership, group assignments, template eligibility, or a template's assigned
   language. The group's pool membership, not its default, determines template eligibility
   (`TPL-02`).

**Rationale:** A sole member is an unambiguous default during ordinary editing. Automatic cleanup
does not choose on the analyst's behalf when a previously saved default disappears.

**Parameters**

| Parameter              | Default or fixed rule                                | Reason                                         |
| ---------------------- | ---------------------------------------------------- | ---------------------------------------------- |
| Empty pool             | no default; disabled dropdown                        | No language is available to select             |
| First default          | select the sole member; otherwise require a choice   | Avoids guessing among multiple languages       |
| Manual default removal | select the sole survivor; otherwise require a choice | Keeps the membership and default valid         |
| Automatic default loss | clear and notify; require explicit choice on edit    | Does not silently replace the analyst's choice |
| Save                   | membership and default persisted together            | No intermediate mismatched default             |

### LANG-03: Assign a language pool to a URL group

**MoSCoW:** Must · **Depends on:** `GRP-02`, `GRP-03`, `LANG-01`, `LANG-02` ·
**Trace:** item 28

> _Original:_ "A language pool can be assigned to a URL Group."

**Statement**

1. **Cardinality and default.** A configured URL group MUST allow zero or one assigned language
   pool. Multiple groups MAY share the same pool. A new group MUST default to **No pool**. The
   derived **Unassigned** group MUST NOT have a pool assignment. Assignments belong to group
   settings, not to stash records.
2. **Assignment UI.** The group create/edit form in extension settings MUST offer a
   **Language pool** dropdown containing **No pool** and all saved pools by name, including
   empty pools and pools without a default. The settings group list MUST show each saved
   assignment by pool name, or **No pool**. Pool settings MUST list the groups using each pool
   but MUST NOT provide a separate assignment editor.
3. **Saving an assignment.** Selecting a pool or **No pool** MUST change only the group draft
   until the analyst saves the group. Save MUST persist the group and assignment together with
   no separate assignment confirmation. Cancel MUST discard the draft; a failed save MUST leave
   saved settings unchanged, show an error, and preserve the draft. If the selected pool no
   longer exists at save time, the editor MUST show an inline error and require a valid choice,
   including **No pool**, before saving. A successful save MUST update affected open views
   without reload.
4. **Identity and lifecycle.** Every pool MUST have an immutable, unique ID assigned at creation.
   A group MUST reference that ID, not the pool name. Renaming the pool, changing its
   members or default, or changing the group's alias or pattern MUST NOT clear or change the
   reference. Normal pool deletion MUST clear its assignments per `LANG-01 §4`; deleting a
   group MUST remove only that group's assignment, not the pool. Recreating a pool with the same
   name MUST NOT restore old assignments.
5. **Missing saved reference.** If the assigned pool ID cannot be resolved, the extension MUST
   treat the group as having **No pool** immediately and MUST NOT try to resolve it by name.
   It MUST automatically clear the invalid reference and tell the analyst which group was
   affected. If saving the repair fails, the no-pool behavior MUST still apply, and the
   extension MUST report the failure without claiming the reference was cleared.
6. **Settings interchange.** The versioned settings document (`GRP-03 §11`) MUST include pool
   IDs, names, member language IDs, defaults, and the group-to-pool references. These fields MUST
   NOT be added to the separate template or allowlist documents. An older supported settings
   version that has no pool data MUST NOT create pool assignments or alter existing ones.
   The extension MUST validate the document before applying changes per `CAP-01 §9–12`. Export
   MUST emit each pool definition once, with unique IDs and names. Before building a merge plan,
   import MUST reject the entire file if any two pool definitions share an ID or have names
   that match under `LANG-01`'s trimmed, case-insensitive comparison, even if the definitions
   are otherwise identical. The error MUST identify the repeated ID or name and the conflicting
   entries. No settings MUST change. Multiple groups referencing the same pool are not duplicate
   definitions. The extension MUST reconcile unregistered imported pool members and their
   defaults per `LANG-01` and `LANG-02` before showing or using an imported pool, and report
   the changes. Before applying a group import, the review MUST name each affected pool and its
   unavailable languages and explain that the groups will still be imported without those languages.
7. **Pool merge plan: ID matches first.** The extension MUST plan ID matches before considering
   name-only matches, regardless of entry order in the file. If the same ID already has the same
   name, member set, and default, the import MUST reuse the saved pool unchanged. If the ID
   matches but the definition differs, the import MUST propose updating that pool in place
   without a separate per-pool decision, unless the incoming name belongs to another saved pool.
   If the incoming ID and name match two different saved pools, the review MUST explain why an
   override would affect two pools and allow only **Skip**. The review MUST identify affected
   groups.
8. **Pool merge plan: names after ID matches.** For incoming pools without a matching ID, the
   extension MUST compare names under `LANG-01`'s name rule against the pool names as they
   would be after the planned ID updates. If an ID update frees a name, an incoming pool using
   that name MUST be proposed as a new pool with its incoming ID, without a name-conflict
   prompt. Any other incoming pool with no name match MUST also be proposed as a new pool.
   A remaining name match MUST require an explicit **Override** or **Skip** decision, with
   neither preselected. Override MUST apply the incoming definition to the matched local pool,
   keep its local ID and existing group references, and map the incoming ID to it for the
   import. Skip MUST keep the local definition unchanged and MUST NOT establish that mapping.
9. **Imported group references.** A newly imported group MUST link to the accepted local pool
   corresponding to its incoming pool ID, including a pool reused or updated during the merge.
   If the file references a missing, invalid, or skipped pool, the group MUST be imported with
   **No pool**, and the review MUST identify the affected group and explain why. An existing
   group whose pattern already exists MUST be left unchanged under `GRP-02 §4`; importing a
   pool definition MAY still update that group's shared pool.
10. **Review and commit.** The settings import MUST show the proposed pool changes, group
    assignments, and any skipped entries before writing. Confirmation MUST be unavailable until
    each conflict has a decision. If settings or the language registry change before commit, the
    extension MUST rebuild the review and require a new confirmation. Confirming MUST apply the
    settings import as one operation and update affected open views without reload. Cancel or a
    failed save MUST leave all settings unchanged; a failure MUST be reported.

**Rationale:** Stable pool IDs preserve assignments across edits. Import reviews distinguish a
pool update by ID from a same-name collision and show which groups would be affected.

**Parameters**

| Parameter            | Default or fixed rule                       | Reason                                       |
| -------------------- | ------------------------------------------- | -------------------------------------------- |
| New group assignment | No pool                                     | Analysts opt into language restrictions      |
| Assignment scope     | at most one pool per configured group       | Reuses one shared pool without ambiguity     |
| Assignment write     | save with group; no separate confirmation   | Keeps group and assignment changes together  |
| Missing reference    | treat as No pool, clear, and notify         | Never guesses a replacement from the name    |
| Imported ID match    | plan before name matches; update in place   | Preserves stable identity and existing links |
| Imported name match  | explicit Override or Skip; no default       | A shared name does not prove identity        |
| Duplicate in file    | reject the whole file; identify the entries | Prevents ambiguous pool definitions          |
| Import commit        | reviewed and confirmed; all writes or none  | Avoids partial pool and group restoration    |

### LANG-04: Inherit and override a stash's query language

**MoSCoW:** Must · **Depends on:** `STASH-03`, `LANG-01`, `LANG-02`, `LANG-03`,
`TPL-01` · **Trace:** item 29

> _Original:_ "Default query language for a stash is then inherited by from the language pool
> assigned to the URL group."

**Statement**

1. **Effective language.** The extension MUST use an explicit, currently eligible stash override
   if one exists. Otherwise it MUST use the current default of the language pool assigned to
   the stash's derived group. When that group has no pool, or its assigned pool has no default,
   the stash MUST have no effective language. The extension MUST NOT infer a default from the
   available override choices, even if there is exactly one.
2. **Live inheritance.** The inherited language MUST be derived, not copied into the stash
   record. The extension MUST recompute it after a stash switch, a change to the stash's derived
   group, a pool assignment change, or a relevant pool or registry change. Every open stash view
   MUST reflect the result without reload. The active stash's language control MUST display the
   effective language by its registered display label, or **No default language** if unset,
   and distinguish an explicit override from inheritance.
3. **Set or reset.** The active stash's selector (`LANG-01 §5`) MUST let the analyst choose an
   eligible language or reset to **Use pool default** when a pool is assigned and
   **No override** when none is assigned. Choosing a language MUST save its ID immediately
   as the override for that stash, even if the chosen language equals the current pool default.
   Resetting MUST clear the stored override and recalculate the effective language. A choice
   MUST apply only to the stash that was active when the action started. Before saving, the
   extension MUST validate that the stash still exists and that a chosen ID is still eligible.
   An invalid choice or failed save MUST show an error and MUST NOT change the saved override.
4. **Persistence and activity.** A new stash MUST start with no override. A saved override
   MUST be retained across stash switches, sidebar close, reload, and browser restart for as
   long as it remains eligible under `LANG-01 §5`. Setting, resetting, or automatically
   clearing an override MUST NOT reset the stash expiry timer (`STASH-07 §3`) or change other
   stash fields, pools, or group assignments.
5. **Invalidated override.** If a saved override becomes ineligible, the extension MUST stop
   using it immediately, clear it automatically, and notify the analyst which stash and
   language were affected. It MUST use the inherited default or the no-language fallback
   from §1. It MUST check affected stashes, not just the active one, when eligibility changes
   and on rehydration. If clearing fails to persist, the extension MUST report the failure,
   keep the invalidated override ineffective, and retry the clear on the next evaluation.
   An invalidated override MUST NOT be restored automatically if that language becomes
   eligible again. A still-eligible override MUST NOT be cleared merely because the pool or
   inherited default changed.
6. **New template preselection.** Whenever the analyst opens the **New template** form, it MUST
   initially select the active stash's effective language, or leave the language blank if
   unset. The analyst MUST still be able to choose any supported language, whether or not it
   belongs to the active stash's pool. Later changes to the active stash or its language MUST
   NOT change the open draft's selected language. The normal supported-language check still
   applies at save (`TPL-01 §2`).
7. **Scope.** Neither inheritance nor a stash override MUST change an existing template's
   saved sources, import behavior or eligibility under `TPL-02`. The effective language selects
   the source for copy under `TPL-01 §4`. Each source uses its own language's formatter.

**Rationale:** Deriving the default keeps a stash aligned with its current group. A saved explicit
choice survives pool-default changes without affecting which templates the analyst can use.

**Parameters**

| Parameter             | Default or fixed rule                              | Reason                                          |
| --------------------- | -------------------------------------------------- | ----------------------------------------------- |
| New stash override    | none                                               | New stashes inherit rather than pinning a value |
| Effective language    | eligible override, then pool default, then none    | Makes priority and fallback explicit            |
| Inheritance           | live; not stored                                   | Tracks the stash's current group and pool       |
| Explicit override     | saved per stash, including a choice of the default | Keeps an explicit choice stable                 |
| Ineligible override   | clear and notify; never restore automatically      | Does not revive an outdated choice              |
| New template language | preselect effective language or leave blank        | Saves a choice without restricting the editor   |
| Expiry                | unchanged                                          | A language choice is not investigation activity |

### PREF-01: Import and export all preferences

**MoSCoW:** Should · **Depends on:** `CAP-01`, `GRP-03`, `LANG-03`, `TPL-03`

> An analyst can transfer their complete configuration and saved template library between
> Firefox profiles in one file, while keeping investigations and browser permissions local.

**Statement**

1. **Entry points.** The bottom of general Preferences MUST offer **Export settings** and
   **Import settings**. Both actions MUST have visible text, keyboard access and visible focus
   at the minimum supported sidebar width. Groups, Managed sites and Templates MUST retain
   independent import and export controls, including template selection under `TPL-03`.
2. **Complete file.** Export MUST produce one local UTF-8 JSON file with a shipped, versioned
   schema. Version 1 MUST contain `documentType` = `"socstash-preferences"`, `schemaVersion` = `1`
   and the four original sections below. Also export the analysis template library and bookmark prompt
   under `WF-03` and `WF-05`, plus the complete `STAT-06` statistics document.
   Preserve existing data when older files omit these sections.
   Export MUST work on a fresh profile. Use effective
   defaults and empty collections for sections without saved entries.
3. **Reuse.** Settings MUST include all pools and profile settings under `GRP-03 §11`, including
   those excluded from **Export groups**. Sites and templates MUST use their feature's export logic and
   contain its complete JSON object, including its own version fields. The object MUST NOT be
   encoded as a string, flattened or duplicated. Extracting it unchanged MUST yield the same
   document as a standalone export of the same data. The Templates section uses the complete
   library regardless of selection. An empty library produces a valid empty array in its
   document without enabling the standalone empty export action.
4. **Privacy.** Before export, explain that the file can expose site patterns, URL queries,
   aliases, muted hosts, usage counts, field, alert and template names, and literal text in template sources.
   The extension MUST NOT send
   the file to a remote service. Exclude stashes, captured pairs, stash URLs and overrides,
   rendered queries, notebooks, stash bookmarks, alert names and usage records outside `STAT-06`, drafts, undo records,
   temporary suppression timers, retry state,
   browser grants, browser shortcut bindings and executable language definitions. Preserve
   literal values in settings and template sources. A canceled or failed save MUST NOT be
   reported as a successful download.
5. **Validation.** Validate the outer document and every section before any writes. Reuse
   each feature's importer, validation and merge planning. Reject an unreadable, malformed,
   incomplete or unsupported document in full. Identify the section and field when known,
   with distinct feedback for a newer version. Apply the existing per-entry skip rules to
   valid sections. Standalone importers MUST continue to accept supported older files and
   MUST NOT silently interpret a complete file as a single section.
6. **Combined review.** Present one preview grouped by section. Show current and incoming
   values for changed preferences, additions, updates, duplicate and skipped entries, conflicts,
   and affected groups and pools. Preserve local entries absent from the file, except that an included
   statistics section MUST replace all counts with explicit acknowledgement under `STAT-06`. Apply the
   existing group and pool mapping rules in `LANG-03 §6–10`, site merge rules in `CAP-01 §11`
   and template conflict choices in `TPL-03`. Keep local muted hosts and add imported ones.
   Apply the reviewed incoming theme, website notification position, layout, retention and resume
   preferences on confirmation. When a file lacks a website notification position, keep the local choice.
   Restore the selected group through the merged group IDs or use the normal fallback.
   Repeating an unchanged import MUST NOT create duplicates.
7. **Impact.** Identify template replacements, invalidated language overrides, sites that
   would become active with existing access and the number of stashes that would immediately
   expire. Require explicit acknowledgement before applying a shorter retention period that
   would permanently remove stashes. Import MUST NOT grant or request browser access. Sites
   without access MUST remain inactive until the analyst separately grants access.
8. **Confirmation.** Disable confirmation until conflicts are resolved. If the saved data,
   supported languages, access or destructive impact changes before commit, refresh the
   preview and require a new confirmation. Canceling MUST leave everything unchanged.
   One confirmation MUST apply the reviewed settings and templates together. A failed
   save MUST leave no partial import. Defer activation and destructive effects until the
   complete configuration has been saved. Refresh open views without reload, report actual
   outcomes by section and distinguish errors by text, icon and colour with accessible alerts.

**Sections**

| Section          | Source and contents                                                                          |
| ---------------- | -------------------------------------------------------------------------------------------- |
| `appearance`     | `theme` (`system`, `light` or `dark`) and `toastPosition` (website corner)                   |
| `settings`       | Full settings under `GRP-03 §11`, including retention, resume rules and all language pools   |
| `sites`          | Managed sites export under `CAP-01 §12`, including site patterns only                        |
| `templates`      | Full `TPL-03` library with names, language IDs and source bodies, regardless of selection    |
| `outcomes`       | Analysis template definitions under `WF-03`, without any resolved report text                |
| `statistics`     | Retained field and query counts under `STAT-06`                                              |
| `bookmarkPrompt` | Whether to request a bookmark name at creation (`WF-05`)                                     |

In **Preferences → Appearance**, analysts can choose `top-left`, `top-right`, `bottom-left` or
`bottom-right` (default) as the website corner. Persist it locally and update active pages without a reload.

**Acceptance examples**

- Export a configured profile and compare sites and templates with their standalone exports.
  Verify that settings also contains unused pools, layout, retention and resume rules.
  Import into a fresh profile. Verify an unused pool, a shared pool, aliases, the theme, muted
  hosts and a template with placeholders. Verify that sites without grants remain inactive.
- Import a file with valid settings and a newer template schema. Verify a section-specific
  error and no changes. Repeat with an invalid pool definition and a valid template library.
- Preview a template conflict and a retention reduction together. Cancel and verify that
  templates, preferences and stashes remain intact. Repeat with a simulated write failure.
- Change a saved template during review. The previous confirmation MUST NOT overwrite it.
  Resolve the updated review and confirm once. Verify the merged state in a second sidebar.

### BIND-01: Firefox binding

**MoSCoW:** Must · **Depends on:** `CAP-01` · **Trace:** item 1b

> _Binding, not a requirement of its own._ This block is vendor-specific by design and is the only
> place in the document that may name extension APIs, manifest keys, or browser behaviour. It exists
> so that `CAP-01` can stay mechanism-neutral while the MVP remains buildable. A second browser adds
> `BIND-02`; `CAP-01` is unchanged.

**Statement**

1. **Target.** The MVP MUST target Firefox desktop with Manifest V3 and the `scripting` API
   (`scripting.registerContentScripts`, Firefox 101+). No other browser is in scope for MVP.
2. **Manifest surface.** The manifest MUST declare the `scripting` and `storage` permissions and an
   `optional_host_permissions` set covering every host the allowlist can reference. Host access MUST
   NOT be requested at install time.
3. **Grant acquisition.** Host access for an entry MUST be requested with `permissions.request({
   origins })` called **inside the user-action handler** of the activation control; the browser grants
   all requested origins or none. One control interaction MUST request only the scheme and host
   scopes needed by the entries being activated. Storage MUST be written only after the request
   resolves and only for the outcome actually granted.
   First-use site discovery MUST occur in the toolbar popup via temporary `activeTab` access.
   Request the persistent grant only on confirmation of the displayed site. The sidebar retains
   management of explicit entries and MUST NOT read tab content to discover the site.
4. **Grant granularity.** A host grant alone MUST NOT authorize capture or any page content access.
   Outside a matching route only the URL checker in `CAP-01 §1` MAY remain active.
5. **Pattern translation.** The checker MUST be registered only on the configured scheme and host
   under current permission. The background MUST match the original pattern, including port, path
   and query, before enabling capture. Entries without a safe host translation MUST remain
   visible and inactive with an explanation distinct from missing host access.
6. **Registration.** Each checker registration MUST use a stable ID derived from its host scope,
   `persistAcrossSessions: false`, `allFrames: false` and `runAt: "document_idle"`.
   Multiple entries MAY share a checker. Registrations are derived state under `CAP-01 §14`.
7. **Reconciliation.** On every startup, and on every allowlist or permission change, the extension
   MUST compute the desired registration set, diff it against
   `scripting.getRegisteredContentScripts()`, and converge by registering and unregistering. A
   registration without a current entry and a current grant MUST be removed.
8. **Pre-registration check.** Before registering, the extension MUST confirm host access with
   `permissions.contains()`. Absence MUST route to `CAP-01 §13`; registration MUST NOT be attempted
   without the grant.
9. **Existing documents.** Reload-free dispatch MUST target the current top-level document
   by document ID under the held grant. After a same-document navigation the checker MUST
   verify the current URL synchronously before any page interaction. The background MUST
   recheck the document and exact authorization before capture commits. A failed dispatch
   MUST NOT be retried in a loop.
10. **Release on removal.** Removing an entry MUST withdraw its authorization. The extension MUST
    unregister unused checkers and release host access once no remaining entry needs it.
11. **Failure surfacing.** A registration or injection failure MUST leave the entry visible and
    inactive with an error naming the entry. It MUST NOT be reported as success, and MUST NOT produce
    a bare console error only.
12. **Known platform limits.** Account for unsupported ports in host patterns, wildcard placement,
    and fragment handling when verifying exact translation. A Firefox limit does not silently
    change the validity of an entry under `CAP-01`.

**Rationale:** Firefox grants access by host. A history update can change the matching path
or query without replacing the document. The isolated checker binds page actions to the authorized
URL even while the background processes a navigation event.

**Parameters**

| Parameter               | Default                    | Reason                                   |
| ----------------------- | -------------------------- | ---------------------------------------- |
| Manifest version        | MV3                        | Use the Firefox scripting API            |
| Host access at install  | none                       | Require explicit activation              |
| `persistAcrossSessions` | `false`                    | Register from current entries and grants |
| Registration ids        | stable per host scope      | Share a checker across patterns          |
| `allFrames`             | `false` in MVP             | Match the top-level viewport scope       |
| Grant scope             | host-wide                  | Limit host access to URL checks first    |
| Registration scope      | URL checker only           | Gate interaction on the full match       |
| Denied request          | inactive, re-grant offered | Preserve entry intent                    |

### BIND-02: Firefox sidebar and clipboard binding

**MoSCoW:** Must · **Depends on:** `USE-01`, `USE-02` · **Trace:** derived -
binding for `USE-01`, `USE-02`

> _Binding, not a requirement of its own._ Vendor-specific by design; this is the only place that may
> name sidebar APIs, manifest keys, or clipboard permissions.

**Statement**

1. **Target.** The MVP MUST use the `sidebar_action` manifest key and the `sidebarAction` API on
   Firefox desktop. `default_panel` is mandatory; `default_title` and `default_icon` MUST be set.
   `sidebar_action` has no Chrome support and Chrome's `sidePanel` is not compatible with
   `sidebarAction`, so a Chrome port requires its own `BIND-*` block; `USE-01` is unchanged by that.
2. **No install-time opening.** `open_at_install` MUST be set to `false`; its platform default is
   `true`, which would contradict `USE-01 §4`.
3. **Opening.** `sidebarAction.open()` MUST be called inside a user-action handler and
   **synchronously, before any `await`**, because a handler that has awaited a promise loses its
   user-action status. The `STASH-05` command handler MUST first request opening synchronously.
   It MUST then check the initiating page's activation asynchronously before either attempting
   stash creation or showing the site activation option in the sidebar.
4. **Closing and querying.** `sidebarAction.close()` MUST only be used on the extension's own sidebar,
   and the extension MUST NOT close and reopen the view to refresh it. `sidebarAction.isOpen({
   windowId })` MUST be used when the extension needs the per-window open state; the open state MUST
   NOT be persisted.
5. **Document lifetime.** The panel is an HTML document with full WebExtension API access. It MUST be
   assumed to be torn down whenever the sidebar closes, so it MUST rehydrate from storage on every
   load and MUST hold no authoritative state (`USE-01 §6`).
6. **Single source of truth.** All authoritative state MUST live in extension-owned persistent
   storage; the view MUST read it on load and subscribe to change notifications. Writes MUST come
   from the action that owns them, never from a rendering pass.
7. **Clipboard.** `navigator.clipboard.writeText()` MUST be called from the panel document. The
   manifest MUST request `clipboardWrite`, because without it the call requires transient activation
   and `USE-02 §6` deliberately dispatches after a fixed delay.
8. **Clipboard failure.** A rejected write MUST follow the failure behaviour of the initiating
   copy action (`USE-02 §10`, `USE-03 §5`, or `TPL-01 §8`); it MUST NOT be retried automatically
   and MUST NOT be reported as success.
9. **Width.** The panel MUST be styled responsively with no fixed minimum width above the browser's
   own sidebar minimum (`USE-01 §9`).
10. **Known limits.** No port support in host patterns (`BIND-01`); sidebar not supported on Firefox
    for Android; `sidebar_action` absent from Chrome; one panel per extension, so the view MUST be a
    single document rather than one per stash.

**Rationale:** The sidebar is the only Firefox surface that sits beside the page without injecting
into it, and every one of its restrictions - user action required, lost on await, absent from Chrome,
off by default on install - forces a decision that would otherwise be discovered at runtime.

**Parameters**

| Parameter         | Default                                            | Reason                                                  |
| ----------------- | -------------------------------------------------- | ------------------------------------------------------- |
| Manifest key      | `sidebar_action`                                   | Only Firefox sidebar mechanism                          |
| `open_at_install` | `false`                                            | Overrides a `true` default that contradicts `USE-01 §4` |
| `open()` timing   | synchronous, first statement in the handler        | Awaiting first discards the user-action status          |
| Open state source | `sidebarAction.isOpen`, never persisted            | Browser-owned                                           |
| Panel count       | one document                                       | One view, all stashes                                   |
| Clipboard API     | `navigator.clipboard.writeText` + `clipboardWrite` | Deferred dispatch cannot rely on transient activation   |
| Write location    | panel document                                     | No host access needed, page untouched                   |

### BIND-03: Firefox tab observation binding

**MoSCoW:** Must · **Depends on:** `STASH-10`, `GRP-01`, `GRP-04` · **Trace:**
derived - binding for `STASH-10`, `GRP-01`, `GRP-04`

> _Binding, not a requirement of its own._ Vendor-specific by design and the only place that may name
> tab APIs, permissions, or navigation events.

**Statement**

1. **No `"tabs"` permission.** The manifest MUST NOT request `"tabs"`. The toolbar popup's temporary
   `activeTab` access is reserved for site discovery under `BIND-01 §3`. Sidebar interaction does not
   grant `activeTab`. Recording an investigation URL and observing tabs for grouping MUST rely on
   current host access instead, and MUST stay within the allowlisted hosts.
2. **Consequence.** Explicit creation under `STASH-10 §1, §11` records a usable tab URL only
   with a current grant and an allowlist match. Otherwise the URL remains null. `GRP-01` cannot
   fire on a site where the extension is inert, and no exception to `CAP-01 §1` is needed. Where no
   grant exists, `STASH-10 §6.1` (set from the current tab) MUST be shown as unavailable with its
   explanation, and `STASH-10 §6.2` (edit by hand) remains available.
3. **Reading the active tab.** Explicit creation MUST read the creating window's active tab via
   `tabs.query({ active: true, windowId })`, and MUST treat a missing `url` as "unavailable"
   (`STASH-10 §4`), not as an error. The same call serves `STASH-10 §6.1`.
4. **Observation.** `tabs.onActivated` MUST be used for tab switches. Navigation MUST be observed with
   a signal that distinguishes a new document from a same-document change; `tabs.onUpdated` reports
   fragment and history changes too and MUST NOT be used alone (`GRP-01 §4 (e)`). Listeners MUST be
   registered at the top level of the background context so the event page is woken by them, and MUST
   be removed when the `GRP-01 §1` master switch is off so that no work is observable.
   A repeated history notification for the same tab, document ID and exact URL MUST preserve
   any pending or visible offer and its original deadline.
5. **Banner host and focus.** Only the extension's sidebar document MAY render the offer.
   Actions MUST be keyboard accessible. Showing the offer MUST NOT move focus, open a dialog
   or alter the page. A response MUST apply only to the same active tab and authorized document.
6. **Self-initiated tabs.** Tabs opened by `STASH-10 §9` MUST be recorded by the `tabId` returned from
   `tabs.create`, and MUST be exempt from `GRP-01` until a different top-level URL commits.
   A same-document change, an initial blank page or a reload at the original URL does not end this exemption.
7. **Group rendering.** All three `GRP-04` modes are DOM and CSS in the panel document; no additional
   platform API is involved. The horizontal strip MUST be a `flex-wrap: wrap` container that grows in
   row count and MUST NOT set `overflow-x`, so that it cannot scroll horizontally (`GRP-04 §5`). The
   vertical column MUST use `writing-mode: vertical-rl` with a `rotate(180deg)` transform for
   bottom-to-top labels, MUST grow in column count up to a `max-width` of 50%, and MUST only then set
   `overflow-y` on the group region (`GRP-04 §6`). The pair list MUST remain non-scrolling on the
   horizontal axis (`USE-01 §9`).
8. **Settings store.** Group patterns (`GRP-02 §1`), aliases (`GRP-03 §1`), group mode, selected group,
   the resume-offer master switch and its suppression window (`GRP-01 §1`, §9), per-host prompt
   suppression (`GRP-01 §8 (2)`), the expiry duration (`STASH-07 §2`), language pools, and group
   pool assignments (`LANG-03`) MUST live in the extension settings store, covered by the `storage`
   permission already declared (`BIND-01 §2`), and MUST be exported as the separate settings
   document of `GRP-03 §11` under the `CAP-01 §9–12` schema mechanism. None of them requires an
   additional permission. The same document forms the settings section under `PREF-01`.
   Group patterns MUST NOT be mirrored into the allowlist store
   (`GRP-02 §16`).
9. **Known limits.** Sidebar interaction does not grant `activeTab`. A URL unavailable to the
   extension MUST yield no match. Closing the sidebar tears down its document (`BIND-02 §5`)
   and MUST NOT trigger a fallback notification on the page.

### PLAT-01: Adapter contract and output-format registry

**MoSCoW:** Must · **Trace:** derived from `LANG-01` and `TPL-01`

1. **Registration.** Each built-in output adapter MUST supply a nonblank case-sensitive ID,
   a nonblank display label and a whole-value formatter for each language. The registry MUST
   reject duplicate IDs within or across adapters and incomplete entries before exposing any choices.
2. **Lookup.** Language settings and query templates MUST use the same immutable registry.
   Only the exact registered ID MUST select its formatter. Unknown IDs and unrepresentable
   values MUST fail without returning raw data or copying partial output.
3. **Conformance.** Tests MUST cover registration conflicts, incomplete formats, exact lookup and
   the literal and rejection rules of each shipped language. No query execution is required.
4. **Capture.** A platform MAY supply declarative capture profiles under `CAP-03 §8, §13–14`.
   They MUST NOT grant access, change language choices or alter the host page.

### PLAT-02: Elastic and Kibana reference adapter

**MoSCoW:** Must · **Depends on:** `PLAT-01`, `CAP-03`, `CAP-04` · **Trace:** item 3 and `TPL-01`

1. **Formats.** Kibana Query Language (`kql`), Lucene (`lucene`) and ES|QL (`esql`) MUST render one
   literal per value. Except for the typed forms in §7, render a double-quoted string.
   Escape double quotes and backslashes and preserve whitespace,
   leading zeros, wildcard characters and valid Unicode text.
2. **Rejection.** KQL and ES|QL MUST escape tab, carriage return and line feed as `\t`, `\r` and `\n`.
   Lucene MUST reject those characters. All three MUST reject other control characters and
   unpaired surrogates.
3. **Scope.** On authorized Discover, Alerts, Timeline and Security case views, a profile MUST
   match both a supported route and a recognized field structure. Case support MUST include
   the alerts grid on Attachments and alert details on Attachments or Activity, the default tab.
   A route mentioned only in a query parameter MUST NOT activate the profile.
   A miss MUST leave generic detection available.
4. **Fields.** A visible value MUST resolve to one visible field label in the same grid or detail
   structure. Structural identifiers MAY link elements but MUST NOT supply the captured text.
   Where multiple rows share a header, each cell MUST be independently selectable by value.
   A Summary list MUST expose each unambiguous term and value separately, never the entire list.
5. **Capture.** Pointer and keyboard capture MUST use the current pair and existing `CAP-07`
   feedback. A recycled row MUST NOT cause a stale pair to be saved.
6. **Declarations.** Capture MUST preserve a unique visible Kibana field type marker for the
   corresponding detail row or grid column where available. This includes manual selection of
   one complete value. Missing and ambiguous markers MUST NOT supply a type. Existing explicit
   value declarations remain eligible under `CAP-05 §5`.
7. **Typed literals.** Only a declared Boolean with exact text `true` or `false`, or a declared
   number matching the complete decimal grammar, MUST render unquoted. A decimal has an optional
   minus, ASCII digits without redundant leading zeros and an optional point followed by digits.
   Lucene MUST escape a leading minus. Preserve the digits exactly. Dates, IP addresses, unknown
   types and noncanonical values MUST use the string rules in §1–2. Do not invent a time zone.
8. **Alert resume.** On paths ending in `/app/security/alerts` with an optional trailing slash,
   a single `flyoutV2` query parameter MUST refine the `GRP-01 §3` key by index and document ID.
   Recognize `!((documentId:<id>,indexName:<index>,kind:document))` after one URL decoding pass.
   The ID MUST be 64 lowercase hexadecimal characters. Accept index names of 1–255 lowercase ASCII
   letters, digits, dots, underscores or hyphens, excluding `.`, `..` and leading underscores or hyphens.
   Unsupported or repeated flyouts MUST yield no offer. Without a flyout, ordinary list matching applies.
   An alert MUST NOT match the list. Keep the full path, including any space prefix, and ignore filters.
   This rule MUST NOT alter exact creation URL ownership under `STASH-10 §7` or eligibility triggers.
9. **Case links.** For a path containing `/app/security/cases/<uuid>` as complete segments,
   keep the URL through the UUID for `STASH-10` creation, editing and ownership. The UUID MUST
   use hexadecimal groups of 8, 4, 4, 4 and 12 digits separated by hyphens. Discard the trailing
   slash, later path, query and fragment. For `GRP-01`, match the origin and full case path
   including any base and space prefix. Site authorization and captured pair sources MUST
   continue to use the complete page location.

### WF-01: Keep investigation notes

**MoSCoW:** Must · **Depends on:** `CAP-07`, `STASH-07` · **Trace:** item 30

**Statement**

1. **Lifetime.** Each stash MUST have one editable Markdown notebook. Save edits automatically
   to local stash storage. Changed content counts as activity. Opening, previewing, copying and
   saving identical content do not. Expiry and whole-stash deletion MUST remove the notebook.
   Stash switching MUST preserve the correct owner of any pending write. Conflicts MUST be reported
   without overwriting newer edits. The notebook MUST stay out of preference and template files.
2. **Editing.** Offer undo and redo for the current editing session. Do not retain a revision
   history after closing the editor. Typing `{{` MUST show matching captures in displayed order with
   key, value, position and any section labels, then matching special placeholders (§7).
   Show each sequence once across sections in both Notes pickers. Match any part of the key or
   placeholder name without regard to case. Do not filter by captured value. Use the same placement,
   keyboard, pointer and dismissal behavior as `TPL-01 §11`. Keep focus in Notes after insertion.
   **Insert a captured value** MUST open an inline picker for captures only, without typing a prefix.
   **Notes** MUST open expanded immediately below **Analysis templates**. Let the analyst
   collapse and reopen it. While expanded, place preview and copy on the right of the heading
   and show save status. Keep undo, redo and capture insertion together below the editor.
3. **References.** Insert only a token such as `{{host.name#2}}` for the second pair in the entire
   stash, regardless of earlier keys. Bind each reference to the original `seq`. Refresh the
   displayed key and position after edits, removals and restorations. Resolve the current value.
   A missing reference MUST remain unresolved when the same key, position or value is reused.
   Preserve this rule through reload, ordinary edits and editor undo. Restoring the original
   capture restores the reference.
4. **Automatic conversion.** Replace complete, case-sensitive captured values with references
   without a prompt. Prefer the longest match and then the earliest displayed position.
   Do not match substrings of longer words or addresses, or convert an unfinished token.
   Automatic conversion MUST be undoable independently from typing the literal.
5. **Removal.** Before removing a referenced capture, including clear, duplicate resolution
   and a replacement during undo, warn that the notebook will lose the reference. For one
   field, identify its key and current displayed position. Name the owning stash in the warning
   only if it is inactive. For clear all, warn collectively. Require explicit confirmation
   and reject stale confirmation. Keep broken tokens visible and block resolved copy until
   repaired. Preserve pair deletion undo under `CAP-07`.
6. **Output.** Preview and copy MUST substitute actual values once, without reinterpreting their
   contents as references. Copy Markdown as text using the normal feedback system. Provide a
   manual fallback after a failed clipboard write. Preview headings, lists, emphasis and code
   locally. Never execute embedded HTML, load external content or open links automatically.
7. **Special placeholders.** Offer `{{stash.name}}`, `{{stash.url}}`, `{{alert.name}}`, `{{bookmarks}}`,
   `{{date}}`, `{{datetime}}` and `{{substash.names}}` with descriptions, even without captures.
   Offer `{{substash.name}}` per visible section. Bind to its stable ID through rename, reordering and
   embedding in reports. Deletion leaves an unresolved reference until repaired or restored. Exclude the
   recursive `{{notes}}` placeholder. Insert the chosen token without a position. Resolve it at preview
   and copy time as defined in [WF-02], using empty text for absent optional data.
   A numbered capture with the same key MUST remain a distinct choice bound to its capture sequence.

### WF-02: Analysis templates

**MoSCoW:** Must · **Depends on:** WF-01, GRP-01, TPL-01, CAP-07 · **Trace:** item 31

**Statement**

1. Analysts can create, edit and delete named Markdown templates. Names follow TPL-01 uniqueness and length rules.
   The source must contain non-whitespace text and fit in 64 KiB of UTF-8.
   Preferences provides a searchable library and distinguishes captured fields from special placeholders.
   After `{{`, offer the field names and special placeholders from [TPL-01] §11 with the same keyboard and
   pointer controls. Insert only the reusable placeholder. Quote literal keys containing `#` or reserved names.
   The application menu provides separate **Manage query templates** and **Manage analysis templates** actions.
2. Templates apply globally or to one or more configured URL group patterns. Match the active stash's owning group
   exactly. A missing group remains in the editable definition and never silently becomes a global scope.
3. Above Notes, search eligible templates by name and select one to copy its Markdown.
   Keep creation, editing and transfer in Preferences. A resolved report copies directly.
   Keep the source unchanged. On clipboard failure provide a selectable manual copy.
4. **Insert to notes** inserts into the active notebook. When notes are nonempty, offer a modal with append,
   overwrite and cancel. Append after a blank line. A changed stash or notebook cancels the choice. Keep notebook
   references when appending or expanding notes. Expand `{{notes}}` once and never parse substituted values again.
5. The template syntax follows the query placeholder delimiters and escape convention. Resolve exact keys without
   query-language escaping. A trailing `#N` selects the one-based occurrence of this key in display order.
   Missing fields or invalid indexes block use and identify the offending placeholder. Quoted JSON keys refer
   to the literal field name, including reserved names.
   Resolve a single match directly. For multiple matches to an unindexed field, use the query template
   chooser before copy or insertion. Require an explicit selection per occurrence and show matches newest
   first with sub-stash context. Each sequence appears once, including fields in collapsed sections.
   Cancelling or changing the template, active stash, evidence or notebook discards pending selections.
6. Inserting a field converts its per-key occurrence to the notebook's global displayed position and binds its
   stable sequence. Metadata references remain dynamic. Evaluate a report with a single local clock reading.
   Unavailable optional metadata contributes an empty string. A wholly blank result cannot replace the clipboard.

7. Each configured URL group may name one optional default. Offer only templates in scope that work without
   captured fields, including templates with live metadata, dates and `{{notes}}`. Save or clear the name with
   the group. Mark missing or ineligible references unavailable and skip them until the name is eligible again.
8. On creation, initialize Notes with the winning group's eligible default under GRP-02, including when the
   sidebar is closed. When setting a URL moves a stash into a group, apply its default directly to empty Notes.
   For existing findings, follow the insertion choices in §4. Cancellation keeps the saved URL.
   Reselection, same-group URL edits and preference changes leave Notes alone.

| Placeholder          | Result                                                                         |
| -------------------- | ------------------------------------------------------------------------------ |
| `{{notes}}`          | The active notebook with its references intact                                 |
| `{{stash.name}}`     | Display name, including the fallback when unnamed                              |
| `{{stash.url}}`      | Creation URL                                                                   |
| `{{alert.name}}`     | Distinct original captured rule names in first-seen order, separated by commas |
| `{{substash.names}}` | Current visible sub-stash names in display order, separated by commas          |
| `{{bookmarks}}`      | Markdown bullet list in manual order, displaying the name when present         |
| `{{date}}`           | Local ISO calendar date                                                        |
| `{{datetime}}`       | Local ISO date and time with seconds and UTC offset                            |

**Rationale**

A report can reuse evidence without silently choosing the wrong repeated value.

### WF-03: Transfer of analysis templates

**MoSCoW:** Must · **Depends on:** WF-02, PREF-01, TPL-03 · **Trace:** item 32

**Statement**

1. Analysts can export one, selected or all definitions and review an import before applying it.
   Use [the version 1 document](../../src/SOCStash.Browser.Firefox/wwwroot/outcome-templates-v1.schema.json).
   Invalid documents fail as a whole. Store only the name, source and group patterns.
2. Skip exact duplicates. Require an explicit ignore, valid rename or replace decision for each name conflict.
   Apply against the reviewed revision. Recheck a changed destination before saving.
3. Complete preferences include the library and bookmark prompt preference. Preserve destination settings
   when absent in an older file. Include both in the reviewed atomic publication.
   Exclude saved links, notes, captured values, alert names and generated reports.

**Rationale**

Review protects existing sources and keeps restricted reports scoped across profiles.

### WF-04: Per-stash bookmarks

**MoSCoW:** Must · **Depends on:** STASH-03, STASH-10, CAP-01 · **Trace:** item 33

**Statement**

1. Each stash owns an ordered list of HTTP(S) URLs with optional names. Accept a URL available from the active tab
   or entered manually. Keep the entered URL after trimming outer whitespace. Reject credentials, embedded whitespace,
   control characters, unsafe schemes and exact duplicates. Match case and retain the query and fragment.
2. Display the name when present, otherwise the URL. Support rename, clearing a name, move up, move down and removal.
   Confirm removal in a modal before writing the updated list.
   Opening always creates a new tab in the current window. Saving or opening a link does not grant site permissions.
3. Save the list through the stash transaction after checking the previous list and stash identity.
   Switching stashes abandons uncommitted bookmark entries.

**Rationale**

Links stay with the investigation without changing capture access.

### WF-05: Optional name prompt

**MoSCoW:** Must · **Depends on:** WF-04, PREF-01 · **Trace:** item 34

**Statement**

1. Ask for a name by default and suggest the current tab's title when Firefox makes it available.
2. Place **Ask for a name when bookmarking** in **Preferences** under **Investigations → Bookmarks**.
   Keep the setting out of the stash workspace. Persist it across restarts and update other open sidebars.
3. Disabling the prompt saves new links unnamed and leaves existing names and later renaming available.

**Rationale**

Analysts can save links quickly and decide later which ones need labels.

### STAT-01: Group usage history

**MoSCoW:** Must · **Depends on:** `GRP-02`, `CAP-05`, `TPL-01` ·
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

### STAT-02: Highlight frequently captured fields

**MoSCoW:** Must · **Depends on:** `STAT-01`, `CAP-03` ·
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

### STAT-03: Suggest query templates

**MoSCoW:** Must · **Depends on:** `STAT-01`, `TPL-02`, `LANG-04` ·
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

### STAT-04: Attribute captured evidence to verified alerts

**MoSCoW:** Must · **Depends on:** `CAP-01`, `CAP-03`, `STAT-01` ·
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

### STAT-05: Capture visible fields automatically

**MoSCoW:** Must · **Depends on:** `STAT-02`, `STAT-04`, `GRP-01`, `CAP-07` ·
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

### STAT-06: Transfer statistics

**MoSCoW:** Must · **Depends on:** `STAT-01`, `STAT-03`, `PREF-01` ·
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
