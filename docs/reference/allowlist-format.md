<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Allowlist file format

The [v1 schema](../../src/SOCStash.Browser.Firefox/wwwroot/allowlist-v1.schema.json) describes a UTF-8 JSON object.
Only the two fields shown below are allowed. An empty list adds nothing.

```json
{"schemaVersion":1,"entries":[]}
```

This example imports two patterns for the bare host, checks the constrained pattern against local grants and skips the
unsupported scheme. Each duplicate expanded pattern counts once. Scheme and host ignore case. Path and query retain it.

```json
{"schemaVersion":1,"entries":["alerts.example","https://console.example/A?x=1","file:///tmp"]}
```

A non-string such as `null` anywhere in the array invalidates the entire file. A newer integer version requires
a newer extension. Exports contain explicit patterns, including inactive ones. Grants and activity data stay local.
