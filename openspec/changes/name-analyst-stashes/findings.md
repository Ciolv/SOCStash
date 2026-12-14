<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox stash naming verification

Installed the unsigned development package in a fresh, dedicated headless Firefox 153.8.0 ESR profile.
The profile allowed unsigned installation so the same package and IndexedDB state could be reopened after a
full browser restart. Marionette drove the native sidebar and a synthetic HTTP fixture.

- With an empty allowlist, closing the native sidebar immediately after the final valid input saved
  the new name. Reopening showed the committed label.
- Closing immediately after input containing a line break kept the saved name and showed a discard
  notice on the next opening.
- Escape discarded a draft and closing the sidebar afterward did not replay it.
- After granting access through the Firefox toolbar flow, both detected and manual keyboard capture
  reported the committed name as literal text, including angle brackets.
- Restarting Firefox with the same profile kept the name.

The close timing check set the input value and dispatched its input event, then called native sidebar
close in the same Marionette command. It did not simulate a crash, forced process termination,
signed installation, a competing native window, or another operating system. Rendered Firefox workflows
cover keyboard and pointer interaction at 196 px and competing views.
