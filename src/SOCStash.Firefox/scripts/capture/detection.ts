// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

(() => {
  type Association<T> = { label: T; value: T; priority: number };

  /** Resolve explicit associations without guessing when either end is ambiguous. */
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

  function collectAssociations(root: Document, started: number) {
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
      const element = node as HTMLElement;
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
      if (ids.length === 1) {
        const label = root.getElementById(ids[0]);
        if (label instanceof HTMLElement)
          relations.push({ label, value: element, priority: 2 });
      }
    }
    return relations;
  }

  function detectCandidates(root: Document = document): Candidate[] {
    const started = performance.now();
    const relations = collectAssociations(root, started);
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
  };
})();
