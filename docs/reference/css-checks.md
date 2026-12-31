<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox stylesheet checks

Use the repository's Node.js version. The tools have their own lockfile and stay out of the extension bundle.
From the checkout root, install once and rerun the check after changing CSS or an HTML entry point.

```sh
npm ci --ignore-scripts --prefix tools/css
npm --prefix tools/css run check
```

[Regression tests](../../tools/css/check.test.mjs) exercise rejected examples before
[the checker](../../tools/css/check.mjs) reads the Firefox stylesheets.

## Stylelint rules

[Rules](../../tools/css/rules.mjs) reject duplicate selectors in one stylesheet, duplicate declarations in
one block, unknown properties and invalid values recognized by Stylelint. Use CSS variables for colours.
Define palette values in the shared root of [sidebar.css](../../src/SOCStash.Browser.Firefox/wwwroot/css/sidebar.css).
Use system colour keywords for forced colours. Derived colours can mix existing tokens.

Literal colours belong inside the documented palette exception. Avoid `!important`. Two line-specific
exceptions protect hidden elements and the system focus indication. Stylelint reports suppressions
that have no description or no matching violation.

## Token resolution

The checker reads stylesheet links in each top-level Firefox HTML page separately. Link new stylesheets
directly from their entry points. A token defined only in the sidebar cannot supply a popup value.
A runtime value such as `--blazor-load-percentage` needs a fallback. The checker inspects nested fallbacks too.

These checks cover CSS files under `wwwroot`. They cannot prove that a declaration wins the cascade,
a token is in scope on a particular element or a runtime value has the expected type. They do not inspect
styles assembled by scripts. Follow the [UI review guide](../how-to-guides/review-ui-changes.md) for
keyboard, layout, theme and contrast checks in Firefox.
