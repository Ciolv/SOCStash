// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import "../../src/SOCStash.Browser.Firefox/scripts/capture/detection";

function pairs() {
  return Reflect.get(globalThis, "socstashDetection")
    .detectCandidates()
    .map(({ key, text }: { key: string; text: string }) => [key, text]);
}

beforeEach(() => {
  history.replaceState(null, "", "/app/discover");
  // jsdom has no layout or innerText. Use fixed geometry and a deterministic scan clock.
  const hit: { front?: Element } = {};
  Object.defineProperty(document, "elementFromPoint", {
    configurable: true,
    value: () => hit.front,
  });
  vi.spyOn(performance, "now").mockReturnValue(0);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      hit.front = this;
      return new DOMRect(0, 0, this.closest("[hidden]") ? 0 : 20, 20);
    },
  );
  vi.stubGlobal("getComputedStyle", () => ({
    display: "block",
    opacity: "1",
    visibility: "visible",
    overflowX: "visible",
    overflowY: "visible",
  }));
  Object.defineProperty(HTMLElement.prototype, "innerText", {
    configurable: true,
    get() {
      return this.textContent;
    },
  });
});
afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "innerText");
  Reflect.deleteProperty(document, "elementFromPoint");
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const header =
  '<div role="columnheader" data-gridcell-column-id="kibana.alert.rule.name">' +
  '<div class="euiDataGridHeaderCell__content">Rule</div><span aria-hidden="true">↦</span></div>';
const cell =
  '<div role="row"><div role="gridcell" data-gridcell-column-id="kibana.alert.rule.name">' +
  '<div data-datagrid-cellcontent="true"><a href="#rule">Demo</a></div><span aria-hidden="true">↵</span></div></div>';
const grid = (body: string) =>
  '<div role="grid" data-test-subj="euiDataGridBody">' + body + "</div>";
const detail =
  '<div role="row"><div role="gridcell" data-gridcell-column-id="name">' +
  '<div class="kbnDocViewer__fieldName">event.id</div></div><div role="gridcell" data-gridcell-column-id="value">' +
  '<div class="kbnDocViewer__value" aria-labelledby="fallback">007</div></div></div>';

it.each([
  "/app/discover#/",
  "/s/team/app/security/alerts?view=1",
  "/app/security/timelines/",
])("binds by column within each %s grid, using only visible text", (path) => {
  history.replaceState(null, "", path);
  document.body.innerHTML =
    grid(header + cell + cell.replace("Demo", "Second")) + grid(cell);
  expect(pairs()).toEqual([
    ["Rule", "Demo"],
    ["Rule", "Second"],
  ]);
});

it.each([
  "/app/discovery",
  "/another?return=/app/discover",
  "/path#/app/security/alerts",
  "/app/security/alerts-other",
])("retains generic capture outside %s", (path) => {
  history.replaceState(null, "", path);
  document.body.innerHTML =
    grid(header + cell) +
    '<label for="g">Generic</label><input id="g" value="OK">';
  expect(pairs()).toEqual([["Generic", "OK"]]);
});

it("prefers the detail field over a fallback and ignores duplicate or hidden names", () => {
  document.body.innerHTML = '<span id="fallback">Generic</span>' + grid(detail);
  expect(pairs()).toEqual([["event.id", "007"]]);
  const label = document.querySelector<HTMLElement>(
    ".kbnDocViewer__fieldName",
  )!;
  label.hidden = true;
  expect(pairs()).toEqual([["Generic", "007"]]);
  label.hidden = false;
  label.after(label.cloneNode(true));
  expect(pairs()).toEqual([["Generic", "007"]]);
});

it("rejects ambiguous, empty, hidden and compound cells", () => {
  document.body.innerHTML =
    grid(header + header + cell) +
    grid(
      header +
        cell.replace("Demo", "  ") +
        cell.replace("Demo", "<input>") +
        cell.replace("Demo", "A</a><a>B"),
    ) +
    grid(header.replace("class=", "hidden class=") + cell);
  expect(pairs()).toEqual([]);
});

