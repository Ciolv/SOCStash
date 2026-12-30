// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { readFileSync } from "node:fs";

const training = readFileSync("tests/manual/capture-demo.html", "utf8");
const cases = [
  {
    name: "Sign-in spike",
    path: "/app/security/cases/11111111-2222-4333-a444-555555555555",
    summary: "Two web servers reported failed sign-ins for the same account. Compare the user and host fields.",
    alerts: [
      { id: "a".repeat(64), host: "web-01", user: "a.chen", ip: "192.0.2.42", rule: "Failed login" },
      { id: "b".repeat(64), host: "web-02", user: "a.chen", ip: "192.0.2.48", rule: "Failed login" },
    ],
  },
  {
    name: "New device",
    path: "/app/security/cases/22222222-3333-4444-a555-666666666666",
    summary: "A new workstation joined the network. Start a separate stash before collecting its address.",
    alerts: [
      { id: "c".repeat(64), host: "dev-03", user: "m.shah", ip: "198.51.100.13", rule: "Device enrolled" },
    ],
  },
];
const views = new Map([
  ["/app/discover", "Discover"],
  ["/app/security/alerts", "Alerts"],
  ["/app/security/timelines", "Timeline"],
]);

function flyout(alert) {
  return encodeURIComponent(`!((documentId:${alert.id},indexName:.alerts-01,kind:document))`);
}

function resultGrid(alerts) {
  const columns = ["host.name", "user.name", "source.ip"];
  return `<div data-test-subj="case-view-alerts">
    <table role="grid" data-test-subj="euiDataGridBody" aria-label="Event results">
      <thead><tr role="row">${columns.map(name => `
        <th role="columnheader" data-gridcell-column-id="${name}">
          <span class="euiDataGridHeaderCell__content">${name}</span>
        </th>`).join("")}</tr></thead>
      <tbody>${alerts.map(alert => `<tr role="row">${[alert.host, alert.user, alert.ip].map((value, i) => `
        <td role="gridcell" data-gridcell-column-id="${columns[i]}">
          <span data-datagrid-cellcontent="true">${value}</span>
        </td>`).join("")}</tr>`).join("")}</tbody>
    </table></div>`;
}

function detail(alert, back, label) {
  const fields = [
    ["user.name", alert.user, "String"],
    ["host.name", alert.host, "String"],
    ["source.ip", alert.ip, "IP"],
    ["event.id", "007", "String"],
    ["delta", "-42", "Number"],
    ["ok", "false", "Boolean"],
    ["kibana.alert.rule.name", alert.rule, "String"],
    ["_id", alert.id, "String"],
    ["_index", ".alerts-01", "String"],
  ];
  return `<section><a href="${back}">Back to ${label}</a>
    <h2>${alert.rule} · ${alert.host}</h2>
    <table aria-label="Alert details"><tbody>${fields.map(([name, value, type]) => `
      <tr><th role="rowheader">
        <span data-test-subj="securitySolutionFlyoutTableFieldNameCellIcon">
          <svg width="20" height="20" role="img" aria-label="${type}" viewBox="0 0 20 20">
            <title>${type}</title><text x="10" y="15" text-anchor="middle">${type[0]}</text>
          </svg>
        </span>
        <span data-test-subj="securitySolutionFlyoutTableFieldNameCellText">${name}</span>
      </th><td><span data-test-subj="event-field-${name}">${value}</span></td></tr>`).join("")}
    </tbody></table>
    <p>Capture <code>event.id</code>, <code>delta</code> and <code>ok</code> for a typed query.</p>
    </section>`;
}

function link(path, name, active) {
  return `<a href="${path}"${active ? ' aria-current="page"' : ""}>${name}</a>`;
}

function records(url, item, view) {
  const alerts = item?.alerts ?? cases.flatMap(c => c.alerts);
  const attachments = item && url.searchParams.get("tabId") === "attachments";
  const base = item?.path ?? url.pathname;
  const back = attachments ? base + "?tabId=attachments" : base;
  const label = item ? (attachments ? "attachments" : "activity") : "alerts";
  const tabs = item ? `<nav aria-label="Case views">
    ${link(base, "Activity", !attachments)}
    ${link(base + "?tabId=attachments", "Attachments", attachments)}</nav>` : "";
  const selected = alerts.find(a => decodeURIComponent(flyout(a)) === url.searchParams.get("flyoutV2"));
  if (!item && view !== "Alerts") {
    return `<section><h2>Search results</h2>${resultGrid(alerts)}
      <p>Hold Ctrl and click a value in the row you want. Keep its header visible.</p></section>`;
  }
  if (selected) return tabs + detail(selected, back, label);
  const prefix = back + (attachments ? "&amp;" : "?") + "flyoutV2=";
  return `${tabs}<section><h2>${attachments ? "Attached alerts" : "Alert activity"}</h2>
    ${attachments || !item ? resultGrid(alerts) : ""}
    ${alerts.map(a => `<article><div><strong>${a.rule}</strong><br>${a.user} · ${a.ip}</div>
      <a class="primary" href="${prefix + flyout(a)}">Open ${a.host}</a></article>`).join("")}</section>`;
}

// Only fixed fixture strings enter the document, including on an unrecognized query.
export function demoPage(url) {
  const path = url.pathname;
  const home = path === "/" || path === "/capture-demo.html";
  const item = cases.find(c => path === c.path);
  const view = views.get(path);
  if (!home && !view && !item) return null;
  const title = item?.name ?? view ?? "Capture a field";
  const summary = item?.summary ?? (home
    ? "Enable this site in the Firefox toolbar. Open the SOCStash sidebar to see what you collect."
    : "Try the Kibana field detector on these synthetic results. Use the sidebar to choose a destination first.");
  return `<!doctype html>
    <html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title} - ${item ? "Cases - Security - Kibana" : "SOCStash demo"}</title>
    <link rel="icon" href="/icons/socstash.svg">
    <link rel="stylesheet" href="/css/sidebar.css"><link rel="stylesheet" href="/demo.css"></head>
    <body><main class="activation">
      <header><img src="/icons/socstash.svg" width="36" height="36" alt="">SOCStash <span>Local demo</span></header>
      <nav aria-label="Training pages">
        ${link("/capture-demo.html", "Practice", home)}
        ${cases.map(c => link(c.path, c.name, c === item)).join("")}
        ${Array.from(views, ([route, name]) => link(route, name, name === view)).join("")}
      </nav>
      <h1>${title}</h1><p>${summary}</p>
      ${item ? "<p>Use <kbd>Alt+Shift+N</kbd> to start or activate this case before capturing.</p>" : ""}
      ${home ? training : records(url, item, view)}
      <footer>Use synthetic data only. Leaving a page discards edits here. Saved stashes remain in Firefox.</footer>
    </main></body></html>`;
}
