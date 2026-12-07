<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox ESR activation evidence

The packaged fixture ran on Mozilla Firefox 153.8.0 ESR, the configured minimum build.
Marionette clicked the fixture controls. Optional host permission prompts were suppressed in the
disposable profile, but Firefox made real permission changes. The native prompt is still unverified.

## Registration matrix

Counts are in the order shown. Existing documents were fully loaded before registration and used
a controlled one-shot dispatch to expected matches. That column does not prove a production matcher
or a navigation-safe dispatch. The new-document column measures browser registration.

| Class                 | Fixture cases in order                                   | Existing | New     |
| --------------------- | -------------------------------------------------------- | -------- | ------- |
| Path prefix           | `/allowed`, `/other`                                     | 1, 0     | 1, 0    |
| Host-wide fallback    | `/allowed?mode=allow`, `/allowed?mode=deny`, `/other`    | 1, 0, 0  | 1, 1, 1 |
| Literal path and case | `/Alpha`, `/alpha`, `/Alpha/`                            | 1, 0, 0  | 1, 0, 0 |
| Escaped path          | `/a%2Fb`, `/a%2fb`, `/a/b`                               | 1, 0, 0  | 1, 0, 0 |
| Multiple wildcards    | `/axbyc`, `/abc`, `/axby` with `/a*b*c*`                 | 1, 1, 0  | 1, 1, 0 |
| Literal query         | `/allowed?mode=allow`, `/allowed?mode=deny`, `/allowed`  | 1, 0, 0  | 1, 0, 0 |
| Query wildcard        | `/allowed?mode=allow`, `/allowed?Mode=allow`, `/allowed` | 1, 0, 0  | 1, 0, 0 |
| Ignored fragment      | `/allowed#yes`, `/allowed#no`, `/other#yes`              | 1, 1, 0  | 1, 1, 0 |
| Exact host            | localhost, 127.0.0.1, sub.localhost                      | 1, 0, 0  | 1, 0, 0 |
| Wildcard host         | localhost, 127.0.0.1, sub.localhost                      | 1, 0, 1  | 1, 0, 1 |

All rows except the broad fallback passed their expected positive and negative controls. These are
measured examples, not proof of matcher equivalence for arbitrary patterns. Cross-port and HTTPS
cases were not measured.

## Document identity and grant checks

- An already-open accepted document and a new accepted document targeted at navigation commit
  each ran the probe once. This does not establish a capture startup deadline.
- The old ID was rejected after the accepted document was replaced in the same tab.
- A fixture changed its own URL to `/rejected` with `history.replaceState`. Its ID did not change.
  Dispatching with the ID from the accepted URL still entered `/rejected`.
- After the fixture released the host grant and confirmed it was absent, Firefox rejected the
  injection and no extra entry was observed.

The tested one-shot API binds to a document, not a URL. An extension-side recheck reduces the window
but does not make the URL comparison atomic with execution. This leaves path- or query-constrained
entries inactive for the combined reload-free and future-document workflow until an exact existing-
document path is proven. Scheme-and-host-only entries are a narrower candidate because the tested
same-document transition cannot change origin. The full lifecycle for that candidate is not yet verified.

## Reproduce

Package the fixture manifest, options page, and JavaScript files at the root of an XPI.
Install it in a disposable Firefox 153.8.0 ESR profile. Serve synthetic HTML on
`127.0.0.1:8765` for all fixture URLs, using the fixture's `same-document.html` at
`/same-document`. Open the options page and run **Grant fixture access and run**, then
**Run document targeting probe**. The second probe releases the loopback IP host grant.
