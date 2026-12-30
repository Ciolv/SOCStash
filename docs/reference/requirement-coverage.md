<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Requirement implementation coverage

[Requirements](requirements.md) defines the intended behavior. This index tracks delivered product
behavior by ID and clause, with links to the relevant OpenSpec contract and verification. A completed
change or feasibility spike does not, by itself, establish full requirement coverage.

- **Implemented** means the listed clause scope is delivered and backed by the linked evidence.
- **Partial** means only the part described in the coverage note is delivered.
- **Not implemented** means the listed behavior is outside the delivered product scope.

Unlisted IDs and clauses have no recorded implementation evidence. That is not a conformance claim.
After each OpenSpec archive, update the affected rows from implemented behavior and verification.
If the change is feasibility work only or covers no requirement, leave the coverage statuses unchanged.

## Firefox site activation

The [capture foundation findings][foundation-evidence] document why host-wide registration failed
the query-specific activation check in the Firefox fixture. This feasibility study also tested
background command ordering and recovery after interruption.

[foundation-evidence]: ../../openspec/changes/archive/2026-12-22-validate-firefox-capture-foundation/findings.md

Evidence: [main activation spec][activation-spec], [archived scope][activation-proposal],
and [Firefox ESR verification][activation-evidence]. No requirement below is fully implemented as a whole.

| Requirement        | Clauses            | Status          | Coverage                                                 |
| ------------------ | ------------------ | --------------- | -------------------------------------------------------- |
| [CAP-01][cap-01]   | §1–2, §5–6, §13–14 | Partial         | URL gating, persistence, removal and grant revocation    |
| [CAP-01][cap-01]   | §3–4, §7–8         | Implemented     | Host shorthand, explicit patterns and toolbar activation |
| [CAP-01][cap-01]   | §9–12              | Implemented     | Versioned export and confirmed allowlist merge           |
| [BIND-01][bind-01] | §1–3               | Implemented     | Firefox MV3, optional grants, and native toolbar flow    |
| [BIND-01][bind-01] | §4–12              | Partial         | Host checker, document dispatch and URL revalidation     |
| [BIND-02][bind-02] | §1–3, §5–6         | Partial         | Native sidebar and persisted state for included actions  |
| [USE-01][use-01]   | §1–14              | Partial         | Minimal stash view, with the limitations described below |

The [extension checks](extension-checks.md) verify the BIND-01 manifest and optional host grants at source level.

The [activation tests](../../tests/vitest/activation-plan.test.ts) and [group tests](../../tests/vitest/groups.test.ts)
verify that CAP-01 §3–5 and GRP-02 §1 enforce explicit ports on whole-host wildcards.

[File transfer verification][transfer-evidence], [format tests][transfer-format],
[coordinator tests][transfer-merge] and [sidebar workflows][transfer-sidebar] cover the import and export
actions in `CAP-01 §8` and the file contract in `§9–12`.
The [transfer guide](../how-to-guides/transfer-managed-sites.md)
describes the local permission checks.

The [activation update](../../openspec/changes/archive/2026-12-21-complete-site-activation/tasks.md)
adds [shared URL matching](../../tests/vitest/activation-plan.test.ts) for path and query wildcards,
a [single permission prompt](../../tests/vitest/activation-controls.test.ts) for shorthand,
and [keyboard submission](../../tests/playwright/workflows/site-activation.spec.ts).
The same workflow checks the CAP-01 trailing wildcard hint at 196 px. The input describes query
matching for explicit patterns without a final wildcard using only the draft.
[Form tests](../../tests/SOCStash.Sidebar.Tests/SiteActivationTests.cs) verify that advice clears
after saving the unchanged pattern.
[Toolbar tests](../../tests/playwright/workflows/popup.spec.ts) cover activation scope, keyboard access,
fallback labels, unavailable sites and appearance in Firefox.
[Coordinator tests](../../tests/vitest/activation-coordinator.test.ts) cover stale definitions, removal during
a pending prompt and restoring access to open documents. These tests use controlled browser adapters.

The [URL checker decision](../../adr/0006-check-document-urls.md) limits interaction to matching routes.
The [rendered Firefox test](../../tests/playwright/workflows/url-gate.spec.ts) covers same-document
changes, stale authorization, field detection, prompt teardown, submission and shortcut feedback.
Coordinator tests cover host grants, shared registrations, port checks, startup and revocation.
A temporary Firefox 159 extension fixture with pregranted localhost access verified activation,
removal, path, query and port matching, `pushState` and `replaceState`. This check did not verify
a signed Firefox ESR installation or native permission prompts.

## Selection capture and analyst stashes

Evidence: [selection capture spec][capture-spec], [analyst stashes spec][stashes-spec],
[archived slice][capture-proposal], [Firefox ESR and interruption checks][capture-evidence],
[shared rules tests][core-tests], [sidebar tests][sidebar-tests], and [rendered workflow tests][rendered-tests].
Firefox tests cover placement, theme, keyboard cancellation and saving the full value from a shortened preview.
These rows cover only this slice, not full requirements.

| Requirement          | Clauses      | Status  | Coverage                                                              |
| -------------------- | ------------ | ------- | --------------------------------------------------------------------- |
| [CAP-02][cap-02]     | §1–12        | Partial | Manual ordinary-text capture, validation, stash-local duplicates      |
| [STASH-01][stash-01] | §1–7         | Partial | Isolated persistent stashes, flat list, no grouping or pin management |
| [STASH-02][stash-02] | §2–6         | Partial | Capture and switching preserve pair sets, expiry deferred             |
| [STASH-03][stash-03] | §1–5, §7     | Partial | Initialization, manual selection, indicator, restart persistence      |
| [STASH-04][stash-04] | §1–4, §6–7   | Partial | Sidebar creation in this slice, without URL ownership                 |
| [USE-01][use-01]     | §1–9, §11–14 | Partial | Inline active stash details, no full action set or groups             |
| [BIND-02][bind-02]   | §1–6, §9–10  | Partial | Sidebar and rehydration for this slice, no clipboard operations       |

The [selection workflows][rendered-tests] exercise CAP-02 §11 private field suggestions, trusted input,
keyboard and pointer selection, stale group changes and free entry.

The [selection workflows][rendered-tests] now exercise CAP-02 §1–6 and §12 for Ctrl drags in live fields,
disjoint Firefox selections with controls and recovery of an unsent prompt after renewed authorization.
The reconnect tests simulate port events. They do not verify native Firefox idle timing or arbitrary widgets.
Clipboard actions, templates, grouping, expiry and large-list performance are covered in separate slices.
The evidence uses a dedicated Firefox 153.8.0 ESR test profile and does not establish disk-failure durability.

## Firefox sidebar layout refinement

The [archived layout change][layout-proposal] adds inline pairs or an empty state to the active stash row
and grouped each managed site's URL, status, and actions. The [rendered sidebar tests][layout-tests]
check narrow reflow and keyboard switching. The [completed verification tasks][layout-tasks] include a packaged
Firefox ESR check at its 196 px minimum sidebar width. This refines the delivered portions of
[USE-01][use-01], [STASH-01][stash-01], [STASH-03][stash-03], and [CAP-01][cap-01]
without changing their partial coverage status. Domain-based grouping and clipboard behavior remain out of scope.

