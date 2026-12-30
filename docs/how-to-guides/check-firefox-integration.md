<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Check Firefox integration

Before testing in Firefox, run the [interop checks](../reference/interop-checks.md) for changes to C# and
TypeScript bindings and the [extension checks](../reference/extension-checks.md) for changes to permissions,
resources or module boundaries.

Use a [development build](run-browser-tests.md#build-a-firefox-package) in a dedicated Firefox ESR test profile.
Serve the [capture demo](../../tests/manual/serve.mjs) from the repository root with Node.js 24.

```shell
node tests/manual/serve.mjs
```

Open <http://127.0.0.1:8080/capture-demo.html> in Firefox. Try the [case exercise](try-investigation-demo.md)
for local Kibana layouts. Remove demo site access before stopping the server with Ctrl+C.

## Check toolbar activation in Firefox ESR

- Close the sidebar. Open SOCStash from the toolbar. Check that the popup identifies the site before requesting access.
- Choose **Enable on this site**. The popup closes, leaving Firefox’s permission prompt visible.
- Deny access. Reopen the popup and check that capture is inactive and you can retry. Firefox sends no denial
  event to the background, so a failed first attempt must not add a new managed site.
- Retry and allow access once. Check for an **Active** toast in your chosen page corner and capture without reloading.
  Reopen the popup. It should show **Active** in place of the enable button.
- After testing, choose **Open sidebar** and **Managed sites** from the application menu. Removing the entry
  should release its permission unless another entry needs it.

## Check a constrained site

Remove broader entries, add `http://127.0.0.1:8080/capture-demo.html?case=Blue` and grant access.
Hold Ctrl on that URL in an existing tab and a new one. Check that fields highlight.
Change the query to `?case=blue` with `history.pushState`. Outlines, prompts and capture should disappear.
Restore the query with `history.replaceState`. Capture should resume. A fragment change alone should have no effect.
Repeat on another port to check isolation. Revoke access and verify that capture stops on port 8080 too.

## Check selection capture in Firefox ESR

Enable the demo again. Start a selection while holding Ctrl or select text and press Ctrl+Shift+X.
Name the field and press Enter. Check that the page confirms the save in the bottom right corner.
Open the sidebar and [change the notification corner](manage-notifications.md).
Capture again without reloading. Check the new corner with the sidebar both open and closed.
Try part of **Source IP** for a blank key and a partial preview. Select from **Before** to **After** to check
that the live value occurs once and retains leading zeroes.

## Capture a highlighted field

Hold Ctrl and click **Event ID** then **Host name** without waiting. Check both pairs and messages.
Ctrl-click **ticket-42** to verify capture without navigation.
For keyboard capture, press Ctrl+Shift+Space, Tab to a field and press Enter. This example uses a smaller fixture.

![The keyboard chooser offers host.name and source.ip in separate rows](../images/user/chooser.png)

- Narrow the window. Check wrapping and visible focus. Clicking outside should dismiss without capture.
  Reopen, click the heading and press Escape to restore focus. Ctrl+Shift+Y should remain available to Firefox.
- Check that explicit labels and `aria-labelledby` take priority over adjacent text. Password, hidden, checkbox,
  radio and file inputs should stay out of the scan.
- Compare **Light** and **Dark** in Preferences. On **System**, change Firefox Website appearance while the
  sidebar stays open. Check the sidebar, popup, chooser, prompt and confirmation. With Firefox set to Automatic
  and its system theme, switch the OS appearance. The saved option should remain **System**.

## Check declared result fields

In **Result table**, Ctrl-click **alert-007**. Check for one **Record** pair without navigation.
Choose **Severity** from the keyboard chooser to save **High**. Use selection for ambiguous or unlabelled cells.

## Edit a captured pair

Press F2 on a field. Test Enter to save, Escape to cancel and Tab or Shift+Tab to save and move.
Try a duplicate and check **Discard change** and **Delete this pair**. Deletion is permanent.
Save before closing the sidebar because an unfinished edit can be lost.

## Check typed Kibana templates

Run the [Firefox workflow](run-browser-tests.md#run-the-firefox-workflows) with
`npm run test:browser -- kibana-persistence.spec.ts investigation-demo.spec.ts`.
It uses local Kibana fixtures, Firefox API
stand-ins and a test clipboard. It checks persistence in IndexedDB and copies three templates from
the sidebar. No Elastic login is needed for this test.

For an installed add-on check, use a test project and enable SOCStash only on its Kibana origin.
Start with an empty stash. Open **Discover** or **Timeline**, switch to ES|QL and run the query below.

```text
ROW `event.id` = "007", delta = -42, ok = false
```

1. Expand the row. Capture the individual values beside the typed field names in the document details.
   Use Ctrl-click for `event.id`, the keyboard chooser for `ok` and Ctrl+Shift+X on the full `-42` for `delta`.
   A compact Summary without type markers cannot supply these declarations.
2. [Create a template](use-query-templates.md) for each language. Start with
   `event.id:{{event.id}} and delta:{{delta}} and ok:{{ok}}` for KQL. Use uppercase `AND` for Lucene.
   For ES|QL use `FROM logs-* | WHERE event.id == {{event.id}} AND delta == {{delta}} AND ok == {{ok}}`.
3. Copy each template into a text editor. Compare it with the corresponding line below, in order.
   The text keeps its leading zeros, the Boolean remains unquoted and Lucene escapes the minus sign.

```text
event.id:"007" and delta:-42 and ok:false
event.id:"007" AND delta:\-42 AND ok:false
FROM logs-* | WHERE event.id == "007" AND delta == -42 AND ok == false
```

To test the ES|QL filter without an index, replace `FROM logs-*` with the `ROW` clause above.
Run it and check that one row matches. To check **Alerts**, open an alert in the same tab, capture
a field from its details and verify that the sidebar shows the new pair in the active stash.
