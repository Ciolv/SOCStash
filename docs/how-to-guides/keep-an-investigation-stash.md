<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Keep an investigation stash

Open the stash menu (⋯) and choose **Pin** to prevent expiry. Its row moves above unpinned
stashes without changing the active investigation. Choose **Unpin** to unpin it and start a fresh
idle period. Pinning does not prevent deleting pairs or clearing the stash yourself.

To change the idle period for all unpinned stashes in this Firefox profile, open the application menu,
then **Preferences** and **Stash retention**. Enter a whole number from 1 to 1440 minutes and choose **Save**.
The default is 180 minutes.
Switching to a stash, capturing or editing a pair, and renaming a stash count as activity. Merely viewing
or copying does not.

Your active stash keeps its number while it has no pairs, even if it has a name, URL or language
override. Capturing a pair starts the timer again. If you switch away from an empty stash, its
previous activity time counts, so it may expire immediately. Pin it first if you want to keep it.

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

## Save and reopen the investigation URL

Choose **New stash** while the investigation tab is active. If the site is enabled and Firefox can read the
tab's URL, SOCStash records it with the stash. If a stash already has that exact URL, including its query and
fragment, **New stash** and the new-stash shortcut activate that stash instead. On a site the extension cannot
read, **New stash** still works and tells you that no URL was recorded.

Open the stash menu and use Tab to reach **Set from current tab** or **Edit URL**, then press Enter. The first action
requires an enabled, readable tab in the current window. **Edit URL** works without site access. Enter an HTTP
or HTTPS URL, then press Enter to save or Escape to cancel. Credentials in the address are removed.
Use **Remove URL** to clear the saved address. Capturing another pair does not fill it in again.

To reopen the investigation, focus the address in the stash details and press Enter. It opens in one new
foreground tab in the same window and leaves your original tab in place. Choose **Copy URL** to copy the
complete saved address even when the sidebar shortens it on screen.