it("falls back to a visible label when the grid header is hidden", () => {
  document.body.innerHTML =
    '<span id="generic">Fallback</span>' +
    grid(
      header.replace("class=", "hidden class=") +
        cell.replace(
          "data-datagrid-cellcontent",
          'aria-labelledby="generic" data-datagrid-cellcontent',
        ),
    );
  expect(pairs()).toEqual([["Fallback", "Demo"]]);
});
it(
  "bounds depth relative to the profile container and shares the candidate limit",
  { timeout: 30000 },
  () => {
    document.body.innerHTML =
      "<section>".repeat(13) +
      grid(
        header +
          "<div>".repeat(13) +
          cell +
          "</div>".repeat(13) +
          cell.repeat(501),
      ) +
      "</section>".repeat(13) +
      '<label for="g">Generic</label><input id="g" value="OK">';
    expect(pairs()).toHaveLength(500);
    document.body.innerHTML = grid(
      header + "<div>".repeat(13) + cell + "</div>".repeat(13),
    );
    expect(pairs()).toEqual([]);
  },
);

it("excludes navigation groups while retaining labelled fields and single links", () => {
  history.replaceState(null, "", "/app/security/alerts");
  document.body.innerHTML =
    '<div role="group" aria-labelledby="views"><span id="views">Views</span>' +
    '<ul role="none"><li><a>Attacks</a></li><li><a>Alerts</a></li></ul></div>' +
    '<span id="menu">Options</span><nav aria-labelledby="menu"><a>Link</a></nav>' +
    '<span id="list">Choices</span><div aria-labelledby="list"><a>A</a><a>B</a></div>' +
    '<span id="key">Field</span><input aria-labelledby="key" value="Value">' +
    '<span id="risk">Risk</span><select aria-labelledby="risk"><option selected>High</option></select>' +
    '<span id="ip">IP</span><div aria-labelledby="ip"><span>192.0.2.1</span></div>' +
    '<span id="host">Host</span><a aria-labelledby="host"><span>demo</span></a>';
  expect(pairs()).toEqual([
    ["Field", "Value"],
    ["Risk", "High"],
    ["IP", "192.0.2.1"],
    ["Host", "demo"],
  ]);
});

it("only tolerates action overlays from the header's own grid and column", () => {
  document.body.innerHTML =
    grid(header + cell) + grid(cell) + '<div role="dialog">Detail</div>';
  const [ours, other] = document.querySelectorAll('[role="gridcell"]');
  const action = document.createElement("button");
  action.className = "euiDataGridRowCell__actionsWrapper";
  const label = document.querySelector(".euiDataGridHeaderCell__content")!;
  const hit = document.elementFromPoint;
  let overlay: Element = action;
  Object.defineProperty(document, "elementFromPoint", {
    configurable: true,
    value: () => (hit(0, 0) === label ? overlay : hit(0, 0)),
  });
  ours.append(action);
  expect(pairs()).toEqual([["Rule", "Demo"]]);
  other.append(action);
  expect(pairs()).toEqual([]);
  ours.after(other);
  other.setAttribute("data-gridcell-column-id", "different");
  expect(pairs()).toEqual([]);
  overlay = document.querySelector('[role="dialog"]')!;
  expect(pairs()).toEqual([]);
});

const icon = (name: string, title = name) =>
  '<span data-test-subj="securitySolutionFlyoutTableFieldNameCellIcon">' +
  '<svg role="img" aria-label="' +
  name +
  '" data-icon-type="token' +
  name +
  '"><title>' +
  title +
  "</title></svg></span>";
const alertRow = (marker: string) =>
  "<tr><td>" +
  marker +
  '<div data-test-subj="securitySolutionFlyoutTableFieldNameCellText">event.id</div></td>' +
  '<td><div data-test-subj="event-field-event.id">007</div></td></tr>';

it.each(["Number", "String", "Boolean", "Date", "Keyword"])(
  "retains the declared %s in its own detail row",
  (name) => {
    history.replaceState(null, "", "/app/security/alerts");
    document.body.innerHTML =
      "<table>" + alertRow(icon(name)) + alertRow("") + "</table>";
    const [first, second] = Reflect.get(
      globalThis,
      "socstashDetection",
    ).detectCandidates();
    expect(first).toMatchObject({
      key: "event.id",
      text: "007",
      rawType: name,
    });
    expect(second.rawType).toBeUndefined();
  },
);

it.each([
  icon("Unknown field"),
  icon("Date", "String"),
  icon("Number") + icon("Number"),
  icon("Date").replace("span ", "span hidden "),
])("ignores an unavailable or ambiguous icon", (marker) => {
  history.replaceState(null, "", "/app/security/timelines");
  document.body.innerHTML = "<table>" + alertRow(marker) + "</table>";
  const [candidate] = Reflect.get(
    globalThis,
    "socstashDetection",
  ).detectCandidates();
  expect(candidate.rawType).toBeUndefined();
});

