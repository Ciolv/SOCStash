<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Razor markup checks

Run the architecture suite from a source checkout. To focus on markup, use

```shell
dotnet test --project tests/SOCStash.Architecture.Tests -- --filter-class SOCStash.Architecture.Tests.RazorControlTests
```

[The checks](../../tests/SOCStash.Architecture.Tests/RazorControls.cs) inspect browser projects under `src`,
excluding `bin` and `obj`. The test project references the pinned SDK's Razor compiler and Roslyn assemblies.
A compiler pass reads each component before static markup folding, retaining file names and source lines.
It leaves tag helpers unbound so component calls keep their authored names.

## Shared controls

Keep these CSS classes on their owning components in `SOCStash.Browser.Common`. The checks require each wrapper to
exist and reject literal copies elsewhere. Follow the [UI patterns](ui-patterns.md) when choosing components.

| Class                  | Owner                |
| ---------------------- | -------------------- |
| `action-menu`          | `ActionMenu`         |
| `evidence-options`     | `EvidenceChoices`    |
| `field-summary`        | `FieldSummary`       |
| `delete-actions`       | `DeleteActions`      |
| `confirmation-dialog`  | `ConfirmationDialog` |
| `toast-stack`, `toast` | `ToastStack`         |
| `settings-error`       | `SettingsError`      |

- Use `ActionMenu` for menus. The check flags automatic popovers and `role="menu"` outside its implementation.
- Use `Icon` for SVG. The dedicated warning glyph in `SettingsError` is the only additional owner.
- Move inline styles and style blocks to shared stylesheets.
- Label native dialogs. Only `ConfirmationDialog`, the section dialog in `EvidenceDialog` and template pickers in
  `OutcomePanel` and `TemplatePanel` own native dialogs.
- Provide `LabelledBy` on `ConfirmationDialog` and use `DeleteActions` with `AutoFocus` and `Cancel` for deletions.
  A custom dismiss button needs `data-dismiss`, `autofocus` and a click handler.

## Labels and localization

- Give buttons text or an ARIA name. Give inputs, textareas and selects a wrapping label, a matching
  `for` and `id`, or an ARIA name. Hidden inputs are exempt. `TemplatePanel` supplies the label for the
  `QueryEditor` textarea through its `Id` parameter.
- Localize visible text and literal `title`, `aria-label`, `placeholder` and `alt` values containing letters.
- Add a failing snippet and a valid example in
  [RazorControlTests](../../tests/SOCStash.Architecture.Tests/RazorControlTests.cs) when extending a rule.
  Scope exceptions to the specific component and explain their purpose.

The checks cannot evaluate C# expressions, attribute dictionaries, runtime class names, event behaviour or
the accessible names Firefox computes. A binding can produce empty text or refer to a missing element.
Use the [rendered control tests](../how-to-guides/run-browser-tests.md#check-shared-sidebar-controls)
to verify focus, keyboard interaction, layout and labels.
