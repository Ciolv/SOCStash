// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

(() => {
  type Association<T> = { label: T; value: T; priority: number };

  /** Resolve associations without guessing when either end is ambiguous. */
  function resolveAssociations<T>(
    associations: Association<T>[],
  ): Association<T>[] {
    const best = new Map<T, Association<T>[]>();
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
    return unique.filter((item) => labelCounts.get(item.label) === 1);
  }

  type Candidate = {
    label: HTMLElement;
    value: HTMLElement;
    key: string;
    text: string;
  };

  function parentAcrossRoots(element: Element): Element | null {
    if (element.parentElement || !element.parentNode)
      return element.parentElement;
    return element.parentNode instanceof ShadowRoot
      ? element.parentNode.host
      : null;
  }

  function visible(element: HTMLElement): boolean {
    const box = element.getBoundingClientRect();
    let left = Math.max(box.left, 0);
    let top = Math.max(box.top, 0);
    let right = Math.min(box.right, innerWidth);
    let bottom = Math.min(box.bottom, innerHeight);
    if (left >= right || top >= bottom) return false;

    for (
      let current: Element | null = element;
      current;
      current = parentAcrossRoots(current)
    ) {
      const style = getComputedStyle(current);
      if (
        style.visibility !== "visible" ||
        style.display === "none" ||
        Number(style.opacity) === 0
      )
        return false;

      if (
        current === element ||
        style.display === "inline" ||
        style.display === "contents"
      )
        continue;
      const clipX = style.overflowX !== "visible";
      const clipY = style.overflowY !== "visible";
      if (!clipX && !clipY) continue;

      // Client dimensions exclude borders and scrollbars from the clipping area.
      const bounds = current.getBoundingClientRect();
      if (clipX) {
        const x = bounds.left + current.clientLeft;
        left = Math.max(left, x);
        right = Math.min(right, x + current.clientWidth);
      }
      if (clipY) {
        const y = bounds.top + current.clientTop;
        top = Math.max(top, y);
        bottom = Math.min(bottom, y + current.clientHeight);
      }
      if (left >= right || top >= bottom) return false;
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
        if (performance.now() - started >= 50) return false;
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
    container: string;
    label: string;
    value: string;
  };

  const profiles: readonly Profile[] = [];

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
    const prefix = (rule: Profile) => rule.url.split("*", 1)[0].length;
    const specificity = (rule: Profile) => rule.url.replaceAll("*", "").length;
    return rules
      .filter((rule) => {
        if (!matchesUrl(rule.url, root.URL.split("#", 1)[0])) return false;
        try {
          for (const selector of [rule.container, rule.label, rule.value])
            root.documentElement.matches(selector);
          return true;
        } catch {
          return false;
        }
      })
      .sort((a, b) => prefix(b) - prefix(a) || specificity(b) - specificity(a));
  }

  function profileLabel(element: HTMLElement, rules: readonly Profile[]) {
    for (const rule of rules) {
      if (!element.matches(rule.value)) continue;
      const container = element.closest(rule.container);
      if (!container || container.querySelectorAll(rule.value).length !== 1)
        continue;
      const labels = container.querySelectorAll(rule.label);
      const label = labels[0];
      if (
        labels.length === 1 &&
        label instanceof HTMLElement &&
        label !== element &&
        visible(label) &&
        label.innerText.trim()
      )
        return label;
    }
    return null;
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

  function singleCellValue(cell: Cell) {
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
        links[0].innerText.trim() === cell.innerText.trim())
    );
  }

  function tableAssociations(cells: Cell[], started: number) {
    const ids = new Map<string, Cell | null>();
    const rows = new Map<Element, Cell | null>();
    const columns = new Map<number, Cell | null>();
    const values: Cell[] = [];
    let simpleGrid = true;
    for (const cell of cells) {
      if (performance.now() - started >= 45) return [];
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
      if (performance.now() - started >= 45) return [];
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
    started: number,
    rules: readonly Profile[],
    includeRoot: (tree: ShadowRoot) => boolean,
  ) {
    const relations: Association<HTMLElement>[] = [];
    const tables = new Map<HTMLTableElement, Cell[]>();
    let visited = 0;
    function walk(tree: Document | ShadowRoot): boolean {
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
        if (performance.now() - started >= 45 || ++visited > 10_000)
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
        if (rules.length) {
          const label = profileLabel(element, rules);
          if (label) relations.push({ label, value: element, priority: -1 });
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
        } else if (ids.length === 1) {
          const label = tree.getElementById(ids[0]);
          if (label instanceof HTMLElement)
            relations.push({ label, value: element, priority: 2 });
        }
      }
      return true;
    }
    // A truncated walk can omit a competing header or another value for the same header.
    if (walk(root)) {
      for (const cells of tables.values()) {
        if (performance.now() - started >= 45) break;
        relations.push(...tableAssociations(cells, started));
      }
    }
    return relations;
  }

  function detectCandidates(
    root: Document = document,
    rules: readonly Profile[] = profiles,
    includeRoot: (tree: ShadowRoot) => boolean = () => true,
  ): Candidate[] {
    const started = performance.now();
    const relations = collectAssociations(
      root,
      started,
      rulesFor(root, rules),
      includeRoot,
    );
    const result: Candidate[] = [];
    for (const relation of resolveAssociations(relations)) {
      if (performance.now() - started >= 50 || result.length >= 500) break;
      if (!visible(relation.label) || !visible(relation.value)) continue;
      const key = caption(relation.label, relation.value, started);
      const text = shownValue(relation.value).trim();
      if (key && text) result.push({ ...relation, key, text });
    }
    return result;
  }

  (
    globalThis as typeof globalThis & Record<string, unknown>
  ).socstashDetection = {
    resolveAssociations,
    detectCandidates,
    shownValue,
  };
})();