it("ignores a type marker outside the field name cell", () => {
  history.replaceState(null, "", "/app/security/alerts");
  document.body.innerHTML =
    "<table>" +
    alertRow("").replace("007", icon("Number") + "007") +
    "</table>";
  const [candidate] = Reflect.get(
    globalThis,
    "socstashDetection",
  ).detectCandidates();
  expect(candidate.rawType).toBeUndefined();
});

it.each([
  "/app/discover",
  "/app/security/alerts?timeline=(isOpen:!t)",
  "/app/security/timelines",
])(
  "reads the document detail declaration on %s without an icon token",
  (route) => {
    history.replaceState(null, "", route);
    const marker =
      '<span class="kbnDocViewer__fieldName_icon"><span class="kbnFieldIcon">' +
      '<svg role="img" aria-label="IP address"><title>IP address</title></svg></span></span>';
    document.body.innerHTML = grid(
      detail.replace(
        '<div class="kbnDocViewer',
        marker + '<div class="kbnDocViewer',
      ),
    );
    const detector = Reflect.get(globalThis, "socstashDetection");
    const [candidate] = detector.detectCandidates();
    expect(candidate.rawType).toBe("IP address");
    expect(detector.selectionInfo(candidate.value, "007")?.rawType).toBe(
      "IP address",
    );
    expect(
      detector.selectionInfo(candidate.value, "07")?.rawType,
    ).toBeUndefined();
    expect(
      detector.selectionInfo(candidate.label, "event.id")?.rawType,
    ).toBeUndefined();
  },
);

it("limits a grid declaration to values under its own column header", () => {
  history.replaceState(null, "", "/app/security/timelines");
  const marked = (name: string) =>
    header.replace(
      '<div class="euiDataGridHeader',
      '<span class="kbnFieldIcon"><svg role="img" aria-label="' +
        name +
        '"><title>' +
        name +
        "</title></svg></span>" +
        '<div class="euiDataGridHeader',
    );
  document.body.innerHTML =
    grid(marked("Keyword") + cell + cell) + grid(marked("Info") + cell);
  const items = Reflect.get(globalThis, "socstashDetection").detectCandidates();
  expect(items.map((item: { rawType?: string }) => item.rawType)).toEqual([
    "Keyword",
    "Keyword",
    undefined,
  ]);
});

it("validates the extracted key without removing a second colon or rejecting 128 characters", () => {
  const max = "x".repeat(128);
  const keys = [
    ":",
    " : ",
    max + "x",
    "tab\tkey",
    "line\nkey",
    "next\u0085line",
    "NB\u00a0SP",
    max + " :",
    "::",
    "a b",
    "測試\ufeffキー",
  ];
  document.body.innerHTML = keys
    .map((key) => grid(header.replace("Rule", key) + cell))
    .join("");
  expect(pairs()).toEqual([
    [max + " :", "Demo"],
    ["::", "Demo"],
    ["a b", "Demo"],
    ["測試\ufeffキー", "Demo"],
  ]);
});

it("reserves time to extract visible values before the discovery deadline", () => {
  document.body.innerHTML = grid(header + cell.repeat(600));
  let elapsed = 0;
  vi.mocked(performance.now).mockImplementation(() => elapsed++);
  const visible = pairs();
  expect(visible.length).toBeGreaterThan(0);
  expect(visible.length).toBeLessThan(500);
  expect(elapsed).toBeLessThanOrEqual(50);
});

const casePath = "/app/security/cases/18f35590-208b-4ee2-9751-aea84f7343df";
const attachments = casePath + "/?tabId=attachments";
const caseGrid =
  '<div data-test-subj="case-view-alerts">' + grid(header + cell) + "</div>";

const automaticPairs = () => {
  const detector = Reflect.get(globalThis, "socstashDetection");
  return detector
    .automaticFields(detector.detectCandidates())
    .map(({ text }: { text: string }) => text);
};

