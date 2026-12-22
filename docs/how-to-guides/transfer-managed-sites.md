<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Transfer managed sites between Firefox profiles

1. Open the SOCStash sidebar in the source profile. Choose **Managed sites** in the application menu,
   then **Export sites**.
2. Keep `socstash-sites.json` private. Patterns can include internal addresses and sensitive query values.
   Check the [file contents](../reference/allowlist-format.md) before sharing or importing.
3. In the destination profile, choose **Import sites** and select the file. Existing sites stay in place.
   Review the new patterns, skipped entries and duplicate counts. Check which sites would activate with
   existing access. Choose **Cancel** to leave the list unchanged or **Confirm import** to merge the sites.
   If a change affects the preview, review the updated list and confirm again. Firefox permissions stay local.
4. Review the counts and site states. Use **Grant access** only for sites you trust.
   Firefox requests host access even when a pattern specifies a port, path or query.
5. Check a second open sidebar and restart Firefox to confirm the same entries appear. Reimporting the file
   should count those patterns as duplicates. To undo an addition, remove that individual site.

If the file is invalid, check the reported location against the schema. Array indexes start at zero.
Use a compatible extension for newer files. A structurally invalid file leaves the list untouched.

## Add or restore a site manually

Use **Enable on this site** in the toolbar popup for the current site. In **Managed sites**, enter
`https://example.com/*` to cover just that host on HTTPS. Entering `example.com` includes subdomains
and requests HTTP and HTTPS access together. Review both origins before approving. You can remove
each entry separately. After denial or revocation, use **Grant access** on the affected entry.
Restoring permission also activates matching open documents without a reload.

For a specific record type, use a pattern such as `https://console.example:8443/events/*?case=Blue`.
The port, path and query must match. Extra query parameters require an appropriate wildcard.
Firefox grants access to the host across ports. SOCStash checks URLs there, including after
navigation without a reload. Only matching pages can show prompts, highlight fields or capture data.
Remove broader entries on the same host if you want to limit capture to the narrower pattern.
