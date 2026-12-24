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
  const hit: { front?: HTMLElement } = {};
  Object.defineProperty(document, "elementFromPoint", {
    configurable: true,
    value: () => hit.front,
  });
  vi.spyOn(performance, "now").mockReturnValue(0);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      hit.front = this;
      return new DOMRect(0, 0, this.hidden ? 0 : 20, 20);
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
