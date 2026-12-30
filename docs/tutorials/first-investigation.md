<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Capture and copy your first field

You will save an IP address with its field name in a **stash**, the collection for one investigation.
Use the [local demonstration page](../how-to-guides/check-firefox-integration.md) or
a trusted HTTP or HTTPS training page with sample text such as `192.0.2.42`.
Firefox blocks extensions on restricted pages such as the Firefox Add-ons site.

## Get ready

Use a dedicated Firefox 153.8.0 or later test profile and
[load a temporary build](../how-to-guides/run-browser-tests.md#build-a-firefox-package).
Look for **SOCStash Development** in the Firefox Extensions menu. Its stashes are separate from
the regular SOCStash installation. Firefox removes the temporary extension on restart.

**One stash is active across all windows in this profile.** Switching tabs leaves the destination unchanged.
If you already have stashes, [check the active one](../explanation/stashes.md) before saving a value.
Review [privacy and permissions](../../PRIVACY.md) before enabling real sites.

## Enable capture

1. On the training page, open SOCStash from the Firefox toolbar or Extensions menu.
2. Check the site shown. Choose **Enable on this site** and allow Firefox access only for the intended host.
3. Look for **Active** in the corner of the page. You can now capture without reloading.

![SOCStash toolbar popup showing the site to enable and the option to open the sidebar](../images/user/activation.png)

## Save a field

1. Select the address on the page and press **Ctrl+Shift+X**.
2. Check the preview. Type `source.ip` in **Field name** and press **Enter**.
   SOCStash creates the first stash automatically. A message in the corner of the page confirms its name.
   You can [move notifications](../how-to-guides/manage-notifications.md) if they cover part of your table.

![The capture prompt pairs the selected address 192.0.2.42 with the field name source.ip](../images/user/capture.png)

## Check the result

Choose **Open sidebar** from the toolbar popup. Under **Captured fields**, click the address.
Paste into a private scratch note to check that you copied just the IP address.

On the demo page, replace `workstation-07` in **Host name** with `web-01`. Select the new value and repeat
the capture steps using `host.name` as the field name.

![The sidebar holds two fields for the same investigation, source.ip and host.name](../images/user/workspace.png)

Next, [turn both fields into a query](../how-to-guides/use-query-templates.md).
If capture never opens, [check site access](../how-to-guides/transfer-managed-sites.md).
