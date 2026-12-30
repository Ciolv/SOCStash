<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Plan and review UI changes

## Plan before assigning work

1. Find the analyst's action in [UI patterns](../reference/ui-patterns.md). Open its caller and test in the
   [code map](../reference/code-map.md). Search by command or localization key for similar interactions.
2. Walk every affected path. Include nested menus, dialogs and applicable empty, populated, disabled, busy,
   error and destructive states. When a shared control changes, include the callers it affects.
3. Put the inventory in the OpenSpec design or work plan. Give each shared control one owner and pass the
   inventory to every implementer. Add a task for each comparison and for independent review of significant changes.

For example, opening a sub-stash menu and deleting the section exercises two different patterns.

| Surface and state         | Caller        | Decision                      | Check in Firefox              |
| ------------------------- | ------------- | ----------------------------- | ----------------------------- |
| Sub-stash menu open       | Stash actions | Reuse ActionMenu + MenuAction | Compare icons, gap and focus  |
| Delete with shared fields | Clear stash   | Reuse DeleteActions with Move | Check Cancel, Move and Delete |
| Delete an empty section   | Clear stash   | Reuse DeleteActions           | Omit Move and focus Cancel    |

Reuse an existing control first. If a variation is missing, extend it with data, callbacks or optional content.
If callers repeat the same interaction, extract the common presentation into `SOCStash.Browser.Common`.
Keep different policies explicit. For a new pattern, record why the closest alternatives fail and how the
new design meets the accessibility requirements. Update the reference, example and tests with the control.

## Check the rendered result

Run the [Razor checks](../reference/razor-checks.md) for shared controls and accessible labels and the
[CSS checks](../reference/css-checks.md) for styles. Then [set up the Firefox workflows](run-browser-tests.md).
For the example above, start with these tests.

```shell
npm run test:browser -- sub-stashes.spec.ts evidence-dialogs.spec.ts
```

Open each listed state with synthetic data. Compare the reference and the changed control at the same width
and appearance. Add missing cases to the relevant workflow. Check the following across affected surfaces.

- Compare hierarchy, font size and weight, icons, spacing, button boundaries and destructive styling.
  Check contrast and focus against WCAG 2.2 AA. Use text or symbols alongside colour.
- Resize while menus and dialogs are open. Check narrow, medium and wide layouts, for example 196, 610 and
  990 CSS pixels in the sidebar. Try long translations and unbroken values. Check wrapping, visible actions
  and scrolling. Copy truncated data and verify the full value.
- Test light and dark themes, including system and explicit choices. Check forced colours for custom controls.
  For page overlays, try a page with the opposite theme.
- Use only the keyboard to open, navigate, activate and dismiss. Check initial focus, focus after dismissal,
  Escape, and alternatives to dragging or hovering. Confirm that cancellation preserves data and Undo works
  where offered. Repeat the main action with a pointer.

Capture the visible viewport with each changed control open. Label evidence with the state, theme, width and
fixture. Use only synthetic examples and descriptive alt text. Link relevant test assertions for behaviour
that an image cannot show. Check [Firefox integration](check-firefox-integration.md) separately when browser
bindings change. Fixture tests cannot verify native permissions or lifecycle events.
If you add screenshots to the documentation, run the [documentation checks](../reference/documentation-checks.md)
to verify their location and licence coverage.

## Request independent review

For a new pattern, a shared control change or a multi-step flow, give a reviewer who did not implement it
the inventory, reference callers, screenshots and test results. Ask them to trace each entry against the diff,
identify missing states and compare the rendered controls side by side. Reproduce uncertain interactions in
Firefox. Fix deviations and repeat affected checks before opening the PR.

Include the inventory with results in the PR. For each surface, link evidence, give the review outcome and
state any unverified cases or justified differences. For example, a deletion entry could link the
[confirmation screenshot](../images/user/delete-sub-stash.png) and
[Firefox test](../../tests/playwright/workflows/evidence-dialogs.spec.ts), noting which widths were checked,
whether Cancel received focus and whether shared fields survived deletion.