The [investigation workspace](../how-to-guides/use-stash-workspace.md) now groups stash actions in a menu.
The [stash workflow](../../tests/playwright/workflows/stash-naming.spec.ts) checks keyboard inspection,
menu dismissal, rename across windows and the field and template layout at 196, 610 and 990 px.
This extends the evidence for [USE-01][use-01] and [STASH-01][stash-01] within the same partial coverage.

The [preferences workflow](../../tests/playwright/workflows/preferences.spec.ts) checks keyboard navigation,
managed site and template shortcuts, adaptive preferences and the saved website notification corner.
The [full transfer workflow](../../tests/playwright/workflows/preferences-transfer.spec.ts) checks that the
corner appears in the review and survives re-export. The application menu
now opens **Managed sites** directly or through **Preferences**.
The [language workflow](../../tests/playwright/workflows/languages.spec.ts) checks labeled pool and group details.
The [site](../../tests/playwright/workflows/sidebar.spec.ts) and
[template](../../tests/playwright/workflows/templates.spec.ts) workflows check management and transfer controls.

The [section menu](../../tests/playwright/workflows/sub-stashes.spec.ts) and
[confirmation](../../tests/playwright/workflows/evidence-dialogs.spec.ts) workflows check [USE-01][use-01]
menu styling, keyboard focus and visible deletion choices at narrow widths.
See [UI patterns](ui-patterns.md) for reference callers and examples.

The [large stash workflow](../../tests/playwright/workflows/large-stash.spec.ts) checks
[USE-01][use-01] §9–11 with 1,000 pairs at 196 px. Firefox skips distant row content and
reveals focused controls under the [rendering contract](../../openspec/specs/sidebar-rendering/spec.md).
This verifies rendering and focus, without setting a timing threshold for scrolling.

The [retention workflow](../../tests/playwright/workflows/stash-retention.spec.ts) verifies the divider
between stash summaries after pinning and unpinning under STASH-01 and STASH-08.

