<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Transfer managed sites between Firefox profiles

1. Open the SOCStash sidebar in the source profile. Under **Managed sites**, choose **Export sites**.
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
