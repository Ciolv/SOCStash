<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox clipboard findings

## System double-click interval

The supported [Firefox browser settings API][browser-settings] does not expose the system double-click
interval. The [UI Events specification][ui-events] describes a double-click as dependent on
environment configuration. Event timestamps and click counts describe input already received.
They do not give the panel a deadline at which a lone click can safely be treated as final.

The timing probe used Firefox 153.8.0 ESR, the temporarily installed SOCStash package, two fresh
profiles, and native X11 input on an isolated Xvfb display. The first run used GTK defaults.
The other used a separate `XDG_CONFIG_HOME` with `gtk-double-click-time=700` in
`gtk-3.0/settings.ini`. To reproduce, open the native sidebar with a synthetic pair, log trusted
`pointerdown`, `mousedown`, `mouseup`, `click`, and `dblclick` events in its document, and send
two left clicks to the same point on the pair key 420 ms apart. Do not send a preclassified WebDriver
double-click, since that cannot establish whether the system setting changes the classification.

| GTK configuration | First click | Second click | Double-click |
| ----------------- | ----------- | ------------ | ------------ |
| Default           | Detail 1    | Detail 1     | Not emitted  |
| 700 ms            | Detail 1    | Detail 2     | Emitted      |

In both runs the first press and release had the same counts, and the second press only exposed
the increment at `mousedown` in the 700 ms run. Every recorded event was trusted. A panel holding
the first click cannot infer the applicable interval from that first click.

## Known limitation

The same click sequence can be classified differently depending on system settings. The sidebar uses
a fixed 500 ms window for click-to-copy rather than trying to read or infer the native setting.
Firefox still decides which gestures open the editor. If Firefox recognizes a double-click whose
second press starts after the copy has fired, editing can open after the first click already wrote
to the clipboard. If Firefox classifies two presses within the app window as separate clicks, the
second press still cancels the pending first copy and the second click can schedule its own.
The immediate keyboard shortcut is unaffected.

## Packaged keyboard copy

The current unsigned package was installed temporarily in a fresh Firefox 153.8.0 ESR profile on
the isolated Xvfb display. With no configured sites, native Ctrl+C on a focused pair pasted the
complete key and value into a plain-text field in a separate tab. The pasted value retained its
leading zeros, tab, braces, and newline. No clipboard writer was substituted in this check.

Invoking native Ctrl+C while text was selected in the editor or in the sidebar copied only that
selection. The macOS shortcut was not exercised in this package check.

## Packaged pointer copy

With the same Firefox ESR baseline, a fresh profile, and GTK defaults, single clicks on the key and
the value each yielded the full literal pair when pasted into the separate plain-text field.
A native double-click within the 500 ms copy window opened the editor and left the clipboard
sentinel intact. Selecting sidebar text without invoking native copy also preserved that sentinel.

With GTK set to 700 ms and the copy notice hidden by the verification harness to keep the target
stationary, two native clicks 600 ms apart opened the editor. Pasting showed that the first click
had already copied the pair, which confirms the documented timing limitation.

[browser-settings]: https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/browserSettings
[ui-events]: https://www.w3.org/TR/uievents/#event-type-dblclick
