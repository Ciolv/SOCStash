// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

(() => {
  type Association<T> = {
    label: T;
    value: T;
    priority: number;
    rawType?: string;
    profile?: boolean;
    caseDetail?: HTMLTableElement;
    column?: boolean;
  };

  /** Resolve associations without guessing when either end is ambiguous. */
  function resolveAssociations<T>(
    associations: Association<T>[],
  ): Association<T>[] {
    const best = new Map<T, [Association<T>, ...Association<T>[]]>();
    for (const association of associations) {
      const current = best.get(association.value);
      if (!current || association.priority < current[0].priority) {
        best.set(association.value, [association]);
      } else if (
        association.priority === current[0].priority &&
        !current.some((item) => item.label === association.label)
      ) {
        current.push(association);
      }
    }
    const unique = [...best.values()]
      .filter((items) => items.length === 1)
      .map((items) => items[0]);
    const labelCounts = new Map<T, number>();
    for (const item of unique)
      labelCounts.set(item.label, (labelCounts.get(item.label) ?? 0) + 1);
    return unique.filter(
      (item) => item.column || labelCounts.get(item.label) === 1,
    );
  }

  type Candidate = Association<HTMLElement> & {
    key: string;
    displayKey: string;
    text: string;
  };

  // Mirror the Core stash key check for immediate feedback before sending a draft.
  function validKey(key: string) {
    return (
      key.length > 0 && key.length <= 128 && !/[^\P{White_Space} ]/u.test(key)
    );
  }

  function parentAcrossRoots(element: Element): Element | null {
    if (element.parentElement || !element.parentNode)
      return element.parentElement;
    return element.parentNode instanceof ShadowRoot
      ? element.parentNode.host
      : null;
  }

  // Every scan starts with fresh geometry. Siblings share the same clipping
  // ancestors, including a virtualized row's scroll container and shadow hosts.
  type Clip = Pick<DOMRect, "left" | "right" | "top" | "bottom">;
  type Clips = Map<Element, Clip | null>;
  type Scan = { started: number; clips: Clips };

  function intersects(box: Clip, clip: Clip) {
    return (
      box.left < clip.right &&
      box.top < clip.bottom &&
      box.right > clip.left &&
      box.bottom > clip.top
    );
  }

  function rendered(style: CSSStyleDeclaration) {
    return (
      style.visibility === "visible" &&
      style.display !== "none" &&
      Number(style.opacity) !== 0
    );
  }

  function parentClip(element: Element, cache: Clips) {
    const path: Element[] = [];
    let current = parentAcrossRoots(element);
    while (current && !cache.has(current)) {
      path.push(current);
      current = parentAcrossRoots(current);
    }
    let clip: Clip | null = current
      ? cache.get(current)!
      : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    for (const parent of path.reverse()) {
      if (clip) {
        const style = getComputedStyle(parent);
        if (!rendered(style)) clip = null;
        else if (style.display !== "inline" && style.display !== "contents") {
          const clipX = style.overflowX !== "visible";
          const clipY = style.overflowY !== "visible";
          if (clipX || clipY) {
            // Client dimensions exclude borders and scrollbars from the clipping area.
            const bounds = parent.getBoundingClientRect();
            const x = bounds.left + parent.clientLeft;
            const y = bounds.top + parent.clientTop;
            clip = {
              left: clipX ? Math.max(clip.left, x) : clip.left,
              top: clipY ? Math.max(clip.top, y) : clip.top,
              right: clipX
                ? Math.min(clip.right, x + parent.clientWidth)
                : clip.right,
              bottom: clipY
                ? Math.min(clip.bottom, y + parent.clientHeight)
                : clip.bottom,
            };
            if (clip.left >= clip.right || clip.top >= clip.bottom) clip = null;
          }
        }
      }
      cache.set(parent, clip);
    }
    return clip;
  }

  function visible(
    element: Element,
    scan: Scan,
    checkOverlay = false,
    allowOverlay?: (front: Element) => boolean,
  ): boolean {
    const box = element.getBoundingClientRect();
    if (
      box.left >= innerWidth ||
      box.top >= innerHeight ||
      box.right <= 0 ||
      box.bottom <= 0
    )
      return false;
    const clip = parentClip(element, scan.clips);
    if (!clip) return false;
    const left = Math.max(box.left, clip.left);
    const top = Math.max(box.top, clip.top);
    const right = Math.min(box.right, clip.right);
    const bottom = Math.min(box.bottom, clip.bottom);
    if (left >= right || top >= bottom || !rendered(getComputedStyle(element)))
      return false;

    // A Timeline panel or document flyout can cover a still-rendered results grid.
    if (checkOverlay) {
      const tree = element.getRootNode() as Document | ShadowRoot;
      const front = tree.elementFromPoint(
        (left + right) / 2,
        (top + bottom) / 2,
      );
      return element.contains(front) || !!(front && allowOverlay?.(front));
    }
    return true;
  }

  // Firefox includes listbox options and output text in an enclosing label's innerText.
  // Read only caption nodes, without changing page content or the analyst's selection.
  function caption(label: HTMLElement, value: HTMLElement, started: number) {
    if (label === value) return "";
    if (!label.childElementCount) return label.innerText.trim();

    const parts: string[] = [];
    let excluded = false;
    function read(element: Element, depth: number): boolean {
      if (depth > 12) return false;
      const style = getComputedStyle(element);
      if (
        element === value ||
        element.matches(
          "input,textarea,select,button,output,meter,progress,script,style",
        ) ||
        style.display === "none" ||
        style.visibility !== "visible" ||
        Number(style.opacity) === 0
      ) {
        excluded = true;
        return true;
      }
      if (element instanceof HTMLBRElement) parts.push(" ");
      for (const child of element.childNodes) {
        if (performance.now() - started >= scanMs) return false;
        if (child instanceof Text) {
          const text = child.data;
          parts.push(
            style.whiteSpaceCollapse === "collapse"
              ? text.replace(/[ \t\n\r\f]+/gu, " ")
              : text,
          );
        } else if (child instanceof Element && !read(child, depth + 1))
          return false;
      }
      return true;
    }

    if (!read(label, 0)) return "";
    return (excluded ? parts.join("") : label.innerText).trim();
  }

  function shownValue(element: HTMLElement): string {
    if (element instanceof HTMLInputElement) {
      if (
        ["password", "hidden", "checkbox", "radio", "file"].includes(
          element.type,
        )
      )
        return "";
      return element.value;
    }
    if (element instanceof HTMLTextAreaElement) return element.value;
    if (element instanceof HTMLSelectElement)
      return [...element.selectedOptions]
        .map((option) => option.label)
        .join(", ");
    return element.innerText;
  }

  type Profile = {
    url: string;
    caseTabs?: string[];
    container: string;
    label: string;
    value: string;
    columnId?: string;
    cellActions?: string;
    adjacent?: boolean;
    typeIcon?: string;
  };
  const security = ["/app/security/alerts", "/app/security/timelines"];
  const kibana = ["/app/discover", ...security];
  const cases = "/app/security/cases";
  const alertDetail = {
    container: "tr",
    label: '[data-test-subj="securitySolutionFlyoutTableFieldNameCellText"]',
    value: '[data-test-subj^="event-field-"]',
    typeIcon:
      '[data-test-subj="securitySolutionFlyoutTableFieldNameCellIcon"] svg[role="img"]',
  };
  const caseDetail = {
    url: cases,
    caseTabs: ["attachments", "activity"],
    ...alertDetail,
  };
  const resultGrid = {
    // Document grids have their own row labels, never use "Field" or "Value".
    container:
      '[role="grid"][data-test-subj="euiDataGridBody"]:not(:has(.kbnDocViewer__fieldName, .kbnDocViewer__value))',
    label:
      '[role="columnheader"]:not(.euiDataGridHeaderCell--controlColumn) .euiDataGridHeaderCell__content',
    value: '[data-datagrid-cellcontent="true"]',
    columnId: "data-gridcell-column-id",
    typeIcon: '.kbnFieldIcon svg[role="img"]',
    cellActions: ".euiDataGridRowCell__actionsWrapper",
  };
  const profiles: readonly Profile[] = [
    ...kibana.map((url) => ({
      url,
      typeIcon:
        '[data-gridcell-column-id="name"] .kbnDocViewer__fieldName_icon .kbnFieldIcon svg[role="img"]',
      container: '[role="row"]',
      label: '[data-gridcell-column-id="name"] .kbnDocViewer__fieldName',
      value: '[data-gridcell-column-id="value"] .kbnDocViewer__value',
    })),
    ...security.map((url) => ({ url, ...alertDetail })),
    caseDetail,
    ...kibana.map((url) => ({
      url,
      container: 'dl[data-test-subj="discoverCellDescriptionList"]',
      label: "dt",
      value: 'dl[data-test-subj="discoverCellDescriptionList"] > dd',
      adjacent: true,
    })),
    ...kibana.map((url) => ({ url, ...resultGrid })),
    {
      url: cases,
      caseTabs: ["attachments"],
      ...resultGrid,
      container: '[data-test-subj="case-view-alerts"] ' + resultGrid.container,
    },
  ];

  // A star consumes any URL substring. No regular expression or script is loaded.
  function matchesUrl(pattern: string, url: string) {
    const pieces = pattern.split("*");
    const first = pieces.shift()!;
    if (!pieces.length) return url === first;
    const last = pieces.pop()!;
    if (!url.startsWith(first) || !url.endsWith(last)) return false;
    let offset = first.length;
    for (const piece of pieces) {
      const index = url.indexOf(piece, offset);
      if (index < 0) return false;
      offset = index + piece.length;
    }
    return offset <= url.length - last.length;
  }

  function rulesFor(root: Document, rules: readonly Profile[]) {
    if (!root.URL) return [];
    const current = new URL(root.URL);
    const path = current.pathname.replace(/\/$/u, "");
    const prefix = (rule: Profile) => rule.url.split("*", 1)[0]?.length ?? 0;
    const specificity = (rule: Profile) => rule.url.replaceAll("*", "").length;
    return rules
      .filter((rule) => {
        if (rule.caseTabs) {
          const slash = path.lastIndexOf("/");
          if (!path.slice(0, slash).endsWith(rule.url)) return false;
          const id = path.slice(slash + 1);
          if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(id))
            return false;
          // Without tabId Kibana opens the case activity, which also links to the alert flyout.
          const tabs = current.searchParams.getAll("tabId");
          if (tabs.length > 1 || !rule.caseTabs.includes(tabs[0] ?? "activity"))
            return false;
        } else if (rule.url.startsWith("/")) {
          if (!path.endsWith(rule.url)) return false;
        } else if (!matchesUrl(rule.url, root.URL.split("#", 1)[0] ?? root.URL))
          return false;
        try {
          for (const selector of [
            rule.container,
            rule.label,
            rule.value,
            rule.cellActions,
            rule.typeIcon,
          ])
            if (selector !== undefined) root.documentElement.matches(selector);
          return true;
        } catch {
          return false;
        }
      })
      .sort((a, b) => prefix(b) - prefix(a) || specificity(b) - specificity(a));
  }

  // The host application nests its grids below layout wrappers. Start the depth
  // budget at the matched container and never associate across a nested grid or row.
  function localField(
    container: Element,
    selector: string,
    boundary: string,
    origin = container,
  ) {
    const matches = container.querySelectorAll(selector);
    const field = matches[0];
    if (
      matches.length !== 1 ||
      !(field instanceof HTMLElement) ||
      field.closest(boundary) !== container
    )
      return null;
    let ancestor: Element | null = field;
    for (let depth = 0; ancestor && depth <= 12; depth++) {
      if (ancestor === origin) return field;
      ancestor = ancestor.parentElement;
    }
    return null;
  }

  // Stop before the 50 ms limit so the last DOM read and result handoff have room.
  const collectMs = 25;
  const scanMs = 45;

  function collectGrid(
    grid: Element,
    rule: Profile,
    columnId: string,
    scan: Scan,
    pairs: Association<HTMLElement>[],
  ) {
    // Identifiers join a cell to its header. Neither contributes attribute text.
    const headers = new Map<
      string,
      { label: HTMLElement; rawType?: string } | null
    >();
    for (const header of grid.querySelectorAll('[role="columnheader"]')) {
      if (performance.now() - scan.started >= collectMs) return;
      const id = header.getAttribute(columnId);
      if (!id || header.closest('[role="grid"]') !== grid) continue;
      const label = localField(
        header,
        rule.label,
        '[role="columnheader"]',
        grid,
      );
      // EUI positions first-row tools over the header while the analyst hovers the value.
      const ownActions = (front: Element) => {
        if (!rule.cellActions) return false;
        const cell = front.closest(rule.cellActions)?.parentElement;
        return (
          !!cell?.matches('[role="gridcell"]') &&
          cell.getAttribute(columnId) === id &&
          cell.closest('[role="grid"]') === grid
        );
      };
      headers.set(
        id,
        headers.has(id) ||
          !label ||
          !visible(label, scan, true, ownActions) ||
          !label.innerText.trim()
          ? null
          : { label, rawType: iconType(label, rule, scan) },
      );
    }
    let previousRow: Element | null = null;
    let skipRow = false;
    for (const cell of grid.querySelectorAll('[role="gridcell"]')) {
      if (performance.now() - scan.started >= collectMs) return;
      const header = headers.get(cell.getAttribute(columnId) ?? "");
      if (!header) continue;
      const row = cell.parentElement;
      if (row !== previousRow) {
        previousRow = row;
        skipRow = false;
        if (row?.matches('[role="row"]')) {
          const bounds = row.getBoundingClientRect();
          const clip = parentClip(row, scan.clips);
          skipRow =
            !clip ||
            (bounds.height > 0 &&
              bounds.width > 0 &&
              !intersects(bounds, clip));
        }
      }
      if (skipRow || cell.closest('[role="grid"]') !== grid) continue;
      const value = localField(cell, rule.value, '[role="gridcell"]', grid);
      if (value && singleCellValue(value))
        pairs.push({
          ...header,
          value,
          priority: -1,
          profile: true,
          column: true,
        });
    }
  }

  function iconType(label: Element, rule: Profile, scan: Scan) {
    if (!rule.typeIcon) return;
    const boundary = 'td, th, [role="gridcell"], [role="columnheader"]';
    const container = label.closest(boundary);
    if (!container) return;
    const icons = container.querySelectorAll(rule.typeIcon);
    const icon = icons[0];
    if (
      icons.length !== 1 ||
      !icon ||
      icon.closest(boundary) !== container ||
      !visible(icon, scan)
    )
      return;
    const name = icon.getAttribute("aria-label")?.trim();
    const titles = icon.querySelectorAll("title");
    if (
      !name ||
      name === "Unknown field" ||
      name === "Info" ||
      titles.length !== 1 ||
      titles[0]?.textContent.trim() !== name
    )
      return;
    return name;
  }

  function profilePair(
    field: Element,
    rule: Profile,
    scan: Scan,
  ): Association<HTMLElement> | undefined {
    const container = field.closest(rule.container);
    if (!container || !(field instanceof HTMLElement)) return;
    const value = rule.adjacent
      ? field
      : localField(container, rule.value, rule.container);
    const label = rule.adjacent
      ? nearbyLabel(field)
      : localField(container, rule.label, rule.container);
    if (
      !value ||
      !(label instanceof HTMLElement) ||
      !label.matches(rule.label) ||
      label === value ||
      !visible(label, scan, true) ||
      !label.innerText.trim()
    )
      return;
    return {
      label,
      value,
      priority: -1,
      profile: true,
      caseDetail:
        rule === caseDetail
          ? (container.closest("table") ?? undefined)
          : undefined,
      rawType: iconType(label, rule, scan),
    };
  }

  const typedValues = [
    ...new Set(
      profiles.filter((rule) => rule.typeIcon).map((rule) => rule.value),
    ),
  ].join(",");
  type AlertSource = import("../stashes/store.js").AlertSource;

  // Associate only visible profile fields. A row is one document, whereas a flyout table spans many rows.
  function alertSources(items: Candidate[]) {
    const result = new Map<Candidate, AlertSource>();
    if (!/\/app\/security\/(?:alerts|cases)(?:\/|$)/u.test(location.pathname))
      return result;
    const groups = new Map<Element, Candidate[]>();
    const tables = new Set<Element>();
    for (const item of items) {
      if (!item.profile) continue;
      const owner = item.column
        ? item.value.closest('[role="row"]')
        : item.label.matches(alertDetail.label) &&
            !item.value.closest('[data-test-subj="euiDataGridBody"]')
          ? item.value.closest("table")
          : null;
      if (!owner) continue;
      if (!item.column) tables.add(owner);
      const fields = groups.get(owner) ?? [];
      fields.push(item);
      groups.set(owner, fields);
    }
    for (const [owner, fields] of groups) {
      const detail = tables.has(owner);
      if (detail && tables.size !== 1) continue;
      const source = alertMetadata(fields, detail, owner);
      if (source) for (const field of fields) result.set(field, source);
    }
    return result;
  }

  function alertMetadata(
    fields: Candidate[],
    detail: boolean,
    owner: Element,
  ): AlertSource | undefined {
    const values = new Map<string, string | null>();
    for (const field of fields) {
      const name = field.column
        ? field.value
            .closest('[role="gridcell"]')
            ?.getAttribute("data-gridcell-column-id")
        : field.displayKey;
      if (!name) continue;
      const current = values.get(name);
      values.set(
        name,
        current === undefined || current === field.text ? field.text : null,
      );
    }
    // Core may complete an absent ID from a verified single-document URL for the foreground detail only.
    const id = values.get("_id");
    const index = values.get("_index");
    if (id === null || index === null || (!id && !detail)) return;
    const dialog = detail ? owner.closest('[role="dialog"]') : null;
    const scan: Scan = { started: performance.now(), clips: new Map() };
    function header(selector: string) {
      const nodes = dialog?.querySelectorAll<HTMLElement>(selector);
      if (
        nodes?.length === 1 &&
        nodes[0]?.closest('[role="dialog"]') === dialog &&
        visible(nodes[0], scan, true)
      )
        return nodes[0];
      return undefined;
    }
    const time = header(
      '[data-test-subj="securitySolutionFlyoutHeaderTimestamp"]',
    );
    const timestamp =
      time?.getAttribute("datetime") ??
      header(
        '[data-test-subj="securitySolutionFlyoutHeaderTimestamp"] time[datetime]',
      )?.getAttribute("datetime") ??
      values.get("@timestamp");
    return {
      id: id ?? "",
      detail,
      index: index ?? undefined,
      rule:
        values.get("kibana.alert.rule.name") ??
        header(
          '[data-test-subj="securitySolutionFlyoutAlertTitleText"]',
        )?.innerText.trim() ??
        values.get("rule.name") ??
        undefined,
      host: values.get("host.name") ?? undefined,
      user: values.get("user.name") ?? undefined,
      timestamp:
        timestamp &&
        /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/u.test(timestamp)
          ? timestamp
          : undefined,
    };
  }

  // Partial selections in one verified value retain their source. Only a complete value inherits its type.
  function selectionInfo(element: Element, text: string) {
    if (!element.closest(typedValues)) return;
    const items = detectCandidates(element.ownerDocument);
    const item = items.find((candidate) => candidate.value.contains(element));
    if (!item) return;
    return {
      rawType: item.text === text.trim() ? item.rawType : undefined,
      source: alertSources(items).get(item),
    };
  }

  function collectProfiles(
    tree: Document | ShadowRoot,
    rules: readonly Profile[],
    scan: Scan,
    pairs: Association<HTMLElement>[],
  ) {
    const matched = new Set<Element>();
    for (const rule of rules) {
      if (rule.columnId) {
        for (const grid of tree.querySelectorAll(rule.container)) {
          if (performance.now() - scan.started >= collectMs) return;
          collectGrid(grid, rule, rule.columnId, scan, pairs);
        }
        continue;
      }
      for (const field of tree.querySelectorAll(rule.value)) {
        if (performance.now() - scan.started >= collectMs) return;
        if (matched.has(field)) continue;
        const pair = profilePair(field, rule, scan);
        if (pair) {
          pairs.push(pair);
          matched.add(pair.value);
        }
      }
    }
  }

  function nearbyLabel(element: HTMLElement) {
    const previous = element.previousElementSibling;
    if (element.tagName === "DD") {
      if (
        previous?.tagName !== "DT" ||
        previous.previousElementSibling?.tagName === "DT" ||
        element.nextElementSibling?.tagName === "DD" ||
        element.querySelector("input,textarea,select,dl,table") ||
        element.querySelectorAll("a").length > 1
      )
        return null;
      return previous;
    }
    if (
      !["INPUT", "TEXTAREA", "SELECT", "OUTPUT", "A"].includes(element.tagName)
    )
      return null;
    const parent = element.parentElement;
    const sibling =
      previous ??
      (parent?.childElementCount === 1 ? parent.previousElementSibling : null);
    const label =
      sibling instanceof HTMLLabelElement
        ? sibling
        : sibling?.childElementCount === 1
          ? sibling.firstElementChild
          : null;
    return label instanceof HTMLLabelElement &&
      !label.hasAttribute("for") &&
      !label.control
      ? label
      : null;
  }

  type Cell = HTMLTableCellElement;

  function indexHeader<T>(index: Map<T, Cell | null>, key: T, header: Cell) {
    index.set(key, index.has(key) ? null : header);
  }

  function singleCellValue(cell: HTMLElement) {
    if (!cell.childElementCount) return true;
    if (
      cell.querySelector(
        "input,textarea,select,button,table,dl,label,[aria-labelledby]",
      )
    )
      return false;
    const links = cell.querySelectorAll("a");
    return (
      !links.length ||
      (links.length === 1 &&
        links[0]?.innerText.trim() === cell.innerText.trim())
    );
  }

  function tableAssociations(cells: Cell[], started: number) {
    const ids = new Map<string, Cell | null>();
    const rows = new Map<Element, Cell | null>();
    const columns = new Map<number, Cell | null>();
    const values: Cell[] = [];
    let simpleGrid = true;
    for (const cell of cells) {
      if (performance.now() - started >= collectMs) return [];
      if (cell.colSpan !== 1 || cell.rowSpan !== 1) simpleGrid = false;
      if (cell.tagName === "TD") {
        values.push(cell);
        continue;
      }
      if (cell.id) indexHeader(ids, cell.id, cell);
      if (cell.scope === "row") indexHeader(rows, cell.parentElement!, cell);
      if (cell.scope === "col") indexHeader(columns, cell.cellIndex, cell);
    }

    const pairs: Association<HTMLElement>[] = [];
    for (const value of values) {
      if (performance.now() - started >= collectMs) return [];
      if (value.hasAttribute("aria-labelledby")) continue;
      let label: Cell | null | undefined;
      if (value.hasAttribute("headers")) {
        const id = value.headers.trim();
        if (!id || /\s/u.test(id)) continue;
        label = ids.get(id);
      } else if (simpleGrid) {
        const row = rows.get(value.parentElement!);
        const column = columns.get(value.cellIndex);
        if (row === null || column === null || (row && column)) continue;
        label = row ?? column;
        if (
          label &&
          !(
            label.compareDocumentPosition(value) &
            Node.DOCUMENT_POSITION_FOLLOWING
          )
        )
          continue;
      }
      if (label && singleCellValue(value))
        pairs.push({ label, value, priority: 2 });
    }
    return pairs;
  }

  function collectAssociations(
    root: Document,
    scan: Scan,
    rules: readonly Profile[],
    includeRoot: (tree: ShadowRoot) => boolean,
  ) {
    const { started } = scan;
    const relations: Association<HTMLElement>[] = [];
    const tables = new Map<HTMLTableElement, Cell[]>();
    let visited = 0;
    function walk(tree: Document | ShadowRoot): boolean {
      collectProfiles(tree, rules, scan, relations);
      const walker = root.createTreeWalker(
        tree === root ? root.documentElement : tree,
        NodeFilter.SHOW_ELEMENT,
        {
          acceptNode(node) {
            let depth = 0;
            for (
              let parent = parentAcrossRoots(node as Element);
              parent && depth <= 12;
              parent = parentAcrossRoots(parent)
            )
              depth++;
            return depth > 12
              ? NodeFilter.FILTER_REJECT
              : NodeFilter.FILTER_ACCEPT;
          },
        },
      );
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (performance.now() - started >= collectMs || ++visited > 10_000)
          return false;
        if (!(node instanceof HTMLElement)) continue;
        const element = node;
        if (
          element.shadowRoot &&
          includeRoot(element.shadowRoot) &&
          !walk(element.shadowRoot)
        )
          return false;
        if (element.tagName === "TH" || element.tagName === "TD") {
          const table = element.closest("table");
          if (table && element.parentElement?.tagName === "TR") {
            const cells = tables.get(table) ?? [];
            cells.push(element as Cell);
            tables.set(table, cells);
          }
        }
        if (
          element instanceof HTMLLabelElement &&
          element.control instanceof HTMLElement
        ) {
          relations.push({
            label: element,
            value: element.control,
            priority: element.htmlFor ? 0 : 1,
          });
        }
        const ids =
          element.getAttribute("aria-labelledby")?.trim().split(/\s+/u) ?? [];
        if (!ids.length) {
          const label = nearbyLabel(element);
          if (label instanceof HTMLElement)
            relations.push({ label, value: element, priority: 3 });
        } else if (ids.length === 1 && ids[0]) {
          const label = tree.getElementById(ids[0]);
          // An accessible name can describe an entire menu or panel, not one field.
          if (
            label instanceof HTMLElement &&
            !element.contains(label) &&
            !element.matches(
              'nav,menu,[role="group"],[role="menu"],[role="menubar"],[role="navigation"]',
            ) &&
            singleCellValue(element)
          )
            relations.push({ label, value: element, priority: 2 });
        }
      }
      return true;
    }
    // A truncated walk can omit a competing header or another value for the same header.
    if (walk(root)) {
      for (const cells of tables.values()) {
        if (performance.now() - started >= collectMs) break;
        relations.push(...tableAssociations(cells, started));
      }
    }
    return relations;
  }

  // Case grids and generic fields stay available for manual capture.
  // Only a single visible Security alert detail table identifies the alert under review.
  function automaticFields(items: Candidate[]) {
    if (!/\/app\/security\/cases(?:\/|$)/u.test(location.pathname))
      return items;
    const details = items.filter((item) => item.caseDetail);
    const table = details[0]?.caseDetail;
    if (!table || table.closest('[data-test-subj="euiDataGridBody"]'))
      return [];
    return details.every((item) => item.caseDetail === table) ? details : [];
  }

  function detectCandidates(
    root: Document = document,
    rules: readonly Profile[] = profiles,
    includeRoot: (tree: ShadowRoot) => boolean = () => true,
    requireUncovered = false,
  ): Candidate[] {
    const scan: Scan = { started: performance.now(), clips: new Map() };
    const { started } = scan;
    const relations = collectAssociations(
      root,
      scan,
      rulesFor(root, rules),
      includeRoot,
    );
    const result: Candidate[] = [];
    const columns = new Map<HTMLElement, string>();
    for (const relation of resolveAssociations(relations)) {
      if (performance.now() - started >= scanMs || result.length >= 500) break;
      if (
        (!relation.profile &&
          !visible(relation.label, scan, requireUncovered)) ||
        !visible(relation.value, scan, requireUncovered || relation.profile)
      )
        continue;
      const key =
        columns.get(relation.label) ??
        caption(relation.label, relation.value, started);
      if (relation.column) columns.set(relation.label, key);
      const displayKey = key.replace(/:$/u, "").trimEnd();
      if (!validKey(displayKey)) continue;
      const text =
        relation.profile &&
        relation.value.childElementCount &&
        !(relation.value instanceof HTMLSelectElement)
          ? caption(relation.value, relation.label, started)
          : shownValue(relation.value).trim();
      if (text) result.push({ ...relation, key, displayKey, text });
    }
    return result;
  }

  (
    globalThis as typeof globalThis & Record<string, unknown>
  ).socstashDetection = {
    resolveAssociations,
    automaticFields,
    detectCandidates,
    shownValue,
    validKey,
    selectionInfo,
    alertSources,
  };
})();
