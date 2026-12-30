<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Audience

The primary target group are **SOC analysts**, who handle high volumes of alerts across SIEM platforms.
Their defining pain: constant, urgent interruptions force them to switch between alerts mid-analysis,
and every switch risks losing gathered context, leading to repeated information-gathering, slower resolution,
and inconsistent analysis notes. They work primarily in the browser, value speed and reliability.
Since the data they handle is customer-critical, they (and their employers) require strict data confinement. A
nything they adopt must keep alert contents locally.

Secondary audiences for later stages are **SOC engineers** that improve the SOC environment through dashboard creation,
and automated enrichment. Aggregated usage insights (query patterns without values) give them evidence for which
investigations occur repeatedly, informing dashboard and playbook improvements.

The tertiary audience are **SOC managers and leads**. They neither capture values nor build dashboards. For them,
SOCStash's value is twofold: analyst efficiency (less time lost to interrupted,
repeated information-gathering across alerts, and more consistent analysis notes, improving quality)
and future cost avoidance, as the companion app surfaces which queries are generated over and over again,
that SOC engineers can implement as pre-built enrichment, cutting token spend and manual steps.
Adoption also hinges on trust: because SOCStash keeps alert contents on-device, the tertiary audience's data-confinement
requirements are met by design, not by policy.
