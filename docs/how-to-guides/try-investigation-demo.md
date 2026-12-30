<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Try SOCStash with synthetic investigations

Use a dedicated Firefox profile with [SOCStash installed](run-browser-tests.md#build-a-firefox-package).
The demo serves sample pages locally. Firefox runs the real extension, including its storage, clipboard and downloads.
Use only sample data. The demo has no Elastic connection or query engine.

## Start the demo

1. From the repository root with Node.js 24 installed, run

   ```shell
   node tests/manual/serve.mjs
   ```

2. Open <http://127.0.0.1:8080/capture-demo.html>. In the sidebar, open
   **Application menu → Managed sites** and add `http://127.0.0.1:8080/*`. Grant access.
   Firefox grants the host across ports. The pattern limits capture to this port.
3. Edit **Source IP**, hold **Ctrl** and click the value. Check the sidebar and the page notification.
   Press **Ctrl+Shift+Space** to choose **Host name** by keyboard. Select part of a description and
   press **Ctrl+Shift+X** to name it yourself. Try [moving notifications](manage-notifications.md).
4. Click a captured value. Paste it in a scratch note to check the copy. Edit it with **F2**.
   Compare **Copy all** with the individual value.

## Investigate two alerts

1. [Create an analysis template](write-an-outcome.md#start-notes-with-a-group-template) named
   `Incident review` with the heading `# Triage {{date}}`.
   In [Stash groups](use-stash-workspace.md#group-stashes-by-url), choose **Add group** and enter
   `http://127.0.0.1:8080/app/*`. Choose **Incident review** as its default analysis template and
   select **Save group**.
2. Open **Sign-in spike**. Press **Alt+Shift+N** and check the stash name and Notes heading.
   One stash is active across all windows. Check the destination before each capture.
3. Choose **Open web-01**. Capture `user.name`, `host.name` and `source.ip`.
   Check the alert section. If a field is below the fold, scroll it into view and hold Ctrl again.
4. Choose **Attachments**. Ctrl-click a grid address to save it at case level.
   Choose **Open web-02** and capture the same three fields. Automatic capture for the group may
   already have saved them. Verify that both alerts share one numbered `a.chen` field.
   Inspect its sources, [move a field and unlink one occurrence](organize-captured-fields.md).
5. Under [Capture assistance](configure-capture-assistance.md), exclude a field, always highlight another
   and add `delta` to automatic capture. Return to **Activity** and open an alert.
   Check the added fields and usage counts. Turn off automatic capture to practice manual capture.
   Pause collection separately to keep the counters unchanged.

![The web-01 alert shows the shared user and typed values for a query](../images/user/demo-alert.png)

## Prepare a search and an outcome

- Capture `event.id`, `delta` and `ok` in the open alert. Use the
  [three template examples](check-firefox-integration.md#check-typed-kibana-templates) starting at step 2.
  Compare the copied text in a scratch note. In **Query source**, type `sou` for a field comparison.
  Type `{{` to [choose a placeholder](use-query-templates.md#insert-a-placeholder) such as `{{stash.name}}`.
  Use a [language pool](use-stash-workspace.md#choose-a-query-language) to change the group's default language.
- Try [Host and IP](use-query-templates.md#save-a-query) with both host names available.
  Choose a value when prompted. Check the query before using it.
- [Bookmark](write-an-outcome.md#keep-useful-links) both detail links and reorder them.
  In [Notes](write-investigation-notes.md), type `{{` to insert a field. Edit its captured value and
  check the preview. In a separate [analysis template](write-an-outcome.md#create-an-analysis-template),
  type `{{` to choose `{{notes}}` and `{{bookmarks}}`. Save the template and copy the report.
- Open **Discover** and **Timeline**. Keep the header and value visible while capturing.
  On **Alerts**, open a detail before using **Alt+Shift+N** to associate a stash with that alert.

## Switch investigations and try settings

1. [Pin](keep-an-investigation-stash.md) the first case. Open **New device** and press **Alt+Shift+N**.
   Collect its host and rename the stash. Follow **Sign-in spike** with the sidebar open.
   [Activate the offered stash](resume-an-investigation.md) and check that its fields remain separate.
2. Try light and dark appearance, stash layouts and the bookmark naming preference.
   Test shorter retention only in this disposable profile. It can permanently delete inactive stashes.
   Delete one field and choose **Undo**. Try **Clear all pairs** on a disposable stash.
   Only grouped clearing offers Undo. **Delete stash** permanently removes the investigation.
3. [Export settings](transfer-preferences.md) or transfer individual sections. Import into another
   disposable profile and review the proposed changes before applying. Check site permissions separately.
   Investigations stay in the original profile. Keep the files private and delete them after testing.

## Finish

[Remove the site](transfer-managed-sites.md) before stopping the server with Ctrl+C. Another local service
could later use this port. Discard the test profile or remove demo stashes, settings and usage counts separately.
Deleting stashes leaves their usage statistics in place.
