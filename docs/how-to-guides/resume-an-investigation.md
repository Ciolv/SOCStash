<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Resume an investigation

[Save a URL](keep-an-investigation-stash.md#save-and-reopen-the-investigation-url), then switch stashes.
Return to the record by activating its tab or loading it again on an enabled site. If the record matches
one inactive stash, the sidebar in that window offers to activate it. Opening the link from the stash
itself skips the offer.

![A resume offer identifies the stash and offers Activate, Not now and a site mute](../images/user/resume.png)

The sidebar stays closed until you open it. Open it within 15 seconds of returning to the record
to see a pending offer. Switching tabs or navigating away clears the offer.

The match uses the hostname, path and fragment. Scheme, port and query do not distinguish records.
A home page without a fragment cannot trigger an offer. If two saved URLs differ only by a query
or another ignored part, choose the stash manually in the sidebar.

- Choose **Activate** to switch in every window and update the stash's last activity.
- Choose **Not now** to pause this record in this tab for ten minutes by default.
- Choose **Don't ask on this site** to pause all records on this host.
- Press Escape while a banner button has focus or wait 15 seconds to dismiss it without a pause.

Open the application menu, then **Preferences** and **Resume investigations**. Choose **Ask again** for a muted host,
or change the switch and delay and choose **Save resume settings**. The delay must be a whole
number from 1 to 720 minutes. Existing temporary pauses keep their original deadline.

If you miss the offer, use the stash switcher in the sidebar to return to the investigation.
