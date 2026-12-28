<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# How stashes work

A stash holds named values for one investigation. **One stash is active across all windows
in a Firefox profile.** When you save a field, it goes to the stash active at that moment.
Switching browser tabs or inspecting another stash leaves the capture target unchanged.

![The stash name above the captured fields identifies the destination for new captures](../images/user/workspace.png)

[Sub-stashes](../how-to-guides/organize-captured-fields.md) organize fields inside one investigation.
A shared field can appear under several alerts while retaining one number. For example, two alerts with
the same user and different hosts can share the user field. Changing the shared user affects both alerts.
Unlink one occurrence first to correct only that alert. All sections share Notes, templates and expiry.

A saved investigation URL connects a stash to a record. Groups organize stashes by URL.
Managed sites control which pages can offer capture. Adding a group never grants site access.

SOCStash stores stashes locally. Closing the sidebar keeps them available until
[expiry or deletion](../how-to-guides/keep-an-investigation-stash.md).
[Exported settings](../how-to-guides/transfer-preferences.md) exclude investigations.
Copied values leave the extension through the system clipboard. Check where you paste them.
