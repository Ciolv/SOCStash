<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# UI patterns

Start with the analyst's action. Follow the component link for its parameters and the caller for a working example.
Use the [UI review guide](../how-to-guides/review-ui-changes.md) to plan and compare changes.
The [code map](code-map.md) lists feature owners. [Requirements](requirements.md) govern when each action is available.

| Analyst action                                  | Shared controls                            |
| ----------------------------------------------- | ------------------------------------------ |
| [Add a preference page](#add-a-preference-page) | `PreferenceLayout`, `PreferenceSection`    |
| [Open an action menu](#open-an-action-menu)     | `ActionMenu`, `MenuAction`                 |
| [Name a section](#name-a-section)               | `EvidenceDialog`                           |
| [Confirm removal](#confirm-removal)             | `DeleteConfirmation`, `DeleteActions`      |
| [Inspect a field](#inspect-a-field)             | `FieldSummary`, `FieldDetails`             |
| [Choose a destination](#choose-a-destination)   | `EvidenceChoices`                          |
| [Find a template](#find-a-template)             | `TemplateSearch`                           |
| [Resolve a placeholder](#resolve-a-placeholder) | `TemplateChoices`                          |
| [Preview notes](#preview-notes)                 | `MarkdownPreview`                          |
| [Review an import](#review-an-import)           | `JsonTransferActions`, `GroupImportReview` |
| [Undo a deletion](#undo-a-deletion)             | `ToastCenter`, `ToastStack`                |

## Visual and interaction conventions

- **Hierarchy.** Use the system font and inherited control text from [sidebar.css][base].
  Group related controls on a `--paper` surface over `--base`, with `--line` borders and `--radius` corners.
  Use `--ink` for text and `--quiet` for supporting information. Keep sibling headings aligned and the same size.
  See [EvidenceList][list] for collapsible named and parent sections and [fields.css][fields] for their spacing.
- **Actions.** Keep frequent actions one click away. Give an icon-only button an accessible localized name
  and the `icon-button` class. [Icon][icon] draws the decorative symbolic icon in the current text colour.
  Use `primary` for the preferred safe action with `--brand` and `--soft`. Group dialog buttons in `site-actions`
  and preserve visible secondary button borders. Check computed styles in context since rules depend on ancestors.
  [Resume offers](../how-to-guides/resume-an-investigation.md) share the button treatment and leave focus in place.
- **Space.** Give a long title its own line. Separate the selected language from pool and inheritance details.
  Let timestamps and actions wrap together on narrow rows. Reserve room for four-digit field numbers even when
  individual sections are short. Preserve the full value for copy and accessible inspection when previews truncate.
  See the [rendering contract][rendering] and [large stash test][large].
- **Access.** Follow WCAG 2.2 AA in light, dark and forced colours. Respect appearance overrides.
  Leave space for the focus outline. Keep essential controls visible without hover and offer keyboard alternatives
  to drag and double-click. Use system selection colours for highlights in forced colours.
  Keep page highlights outside text and preserve clicks on the page.
- **Outcomes.** Show progress, success and failure with distinct text or symbols. Keep decisions and validation
  near the originating control. Clear obsolete errors on correction or navigation. Use [SettingsError][error]
  for a headed form alert. Keep popup results beside the action that produced them.
  Startup and failure views need the system font and focusable, localized recovery actions.
  See [settings errors][settings-test] and [popup tests][popup-test].

## Add a preference page

Register the localized page in [PreferenceNavigation](../../src/SOCStash.Browser.Common/PreferenceNavigation.cs)
and include it in `Pages`. [Home][home] supplies navigation and labels to
[PreferenceLayout](../../src/SOCStash.Browser.Common/PreferenceLayout.razor), which renders the back controls,
menu and selected title. Wrap the controls in
[PreferenceSection](../../src/SOCStash.Browser.Common/PreferenceSection.razor) using the same page registration.
For example, [GroupSettings](../../src/SOCStash.Browser.Firefox/Stashes/GroupSettings.razor) uses
`Page="PreferenceNavigation.Groups"` for Stash groups. The section keeps inactive drafts mounted and hidden.

For a separate list and editor, follow [GroupSettings][groups]. Add group and Edit group replace the records
with a form and focus the pattern field. Reuse [EditorActions][editor-actions] for Save and Cancel.
Return focus to the originating button when the list reappears. Keep the form open after a failed save.
Group suggestions belong only in Add group. Place bulk confirmation outside the manual form so that
the required pattern applies only to a manual save. Clear the preview when resetting the draft.

[OutcomePanel](../../src/SOCStash.Browser.Firefox/Stashes/OutcomePanel.razor) serves both the workspace and
Preferences. When selected for management, its existing section uses the shared `preference-card` style and
references `preference-title` directly so the template library stays in the same section.

Keep the section title above the paper surface. In the workspace, Notes and Bookmarks keep their disclosure
controls visible when collapsed. Place item names, field labels and related actions inside the expanded card.
Compare page positions in [preference workflows](../../tests/playwright/workflows/preferences.spec.ts).

## Open an action menu

Compose [ActionMenu][menu] with [MenuAction][item]. [StashPanel][stash] uses the default variant for stash actions
and `Contextual` for captured fields. [EvidenceList][list] and [Home][home] use `Popover` for section actions
and [application shortcuts](../images/user/application-menu.png). Place the trigger immediately before the popover
for positioning and focus. See [shortcut tests](../../tests/playwright/workflows/preferences.spec.ts).
Pass a unique ID and localized group label. Give each command an icon and label, separate groups with `<hr />`
and apply `danger` to destructive commands. Keep explanations adjacent to disabled actions.

Test keyboard opening, including Shift+F10 on a field, arrow navigation in popovers and Escape.
Check focus after dismissal and resize an open menu to the narrowest sidebar. See [sub-stash tests][sections].

![Section menu with leading icons, separated groups and a destructive command](../images/user/sub-stash-actions.png)

## Name a section

[EvidenceList][list] sends create and rename requests to the [stash panel][stash].
[EvidenceDialog][dialog] also supports naming a destination during a move.
Focus the labelled input, place validation beside it and allow Enter to submit a valid name.
For stash and field edits, use [Notification](../../src/SOCStash.Browser.Common/Notification.razor)
with `Inline` and `Alert`. Connect the error to the input with `aria-describedby` and clear it on correction.
Keep the primary action and Cancel reachable when labels wrap. See [section workflows][sections].

![New sub-stash with a focused name input and separate Create and Cancel buttons](../images/user/new-sub-stash.png)

## Confirm removal

Use [DeleteConfirmation][confirm] for a destructive prompt with a target. Follow the [stash panel][stash]
and use a native modal for permanent removals, shorter retention, overwriting Notes and both clear paths.
Reuse [ConfirmationDialog](../../src/SOCStash.Browser.Common/ConfirmationDialog.razor) for custom content.
Mark a custom Cancel button with `autofocus` and `data-dismiss` so Escape follows the same cancellation path.
Use `data-return-focus` on the dialog with a stable element ID when rendering replaces the original trigger.
[EvidenceDialog][dialog] also uses [DeleteActions][delete] for section removal.
Keep ordinary single-field deletion immediate with Undo unless a reference warning is required.
Identify the target and affected counts. Focus Cancel first. Insert a safe alternative such as moving fields
to the parent through `ChildContent`. Reserve the filled destructive style for the final destructive action.

For existing Notes, reuse [NoteInsertion](../../src/SOCStash.Browser.Common/NoteInsertion.razor)
from [analysis templates][analysis] and [group URL edits][stash]. Keep the same Cancel, Append and Overwrite
actions for both triggers. Verify the URL survives Escape in the
[group default workflow](../../tests/playwright/workflows/group-default-template.spec.ts).

For a busy modal that must retain focus, set `KeepFocusWhenBusy` on `DeleteActions`.
This sets `aria-disabled` and suppresses both callbacks until the operation completes.
For duplicate edits, focus **Discard change** first and let Escape discard the edit.
See [keyboard editing](../../tests/playwright/workflows/pair-editing.spec.ts).

Check that background controls cannot receive focus. Escape cancels an idle prompt.
Restore focus to the trigger or a logical replacement. Stack buttons at narrow widths.
Preserve immediate [Undo](#undo-a-deletion)
where CAP-07 calls for it. See [dialog tests][dialog-test] and [removal tests][removal].

![Cancel has focus above Move fields to parent and a filled Delete fields button](../images/user/delete-sub-stash.png)

## Inspect a field

Use [FieldSummary][summary] for the displayed number, key, value and shared or independent status.
[FieldDetails][details] adds memberships and labelled source metadata. Keep the summary read-only.
Make each source URL keyboard expandable. Wrap identifiers and scroll the body while keeping Close visible.
See [sub-stash tests][sections].

![Shared field with memberships, capture timestamps, alert IDs and source URLs](../images/user/field-details.png)

## Choose a destination

[EvidenceDialog][dialog] pairs the field summary with [EvidenceChoices][choices] for move, link and relink.
The restore variant lists deleted sections. Use labelled [MenuAction][item] buttons for immediate choices.
Show enough context to distinguish identical names. Preserve a keyboard path to the last item in a scrolling list
and Escape to cancel. See [dialog tests][dialog-test].

![Move dialog with a field summary and separate parent, alert and new section choices](../images/ui/destinations.png)

## Find a template

Bind [TemplateSearch][search] to the filter in [query templates][query], [analysis templates][analysis]
or [TemplateLibrary][library]. Give the native search input a localized label. Use its focus method when handing
off from a shortcut. Keep disabled reasons below long names when space runs out.
For management, use [JsonTransferActions][transfer] in both libraries with the strict template file reader.
Use [EditorActions][editor-actions] inside a form for query templates, analysis templates and
[bookmarks][bookmarks]. Put Save first, followed by any optional warning action, then Cancel.
The caller owns submission, error feedback, initial field focus and cancellation.
See [template workflows][templates-test] and [bookmark workflows][outcome-test].

![Search field above a frequently used query template](../images/user/templates.png)

## Suggest values at the caret

Notes, Markdown source and Query source share
[CompletionList](../../src/SOCStash.Browser.Common/CompletionList.razor) and
[attachCompletion](../../src/SOCStash.Browser.Firefox/scripts/completion.ts).
Set `aria-autocomplete="list"` and reference the list ID with `aria-controls`.
Both template panels use [attachChoices](../../src/SOCStash.Browser.Firefox/scripts/templates/choices.ts)
for native undo and [Core edits](../../src/SOCStash.Core/Templates/TemplateCompletion.cs) for insertion ranges.
Use the action menu surface for the list and keep focus in the editor. Mouse movement and arrow keys
update the same highlighted option. Enter accepts it. With no highlight, Enter keeps its editing behaviour.
Show placeholder descriptions in supporting text and keep long keys readable when the sidebar narrows.
See the [Notes](../../tests/playwright/workflows/notebook.spec.ts) and
[query completion](../../tests/playwright/workflows/query-completion.spec.ts) workflows.

## Resolve a placeholder

Use [TemplateChoices][picker] for ambiguous values in [queries][query] and [analysis templates][analysis].
Highlight each ambiguous occurrence and label its native selector with the source placeholder.
Leave choices undecided until the analyst selects a value. Enable Copy or Insert only when all choices are ready.
Allow keyboard selection and cancellation. Keep actions reachable after resizing.
For a rejected clipboard write, [ManualCopy][manual] keeps the text available for manual recovery.
See [analysis workflows][outcome-test] and [query workflows][templates-test].

![Analysis template with a highlighted placeholder and a selected alert value](../images/user/analysis-choice.png)

## Preview notes

[NotebookPanel][notes] resolves references before passing text to [MarkdownPreview][preview].
Use its supported headings, lists, emphasis and code blocks. Keep embedded HTML as encoded text.
Keep the editor and preview switch keyboard accessible and contain long lines within the sidebar.
Keep the inline capture picker a list. Use [MenuAction][item] for each value and return focus to the
trigger on Escape. For rejected clipboard writes, reuse [ManualCopy][manual] with the same visible label and Close
action as template recovery. Keep resolved text out of storage. See [notebook tests][notes-test].

![Notes preview with a heading, bold label and source address](../images/ui/preview.png)

![Notes preview and selectable Markdown after a rejected copy](../images/ui/manual-notes.png)

## Review an import

Use [JsonTransferActions][transfer] for Import then Export. Present the preview once in
[ImportReview](../../src/SOCStash.Browser.Common/ImportReview.razor). Pass the file input ID for focus
restoration and show errors and stale review messages inside the modal. [GroupSettings][groups] and
[PreferenceTransfer][prefs] share [GroupImportReview][review]. Show registered language names,
keep warnings with the affected group and leave conflicts undecided. Allow explanations to wrap independently
of disabled controls. Keep Cancel and Apply reachable by keyboard with long review lists.
See [preferences transfer tests][transfer-test].

![Group import review with language names, an unavailable language warning and actions](../images/user/group-review.png)

## Undo a deletion

Route transient sidebar results through the [ToastCenter][queue] used by [Home][home] and [ToastStack][stack].
Keep Undo prominent for each eligible deletion. Dismiss and Clear all affect notifications only.
Announce results without stealing focus. Pause expiry during focus, hover and expansion. Keep the newest entries
visible and the overflow accessible in a narrow sidebar. See [CAP-07][toast-spec] and [removal tests][removal].

![Deleted field notification with independent Undo and dismiss actions](../images/ui/undo.png)

For website capture, use [page notifications][page] so feedback works with the sidebar closed.
Limit key and value previews to 48 code points each while keeping the destination visible and the stored data intact.
Preserve full accessible names in field choosers. See [capture tests][capture-test].

![Website confirmation naming the captured field, value and destination stash](../images/user/site-toast.png)

[base]: ../../src/SOCStash.Browser.Firefox/wwwroot/css/sidebar.css
[fields]: ../../src/SOCStash.Browser.Firefox/wwwroot/css/fields.css
[icon]: ../../src/SOCStash.Browser.Common/Icon.razor
[menu]: ../../src/SOCStash.Browser.Common/ActionMenu.razor
[item]: ../../src/SOCStash.Browser.Common/MenuAction.razor
[list]: ../../src/SOCStash.Browser.Common/EvidenceList.razor
[stash]: ../../src/SOCStash.Browser.Firefox/Stashes/StashPanel.razor
[confirm]: ../../src/SOCStash.Browser.Common/DeleteConfirmation.razor
[delete]: ../../src/SOCStash.Browser.Common/DeleteActions.razor
[dialog]: ../../src/SOCStash.Browser.Common/EvidenceDialog.razor
[summary]: ../../src/SOCStash.Browser.Common/FieldSummary.razor
[details]: ../../src/SOCStash.Browser.Common/FieldDetails.razor
[choices]: ../../src/SOCStash.Browser.Common/EvidenceChoices.razor
[search]: ../../src/SOCStash.Browser.Common/TemplateSearch.razor
[editor-actions]: ../../src/SOCStash.Browser.Common/EditorActions.razor
[bookmarks]: ../../src/SOCStash.Browser.Firefox/Stashes/BookmarkPanel.razor
[query]: ../../src/SOCStash.Browser.Firefox/Templates/TemplatePanel.razor
[analysis]: ../../src/SOCStash.Browser.Firefox/Stashes/OutcomePanel.razor
[library]: ../../src/SOCStash.Browser.Common/TemplateLibrary.razor
[picker]: ../../src/SOCStash.Browser.Common/TemplateChoices.razor
[manual]: ../../src/SOCStash.Browser.Common/ManualCopy.razor
[notes]: ../../src/SOCStash.Browser.Firefox/Stashes/NotebookPanel.razor
[preview]: ../../src/SOCStash.Browser.Common/MarkdownPreview.razor
[transfer]: ../../src/SOCStash.Browser.Common/JsonTransferActions.razor
[groups]: ../../src/SOCStash.Browser.Firefox/Stashes/GroupSettings.razor
[prefs]: ../../src/SOCStash.Browser.Firefox/PreferenceTransfer.razor
[review]: ../../src/SOCStash.Browser.Common/GroupImportReview.razor
[queue]: ../../src/SOCStash.Browser.Common/ToastCenter.cs
[home]: ../../src/SOCStash.Browser.Firefox/Pages/Home.razor
[stack]: ../../src/SOCStash.Browser.Common/ToastStack.razor
[error]: ../../src/SOCStash.Browser.Common/SettingsError.razor
[page]: ../../src/SOCStash.Browser.Firefox/scripts/activation/instrumentation.ts
[rendering]: ../../openspec/specs/sidebar-rendering/spec.md
[toast-spec]: ../../openspec/specs/toast-feedback/spec.md
[large]: ../../tests/playwright/workflows/large-stash.spec.ts
[settings-test]: ../../tests/playwright/workflows/settings-errors.spec.ts
[popup-test]: ../../tests/playwright/workflows/popup.spec.ts
[sections]: ../../tests/playwright/workflows/sub-stashes.spec.ts
[dialog-test]: ../../tests/playwright/workflows/evidence-dialogs.spec.ts
[removal]: ../../tests/playwright/workflows/pair-removal.spec.ts
[templates-test]: ../../tests/playwright/workflows/templates.spec.ts
[outcome-test]: ../../tests/playwright/workflows/outcomes.spec.ts
[notes-test]: ../../tests/playwright/workflows/notebook.spec.ts
[transfer-test]: ../../tests/playwright/workflows/preferences-transfer.spec.ts
[capture-test]: ../../tests/playwright/workflows/detected-capture.spec.ts
