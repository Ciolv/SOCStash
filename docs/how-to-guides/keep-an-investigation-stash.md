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

## Start another stash from the page

Press **Alt+Shift+N** in Firefox to open the SOCStash sidebar without moving keyboard focus out of
the page. On an active site, SOCStash creates and selects a new stash and leaves your previous
stash intact if it has not expired.

If the site is inactive, choose **Enable on this site** or **Restore site access** in the sidebar
and respond to Firefox's permission prompt. Granting access does not create a stash. Press
**Alt+Shift+N** again after the site is active.

If Firefox cannot register the shortcut, use **New stash** in the sidebar. You can check the
binding in Firefox's **Manage Extension Shortcuts** page.
