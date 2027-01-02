<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## SOCStash code map

### Find the contract

Find an ID in the [implementation status table](requirements.md#implementation-status).
Follow its requirement and OpenSpec links, then locate the owner and regression tests below.
For example, check preferences transfer from the repository root.

```shell
rg -n 'PREF-01' docs/reference/requirements.md
openspec show sidebar-preferences --type spec
```

Use `openspec list --specs` for other capabilities and `openspec list` for changes in progress.
Follow the relevant change's tasks. Archived proposals can contain obsolete paths.

### Find an owner and a regression test

For UI work, choose a control in [UI patterns](ui-patterns.md) and
[plan the Firefox comparisons](../how-to-guides/review-ui-changes.md) before assigning implementation.

Paths below start in [Core](../../src/SOCStash.Core/), [Common](../../src/SOCStash.Browser.Common/)
or [Firefox](../../src/SOCStash.Browser.Firefox/). Search [tests](../../tests/) by the example filenames.

- **Feedback and errors.** Common `ToastCenter.cs` and `ToastStack.razor` share sidebar feedback and Undo.
  Firefox `scripts/activation/instrumentation.ts` renders website notifications even with the sidebar closed.
  Use `SettingsError` for headed alerts.
  See `pair-removal.spec.ts`, `detected-capture.spec.ts` and `settings-errors.spec.ts`.
- **Preferences and themes.** Common `PreferenceNavigation.cs` defines pages and shortcuts.
  `PreferenceLayout` owns navigation and the page heading. `PreferenceSection` wraps each page's controls.
  `ThemeOption.cs` and `ToastCorner.cs` supply options to Firefox `Pages/Home.razor`. Home uses Common `ActionMenu` and
  `MenuAction` for application shortcuts. Reuse `scripts/activation/theme.ts` for
  persistence and Firefox appearance updates. Keep the saved choice separate from the effective theme.
  Localize labels in `wwwroot/_locales/en/messages.json`. See `preferences.spec.ts` and `popup.spec.ts`.
- **Import and export.** Common `JsonTransferActions` and the import review components handle shared UI.
  Firefox `PreferenceTransfer.razor` coordinates full preferences.
  See `PreferenceTransferTests.cs` and `preferences-transfer.spec.ts`.
- **Statistics transfer.** Core `Workspace/StatisticsDocument.cs` validates counts and maps identities.
  Common `StatisticsReview.razor` serves Firefox `Stashes/StatisticsTransfer.razor` and `PreferenceTransfer.razor`.
  Firefox `scripts/stashes/statistics.ts`, `store.ts` and `preferences.ts` coordinate reviewed writes.
  See `StatisticsDocumentTests.cs`, `StatisticsTransferTests.cs`, `preferences.test.ts`, `statistics.spec.ts`
  and `stash-transactions.spec.ts`.
- **[Notes](../how-to-guides/write-investigation-notes.md).** Core `Stashes/Notebook.cs` binds by sequence.
  `Notebook.Conversion.cs` matches literal values. `Stashes/NoteMacros.cs` defines the live placeholders shared
  with analysis templates. `Workspace/StashTransaction.cs` checks versions before writes and removals.
  Firefox `Stashes/NoteFields.cs` maps placeholders to localized descriptions and display order.
  `Stashes/InvestigationPanel.razor` coordinates saves. `Stashes/NotebookPanel.razor`
  and `scripts/stashes/notebook.ts` handle the editor. Common `MarkdownPreview.razor` renders encoded text.
  Its nonbacktracking patterns leave unmatched text visible on timeout.
  See `NotebookTests.cs`, `NotebookPanelTests.cs` and `notebook.spec.ts`.
- **[Analysis templates and bookmarks](requirements.md#wf-02-analysis-templates).**
  Core `Templates/OutcomeTemplate.cs` binds reports.
  `Stashes/Bookmark.cs` validates ordered links. Firefox `Stashes/OutcomePanel.razor`,
  `Stashes/BookmarkPanel.razor` and `scripts/templates/outcomes.ts` own editing and transfer.
  See [Use analysis templates](../how-to-guides/write-an-outcome.md), `OutcomeTemplateTests.cs`,
  `BookmarkTests.cs`, `OutcomePanelTests.cs`, `outcomes.spec.ts` and `preferences-transfer.spec.ts`.
- **Default analysis templates.** Firefox `Stashes/GroupSettings.razor` edits the reference.
  `scripts/stashes/store.ts` supplies the matching group to Core `Workspace/GroupDefault.cs`.
  Firefox `Stashes/StashPanel.Url.cs` coordinates URL edits. `Stashes/InvestigationPanel.razor` and
  `Stashes/OutcomePanel.razor` share Common `NoteInsertion.razor`. See `scripts/templates/library-store.ts`.
  See `GroupDefaultTests.cs`, `GroupDefaultSettingsTests.cs` and `group-default-template.spec.ts`.
- **Shared template controls and rules.** Core `Templates/TemplateName.cs` validates names in both libraries.
  `TemplateDiscovery.cs` filters names and ranks eligible matches. `QueryRecommendations.cs` handles empty
  searches for grouped queries. It checks completeness by counting distinct fields.
  See `QueryTemplateTests.cs` and `CaptureInsightsTests.cs`.
  Common `TemplateSearch`, `TemplateCopy`, `TemplateChoices` and `ManualCopy` serve both panels.
  `TemplateLibrary` manages selection and editing actions. Both libraries use `JsonTransferActions`
  and the strict `readTemplates` reader in Firefox `scripts/templates/library.ts`. Common `EditorActions`
  serves the template, stash group and bookmark forms. Notes also uses `ManualCopy`.
  See `TemplateDiscoveryTests.cs`,
  `TemplatePanelTests.cs`, `OutcomePanelTests.cs`, `templates.spec.ts` and `outcomes.spec.ts`.
- **[Capture statistics](requirements.md#stat-01-group-usage-history).**
  Core `Workspace/InsightTransaction.cs` counts events.
  Firefox `scripts/capture/insights.ts` observes fields and `Stashes/CaptureDashboard.razor` manages settings.
  Common `NameListEditor.razor` serves the dashboard. Core `Stashes/AlertCapture.cs` derives captured rule names.
  See [Configure capture assistance](../how-to-guides/configure-capture-assistance.md),
  `CaptureInsightsTests.cs`, `capture-insights.spec.ts`, `statistics.spec.ts` and `kibana-persistence.spec.ts`.
- **[Sub-stashes](../how-to-guides/organize-captured-fields.md).** Core `Stashes/SubStash.cs` projects
  sections and field origins. `AlertCapture.cs` verifies source identity and `SectionEdit.cs` changes memberships.
  `Workspace/StashTransaction.cs` and Firefox `scripts/stashes/store.ts` persist the parent and evidence together.
  Common `ActionMenu` and `MenuAction` present stash, section and individual field actions.
  Common `EvidenceList`, `EvidenceDialog` and `EvidenceContext` share section controls and labels.
  `EvidenceDialog` handles naming and hosts `FieldDetails` for current memberships and original sources.
  `FieldSummary` identifies the field above `EvidenceChoices` and in `FieldDetails`.
  Common `ConfirmationDialog` hosts `DeleteConfirmation` and `ImportReview`. Firefox `scripts/confirmation.ts`
  opens native modals and handles dismissal. `DeleteActions` shares the Cancel and destructive buttons.
  See `EvidenceDialogTests.cs`, `evidence-dialogs.spec.ts`
  and the [guide](../how-to-guides/organize-captured-fields.md).
  Firefox `Stashes/StashPanel.Sections.cs` routes actions and `scripts/stashes/evidence.ts` handles dragging.
  See `SubStashTests.cs`, `sub-stashes.spec.ts`, `kibana.test.ts` and `kibana-persistence.spec.ts`.
  See `ParentSectionTests.cs` and `parent-section.spec.ts` for alignment and actions on Case level and Ungrouped.
- **Stash commands and expiry.** Core `Stashes/StashCommands.cs` owns eligibility. `Workspace/StashTransaction.cs`
  applies commands and computes the next expiry. Firefox `scripts/stashes/time-settings.ts` validates settings
  and `scripts/stashes/retention.ts` serializes changes. `Stashes/StashExpiry.cs` schedules expiry in the open
  sidebar. See `StashTransactionTests.cs`, `StashDispatchTests.cs`, `stash-retention.test.ts` and
  `stash-transactions.spec.ts`. See [transaction flow](../explanation/architecture.md#durable-state-and-capture-flow).
- **Case names.** Firefox `scripts/stashes/url-tab.ts` and `shortcut.ts` check the authorized tab title.
  Core `Stashes/KibanaCase.cs` extracts the name when `StashCommands.CreateOrSelect` creates a case stash.
  See `StashUrlTests.cs`, `stash-url.test.ts`, `stash-shortcut.test.ts` and `kibana-persistence.spec.ts`.
- **Resume offers.** Core `Stashes/StashResume.cs` resolves a unique match. `Stashes/KibanaAlert.cs`
  distinguishes alert links. `Stashes/KibanaCase.cs` supplies the case root for resume and
  `StashCommands` creation and edits. Firefox `scripts/stashes/resume.ts` uses the Core key for temporary
  suppression. See `StashResumeTests.cs`, `ResumeSettingsTests.cs`, `stash-resume.test.ts` and
  `stash-resume.spec.ts`.
- **Inline field editing.** Firefox `Stashes/StashPanel.razor` renders the editor and its sizing text.
  `wwwroot/css/fields.css` preserves the stored field layout. See `StashPanelTests.cs`,
  `inline-editing.spec.ts` and `pair-editing.spec.ts`.
- **Editor recovery.** Firefox `scripts/stashes/editor-recovery.ts` stores per-window recovery notices.
  Reuse `scripts/operation-queue.ts` for sequencing. Each editor owns its save policy. See `editor-recovery.test.ts`.
- **Site access and capture.** Firefox `scripts/activation/coordinator.ts` checks access,
  `scripts/capture/detection.ts` finds candidates and Core `Stashes` applies capture rules.
  Kibana profiles in `scripts/capture/detection.ts` associate visible fields before generic detection.
  See `activation-coordinator.test.ts`, `detection.test.ts`, `kibana.test.ts`, `capture.spec.ts`
  and `detected-capture.spec.ts`. The `kibana-persistence.spec.ts` workflow exercises the background message
  handler, C# dispatch and IndexedDB across history changes with a simulated Firefox sender.
- **Suggestions at the caret.** Firefox `scripts/completion.ts` handles keyboard and pointer choices for
  both template editors and Notes. Common `CompletionList.razor` provides the listbox and live status.
  Firefox `Stashes/NoteFields.cs` supplies the placeholder labels.
  `scripts/caret.ts` measures wrapped text and positions the popup as the editor scrolls.
  See `query-completion.spec.ts` and `notebook.spec.ts`.
- **Manual field suggestions.** Core `Stashes/FieldKeys.cs` filters retained keys.
  Firefox `scripts/capture/field-suggestions.ts` checks the active URL group and source access.
  `scripts/activation/instrumentation.ts` owns the private prompt. See `field-suggestions.test.ts`,
  `stash-transactions.spec.ts`, `capture.spec.ts` and `url-gate.spec.ts`.
- **Query output.** Core `Languages/LanguageRegistry.cs` validates built-in formats for pools and templates.
  `Stashes/CaptureDraft.cs` normalizes declarations for detected fields and manual selections.
  `Templates/TemplateBody.cs` passes the selected category to the formatter for each occurrence.
  `Languages/Elastic/ElasticOutput.cs` owns the `kql`, `lucene` and `esql` literal rules.
  See `QueryAdapterTests.cs` for conformance and `DependencyTests.cs` for provider boundaries.
- **Group editor.** Firefox `Stashes/GroupSettings.razor` switches between the list and editor.
  `Stashes/StashPanel.Groups.cs` resets draft fields and suggested hosts. See `GroupDefaultSettingsTests.cs`,
  `group-default-template.spec.ts` and `group-preview.spec.ts`.
- **URL group membership.** Firefox `scripts/activation/plan.ts` expands patterns and matches document URLs.
  Core `Stashes/GroupPrecedence.cs` orders the expanded patterns. Firefox `scripts/stashes/group-matching.ts` uses that
  order for membership and previews. `Stashes/StashDispatch.cs` exposes the same rule to the sidebar and background.
  `scripts/stashes/group-follow.ts` combines membership with the language view and persists the sidebar selection.
  See `GroupPrecedenceTests.cs`, `groups.spec.ts`, `group-preview.test.ts` and `stash-transactions.spec.ts`.
- **Language choices.** Core `Languages/LanguageContext.cs` derives choices per pool and for unassigned stashes.
  Firefox `scripts/stashes/resolution.ts` calls Core from Blazor. `scripts/stashes/language-settings.ts` uses
  the result for edits, automatic clears and preference reviews. See `LanguageTests.cs`, `language-transfer.test.ts`,
  `languages.spec.ts` and `preferences-transfer.spec.ts`.
- **Languages and templates.** Start in Core `Languages/LanguageContext.cs` for eligibility and
  `Templates/QueryTemplate.cs` for choosing a language body. Firefox `scripts/templates/library-store.ts` owns
  query template storage and change notifications. `Templates/QuerySyntax.cs` reuses
  `TemplateBody` placeholder boundaries for the local check in `Languages/Elastic`.
  Firefox `Templates/TemplatePanel.razor` hosts `SOCStash.Browser.Common/QueryEditor.razor`.
  Firefox `scripts/templates/editor.ts` aligns the highlights to the native textarea and
  `scripts/templates/library.ts` reads older records. Core `Templates/TemplateDocument.cs`
  handles both JSON versions.
  Core `Templates/TemplateCompletion.cs` uses `FieldKeys.cs` for field history and retained names.
  Plain query prefixes also use the registry provider `ElasticField.cs`.
  Firefox `scripts/templates/choices.ts` inserts the selected edit in the native textarea.
  See `languages.spec.ts`, `TemplatePanelTests.cs`, `TemplateCompletionTests.cs` and `query-completion.spec.ts`.
- **[Firefox packaging](../how-to-guides/run-browser-tests.md#build-a-firefox-package).**
  [SOCStash.Package](../../tools/SOCStash.Package/) builds the staged extension and unsigned ZIP.
  See [package tests](../../tests/SOCStash.Package.Tests/) and
  [Firefox integration checks](../../tests/playwright/firefox-extension/) for archive and browser verification.

Edit Firefox TypeScript in `scripts/`. The build generates `wwwroot/js/` and builds
`scripts/activation/validate-allowlist.js` from `wwwroot/allowlist-v1.schema.json`.

### Run a focused check

From the repository root, choose the affected layer first. Broaden coverage across callers of shared code.
See [repository quality checks](quality-checks.md) for setup and commands by scope.

```shell
dotnet test --project tests/SOCStash.Sidebar.Tests/SOCStash.Sidebar.Tests.csproj
npm run test:unit -- tests/vitest/preferences.test.ts
npm run test:browser -- preferences.spec.ts
```

Use `dotnet test --solution SOCStash.slnx` for all .NET projects and `openspec validate --all --strict` for specs
and changes. See [architecture tests](../how-to-guides/run-architecture-and-mutation-tests.md) for dependency
rules and [browser tests](../how-to-guides/run-browser-tests.md) for setup. Fixture workflows cannot verify
native Firefox permissions or extension lifecycle.
