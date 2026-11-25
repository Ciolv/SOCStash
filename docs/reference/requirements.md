<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Roadmap

| Release                           | Requirements | Goal                                                                                                                                                                                                   |
| --------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| v1.0 - MVP                        | 1–17         | Capture and reuse event fields during alert triage, with parallel investigations via temporary stashes.                                                                                                |
| v1.1 - Context & querying         | 18–29        | Organise stashes by URL group and turn captured values into reusable, language-aware SIEM queries.                                                                                                     |
| v1.2 - Workflow aids              | 30–34        | Streamline investigation documentation with notes, bookmarks, and outcome description templates.                                                                                                       |
| v1.3 - Statistics & automation    | 35–40        | Learn from local copy behaviour to surface frequent fields, suggest templates, and auto-stash recurring keys.                                                                                          |
| v2.0 - Sync & standalone app      | 41–46        | Share configuration across browsers via account-based sync, and give the secondary audience visibility into query usage through the companion app.                                                     |
| v2.1 - LLM integration            | 47–50        | Accelerate analysis with LLM-assisted outcome descriptions and natural-language query generation.                                                                                                      |
| v2.2 - LLM companion              | 51–53        | Enable the secondary audience to create pre-defined queries / perform alert enrichment in the SIEM, and save LLM tokens by reducing the generation of often-used queries through automated enrichment. |
| Ongoing - Platform & SIEM support | 54–56        | Extend proven functionality across Chromium and the SIEM platforms analysts actually query.                                                                                                            |

## Core capture and storage

1. Plugin is active only on user configurable websites/domains.
2. Capture information by holding a modifier key (e.g. ALT) and selecting any text on a website.
  User is asked for a field name and selected text is stored as value.
3. When ALT is pressed, highlight potential selection candidates (Discover, alert table cells, event detail flyout,
  where field/value pairs like `event.id 3` are visible).
4. Clicking a highlighted field stores the key-value pair in the stash table (`event.id` → `3`), with the key
  being the field name, so the user is no longer asked for a field name.
5. Store multiple variable values during analysis for an alert, usable later in queries.
6. Double-click on the key or value to edit either the key or the value
7. Data can be removed from the stash. Possible for each key-value pair individually,
  or a full clear of all stash values.

## Parallel investigations and stash lifecycle

1. Multiple stashes can be created and are visible at once.
2. Store information in temporary stashes so multiple alerts can be analysed in parallel
  (e.g. a higher-priority alert arrives) without losing context.
3. The active stash can be manually selected and newly captured data is added to the active stash.
4. Creating a new stash makes it the active stash.
5. A keyboard shortcut is present to create a new stash.
6. Each stash can be named, but the user is not forced to do so, and are not asked for a name during its creation.
7. Temporary stashes are removed automatically after a configurable time period (3 hours as default).
8. Option to pin a stash, so it is not removed automatically.

## Consuming the stash

 1. View the stash in the Browser sidebar / side panel.
 2. Click on the key or value to copy the key-value pair.

## Post MVP / Deferred

### Stash grouping

 1. Stash creation saves the URL on which the stash was created as a visible, clickable stash property.
 2. Re-opening a page / switching to a tab that is a known stash creation URL asks the user
   whether they want to select the stash as active.
 3. Stashes are grouped based on website domains.
 4. Aliases for domains can be configured, so that group names show that alias instead of the domain.
 5. Group visibility can be configured to show all grouped stashes at once, in a vertically scrollable order,
   or to have vertical, or horizontal group tabs.

### Query templates

 1. Create and save query templates, with available stash values filled in automatically.
 2. Define which URL Groups a query template is visible for.
 3. Import / export query templates.

### Query language pools

 1. Selectable query language. Language pools can be created for the technologies / SIEMs used.
 2. Each language pool has a default language.
 3. A language pool can be assigned to a URL Group.
 4. Default query language for a stash is then inherited by from the language pool assigned to the URL group.

### Convenience and workflow aids

 1. Write down notes during an investigation for each stash.
 2. Analysis outcome description templates.
 3. Import / export outcome description templates.
 4. Create URL Bookmarks per stash, where each URL can optionally be named, and the name is shown instead of the URL.
   analyst is asked for a name by default.
 5. Configuration option is present to disable the question for a bookmark name on creation.
   Bookmark option is still present, can be used, and items can be named. Only the question on creation is disabled.

### Copy statistics and automation

 1. For ALT press highlighting, fields that are frequently copied get a special highlight to make easier to find.
   Feature is based on local field copy statistics. Statistics can be configured to be created
  based on base URL or based on URL group.
 2. Export / Import statistics.
 3. Suggest query template based on local usage statistics.
   Respects statistics creation option for base URL or URL group selection.
 4. Detection mechanism for rule/alert name on stash creation based on site-content. Alert name(s) for the current case
   are stored in stash properties in a collapsible field that is collapsed by default.
 5. Usage statistics are enhanced by alert name enrichment.
 6. Optional auto-stash feature: automatically store frequently copied keys
   (based on local statistics for the alert name) visible on screen. Auto-stash is only applied on the stash’s
   full origin URL (so that only fields for the alert itself are automatically copied), and no information is
   auto-stashed twice for that stash (so no re-adding after a user has deleted a value, and no overwriting
   if the user has manually edited the value).

### Synchronisation and telemetry

 1. Enable synchronisation with a defined server, to sync URL groups, query language pools, query templates,
   and analysis outcome templates with a backend. (Must be account based).
 2. Configuration option to anonymously send used query templates with alert names and base URL to a backend
   (to identify the need for alert-specific dashboards in the SIEM) after stash deletion.
   (Not immediately, but at a defined frequency / time, so that they cannot be tracked back to an individual)
 3. Configuration option to anonymously send local usage statistics to the defined sync backend
   to sync between browsers and enable future enrichment analysis by the secondary audience.

### Standalone application (secondary audience)

 1. Standalone companion app that provides a UI for the secondary audience (e.g. SOC engineers)
   to view collected query statistics.
 2. Standalone UI shows most often used queries, their frequency and associated alert/rule types.
 3. Standalone UI allows viewing these statistics for URL Groups, base URLs / domains.

### LLM integration

 1. Suggest analysis outcome description based on notes + stash items via LLM on a button click.
 2. Configuration option for the LLM provider (Ollama, Anthropic, OpenAI)
 3. Add support for Apple foundation models as LLM provider
 4. Ask an LLM in natural language for a query, based on clipped event fields with template values
   (not the actually stored values).

### LLM companion

Goal:

- Enable the secondary audience to create pre-defined queries / perform alert enrichment in the SIEM.
- Save LLM tokens by reducing the generation of often used queries through automated enrichment.

 1. Standalone app to be consumed as tool for LLMs.
 2. Gather statistics on queries performed (not only template queries) by rule / alert.
 3. MCP support

### Platform and SIEM support

 1. Chromium support with all features that already exist.
 2. Splunk support.
 3. Microsoft Defender and Sentinel support.
