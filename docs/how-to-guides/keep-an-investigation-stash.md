<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Keep an investigation stash

Choose **Pin** on a stash row to keep that investigation from expiring. Its row moves above unpinned
stashes without changing the active investigation. Choose **Pinned** again to unpin it and start a fresh
idle period. Pinning does not prevent deleting pairs or clearing the stash yourself.

To change the idle period for all unpinned stashes in this Firefox profile, open **Stash retention** in
the sidebar, enter a whole number from 1 to 1440 minutes, and choose **Save**. The default is 180 minutes.
Switching to a stash, capturing or editing a pair, and renaming a stash count as activity. Merely viewing
or copying does not.

Expiry permanently removes the stash and its pairs. There is no undo. If the active stash expires,
SOCStash creates an empty one rather than sending new captures into another investigation.

Stashes saved before pinning was available start unpinned. The first retention check uses their existing
activity timestamps, so an already overdue stash might disappear the first time you use the updated
extension. If you need values from such a stash, copy them before upgrading.