[USE-01][use-01] §15 covers blocking destructive confirmations. See the
[confirmation reference](ui-patterns.md#confirm-removal),
[clear workflows][removal-workflows], [history tests](../../tests/playwright/workflows/capture-insights.spec.ts),
[bookmark and Notes choices](../../tests/playwright/workflows/outcomes.spec.ts) and
[import review tests](../../tests/playwright/workflows/preferences-transfer.spec.ts).
Confirmations block this sidebar. Ordinary single-pair deletion retains its Undo notification.

## Captured pair editing

Evidence: [pair editing spec][edit-spec], [archived findings][edit-findings], [edit rules tests][edit-core-tests],
[sidebar tests][sidebar-tests], and [rendered editing workflows][edit-rendered-tests]. The spec is the intended
contract, not evidence that every clause is satisfied.

| Requirement      | Clauses | Status  | Coverage                                                       |
| ---------------- | ------- | ------- | -------------------------------------------------------------- |
| [CAP-06][cap-06] | §1–17   | Partial | Editing, validation, traversal, and persistence for this slice |
| [CAP-07][cap-07] | §5      | Partial | Duplicate-resolution deletion preserves sequence and renumbers |

[Inline layout checks](../../tests/playwright/workflows/inline-editing.spec.ts) compare field and row
positions before and during edits in wide and stacked layouts.

The [pair session tests](../../tests/vitest/pair-session.test.ts) exercise background save on disconnect,
cancellation and one-shot rejection notices for `CAP-06 §10`. Native teardown timing and competing
packaged windows still need separate verification.
See [captured pair removal](#captured-pair-removal) for general deletion and undo. Pin management
and templates remain outside the editing slice. No full coverage is claimed.

## Detected pair capture

Evidence: [detected pair capture spec][detected-spec], [archived scope][detected-proposal],
[Firefox ESR findings][detected-findings], [detection tests][detection-tests],
[rendered capture workflows][detected-workflows], and [shared capture tests][detected-core-tests].

| Requirement      | Clauses          | Status  | Coverage                                                        |
| ---------------- | ---------------- | ------- | --------------------------------------------------------------- |
| [CAP-03][cap-03] | §1–15            | Partial | Explicit and nearby labels, definition lists, structural rules  |
| [CAP-04][cap-04] | §1–11            | Partial | Pointer and keyboard capture with rule precedence and fallback  |
| [CAP-02][cap-02] | §2–4, §7, §10    | Partial | Live control selections, mixed ranges, type and key spacing     |
| [CAP-05][cap-05] | §1–6             | Partial | String fidelity, declared metadata and stash-local duplicates   |
| [CAP-06][cap-06] | §6               | Partial | Pair editing preserves internal spaces after trimming           |

The [rendered field change](../../openspec/changes/archive/2026-12-21-extend-rendered-field-capture/proposal.md)
extends capture in authorized top-level documents. The [manual selection workflows][rendered-tests]
cover live text controls, mixed selections and password exclusion. The [detection workflows][detected-workflows]
cover nearby labels, linked values in tables, definitions and declarative rule fallback.
See [Kibana profiles](#query-output-adapters).
The [Firefox detection workflows][detected-workflows] measure CAP-03 §13 after layout settles.
They check visible results in a virtualized grid with clipped rows and columns, exclude invalid
CAP-04 §3 keys from highlights and keyboard choices, and distinguish validation errors from
unconfirmed saves in CAP-07 feedback.
The [caption workflow][detected-workflows] checks CAP-03 §3–5 and CAP-04 §3 with nested listboxes,
outputs and live textarea values. Hidden or transparent captions alone cannot supply a key.
The [mixed selection workflow][rendered-tests] checks block breaks, inline spacing and live values for CAP-02 §2–4.
The [clipping workflow][detected-workflows] checks full and partial clipping of pairs under CAP-03 §7 and CAP-04 §1.
Firefox tests check Ctrl outlines on light and dark surfaces and with forced colors enabled.
The [append tests][detected-core-tests] check type metadata and duplicate handling across capture paths.
The [table change](../../openspec/changes/archive/2026-12-21-capture-explicit-table-fields/proposal.md)
covers CAP-03 §7 and CAP-04 §7 for named headers and one-to-one row or column scopes.
The [rendered table checks][detected-workflows] include link capture and ambiguous-cell rejection.
The [selection workflows][rendered-tests] verify CAP-02 §1–3 and §10 inside nested open shadow roots, including
focus restoration, live values and exclusion of closed-root text. The [detection workflows][detected-workflows]
verify CAP-03 §3–9 and CAP-04 §1–4 for local label IDs, changing fields and invisible hosts.
Frames, closed roots, inaccessible custom widgets and guessed column headers are outside the supported scope.

The [packaged Firefox ESR checks][detected-findings] verified keyboard capture, restart persistence,
and blocked capture on unauthorized or revoked hosts. They also recorded prompt loss with a shortened
background idle timeout. See the [rendered manual capture test][rendered-tests] and
[edit rules tests][edit-core-tests] for key spacing coverage.

## Captured pair removal

The [toast feedback contract](../../openspec/specs/toast-feedback/spec.md) covers CAP-07 §6–10 on both surfaces.
[Website capture][detected-workflows] and [sidebar removal][removal-workflows]
exercise notifications and independent Undo actions.

Evidence: [pair removal spec][removal-spec], [analyst stashes spec][stashes-spec],
[archived verification][removal-verification], [shared rules tests][removal-core-tests],
[sidebar tests][removal-sidebar-tests], [rendered workflows][removal-workflows],
and [IndexedDB transaction tests][removal-transactions].

| Requirement        | Clauses         | Status          | Coverage                                                                  |
| ------------------ | --------------- | --------------- | ------------------------------------------------------------------------- |
| [CAP-07][cap-07]   | §1–5, §13       | Implemented     | Delete, undo, and confirmed clear in active and inactive stashes          |
| [CAP-07][cap-07]   | §6–11           | Implemented     | Toast stacking, overflow, pause and reset, dismissal, and view-local undo |
| [CAP-07][cap-07]   | §12             | Partial         | Clear empties the stash and retains its identity and capture counter      |
| [CAP-07][cap-07]   | §14, §16        | Implemented     | Activity updates and durable removal without host page writes             |
| [CAP-07][cap-07]   | §15             | Not implemented | Pin management is outside this slice                                      |
| [CAP-06][cap-06]   | §8, §17         | Partial         | Duplicate resolution is final and unresolved edits block removal          |
| [USE-01][use-01]   | §3, §7, §9, §11 | Partial         | Keyboard operation at 196 px and refresh across open views                |
| [BIND-02][bind-02] | §5–6, §9        | Partial         | The sidebar reads committed state and reconstructs it when reopened       |

Rendered Firefox workflows verified cross-view updates and narrow sidebar operation. The native Firefox ESR
smoke used a temporary unsigned package and verified delete, undo, close and reopen, and confirmed clear.
Signed installation, a full browser restart, and competing native windows were not verified for this slice.

## Captured pair copy

Evidence: [pair copy spec][copy-spec], [archived Firefox ESR findings][copy-findings],
[sidebar tests][copy-sidebar-tests], [adapter tests][copy-adapter-tests], and [rendered workflows][copy-workflows].

| Requirement        | Clauses       | Status      | Coverage                                                               |
| ------------------ | ------------- | ----------- | ---------------------------------------------------------------------- |
| [USE-02][use-02]   | §1–10, §12–14 | Implemented | Separate name, value and pair actions with no stash writes             |
| [USE-02][use-02]   | §11           | Partial     | Immediate shortcut and native selection precedence on Firefox ESR      |
| [USE-01][use-01]   | §9, §11–12    | Partial     | Full copy despite truncation at 196 px and native selection preserved  |
| [BIND-02][bind-02] | §7–8          | Implemented | Panel clipboard writes and failure handling for single-pair copy       |
| [CAP-05][cap-05]   | §3–5          | Partial     | Pair copy uses committed strings without interpretation                |

Pointer copy uses the specified 500 ms window for a field. The pair button and contextual menu copy immediately.
A native double-click recognized after that window can open the editor after the first click has copied.
The [rendered workflows][copy-workflows] cover each copy action, the shared sidebar toast and announcement,
keyboard menu, F2, deletion and undo.
The archived Firefox ESR findings predate the change to field clicks. Cmd+C routing is covered by
adapter tests but was not verified in a packaged macOS build. See [active stash bulk copy](#active-stash-bulk-copy)
for whole-stash copy and [query templates](#query-templates) for formatted queries.

## Query templates

[Core](../../tests/SOCStash.Core.Tests/QueryCompletionTests.cs) and
[Firefox](../../tests/playwright/workflows/query-completion.spec.ts) cover TPL-01 §11 field completion.

Evidence includes the [query template contract](../../openspec/specs/query-templates/spec.md),
[shared rules tests](../../tests/SOCStash.Core.Tests/QueryTemplateTests.cs),
[syntax tests](../../tests/SOCStash.Core.Tests/QuerySyntaxTests.cs),
[sidebar tests](../../tests/SOCStash.Sidebar.Tests/TemplatePanelTests.cs),
[rendered workflows](../../tests/playwright/workflows/templates.spec.ts) and
[download checks](../../tests/vitest/template-download.test.ts).
Core tests exercise body selection, duplicate languages and order-independent review. The
[preferences workflow](../../tests/playwright/workflows/preferences-transfer.spec.ts) changes one
language during review and verifies all sources survive a complete preferences round trip.
The [template guide](../how-to-guides/use-query-templates.md) describes the local file and clipboard flows.
The [capture insights workflows](../../tests/playwright/workflows/capture-insights.spec.ts) cover group usage.
Outside a URL group, the three shortcuts use successful copies in the current sidebar session.
Sidebar tests cover ten-result name search and the independent library filter.
Browser workflows check downloaded JSON for a single checked entry and the whole library,
including templates hidden by filtering and pagination. They also cover returning to the active investigation.

| Requirement | Clauses | Status      | Coverage                                                                |
| ----------- | ------- | ----------- | ------------------------------------------------------------------------|
| TPL-01      | §1–11   | Implemented | Language drafts, syntax feedback, occurrence picker and formatted copy  |
| TPL-02      | §1–6    | Implemented | Active pool filtering, full settings library and copy-time checks       |
| TPL-03      | §1–8    | Implemented | Versioned source files, atomic review and confirmed download on removal |
| LANG-04     | §6–7    | Implemented | Effective language preselects new drafts and chooses a saved body       |

Browser tests use rendered Firefox with fixture stash data. The download completion checks simulate Firefox
events. Native permission prompts, signed package restarts and live SIEM behavior were not verified.

## Active stash bulk copy

Evidence: [pair copy spec][copy-spec], [archived Firefox ESR findings][bulk-copy-findings],
[Core formatting tests][bulk-copy-core-tests], [sidebar tests][bulk-copy-sidebar-tests],
[adapter tests][copy-adapter-tests], and [rendered workflows][copy-workflows].

| Requirement        | Clauses     | Status      | Coverage                                                   |
| ------------------ | ----------- | ----------- | ---------------------------------------------------------- |
| [USE-03][use-03]   | §1–4        | Implemented | Literal ordered output for a nonempty active stash         |
| [USE-03][use-03]   | §5–6        | Implemented | Count feedback, no retry, stash write, or host-page effect |
| [USE-01][use-01]   | §3, §9, §11 | Partial     | Copy-all control with keyboard operation at 196 px         |
| [BIND-02][bind-02] | §7–8        | Implemented | Panel clipboard writes and failure handling for bulk copy  |

Packaged Firefox ESR verification confirmed keyboard copy and exact paste without host access or changes
to the host selection. Controlled adapter tests exercised clipboard rejection. The package check did not
cover signed installation or other operating systems.

## Query output adapters

See [PLAT-01](requirements.md#plat-01-adapter-contract-and-output-format-registry),
[PLAT-02](requirements.md#plat-02-elastic-and-kibana-reference-adapter) and
the [query adapter contract](../../openspec/specs/query-adapters/spec.md).

| Requirement | Clauses | Status      | Coverage                                                   |
| ----------- | ------- | ----------- | ---------------------------------------------------------- |
| PLAT-01     | §1–3    | Implemented | Registration, exact lookup and formatter conformance       |
| PLAT-01     | §4      | Implemented | Declarative profiles on authorized pages                   |
| PLAT-02     | §1–2    | Implemented | KQL, Lucene and ES\|QL quoted literals and rejection       |
| PLAT-02     | §3–5    | Implemented | Recognized Kibana layouts in synthetic browser fixtures    |
| PLAT-02     | §6–7    | Implemented | Declared field types and whole-value template literals     |

PLAT-02 §6–7 covers type markers in supported detail rows and grid headers.
[Capture tests](../../tests/SOCStash.Core.Tests/Stashes/DetectedCaptureTests.cs) verify that category
normalization preserves the original type and value.
[Template tests](../../tests/SOCStash.Core.Tests/QueryTemplateTests.cs) check that each placeholder
uses the selected pair's category, including repeated keys.

The [conformance tests](../../tests/SOCStash.Core.Tests/QueryAdapterTests.cs) exercise the registry and
whole-value formatting locally. The extension does not execute queries. These checks do not establish
server-side query semantics for a particular index mapping.

The [Kibana detection tests](../../tests/vitest/kibana.test.ts) and [capture workflows][detected-workflows]
use synthetic data. Live inspection covered Discover and Alerts grids, their detail tables and Timeline
over Alerts. Discover and Timeline ES|QL showed markers on some column headers.
The Alerts grid lacked type icons, while the alert details table included them.
Expanded Timeline ES|QL results used the same field icons as Discover details. Summary lists had
layout metadata only. Generic information icons and conflicting declarations cannot establish a type.

Manual queries tested quoted strings and numbers in KQL and Lucene. Lucene required an escaped
minus for a negative number. An ES|QL query with a numeric comparison, a Boolean and a quoted IP
address returned a matching row. These searches ran independently of the extension.
The browser workflows exercise the capture scripts on fixtures
for `/app/discover`, `/app/security/alerts` and `/app/security/timelines`. They check individual fields
in Summary lists, grid values under shared headers, detail rows and stale selection rejection.
Case fixtures cover the alerts grid on **Attachments** and the alert detail table opened from
**Attachments** or **Activity** on `/app/security/cases/{uuid}`. Live inspection confirmed the
case alerts container and shared Security alert detail markers.
The [persistence workflow](../../tests/playwright/workflows/kibana-persistence.spec.ts) simulates
a Firefox sender that retains the injection URL while the document changes location. It verifies
that saved pairs carry the full URL from the current frame and keep their original declarations.
The sidebar uses the saved data to copy a KQL query to a simulated clipboard. The
[coordinator tests](../../tests/vitest/activation-coordinator.test.ts) cover stale and unauthorized writes.
The same workflow checks that STAT-05 captures only visible detail fields while a case alert is open.
It checks that only captured alert evidence contributes STAT-04 rule names. Manual selections and detected
captures share the verified alert identity while unrelated comments stay at parent level.
Two alerts from one rule exercise quoted and unquoted IDs, shared field attribution and statistics.
The [Core tests](../../tests/SOCStash.Core.Tests/Stashes/SubStashTests.cs) distinguish reading `_id`
as metadata from capturing it as ordinary evidence.
These checks do not exercise an installed extension on a live tenant. Eligibility depends on visible labels
and supported markup, which can vary by view and release.

## Sub-stashes

[SUB-01](requirements.md#sub-01-organize-fields-in-sub-stashes) extends CAP-05 §6, CAP-07 §1–4 and WF-01.
[Core tests](../../tests/SOCStash.Core.Tests/Stashes/SubStashTests.cs) cover verified association, suppression,
independent copies, relinking and stale revisions.
The [sidebar workflow](../../tests/playwright/workflows/sub-stashes.spec.ts)
covers keyboard menu access and styling, drops on headings and rows, shared copy,
editing an independent value, section removal with Undo, compact naming forms and keyboard access to full source URLs.
[Sidebar tests](../../tests/SOCStash.Sidebar.Tests/ParentSectionTests.cs) check menu scope, global expansion,
flat lists, empty drop targets and Notes warnings.
The [parent section workflow](../../tests/playwright/workflows/parent-section.spec.ts) checks heading alignment,
persistent disclosure, drops, scoped copy, deletion warnings and Undo while retaining grouped fields.
The [dialog workflow](../../tests/playwright/workflows/evidence-dialogs.spec.ts) checks deletion focus,
action styling, shared field preservation, Undo and keyboard access to evidence choices.
[Notebook tests](../../tests/SOCStash.Sidebar.Tests/NotebookPanelTests.cs) exercise section suggestions.
[Report tests](../../tests/SOCStash.Core.Tests/OutcomeTemplateTests.cs) cover live names.

## Language pools and stash overrides

GRP-03 §2–5 settings actions show patterns with aliases.
See [group reference tests](../../tests/vitest/group-references.test.ts).

See the [language pools spec](../../openspec/specs/language-pools/spec.md),
[Core tests](../../tests/SOCStash.Core.Tests/Languages/LanguageTests.cs),
[pool tests](../../tests/vitest/language-pools.test.ts), [transfer tests](../../tests/vitest/language-transfer.test.ts)
and [sidebar workflow](../../tests/playwright/workflows/languages.spec.ts).

| Requirement | Clauses | Status      | Coverage                                                   |
| ----------- | ------- | ----------- | ---------------------------------------------------------- |
| LANG-01     | §1–8    | Partial     | Pool management, eligible choices and cleanup on refresh   |
| LANG-02     | §1–6    | Implemented | Draft and saved defaults, reconciliation and live display  |
| LANG-03     | §1–10   | Implemented | Group references, reviewed settings merge and ID mapping   |
| LANG-04     | §1–5    | Partial     | Inheritance, explicit overrides and invalidation on read   |

The saved pool overview displays registered labels for both members and defaults at 196 CSS pixels.
A failed automatic clear identifies the stash and the original language ID, including withdrawn IDs.
The registry ships with the extension. A new build rechecks stored IDs on load.
The [recovery tests](../../tests/vitest/language-transfer.test.ts) exercise LANG-04 §5 across sidebar reload.
Failed clears retain only stash and language IDs locally. A sidebar storage snapshot survives a failed retry write.
If all stores reject writes, only the open view can retain a new retry.
Template preselection and filtering belong to the separate template workflow.

## Optional stash naming

Evidence: [analyst stashes spec][stashes-spec], [archived Firefox ESR findings][naming-findings],
[Core rename tests][naming-core-tests], [dispatcher tests][naming-dispatch-tests],
[sidebar tests][sidebar-tests], [rename lifecycle tests][naming-lifecycle-tests],
and [rendered naming workflows][naming-workflows].

| Requirement          | Clauses  | Status      | Coverage                                                 |
| -------------------- | -------- | ----------- | -------------------------------------------------------- |
| [STASH-06][stash-06] | §1, §3–5 | Implemented | Optional inline names, validation, and editor lifecycle  |
| [STASH-06][stash-06] | §2       | Implemented | Localized fallbacks above surviving stash numbers        |
| [STASH-06][stash-06] | §6       | Partial     | Resolves a draft before creation or switching            |
| [STASH-06][stash-06] | §7       | Implemented | Durable rename that preserves captured pairs and order   |
| [STASH-06][stash-06] | §8–9     | Implemented | Committed labels in existing UI and rename activity      |
| [STASH-01][stash-01] | §3, §7   | Partial     | Visible names that survive reopening and restarting      |
| [STASH-07][stash-07] | §3       | Partial     | A changed name updates the stash activity timestamp      |
| [CAP-06][cap-06]     | §10, §17 | Partial     | Rename teardown and open pair edits when starting rename |

The [transaction workflow][removal-transactions] checks localized label conflicts across rename,
reload from IndexedDB, clearing a custom name and capture. The Core and dispatcher tests also check
reserved future numbers, duplicate custom names, legacy snapshots and the creation counter.
[Deletion tests](../../tests/SOCStash.Core.Tests/Stashes/StashDeletionTests.cs) cover interior gaps,
automatic replacement, expiry of the last stash and isolation of stale Undo requests.
[Lifecycle tests](../../tests/SOCStash.Sidebar.Tests/StashLifecycleTests.cs) verify that a rename
can move both the stash and its group without changing the active investigation. Pair order is preserved.
Whole-stash deletion, pinning, and expiry enforcement are outside this slice. The known pair editor
teardown gap remains unchanged.

Packaged Firefox ESR verification covered the native sidebar closing immediately after valid or invalid
input, cancellation followed by close, browser restart, and named feedback in both capture flows.
Rendered Firefox workflows verified the 196 px layout, focus, and competing views. The native run used
an unsigned package and did not verify competing native windows or abrupt shutdown.

## Stash pinning and idle expiry

Evidence: [analyst stashes spec][stashes-spec], [archived verification][retention-findings],
[shared rules tests][retention-core-tests], [sidebar tests][retention-sidebar-tests],
[rendered Firefox workflows][retention-workflows], and [IndexedDB transaction tests][removal-transactions].

| Requirement          | Clauses         | Status      | Coverage                                                  |
| -------------------- | --------------- | ----------- | --------------------------------------------------------- |
| [STASH-07][stash-07] | §1–2, §4, §6–12 | Implemented | 1–1,440 minute idle expiry and silent removal             |
| [STASH-07][stash-07] | §3              | Partial     | Activity includes accepting a resume offer                |
| [STASH-07][stash-07] | §5              | Partial     | Checks on stash access, capture, and open sidebar refresh |
| [STASH-08][stash-08] | §1, §3–7        | Implemented | Durable pins, reset on unpin, pinned-first order          |
| [STASH-08][stash-08] | §2              | Partial     | Pin protects from expiry, not pair removal or clear       |
| [STASH-01][stash-01] | §3, §5–7        | Partial     | Visible pins and order in the flat list                   |
| [STASH-02][stash-02] | §1              | Implemented | Temporary by default                                      |
| [STASH-03][stash-03] | §2, §5          | Partial     | Atomic active replacement and capture recovery            |
| [CAP-07][cap-07]     | §15             | Implemented | Pinning does not block pair deletion or clearing          |
| [USE-01][use-01]     | §3, §9, §11     | Partial     | Keyboard pin and retention controls verified at 196 px    |

An empty active stash keeps its number until capture or a switch changes its eligibility.
[Deadline tests](../../tests/SOCStash.Sidebar.Tests/EmptyStashExpiryTests.cs) and the Firefox
retention workflow cover an idle reload, inactive deadlines and the next capture under STASH-07 §8.
The [detected capture workflow][detected-workflows] checks that creation and activation are announced with the
first saved pair under STASH-03 §2 and STASH-04 §7. Later captures confirm only the saved pair and destination.

Existing stashes without pin metadata enter retention as unpinned and keep their saved activity timestamps.
Manual whole-stash deletion and URL-based grouping remain outside this slice. Cross-view refresh was
verified in rendered Firefox. The native ESR restart smoke used aged timestamps and an unsigned package.
It did not verify competing native windows or abrupt shutdown.

## New-stash keyboard shortcut

Evidence: [analyst stashes spec][stashes-spec], [archived Firefox ESR findings][shortcut-findings],
[adapter tests][shortcut-adapter-tests], [editor tests][sidebar-tests], [rendered activation workflow][shortcut-workflow],
and [IndexedDB transaction tests][removal-transactions].

| Requirement          | Clauses       | Status      | Coverage                                                    |
| -------------------- | ------------- | ----------- | ----------------------------------------------------------- |
| [STASH-05][stash-05] | §1, §3–7      | Implemented | Firefox shortcut, focus retention, site offer, and fallback |
| [STASH-05][stash-05] | §2            | Implemented | Shared creation and [exact URL reuse](#stash-creation-urls) |
| [STASH-04][stash-04] | §5–7          | Partial     | Draft resolution, keyboard entry point, and feedback        |
| [CAP-01][cap-01]     | §1, §7, §13   | Partial     | Sidebar activation and access recovery after explicit input |
| [USE-01][use-01]     | §4–5, §9, §11 | Partial     | User-invoked opening and narrow, keyboard-operable offer    |
| [BIND-02][bind-02]   | §3, §5–6      | Partial     | Immediate native opening followed by verified creation      |

Granting site access does not replay the shortcut or create a stash. The original shortcut slice was
verified with an unsigned Linux Firefox ESR package in one native window. See [stash creation URLs]
for the later URL ownership and reuse evidence. Competing native editors and other operating systems
were not verified in the original shortcut slice.

## Stash record creation time

New stashes retain their UTC creation time across reuse. Legacy records without it remain readable.
See [creation tests](../../tests/SOCStash.Core.Tests/Stashes/StashCreationTimeTests.cs).

## Whole-stash deletion

Evidence: [stash deletion spec][stash-delete-spec], [pair editing spec][edit-spec],
[archived Firefox ESR findings][stash-delete-findings], [shared rules tests][stash-delete-core-tests],
[sidebar tests][stash-delete-sidebar-tests], [rendered workflows][removal-workflows], and
[IndexedDB transaction tests][removal-transactions].

| Requirement          | Clauses         | Status      | Coverage                                                    |
| -------------------- | --------------- | ----------- | ----------------------------------------------------------- |
| [STASH-09][stash-09] | §1–6            | Implemented | Confirmed deletion, draft handling, and active replacement  |
| [STASH-08][stash-08] | §2              | Implemented | Pinning also permits explicit whole-stash deletion          |
| [STASH-03][stash-03] | §2, §4–5        | Partial     | Atomic active replacement and capture after deletion        |
| [CAP-06][cap-06]     | §10, §17        | Partial     | Target draft kept until deletion commits                    |
| [USE-01][use-01]     | §2–3, §6–9, §11 | Partial     | Deletion without site access, with narrow and live sidebars |

Two native Firefox ESR windows verified that deleting an inactive pinned stash preserves the active selection
and deleting the active stash creates a replacement. Reopen, restart, and capture into the replacement were
verified with an unsigned Linux package. The general pair editor teardown gap remains unchanged.

## URL groups and aliases

[Group contract](../../openspec/specs/stash-groups/spec.md),
[URL precedence and settings tests](../../tests/vitest/groups.test.ts) and
[Firefox workflow](../../tests/playwright/workflows/groups.spec.ts) cover grouping independently of host access.
The [host preview tests](../../tests/vitest/group-preview.test.ts) compare GRP-02 §15 counts with saved membership.
The [Firefox preview](../../tests/playwright/workflows/group-preview.spec.ts) checks that only Add group offers
suggestions. It covers overlapping selections, keyboard focus, cancellation and explicit confirmation.
The [group editor workflow](../../tests/playwright/workflows/group-default-template.spec.ts) checks that Add and
Edit open the form, a conflict keeps the draft open, and saving or cancelling restores keyboard focus.

| Requirement | Clauses | Status      | Coverage                                                                  |
| ----------- | ------- | ----------- | ------------------------------------------------------------------------- |
| GRP-02      | §1–16   | Implemented | Derived groups, explicit settings, ordered badges and host preview        |
| GRP-03      | §1–11   | Partial     | Trimmed aliases, collisions, pattern edits and versioned settings files   |
| GRP-04      | §1–13   | Partial     | Three layouts, active tracking, keyboard navigation and selection         |
| STASH-01    | §3, §5  | Implemented | Reachable groups, pinned and recent stashes first                         |
| USE-01      | §3, §7  | Partial     | Grouped lists with settings refresh across open views                     |

[Group transfer tests](../../tests/vitest/language-transfer.test.ts) cover referenced pools and omitted languages.
Only full preferences transfer includes retention, resume rules and unused pools.
The [vertical layout workflow](../../tests/playwright/workflows/vertical-groups.spec.ts) covers
GRP-04 §6 and the vertical part of BIND-03 §7. Eight groups fill columns in keyboard order, then
scroll together at 196 px. The [rendering contract](../../openspec/specs/sidebar-rendering/spec.md)
bounds the group region to half the available width.
For GRP-04 §4 and §12–13, [dispatch tests](../../tests/SOCStash.Sidebar.Tests/GroupFollowTests.cs)
cover activation cycles and active undo. [Selection tests](../../tests/vitest/group-follow.test.ts)
verify capture tracking, restoring a deliberate selection, empty groups, concurrent choices and
retry after a failed settings write.
Large group counts and native multi-window interactions have not been verified on packaged Firefox ESR.

## Stash creation URLs

Evidence: [creation URL spec][url-spec], [archived Firefox ESR findings][stash-url-findings],
[shared rules tests][stash-url-core-tests], [URL adapter tests][stash-url-adapter-tests],
[sidebar tests][stash-url-sidebar-tests], [rendered workflows][removal-workflows], and
[IndexedDB transaction tests][removal-transactions].

| Requirement          | Clauses       | Status          | Coverage                                                   |
| -------------------- | ------------- | --------------- | ---------------------------------------------------------- |
| [STASH-10][stash-10] | §1, §4        | Implemented     | Authorized explicit creation and a URL-less fallback       |
| [STASH-10][stash-10] | §2–3, §5–7    | Implemented     | Userinfo removal, explicit edits, no backfill, exact reuse |
| [STASH-10][stash-10] | §8            | Partial         | URL in details, full copy and group labels in the switcher |
| [STASH-10][stash-10] | §9–13         | Implemented     | Same-window open, access checks, durable read-only URL     |
| [STASH-04][stash-04] | §4, §7        | Implemented     | Reuse activates the existing owner and confirms its label  |
| [BIND-03][bind-03]   | §1–3, §9      | Partial         | Window-scoped tab metadata and persistent host grants      |
| [BIND-03][bind-03]   | §4–6          | Implemented     | Tab and document events, sidebar offer, tab exclusion      |
| [BIND-03][bind-03]   | §8            | Partial         | Local switch, suppression interval and muted hosts         |
| [GRP-01][resume-id]  | §1–14         | Partial         | Offer and activate one unambiguous record on managed sites |
| [USE-01][use-01]     | §3, §6–9, §11 | Partial         | URL actions, live updates, and keyboard use at 196 px      |

For STASH-04 §2, [case URL tests][stash-url-core-tests] and the
[Firefox case workflow](../../tests/playwright/workflows/kibana-persistence.spec.ts) cover initial naming,
fallback and reuse. The [shortcut tests](../../tests/vitest/stash-shortcut.test.ts) cover title changes
during editor saves.

The [settings review workflow](../../tests/playwright/workflows/settings-errors.spec.ts) and
[validation tests](../../tests/vitest/settings-errors.test.ts) cover GRP-03 §11 and BIND-03 §8
for rejection under CAP-01 §10. The settings file keeps its version 1 format. A newer version
gets a distinct error. Structural failures identify the affected field or collection when known.

The [group workflow](../../tests/playwright/workflows/groups.spec.ts) checks alias disclosure by keyboard
and group labels on individual stash summaries at 196 px under STASH-10 §8 and GRP-03 §2–3.

Automatic creation leaves both URL fields empty even when triggered by capture or replacement.
The [lifecycle tests](../../tests/SOCStash.Sidebar.Tests/StashLifecycleTests.cs) check URL ownership.
Packaged Linux Firefox ESR
checks verified two-window tab routing, URL-less creation
after grant revocation, editor teardown, and restart persistence.
Full clipboard output was verified through the rendered adapter, not the native OS clipboard.
Signed installation, other operating systems, and abrupt shutdown during a write were not verified.

[Resume offers](../../openspec/specs/stash-resume/spec.md) use a separate record key.
Exact URL owners can share a record, so an ambiguous record has no offer.
For PLAT-02 §8 and GRP-01 §3–4, §7 and §9, the match includes the index and document ID on supported
Kibana Alerts flyouts. Live observation of two alerts confirmed that only `flyoutV2` changed.
Synthetic cases cover encoded parameters, repeated filters, invalid flyouts and different spaces.
For PLAT-02 §9 and STASH-10 §2, §6–7, [case tests](../../tests/SOCStash.Core.Tests/Stashes/StashUrlTests.cs)
check one owner across tabs, origin and space separation, older URLs and full capture provenance.
Observed Activity and Attachments URLs informed the synthetic Firefox fixture.
The [Firefox workflow](../../tests/playwright/workflows/stash-resume.spec.ts) checks offer and
acceptance against IndexedDB with a simulated runtime. It also checks two browser tabs with
separate case stashes. Leaving a banner unanswered allows a new offer after switching back
to Attachments or Similar cases. No live alert data is required.
[Match tests](../../tests/SOCStash.Core.Tests/Stashes/StashResumeTests.cs) and
[activation tests](../../tests/SOCStash.Sidebar.Tests/ResumeDispatchTests.cs) cover eligibility and
transaction checks. [Adapter tests](../../tests/vitest/stash-resume.test.ts) exercise tab events,
window routing, expiry, grants and suppression. A history notification repeating the same
document ID and URL leaves an existing offer in place. For GRP-01 §2–7 and BIND-03 §4–5, these tests also
check that delayed delivery requires the original eligible stash and window within the pending
deadline. Revoking access or muting a host clears the pending match.
[Rendered tests](../../tests/playwright/workflows/stash-resume.spec.ts)
exercise keyboard operation, reconnection and settings in the sidebar.
Packaged multi-window delivery has not been verified.
See the [resume guide](../how-to-guides/resume-an-investigation.md).

[resume-id]: requirements.md#grp-01-offer-to-resume-a-stash-on-return-to-its-site
[stash creation URLs]: #stash-creation-urls
[stash-10]: requirements.md#stash-10-creation-url-as-a-stash-property
[bind-03]: requirements.md#bind-03-firefox-tab-observation-binding
[url-spec]: ../../openspec/specs/analyst-stashes/spec.md#requirement-record-only-the-initiating-tabs-authorized-url
[stash-url-findings]: ../../openspec/changes/archive/2026-12-16-stash-creation-url/findings.md
[stash-url-core-tests]: ../../tests/SOCStash.Core.Tests/Stashes/StashUrlTests.cs
[stash-url-adapter-tests]: ../../tests/vitest/stash-url.test.ts
[stash-url-sidebar-tests]: ../../tests/SOCStash.Sidebar.Tests/StashPanelUrlTests.cs

[cap-01]: requirements.md#cap-01-activation-on-configured-sites
[bind-01]: requirements.md#bind-01-firefox-binding
[bind-02]: requirements.md#bind-02-firefox-sidebar-and-clipboard-binding
[use-01]: requirements.md#use-01-stash-view-in-the-browser-sidebar
[use-02]: requirements.md#use-02-click-to-copy-a-key-value-pair
[use-03]: requirements.md#use-03-copy-every-pair-of-a-stash-proposed-derived
[transfer-evidence]: ../../openspec/changes/archive/2026-12-21-allowlist-import-export/findings.md
[transfer-format]: ../../tests/vitest/allowlist.test.ts
[transfer-merge]: ../../tests/vitest/activation-coordinator.test.ts
[transfer-sidebar]: ../../tests/playwright/workflows/sidebar.spec.ts
[activation-spec]: ../../openspec/specs/firefox-site-activation/spec.md
[activation-proposal]: ../../openspec/changes/archive/2026-12-07-exact-firefox-site-activation/proposal.md
[activation-evidence]: ../../openspec/changes/archive/2026-12-07-exact-firefox-site-activation/findings.md

[cap-02]: requirements.md#cap-02-selection-capture-with-field-name-prompt
[cap-03]: requirements.md#cap-03-field-detection-and-highlighting
[cap-04]: requirements.md#cap-04-click-capture-of-a-detected-key-value-pair
[cap-05]: requirements.md#cap-05-accumulation-and-non-interpretation
[cap-06]: requirements.md#cap-06-edit-a-key-or-value
[cap-07]: requirements.md#cap-07-delete-pairs-clear-a-stash-and-deletion-toasts
[stash-01]: requirements.md#stash-01-multiple-stashes-visible-at-once
[stash-02]: requirements.md#stash-02-parallel-investigations-are-isolated
[stash-03]: requirements.md#stash-03-selecting-the-active-stash
[stash-04]: requirements.md#stash-04-creating-a-stash
[stash-05]: requirements.md#stash-05-keyboard-shortcut-for-a-new-stash
[stash-06]: requirements.md#stash-06-naming-a-stash
[stash-07]: requirements.md#stash-07-automatic-removal-of-temporary-stashes
[capture-spec]: ../../openspec/specs/selection-capture/spec.md
[stashes-spec]: ../../openspec/specs/analyst-stashes/spec.md
[capture-proposal]: ../../openspec/changes/archive/2026-12-08-capture-selection-into-stashes/proposal.md
[capture-evidence]: ../../openspec/changes/archive/2026-12-08-capture-selection-into-stashes/findings.md
[core-tests]: ../../tests/SOCStash.Core.Tests/Stashes/StashCommandsTests.cs
[sidebar-tests]: ../../tests/SOCStash.Sidebar.Tests/StashPanelTests.cs
[rendered-tests]: ../../tests/playwright/workflows/capture.spec.ts

[layout-proposal]: ../../openspec/changes/archive/2026-12-08-refine-firefox-sidebar-layout/proposal.md
[layout-tasks]: ../../openspec/changes/archive/2026-12-08-refine-firefox-sidebar-layout/tasks.md
[layout-tests]: ../../tests/playwright/workflows/sidebar.spec.ts

[edit-spec]: ../../openspec/specs/pair-editing/spec.md
[edit-findings]: ../../openspec/changes/archive/2026-12-08-edit-captured-pairs/findings.md
[edit-core-tests]: ../../tests/SOCStash.Core.Tests/Stashes/PairEditTests.cs
[edit-rendered-tests]: ../../tests/playwright/workflows/pair-editing.spec.ts

[detected-spec]: ../../openspec/specs/detected-pair-capture/spec.md
[detected-proposal]: ../../openspec/changes/archive/2026-12-13-detected-pair-capture/proposal.md
[detected-findings]: ../../openspec/changes/archive/2026-12-13-detected-pair-capture/findings.md
[detection-tests]: ../../tests/vitest/detection.test.ts
[detected-workflows]: ../../tests/playwright/workflows/detected-capture.spec.ts
[detected-core-tests]: ../../tests/SOCStash.Core.Tests/Stashes/DetectedCaptureTests.cs

[removal-spec]: ../../openspec/specs/pair-removal/spec.md
[removal-verification]: ../../openspec/changes/archive/2026-12-13-delete-and-restore-pairs/tasks.md
[removal-core-tests]: ../../tests/SOCStash.Core.Tests/Stashes/PairRemovalTests.cs
[removal-sidebar-tests]: ../../tests/SOCStash.Sidebar.Tests/StashPanelUndoTests.cs
[removal-workflows]: ../../tests/playwright/workflows/pair-removal.spec.ts
[removal-transactions]: ../../tests/playwright/workflows/stash-transactions.spec.ts

[copy-spec]: ../../openspec/specs/pair-copy/spec.md
[copy-findings]: ../../openspec/changes/archive/2026-12-14-copy-captured-pair/findings.md
[copy-sidebar-tests]: ../../tests/SOCStash.Sidebar.Tests/StashPanelCopyTests.cs
[copy-adapter-tests]: ../../tests/vitest/stash-sidebar-copy.test.ts
[copy-workflows]: ../../tests/playwright/workflows/pair-removal.spec.ts
[bulk-copy-findings]: ../../openspec/changes/archive/2026-12-14-copy-active-stash-pairs/findings.md
[bulk-copy-core-tests]: ../../tests/SOCStash.Core.Tests/Stashes/PairClipboardTextTests.cs
[bulk-copy-sidebar-tests]: ../../tests/SOCStash.Sidebar.Tests/StashPanelBulkCopyTests.cs

[naming-findings]: ../../openspec/changes/archive/2026-12-14-name-analyst-stashes/findings.md
[naming-core-tests]: ../../tests/SOCStash.Core.Tests/Stashes/StashRenameTests.cs
[naming-dispatch-tests]: ../../tests/SOCStash.Sidebar.Tests/StashDispatchTests.cs
[naming-lifecycle-tests]: ../../tests/vitest/stash-rename-session.test.ts
[naming-workflows]: ../../tests/playwright/workflows/stash-naming.spec.ts

[stash-08]: requirements.md#stash-08-pinning-a-stash
[stash-09]: requirements.md#stash-09-deleting-a-stash
[retention-findings]: ../../openspec/changes/archive/2026-12-15-retain-analyst-stashes/findings.md
[retention-core-tests]: ../../tests/SOCStash.Core.Tests/Stashes/StashRetentionTests.cs
[retention-sidebar-tests]: ../../tests/SOCStash.Sidebar.Tests/StashPanelRetentionTests.cs
[retention-workflows]: ../../tests/playwright/workflows/stash-retention.spec.ts

[shortcut-findings]: ../../openspec/changes/archive/2026-12-15-create-stash-by-shortcut/findings.md
[shortcut-adapter-tests]: ../../tests/vitest/stash-shortcut.test.ts
[shortcut-workflow]: ../../tests/playwright/workflows/stash-shortcut.spec.ts

[stash-delete-spec]: ../../openspec/specs/analyst-stashes/spec.md#requirement-confirm-permanent-deletion-of-one-stash
[stash-delete-findings]: ../../openspec/changes/archive/2026-12-16-delete-analyst-stashes/findings.md
[stash-delete-core-tests]: ../../tests/SOCStash.Core.Tests/Stashes/StashDeletionTests.cs
[stash-delete-sidebar-tests]: ../../tests/SOCStash.Sidebar.Tests/StashPanelDeletionTests.cs

## Complete preference transfer

| Requirement | Clauses | Status      | Evidence scope                                                 |
| ----------- | ------- | ----------- | -------------------------------------------------------------- |
| PREF-01     | §1–8    | Implemented | Local export, combined review, impact checks and atomic import |

The [sidebar specification](../../openspec/specs/sidebar-preferences/spec.md) defines the transfer.
The [application menu tests](../../tests/playwright/workflows/preferences.spec.ts) verify keyboard access
to Preferences and the management shortcuts, including dismissal, focus and narrow labels.
[Validation tests](../../tests/vitest/preferences.test.ts) exercise section boundaries and duplicate pool diagnostics.
[Group review tests](../../tests/vitest/group-references.test.ts) verify kept rows use the saved alias and pattern.
The [Firefox workflow](../../tests/playwright/workflows/preferences-transfer.spec.ts) covers a fresh profile,
a failed write, cancellation, stale reviews, conflicts, expiry acknowledgement and a second sidebar.
See [Transfer all settings](../how-to-guides/transfer-preferences.md) for the manual procedure.

## Standalone import reviews

The [sidebar specification](../../openspec/specs/sidebar-preferences/spec.md) covers shared review controls.
Firefox workflows check [Groups](../../tests/playwright/workflows/settings-errors.spec.ts),
[Managed sites](../../tests/playwright/workflows/sidebar.spec.ts) and
[Templates](../../tests/playwright/workflows/templates.spec.ts).
[Coordinator tests](../../tests/vitest/activation-coordinator.test.ts) cover CAP-01 §11 confirmation
and refreshed previews after another import or a change to Firefox access.

## Investigation workflows

| Requirement | Scope                        | Status      | Evidence                                                  |
| ----------- | ---------------------------- | ----------- | --------------------------------------------------------- |
| WF-01       | [Notes][notes-spec]          | Implemented | [Core][notes-tests], [UI][notes-ui], [Tests][notes-panel] |
| WF-02–05    | [Analysis][report-spec]      | Implemented | [Workflow][report-ui], [Review][report-tests]             |
| STAT-01–05  | [Capture][stats-spec]        | Implemented | [Counters][counters], [Firefox][signals]                  |
| STAT-06     | [Transfer][counts], PREF-01  | Implemented | [Codec][codec], [Firefox][transfer]                       |

WF-01 covers §1–6, the CAP-07 §2–4 exceptions and STASH-07 §3.
The [group default workflow](../../tests/playwright/workflows/group-default-template.spec.ts) covers
WF-02 §7–8 selection, creation and decisions about existing Notes after a URL change.
For WF-02, the [Firefox workflow][report-ui] exercises the analysis chooser for both copying and insertion.
[Sidebar tests](../../tests/SOCStash.Sidebar.Tests/OutcomePanelTests.cs) check stale selections.

See the [analysis requirements][report-scope] and [statistics requirements][stats-scope] for clause scope.

[notes-spec]: ../../openspec/specs/stash-notebook/spec.md
[report-spec]: ../../openspec/specs/outcome-workflows/spec.md
[stats-spec]: ../../openspec/specs/capture-insights/spec.md
[counts]: ../../openspec/specs/statistics-transfer/spec.md
[report-scope]: outcome-workflows.md
[stats-scope]: capture-statistics.md
[notes-tests]: ../../tests/SOCStash.Core.Tests/Stashes/NotebookTests.cs
[notes-ui]: ../../tests/playwright/workflows/notebook.spec.ts
[notes-panel]: ../../tests/SOCStash.Sidebar.Tests/NotebookPanelTests.cs
[report-ui]: ../../tests/playwright/workflows/outcomes.spec.ts
[report-tests]: ../../tests/SOCStash.Core.Tests/OutcomeTemplateTests.cs
[counters]: ../../tests/SOCStash.Core.Tests/Stashes/CaptureInsightsTests.cs
[signals]: ../../tests/playwright/workflows/kibana-persistence.spec.ts

[codec]: ../../tests/SOCStash.Core.Tests/Stashes/StatisticsDocumentTests.cs
[transfer]: ../../tests/playwright/workflows/statistics.spec.ts

See [storage transactions](../../tests/playwright/workflows/stash-transactions.spec.ts) and
[complete transfer](../../tests/playwright/workflows/preferences-transfer.spec.ts) for replacement safety.
Browser workflows use local fixtures.
