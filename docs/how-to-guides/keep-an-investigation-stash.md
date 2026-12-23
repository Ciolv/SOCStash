<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Keep an investigation stash

Open the stash menu (⋯) and choose **Pin**. Pinned stashes appear first and never expire.
You can still delete or clear them. **Unpin** starts a fresh idle period.

## Change the idle period

In **Application menu → Preferences → Stash retention**, enter a whole number from 1 to 1440 minutes
and choose **Save**. Pin important stashes first. Shortening the period can **permanently delete**
idle stashes and their pairs across this profile.

![Stash retention shows the default of 180 minutes and the Save button](../images/user/retention.png)

Switching to a stash, capturing or editing a pair and renaming a stash count as activity.
Viewing and copying leave the timer unchanged.

An empty active stash survives until you switch away. It can then expire immediately if already overdue.
If the active stash expires, SOCStash creates an empty one for new captures.

## Start another stash from the page

Press **Alt+Shift+N** to open the sidebar and start a stash. On an inactive site, choose
**Enable on this site** or **Restore site access**, grant permission and press **Alt+Shift+N** again.

## Save and reopen the investigation URL

**New stash** and the shortcut save a readable tab URL or activate the stash with that exact address,
including query and fragment. The sidebar can also create a stash without site access or a URL.

- Open the stash menu and choose **Set from current tab** on an enabled site.
- Alternatively, choose **Edit URL**, enter an HTTP or HTTPS address and press Enter. SOCStash strips credentials.
- Press Enter on the saved address to open a new tab. **Copy URL** includes any sensitive query parameters.
- Choose **Remove URL** to clear the address. Later captures leave it blank.

See [Resume an investigation](resume-an-investigation.md) to return to a saved record.
