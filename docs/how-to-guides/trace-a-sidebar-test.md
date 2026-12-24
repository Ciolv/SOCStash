<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Trace a sidebar test

Use this check when an explicit appearance choice seems to disappear after a resize or reload.

1. [Generate the preferences report](../tutorials/build-and-run.md#exercise-the-sidebar). Choose **View Trace**
   under **preferences adapt to width, follow the OS and persist an explicit choice**.
2. In **Actions**, select **Expect "toHaveAttribute"** for `[data-appearance=light]`. Open **Source**.
   After the resize, **Light** should still be selected and the test should expect `aria-pressed` to equal `true`.

   ![The trace pairs the selected Light button with its aria-pressed assertion](../images/developer/trace.png)

3. Find **Reload** and select the following attribute check for `main`. It expects `data-theme` to be `light`.
   If only this check fails, follow `RestoreAppearanceAsync` in [Home.razor][home] into [theme.ts][theme].
   This fixture reads `localStorage`. The installed extension uses Firefox local storage.
4. Add a regression test at the [layer that owns the failure](../reference/code-map.md).
   Stop the report server, then rerun the affected workflow from the repository root.

```shell
npm run test:browser -- preferences.spec.ts -g "preferences adapt to width"
```

Keep traces local. They can contain source code, page snapshots and network traffic.

[home]: ../../src/SOCStash.Browser.Firefox/Pages/Home.razor
[theme]: ../../src/SOCStash.Browser.Firefox/scripts/activation/theme.ts
