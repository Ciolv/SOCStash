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
   Sites covered by existing grants can activate immediately. Firefox permissions stay in the original profile.
4. Review the counts and site states. Use **Grant access** only for sites you trust.
   Constrained patterns stay inactive until Firefox can enforce their scope.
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

Patterns with a path or query constraint or an explicit port stay visible and inactive. Firefox
cannot guarantee that a document still has the same path or query when instrumentation starts.
Avoid broadening a pattern unless you trust the entire scope.