it.each([attachments, casePath, "/s/team" + casePath + "?tabId=activity"])(
  "limits automatic capture to the visible alert detail on %s",
  (path) => {
    history.replaceState(null, "", path);
    const table = "<table>" + alertRow(icon("Number")) + "</table>";
    document.body.innerHTML =
      caseGrid + '<label>event.id<input value="generic"></label>';
    expect(automaticPairs()).toEqual([]);
    document.body.insertAdjacentHTML("beforeend", table);
    expect(automaticPairs()).toEqual(["007"]);
    document.body.insertAdjacentHTML("beforeend", table);
    expect(automaticPairs()).toEqual([]);
    document.querySelectorAll("table").forEach((item) => (item.hidden = true));
    expect(automaticPairs()).toEqual([]);
    expect(pairs()).toContainEqual(["event.id", "generic"]);
  },
);

it("excludes a detail-like row nested in the case alerts grid", () => {
  history.replaceState(null, "", attachments);
  document.body.innerHTML = grid(
    "<table>" + alertRow(icon("Number")) + "</table>",
  );
  expect(pairs()).toContainEqual(["event.id", "007"]);
  expect(automaticPairs()).toEqual([]);
});

it("does not mistake the case route in a query or a similar route for Cases", () => {
  document.body.innerHTML = '<label>event.id<input value="generic"></label>';
  for (const path of [
    "/app/security/cases-other",
    "/app/security/alerts?return=" + casePath,
  ]) {
    history.replaceState(null, "", path);
    expect(automaticPairs()).toEqual(["generic"]);
  }
});

it.each([
  "/app/security/cases",
  casePath + "/other",
  casePath + "?tabId=files",
  attachments + "&tabId=activity",
])("never automates generic case content on %s", (path) => {
  history.replaceState(null, "", path);
  document.body.innerHTML = '<label>event.id<input value="generic"></label>';
  expect(pairs()).toContainEqual(["event.id", "generic"]);
  expect(automaticPairs()).toEqual([]);
});

it.each([
  attachments,
  "/s/team" + casePath + "?timeline=closed&tabId=attachments#alerts",
  attachments + "&flyoutV2=%21%28%28kind%3Adocument%29%29",
])("offers attached alert fields on %s", (path) => {
  history.replaceState(null, "", path);
  document.body.innerHTML =
    caseGrid + "<table>" + alertRow(icon("Number")) + "</table>";
  expect(pairs()).toEqual(
    expect.arrayContaining([
      ["Rule", "Demo"],
      ["event.id", "007"],
    ]),
  );
  const detector = Reflect.get(globalThis, "socstashDetection");
  const field = document.querySelector(
    '[data-test-subj="event-field-event.id"]',
  );
  expect(detector.selectionInfo(field, "007")?.rawType).toBe("Number");
});

it.each([
  casePath,
  casePath + "?timeline=closed&flyoutV2=detail",
  casePath + "/?tabId=activity&flyoutV2=detail",
])("offers only alert details on case Activity at %s", (path) => {
  history.replaceState(null, "", path);
  document.body.innerHTML =
    caseGrid + "<table>" + alertRow(icon("String")) + "</table>";
  expect(pairs()).toEqual([["event.id", "007"]]);
});

it.each([
  "/app/security/cases?tabId=attachments",
  "/app/security/cases/create?tabId=attachments",
  "/app/security/cases-other/record?tabId=attachments",
  "/app/security/cases?return=" + encodeURIComponent(attachments) + "#ignore",
  "/another?return=" + attachments,
  casePath + "a?tabId=attachments",
  casePath + "/other?tabId=attachments",
  casePath + "?tabId=attachments-extra",
  casePath + "?tabId=files",
  attachments + "&tabId=activity",
])(
  "leaves generic detection available outside supported case views on %s",
  (path) => {
    history.replaceState(null, "", path);
    document.body.innerHTML =
      caseGrid +
      "<table>" +
      alertRow(icon("String")) +
      "</table>" +
      '<label for="g">Generic</label><input id="g" value="OK">';
    expect(pairs()).toEqual([["Generic", "OK"]]);
  },
);

it("ignores other case tables and drops the alert grid after same-document navigation", () => {
  history.replaceState(null, "", attachments);
  document.body.innerHTML =
    caseGrid + grid(header + cell.replace("Demo", "Other"));
  expect(pairs()).toEqual([["Rule", "Demo"]]);
  history.pushState(null, "", casePath + "#?tabId=attachments");
  expect(pairs()).toEqual([]);
});

const alertField = (name: string, value: string) =>
  alertRow("").replaceAll("event.id", name).replace("007", value);
