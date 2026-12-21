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

  function visible(element: HTMLElement): boolean {
    for (
      let current: HTMLElement | null = element;
      current;
      current = current.parentElement
    ) {
      const style = getComputedStyle(current);
      if (
        style.visibility !== "visible" ||
        style.display === "none" ||
        Number(style.opacity) === 0
      )
        return false;
    }
    const box = element.getBoundingClientRect();
    return (
      box.width > 0 &&
      box.height > 0 &&
      box.bottom > 0 &&
      box.right > 0 &&
      box.top < innerHeight &&
      box.left < innerWidth
    );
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

  function collectAssociations(
    root: Document,
    started: number,
    rules: readonly Profile[],
  ) {
    const walker = root.createTreeWalker(
      root.documentElement,
      NodeFilter.SHOW_ELEMENT,
      {
        acceptNode(node) {
          let depth = 0;
          for (
            let parent = (node as Element).parentElement;
            parent && depth <= 12;
            parent = parent.parentElement
          ) {
            depth++;
          }
          return depth > 12
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_ACCEPT;
        },
      },
    );
    const relations: Association<HTMLElement>[] = [];
    let visited = 0;
    for (
      let node = walker.nextNode();
      node && performance.now() - started < 45 && visited < 10_000;
      node = walker.nextNode()
    ) {
      visited++;
      if (!(node instanceof HTMLElement)) continue;
      const element = node;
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
        const label = root.getElementById(ids[0]);
        if (label instanceof HTMLElement)
          relations.push({ label, value: element, priority: 2 });
      }
    }
    return relations;
  }

  function detectCandidates(
    root: Document = document,
    rules: readonly Profile[] = profiles,
  ): Candidate[] {
    const started = performance.now();
    const relations = collectAssociations(root, started, rulesFor(root, rules));
    const result: Candidate[] = [];
    for (const relation of resolveAssociations(relations)) {
      if (performance.now() - started >= 50 || result.length >= 500) break;
      if (!visible(relation.label) || !visible(relation.value)) continue;
      const key = relation.label.innerText.trim();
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
