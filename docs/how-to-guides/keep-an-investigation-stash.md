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
idle stashes and their pairs across this profile. Confirm the shorter period in the dialog,
or press **Escape** to keep the current duration. Automatic expiry continues without a prompt.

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
normally including query and fragment. The sidebar can also create a stash without site access or a URL.

For **Kibana Security Cases**, the saved link ends at the case ID. Creating a stash from **Activity**
and then choosing **New stash** on **Attachments** returns to the same stash. The same rule applies
when you set or paste a case link. Each captured field keeps its original page link.

When you choose **New stash** or use the shortcut on a case, SOCStash uses up to 64 characters of
the case name from the authorized tab title. If the page is still loading or the title is unavailable
or unrecognized, you get a numbered label. You can rename or clear the name at any time.
Reopening a case or changing the stash URL leaves your name unchanged.

If older stashes share a case, **New stash** keeps an active owner. Otherwise, it prefers
an exact match to the original link, then the first saved owner. Use the stash switcher
to choose another investigation.

- Open the stash menu and choose **Set from current tab** on an enabled site.
- Alternatively, choose **Edit URL**, enter an HTTP or HTTPS address and press Enter. SOCStash strips credentials.
- Press Enter on the saved address to open a new tab. **Copy URL** includes any sensitive query parameters.
- Choose **Remove URL** and confirm to clear the address. Later captures leave it blank.

See [Resume an investigation](resume-an-investigation.md) to return to a saved record.