const visibleAlert =
  "<table>" +
  alertField("_id", "web-a") +
  alertField("_index", "alerts-1") +
  alertField("kibana.alert.rule.name", "Failed login") +
  alertField("host.name", "web-01") +
  alertField("user.name", "alice") +
  alertField("@timestamp", "2026-01-02T03:04:05Z") +
  "</table>";

function sources() {
  const detector = Reflect.get(globalThis, "socstashDetection");
  const items = detector.detectCandidates();
  const map = detector.alertSources(items);
  return items.map((item: { text: string }) => [item.text, map.get(item)]);
}

it.each([attachments, casePath, "/s/demo/app/security/alerts"])(
  "uses only the selected alert's visible fields on %s",
  (path) => {
    history.replaceState(null, "", path);
    document.body.innerHTML =
      visibleAlert + '<label>comment<input value="Other"></label>';
    const expected = {
      id: "web-a",
      index: "alerts-1",
      rule: "Failed login",
      host: "web-01",
      user: "alice",
      timestamp: "2026-01-02T03:04:05Z",
      detail: true,
    };
    expect(sources()).toContainEqual(["alice", expected]);
    expect(sources()).toContainEqual(["Other", undefined]);
    const detector = Reflect.get(globalThis, "socstashDetection");
    const field = document.querySelector(
      '[data-test-subj="event-field-user.name"]',
    );
    expect.assert(field);
    expect(detector.selectionInfo(field, "ali").source).toEqual(expected);
    expect(
      detector.selectionInfo(field.closest("table"), "mixed"),
    ).toBeUndefined();
  },
);

it("never guesses between conflicting IDs, detail tables or hidden fields", () => {
  history.replaceState(null, "", attachments);
  document.body.innerHTML = visibleAlert.replace(
    "</table>",
    alertField("_id", "db-b") + "</table>",
  );
  expect(sources()).toContainEqual(["alice", undefined]);
  document.body.innerHTML =
    visibleAlert + visibleAlert.replace("web-a", "db-b");
  expect(sources()).toContainEqual(["alice", undefined]);
  document.body.innerHTML = visibleAlert.replace("<tr>", "<tr hidden>");
  expect(sources()).toContainEqual([
    "alice",
    expect.objectContaining({ id: "", detail: true }),
  ]);
});

it("uses the matching row only and ignores Discover IDs", () => {
  history.replaceState(null, "", attachments);
  const fields = (id: string) =>
    cell.replace(
      "</span></div></div>",
      "</span></div>" +
        '<div role="gridcell" data-gridcell-column-id="_id"><div data-datagrid-cellcontent="true">' +
        id +
        "</div></div></div>",
    );
  const body = grid(
    header +
      header.replace("kibana.alert.rule.name", "_id").replace("Rule", "_id") +
      fields("first") +
      fields("second").replace("Demo", "Other"),
  );
  document.body.innerHTML =
    '<div data-test-subj="case-view-alerts">' + body + "</div>" + visibleAlert;
  expect(sources()).toContainEqual([
    "Demo",
    expect.objectContaining({ id: "first", rule: "Demo" }),
  ]);
  expect(sources()).toContainEqual([
    "Other",
    expect.objectContaining({ id: "second", rule: "Other" }),
  ]);
  history.replaceState(null, "", "/app/discover");
  expect(sources()).toContainEqual(["Demo", undefined]);
});

it("takes metadata from the owning visible flyout only", () => {
  history.replaceState(null, "", attachments);
  const title =
    '<span data-test-subj="securitySolutionFlyoutAlertTitleText">Verified</span>';
  const when =
    '<time data-test-subj="securitySolutionFlyoutHeaderTimestamp" datetime="2026-03-04T05:06:07Z">an hour ago</time>';
  const table = "<table>" + alertRow("") + "</table>";
  document.body.innerHTML =
    '<div role="dialog">' + title + when + table + "</div>";
  expect(sources()).toContainEqual([
    "007",
    expect.objectContaining({
      id: "",
      rule: "Verified",
      timestamp: "2026-03-04T05:06:07Z",
    }),
  ]);
  document.body.innerHTML =
    title +
    '<div role="dialog">' +
    title.replace("<span", "<span hidden") +
    table +
    "</div>";
  expect(sources()).toContainEqual([
    "007",
    expect.objectContaining({ rule: undefined }),
  ]);
});
