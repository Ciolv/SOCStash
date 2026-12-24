<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Manage site access and transfer sites

## Add or restore a site

1. Open **Application menu → Managed sites** in the sidebar.
2. Enter a pattern such as `https://siem.example.org/*` and choose **Add site**.
   A bare domain such as `example.org` includes subdomains and both HTTP and HTTPS.
3. Review the Firefox permission prompt. After denial or revocation, choose **Grant access** on the entry.
   Check that the site shows **Enabled**. Choose **Remove** and confirm to stop using this pattern.

![Managed sites groups the site pattern, its status and access controls together](../images/user/sites.png)

Firefox grants access to the host across ports. To limit capture, use a pattern such as
`https://console.example:8443/events/*?case=Blue`. The port, path and query must match.
Allow for extra query parameters with a wildcard if needed. Remove broader patterns that also match the page.

## Transfer sites to another profile

1. In **Managed sites**, choose **Export sites**. Keep `socstash-sites.json` private.
   The [file](../reference/allowlist-format.md) can contain internal addresses and sensitive query values.
2. In the destination profile, choose **Import sites**. Check additions, skipped entries, duplicates
   and sites that will activate with existing access.
3. Choose **Confirm import** to merge the entries. Review again if the list changes.
   Existing sites stay in place. Firefox permissions stay local.
4. Grant access only for sites you trust. To undo an addition, remove that individual site.

If the file is invalid, check the reported location against the schema. Array indexes start at zero.
A structurally invalid file leaves the list untouched.
