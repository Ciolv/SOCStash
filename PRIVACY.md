<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Privacy and data handling

SOCStash stores investigations in your Firefox profile. The current extension has no backend, remote analytics,
cloud sync or AI service. It formats queries locally. You decide where to paste, open or export information.

**All Firefox windows in one profile share an active stash.** Check the destination before you capture.
[Groups](docs/how-to-guides/use-stash-workspace.md#group-stashes-by-url) organize stashes by URL.
They provide no access control between customers. Use separate profiles if investigations require separation.

## What stays in the profile

- **Investigations** include stash names, saved URLs, captured fields, source addresses, page titles, timestamps,
  alert identifiers, notes and bookmarks. A URL may contain sensitive parameters or a fragment.
- **Configuration** includes managed site patterns, group rules, templates, language choices and muted hosts.
  A template can contain literal names, addresses or query text.
- **Usage history** includes daily field and query counts by group. Entries can identify fields, templates,
  capture methods and alert names. They exclude captured field values and rendered queries.
  Treat names and identifiers as sensitive even without those values.

SOCStash uses [IndexedDB and Firefox extension storage](docs/reference/tech-stack-reference.md#state-and-storage).
It adds no separate encryption at rest. Protect your device, Firefox profile and backups accordingly.

## What happens when you grant access

On an enabled page, SOCStash can read text and visible fields for capture.
Firefox grants access by scheme and host, across ports. A small isolated checker can see URLs on other paths
and ports of a configured host. It checks the address without reading page content. Field detection and capture
require a matching site pattern and permission. See [how URL checks work](adr/0006-check-document-urls.md).

Use a narrow [managed site pattern](docs/how-to-guides/transfer-managed-sites.md).
A bare domain includes subdomains and both HTTP and HTTPS. Review overlapping entries when removing access.

The [extension manifest](src/SOCStash.Browser.Firefox/wwwroot/manifest.json) declares these permissions.

| Permission                    | How SOCStash uses it                                               |
| ----------------------------- | ------------------------------------------------------------------ |
| `activeTab`                   | Identify the current site when you open the toolbar popup.         |
| `browserSettings`             | Read the Firefox website colour preference for the system theme.   |
| `clipboardWrite`              | Copy fields, queries, notes and links to the system clipboard.     |
| `scripting`                   | Register the URL checker and enable capture on authorized pages.   |
| `storage`                     | Keep settings and local extension state.                           |
| `webNavigation`               | Recheck the current document and address when navigation changes.  |
| Optional HTTP and HTTPS hosts | Request access to the sites you enable.                            |
| Optional `downloads`          | Confirm that an export completed before deleting templates.        |

## Control automatic capture and usage history

Both start enabled for configured URL groups. In **Preferences → Capture assistance**, you can change them separately.

- **Automatically capture visible fields for the active record** saves eligible visible values on an authorized
  page matching the active investigation. It uses up to ten frequent field names plus explicit rules.
  Clear the checkbox for each group where you want manual capture only and save.
- **Collect field and query counts** records local usage. Clear it to pause collection.
  Existing counts can still guide recommendations. Expand **Usage history** to delete individual counts
  or choose **Reset all counts** to clear every group.

Counts survive stash deletion. SOCStash prunes entries older than three months on a subsequent transaction.
See [capture assistance](docs/how-to-guides/configure-capture-assistance.md) for exclusions and alert grouping.

## Retention and deletion

Unpinned stashes normally expire after **180 idle minutes**. You can
[change the duration](docs/how-to-guides/keep-an-investigation-stash.md) from 1 to 1440 minutes.
Expiry can run when you next use the extension. An empty active stash survives until you switch away.
Pinned stashes remain until you delete or unpin them.

Use [Delete stash](docs/how-to-guides/use-stash-workspace.md#manage-a-stash) to remove a whole investigation.
**Clear all pairs** leaves the stash and notes in place. Removing site access leaves saved investigations intact.
Remove saved templates, groups and site rules in their respective settings pages.
Deletion in SOCStash cannot remove copies from backups, other applications or exported files.

## When information leaves the extension

- Clipboard history, synchronization tools and other applications may retain copied content.
- Opening a saved URL or bookmark navigates Firefox to the destination. Check the address first.
- [Settings exports](docs/how-to-guides/transfer-preferences.md) omit stashes and notes but include site patterns,
  template text and usage history. Statistics exports can reveal alert names and group identifiers.
  Store exported files securely and check their contents before sharing them.

Use synthetic data in [support requests](SUPPORT.md). Report suspected exposure via [SECURITY.md](SECURITY.md).
