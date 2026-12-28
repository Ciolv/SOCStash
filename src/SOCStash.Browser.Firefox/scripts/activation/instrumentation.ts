// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

(() => {
  const scope = globalThis as typeof globalThis & Record<string, unknown>;

  if (scope.socstashCapture) return;
  let allowed = () => false;
  let discardDraft: (() => void) | undefined;
  let restoreDraft: (() => void) | undefined;

  const label = (key: string) => browser.i18n.getMessage(key);
  let modifierLatched = false;
  let dismiss: (() => void) | undefined;
  type Draft = {
    value: string;
    rect: DOMRect;
    declaration: ReturnType<typeof typeFor>;
    key: string;
  };
  let snapshot: (() => Draft | undefined) | undefined;
  let listeners: AbortController | undefined;
  type Candidate = {
    profile?: boolean;
    rawType?: string;
    column?: boolean;
    label: HTMLElement;
    value: HTMLElement;
    key: string;
    displayKey: string;
    text: string;
  };
  type Detector = {
    automaticFields(items: Candidate[]): Candidate[];
    detectCandidates(
      root: Document,
      rules: undefined,
      includeRoot: (tree: ShadowRoot) => boolean,
      requireUncovered?: boolean,
    ): Candidate[];
    selectionType(element: Element, text: string): string | undefined;
    shownValue(element: HTMLElement): string;
    validKey(key: string): boolean;
  };
  let candidates: Candidate[] = [];
  let overlay: HTMLElement | undefined;
  let observer: MutationObserver | undefined;
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  let geometryFrame: number | undefined;
  let chooser: AbortController | undefined;
  let generation = 0;
  let pointerStart: { x: number; y: number; selection: string } | undefined;
  let pendingCandidate: Candidate | undefined;

  const surfaces = new WeakSet<Element>();
  const panels = new Set<HTMLElement>();
  let scheme = "light dark";

  function setTheme(theme: import("./theme.js").Appearance) {
    scheme = theme === "light" || theme === "dark" ? theme : "light dark";
    for (const host of panels) host.style.colorScheme = scheme;
    if (overlay) overlay.style.colorScheme = scheme;
  }

  function focusedElement() {
    let current = document.activeElement;
    while (current?.shadowRoot?.activeElement)
      current = current.shadowRoot.activeElement;
    return current;
  }

  function accessible(node: Node) {
    let root = node.getRootNode();
    while (root instanceof ShadowRoot) {
      if (root.mode !== "open" || surfaces.has(root.host)) return false;
      root = root.host.getRootNode();
    }
    return root === document;
  }

  function overlayHost() {
    const host = document.createElement("div");
    surfaces.add(host);
    host.style.cssText = "all:initial;position:fixed;z-index:2147483647";
    return host;
  }

  type FeedbackOutcome = import("./firefox.js").FeedbackOutcome;

  function captureOutcome(result: CaptureReply): FeedbackOutcome {
    if (result.status === "Saved") return "success";
    return result.status === "Duplicate" ? "notice" : "error";
  }

  type Position = import("./theme.js").ToastPosition;
  let position: Position = "bottom-right";
  let toasts: ReturnType<typeof createToastStack> | undefined;

  function setPosition(next: Position = "bottom-right") {
    position = next;
    toasts?.place();
  }

  function showStatus(message: string, outcome: FeedbackOutcome) {
    if (allowed()) toasts?.push(message, outcome);
  }

  // This isolated content script runs independently of the Blazor sidebar.
  function createToastStack(signal: AbortSignal) {
    const stack = document.createElement("section");
    stack.className = "toast-stack";
    stack.ariaLabel = label("toastStack");
    const host = mountCapture(stack, signal);
    const list = document.createElement("div");
    list.className = "toast-list";
    const controls = document.createElement("footer");
    const timers = new Map<
      HTMLElement,
      ReturnType<typeof setTimeout> | undefined
    >();
    let expanded = false;
    let paused = false;
    let hovered = false;
    let focused = false;
    let previous: HTMLElement | undefined;
    let nextId = 0;

    function place() {
      const top = position.startsWith("top");
      const left = position.endsWith("left");
      host.style.top = top ? "8px" : "auto";
      host.style.bottom = top ? "auto" : "8px";
      host.style.left = left ? "8px" : "auto";
      host.style.right = left ? "auto" : "8px";
    }

    // Announce only the latest result. Expanding or dismissing must not reread older messages.
    function announcer(priority: "polite" | "assertive") {
      const region = document.createElement("div");
      region.className = "announcement";
      if (priority === "polite") region.role = "status";
      region.ariaLive = priority;
      region.ariaAtomic = "true";
      stack.append(region);
      return region;
    }

    const polite = announcer("polite");
    const urgent = announcer("assertive");
    const announced = new Map<HTMLElement, HTMLElement>();

    function button(text: string, act: () => void) {
      const control = document.createElement("button");
      control.type = "button";
      control.textContent = text;
      control.addEventListener("click", act);
      return control;
    }

    function schedule(item: HTMLElement) {
      timers.set(
        item,
        paused ? undefined : setTimeout(() => remove(item), 5000),
      );
    }

    function updatePause() {
      const next = expanded || hovered || focused;
      if (paused === next) return;
      paused = next;
      for (const [item, timer] of timers) {
        clearTimeout(timer);
        schedule(item);
      }
    }

    function refresh() {
      const overflow = timers.size > 5;
      if (!overflow) expanded = false;
      controls.hidden = !timers.size;
      toggle.hidden = !overflow;
      toggle.textContent = label(expanded ? "toastCollapse" : "toastExpand");
      toggle.ariaExpanded = String(expanded);
      stack.classList.toggle("collapsed", overflow && !expanded);
      if (!timers.size) {
        polite.textContent = urgent.textContent = "";
        hovered = focused = false;
      }
      updatePause();
    }

    function remove(item: HTMLElement) {
      clearTimeout(timers.get(item));
      timers.delete(item);
      for (const [region, latest] of announced) {
        if (latest !== item) continue;
        region.replaceChildren();
        announced.delete(region);
      }
      const hadFocus = item.matches(":focus-within");
      item.remove();
      refresh();
      if (hadFocus)
        (list.querySelector("button") ?? previous)?.focus({
          preventScroll: true,
        });
    }
    function clear() {
      const restore = !signal.aborted && focused;
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
      announced.clear();
      list.replaceChildren();
      refresh();
      if (restore) previous?.focus({ preventScroll: true });
    }

    const toggle = button("", () => {
      expanded = !expanded;
      refresh();
    });
    controls.append(toggle, button(label("toastClear"), clear));
    stack.append(list, controls);
    list.addEventListener("click", (event) => {
      if (
        !toggle.hidden &&
        !expanded &&
        !(event.target instanceof HTMLButtonElement)
      ) {
        expanded = true;
        refresh();
      }
    });
    stack.addEventListener("pointerenter", () => {
      hovered = true;
      updatePause();
    });
    stack.addEventListener("pointerleave", () => {
      hovered = false;
      updatePause();
    });
    stack.addEventListener("focusin", (event) => {
      const from = event.relatedTarget;
      if (from instanceof HTMLElement && !stack.contains(from)) previous = from;
      focused = true;
      updatePause();
    });
    stack.addEventListener("focusout", () => {
      focused = false;
      updatePause();
    });
    signal.addEventListener("abort", clear);
    place();
    refresh();

    function push(message: string, outcome: FeedbackOutcome) {
      const item = document.createElement("div");
      item.className = "toast";
      item.dataset.outcome = outcome;
      const text = document.createElement("span");
      text.textContent = message;
      text.id = `toast-${++nextId}`;
      const close = button("×", () => remove(item));
      close.ariaLabel = label("toastDismiss");
      close.setAttribute("aria-describedby", text.id);
      item.append(text, close);
      list.prepend(item);
      list.scrollTop = 0;
      schedule(item);
      refresh();
      const region = outcome === "error" ? urgent : polite;
      announced.set(region, item);
      region.replaceChildren(message);
    }

    return {
      place,
      push,
      capturing(active: boolean) {
        // Ctrl clicks must reach even fields directly behind the stack.
        host.style.pointerEvents = active ? "none" : "auto";
      },
    };
  }

  type Plan = import("../capture/insights.js").CapturePlan;
  let plan: Plan | undefined;
  let clearFields: (() => void) | undefined;
  let refreshFields: (() => void) | undefined;

  function alertField(item: Candidate) {
    if (
      /^(?:kibana\.alert\.rule\.name|alert\.name|alert name)$/iu.test(
        item.displayKey,
      )
    )
      return true;
    if (
      !item.profile ||
      !/\/app\/security\/(?:alerts|cases|timelines)(?:\/|$)/u.test(
        location.pathname,
      )
    )
      return false;
    return /^(?:rule|rule name|rule\.name)$/iu.test(item.displayKey);
  }

  function rowAlerts(items: Candidate[]) {
    const rows = new Map<Element, string | undefined>();
    const names = new Set<string>();
    for (const item of items) {
      if (!alertField(item) || item.text.length > 256) continue;
      names.add(item.text);
      const row = item.value.closest('tr,[role="row"]');
      if (row) rows.set(row, rows.has(row) ? undefined : item.text);
    }
    return {
      names: [...names],
      forField(item: Candidate) {
        const row = item.value.closest('tr,[role="row"]');
        return row ? rows.get(row) : undefined;
      },
    };
  }

  function monitorFields(signal: AbortSignal) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let revision = 0;
    let requested = false;
    const visible = () => !signal.aborted && !document.hidden && allowed();
    const changes = new MutationObserver(schedule);
    const observeTree = (node: Node) =>
      changes.observe(node, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["hidden", "class", "style", "aria-hidden"],
      });

    function schedule() {
      if (!plan?.token || timer !== undefined || !visible()) return;
      timer = setTimeout(() => {
        timer = undefined;
        void sample();
      }, 300);
    }

    async function sample() {
      if (!visible() || !plan?.token) return;
      const detector = scope.socstashDetection as Detector | undefined;
      if (!detector) return;
      changes.disconnect();
      observeTree(document.documentElement);
      const visibleFields = detector.detectCandidates(
        document,
        undefined,
        (tree) => {
          if (surfaces.has(tree.host)) return false;
          observeTree(tree);
          return true;
        },
        true,
      );
      const { automatic, token } = plan;
      const alerts = rowAlerts(visibleFields);
      const fields: NonNullable<
        import("../capture/insights.js").Observation["fields"]
      > = [];
      for (const item of detector.automaticFields(visibleFields)) {
        if (automatic.includes(item.displayKey) && item.text.length <= 8192) {
          fields.push({
            key: item.displayKey,
            alert: alerts.forField(item),
            value: item.text,
            pageTitle: document.title,
            ...typeFor(item.value, item.rawType),
          });
        }
      }
      if ((!fields.length && !alerts.names.length) || !visible()) return;
      const url = location.href;
      try {
        const saved = (await browser.runtime.sendMessage({
          type: "observe-fields",
          url,
          token,
          alerts: alerts.names,
          fields,
        })) as Plan | undefined;
        if (saved?.added && visible() && location.href === url)
          showStatus(
            label("automaticSaved").replace("{0}", String(saved.added)),
            "success",
          );
      } catch {
        // Authorization may have ended while a document was switching.
      }
    }

    async function refresh() {
      requested = true;
      const turn = ++revision;
      changes.disconnect();
      plan = undefined;
      if (!visible()) return;
      const url = location.href;
      try {
        const next = (await browser.runtime.sendMessage({
          type: "observe-fields",
          url,
        })) as Plan | undefined;
        if (turn !== revision || location.href !== url || !visible()) return;
        plan = next;
        renderHighlights();
        schedule();
      } catch {
        // A permission change invalidates the plan.
      }
    }

    refreshFields = () => void refresh();
    const refocus = () => {
      if (requested) void refresh();
    };
    window.addEventListener("focus", refocus, { signal });
    window.addEventListener("hashchange", refocus, { signal });
    document.addEventListener("visibilitychange", refocus, { signal });
    window.addEventListener("scroll", schedule, { signal, capture: true });
    window.addEventListener("resize", schedule, { signal });
    document.addEventListener("input", schedule, { signal, capture: true });
    signal.addEventListener("abort", () => {
      changes.disconnect();
      clearTimeout(timer);
      refreshFields = undefined;
      plan = undefined;
    });
  }

  function renderHighlights() {
    if (!overlay) return;
    const root = overlay.shadowRoot!;
    root.replaceChildren();
    const drawnHeaders = new Set<HTMLElement>();
    for (const candidate of candidates) {
      const a = candidate.label.getBoundingClientRect();
      const b = candidate.value.getBoundingClientRect();
      const gapX = Math.max(
        0,
        Math.max(a.left, b.left) - Math.min(a.right, b.right),
      );
      const gapY = Math.max(
        0,
        Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom),
      );
      const rects = candidate.column
        ? drawnHeaders.has(candidate.label)
          ? [b]
          : [a, b]
        : Math.hypot(gapX, gapY) > 32
          ? [a, b]
          : [
              {
                left: Math.min(a.left, b.left),
                top: Math.min(a.top, b.top),
                right: Math.max(a.right, b.right),
                bottom: Math.max(a.bottom, b.bottom),
              },
            ];
      if (candidate.column) drawnHeaders.add(candidate.label);
      for (const rect of rects) {
        // Keep both the two-pixel border and its contrasting edge clear of the text.
        const inset = 3;
        const outline = document.createElement("div");
        outline.style.cssText =
          `position:fixed;pointer-events:none;box-sizing:border-box;` +
          "border:2px solid light-dark(#08744c,#76e1ad);border-radius:6px;" +
          "box-shadow:0 0 0 1px light-dark(#fff,#101a17);" +
          `left:${rect.left - inset}px;top:${rect.top - inset}px;` +
          `width:${rect.right - rect.left + 2 * inset}px;height:${rect.bottom - rect.top + 2 * inset}px`;
        if (plan?.highlight.includes(candidate.displayKey)) {
          outline.style.borderStyle = "dashed";
          outline.style.borderColor = "light-dark(#4a3da0,#c6beff)";
        }
        root.append(outline);
      }
    }
  }

  function observe(tree: Node) {
    observer?.observe(tree, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
  }

  function includeRoot(tree: ShadowRoot) {
    if (surfaces.has(tree.host)) return false;
    observe(tree);
    return true;
  }

  function scan() {
    if (!allowed()) return;
    observer?.disconnect();
    observe(document.documentElement);
    const detector = scope.socstashDetection as Detector | undefined;
    candidates =
      detector?.detectCandidates(document, undefined, includeRoot) ?? [];
    renderHighlights();
  }

  function showHighlights() {
    if (!allowed()) return;
    if (overlay || dismiss) return;
    toasts?.capturing(true);
    overlay = document.createElement("div");
    overlay.style.cssText =
      "all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483646";
    overlay.style.colorScheme = scheme;
    overlay.ariaHidden = "true";
    surfaces.add(overlay);
    overlay.attachShadow({ mode: "open" });
    document.documentElement.append(overlay);
    observer = new MutationObserver(() => {
      if (!allowed()) return;
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(scan, 100);
    });
    scan();
  }

  function hideHighlights() {
    toasts?.capturing(false);
    observer?.disconnect();
    observer = undefined;
    if (refreshTimer) clearTimeout(refreshTimer);
    if (geometryFrame !== undefined) cancelAnimationFrame(geometryFrame);
    refreshTimer = undefined;
    geometryFrame = undefined;
    overlay?.remove();
    overlay = undefined;
    candidates = [];
    pendingCandidate = undefined;
  }

  function moveHighlights() {
    if (!allowed()) return;
    if (!overlay || geometryFrame !== undefined) return;
    geometryFrame = requestAnimationFrame(() => {
      geometryFrame = undefined;
      scan();
    });
  }

  function typeFor(value: Element | null, profileType?: string) {
    const raw =
      value?.getAttribute("data-type") ??
      (value instanceof HTMLInputElement ? value.getAttribute("type") : null);
    if (
      raw &&
      profileType &&
      raw.trim().toLowerCase() !== profileType.toLowerCase()
    )
      return { rawType: null };
    return { rawType: raw || profileType || null };
  }

  type CaptureReply = {
    status: string;
    stashNumber?: number;
    stashName?: string | null;
    initialized?: boolean;
  };

  function captureStashLabel(result: CaptureReply) {
    return (
      result.stashName ??
      label("stashLabel").replace("{0}", String(result.stashNumber ?? ""))
    );
  }

  function detectedCaptureFeedback(
    result: CaptureReply,
    key: string,
    value: string,
  ) {
    const values = [key, value, captureStashLabel(result)];
    return label(detectedMessageKey(result)).replace(
      /\{([012])\}/gu,
      (_, index) => values[Number(index)],
    );
  }

  function manualCaptureFeedback(result: CaptureReply) {
    let key = "captureSaved";
    if (result.status === "Duplicate") key = "captureDuplicate";
    else if (result.initialized) key = "captureSavedInitial";
    return browser.i18n.getMessage(key, captureStashLabel(result));
  }

  function detectedMessageKey({ status, initialized }: CaptureReply) {
    switch (status) {
      case "Saved":
        return initialized ? "detectedSavedInitial" : "detectedSaved";
      case "Duplicate":
        return "detectedDuplicate";
      case "InvalidKey":
        return "detectedInvalidKey";
      case "EmptyValue":
        return "detectedEmptyValue";
      case "ValueTooLarge":
        return "detectedTooLarge";
      default:
        return "detectedFailed";
    }
  }

  // Bound only the transient preview. The submitted draft retains both complete fields.
  function shortPreview(text: string) {
    const limit = 48;
    if (text.length <= limit) return text;
    const points = Array.from(text.slice(0, 2 * limit + 1));
    return points.length > limit ? points.slice(0, limit).join("") + "…" : text;
  }

  function captureCandidate(candidate: Candidate) {
    if (!allowed()) return;
    const activeGeneration = generation;
    const detector = scope.socstashDetection as Detector | undefined;
    const live =
      detector?.detectCandidates(document, undefined, includeRoot) ?? [];
    const current = live.find(
      (item) =>
        item.label === candidate.label && item.value === candidate.value,
    );
    if (
      !current ||
      (candidate.profile &&
        (!current.profile ||
          candidate.rawType !== current.rawType ||
          candidate.key !== current.key ||
          candidate.text !== current.text))
    ) {
      showStatus(label("detectedUnavailable"), "error");
      return;
    }
    const draft = {
      key: current.key,
      alert: rowAlerts(live).forField(current),
      value: current.text,
      sourceUrl: location.href,
      pageTitle: document.title,
      ...typeFor(current.value, current.rawType),
    };
    void browser.runtime
      .sendMessage({ type: "stash-append-detected", detectedDraft: draft })
      .then((response) => {
        if (activeGeneration !== generation) return;
        const result = response as CaptureReply;
        const text = detectedCaptureFeedback(
          result,
          shortPreview(current.displayKey),
          shortPreview(current.text),
        );
        showStatus(text, captureOutcome(result));
      })
      .catch(() => {
        if (activeGeneration === generation)
          showStatus(label("detectedFailed"), "error");
      });
  }

  function closeChooser() {
    chooser?.abort();
    chooser = undefined;
  }

  function openChooser() {
    if (!allowed()) return;
    if (chooser || dismiss) return;
    scan();
    if (candidates.length === 0) return;
    const previous = focusedElement();
    const panel = document.createElement("div");
    panel.role = "group";
    const heading = document.createElement("h2");
    heading.id = "chooser-title";
    heading.textContent = label("detectedChoose");
    panel.setAttribute("aria-labelledby", heading.id);
    const choices = document.createElement("div");
    choices.className = "choices";
    panel.append(heading, choices);
    for (const candidate of candidates) {
      const button = document.createElement("button");
      button.type = "button";
      const key = document.createElement("strong");
      key.textContent = candidate.displayKey + ":";
      const preview = document.createElement("span");
      preview.append(key, " ", candidate.text);
      if (plan?.highlight.includes(candidate.displayKey))
        button.append(label("recommendedField") + " ");
      button.append(preview);
      button.addEventListener("click", (event) => {
        if (!allowed()) return;
        if (!event.isTrusted) return;
        closeChooser();
        if (previous instanceof HTMLElement)
          previous.focus({ preventScroll: true });
        captureCandidate(candidate);
      });
      choices.append(button);
    }
    chooser = new AbortController();
    const options = { capture: true, signal: chooser.signal };
    const host = mountCapture(panel, chooser.signal, new DOMRect(8, 0, 0, 0));
    document.addEventListener(
      "pointerdown",
      (event) => {
        if (event.isTrusted && !event.composedPath().includes(host))
          closeChooser();
      },
      options,
    );
    // Clicking the heading can move keyboard focus out of the shadow root.
    document.addEventListener(
      "keydown",
      (event) => {
        if (!event.isTrusted || event.key !== "Escape" || !allowed()) return;
        event.stopPropagation();
        closeChooser();
        if (previous instanceof HTMLElement)
          previous.focus({ preventScroll: true });
      },
      options,
    );
    panel.addEventListener("keydown", (event) => event.stopPropagation());
    panel.querySelector("button")?.focus({ preventScroll: true });
  }

  function enclosingBlock(node: Node) {
    let element = node instanceof Element ? node : node.parentElement;
    while (element) {
      const display = getComputedStyle(element).display;
      if (!display.startsWith("inline") && display !== "contents") break;
      element = element.parentElement;
    }
    return element;
  }

  // Firefox omits input values and can include a textarea's original text
  // in a document selection. Walk only mixed ranges, skipping control children.
  function mixedText(range: Range, detector: Detector) {
    const walker = document.createTreeWalker(
      range.commonAncestorContainer,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          if (!range.intersectsNode(node)) return NodeFilter.FILTER_REJECT;
          if (node instanceof Element) {
            if (
              node.matches("script,style,noscript") ||
              getComputedStyle(node).display === "none"
            )
              return NodeFilter.FILTER_REJECT;
            if (node.matches("input,textarea,select,br"))
              return NodeFilter.FILTER_ACCEPT;
            return NodeFilter.FILTER_SKIP;
          }
          return node.parentElement?.closest("textarea,select")
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_ACCEPT;
        },
      },
    );
    const parts: string[] = [];
    let previousBlock: Element | null;
    function append(node: Node, text: string) {
      if (!text) return;
      const block = enclosingBlock(node);
      const last = parts.at(-1);
      const boundary = last && block !== previousBlock;
      // Collapsed source indentation between blocks adds no rendered line.
      if (
        boundary &&
        node instanceof Text &&
        /^[ \t\n\r\f]+$/u.test(text) &&
        node.parentElement &&
        getComputedStyle(node.parentElement).whiteSpaceCollapse === "collapse"
      )
        return;
      if (boundary && !/\n[ \t]*$/u.test(last) && !/^[ \t]*\n/u.test(text))
        parts.push("\n");
      parts.push(text);
      previousBlock = block;
    }
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node instanceof HTMLElement) {
        if (
          node.checkVisibility({
            opacityProperty: true,
            visibilityProperty: true,
          })
        )
          append(
            node,
            node instanceof HTMLBRElement ? "\n" : detector.shownValue(node),
          );
      } else if (
        node instanceof Text &&
        (node.parentNode instanceof ShadowRoot
          ? node.parentNode.host
          : node.parentElement
        )?.checkVisibility({
          opacityProperty: true,
          visibilityProperty: true,
        })
      ) {
        const start = node === range.startContainer ? range.startOffset : 0;
        const end = node === range.endContainer ? range.endOffset : node.length;
        append(node, node.data.slice(start, end));
      }
    }
    return parts.join("");
  }

  function selectedField() {
    const active = focusedElement();
    if (
      !(
        active instanceof HTMLTextAreaElement ||
        active instanceof HTMLInputElement
      ) ||
      active.type === "password"
    )
      return;
    const { selectionStart, selectionEnd } = active;
    if (
      selectionStart === null ||
      selectionEnd === null ||
      selectionEnd <= selectionStart
    )
      return;
    return {
      text: active.value.slice(selectionStart, selectionEnd),
      rect: active.getBoundingClientRect(),
      declaration: typeFor(active),
    };
  }

  function selectedContent() {
    const field = selectedField();
    if (field) return field;
    if (focusedElement()?.matches('input[type="password"]')) return;
    const selection = document.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return;
    const ranges = Array.from({ length: selection.rangeCount }, (_, i) =>
      selection.getRangeAt(i),
    );
    if (ranges.some((range) => !accessible(range.commonAncestorContainer)))
      return;
    const first = ranges[0];
    const common = first.commonAncestorContainer;
    const element = common instanceof Element ? common : common.parentElement;
    const detector = scope.socstashDetection as Detector | undefined;
    const mixed =
      detector &&
      ranges.some((range) => {
        const root = range.commonAncestorContainer;
        return (
          (root instanceof Element || root instanceof ShadowRoot) &&
          Array.from(root.querySelectorAll("input,textarea,select")).some(
            (control) => range.intersectsNode(control),
          )
        );
      });
    const text = mixed
      ? ranges
          .map((range) =>
            range.commonAncestorContainer instanceof Text
              ? range.toString()
              : mixedText(range, detector),
          )
          .join("")
      : selection.toString();
    return {
      text,
      rect: first.getBoundingClientRect(),
      declaration: typeFor(
        // Kibana Summary lists use data-type="inline" for layout, never for a field declaration.
        ranges.length === 1
          ? (element?.closest(
              '[data-type]:not(dl[data-test-subj="discoverCellDescriptionList"][data-type="inline"])',
            ) ?? null)
          : null,
        ranges.length === 1 && element
          ? detector?.selectionType(element, text)
          : undefined,
      ),
    };
  }

  function openPrompt() {
    if (!allowed()) return;
    if (dismiss || chooser) return;
    const selected = selectedContent();
    const value = selected?.text.trim();
    if (selected && value)
      renderPrompt(value, selected.rect, selected.declaration);
  }

  function mountCapture(
    panel: HTMLElement,
    signal: AbortSignal,
    rect?: DOMRect,
  ) {
    const host = overlayHost();
    const shadow = host.attachShadow({
      mode: panel instanceof HTMLFormElement ? "closed" : "open",
    });
    host.style.colorScheme = scheme;
    panels.add(host);

    // Keep the extension's controls isolated from page styles and inline style policies.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`
      * { box-sizing: border-box; min-width: 0; }
      form, .toast, [role="group"], .toast-stack {
        --brand: light-dark(#08744c, #76e1ad);
        --soft: light-dark(#dcf4e7, #203f33);
        --quiet: light-dark(#52665f, #aabfb6);
        --danger: light-dark(#a32c35, #ffaaa5);
        --paper: light-dark(#fff, #1b2925);
        --line: light-dark(#dbe6e0, #34463f);
        display: grid;
        gap: 12px;
        margin: 0;
        padding: 16px;
        width: min(304px, 100vw - 16px);
        max-height: calc(100vh - 16px);
        overflow: auto;
        overflow-wrap: anywhere;
        font: 14px/1.4 system-ui, sans-serif;
        background: var(--paper);
        color: light-dark(#182d26, #eaf6f0);
        border: 1px solid var(--line);
        border-radius: 14px;
        box-shadow: 0 6px 24px #071f1733, 0 1px 4px #071f171a;
      }
      [role="group"] {
        max-height: min(60vh, 100vh - 16px);
        grid-template-rows: auto minmax(0, 1fr);
      }
      .choices {
        display: grid;
        gap: 8px;
        overflow: auto;
        padding: 5px;
        margin: -5px;
        scroll-padding-block: 5px;
      }
      .choices span {
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      [role="group"] button {
        text-align: start;
        font-weight: 400;
        overflow-wrap: anywhere;
      }
      [role="group"] strong { font-weight: 650; }
      [role="group"] button:focus-visible { background: var(--soft); }
      [hidden] { display: none !important; }
      .toast-stack {
        padding: 0;
        border: 0;
        background: transparent;
        box-shadow: none;
        gap: 0;
        grid-template-rows: minmax(0, 1fr) auto;
        max-height: min(75vh, 100vh - 16px);
      }
      .announcement {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
      .toast-stack footer { padding: 4px; background: var(--paper); border-radius: 12px; }
      .toast-stack button { padding: 2px 6px; min-height: 28px; min-width: 28px; }
      .toast-stack footer button { font-size: 13px; overflow-wrap: anywhere; }
      .toast-list { overflow: auto; overscroll-behavior: contain; }
      .toast-list:not(:empty) { padding: 2px 2px 6px; }
      .collapsed .toast-list { cursor: pointer; padding-bottom: 12px; }
      .collapsed .toast:nth-child(n + 6) { display: none; }
      .collapsed .toast:nth-child(5) {
        box-shadow: 0 4px 0 -1px var(--line), 0 8px 0 -2px var(--quiet);
      }
      .toast + .toast { margin-top: 6px; }
      .toast {
        width: 100%;
        box-shadow: 0 1px 3px #071f1726;
        --accent: var(--brand);
        grid-template-columns: auto 1fr auto;
        align-items: start;
        gap: 8px;
        padding: 12px;
        border-inline-start: 3px solid var(--accent);
      }
      .toast::before {
        content: "✓" / "";
        color: var(--accent);
        background: var(--soft);
        border-radius: 50%;
        width: 20px;
        text-align: center;
        font-weight: 700;
      }
      [data-outcome="notice"] { --accent: var(--quiet); }
      [data-outcome="notice"]::before { content: "i" / ""; background: var(--line); }
      [data-outcome="error"] { --accent: var(--danger); }
      [data-outcome="error"]::before {
        content: "!" / "";
        background: color-mix(in srgb, var(--danger) 8%, var(--paper));
      }

      h2 { margin: 0; font-size: 15px; font-weight: 650; color: var(--brand); }
      #capture-fields {
        max-height: min(30vh, 12rem);
        overflow: auto;
        overscroll-behavior: contain;
        border: 1px solid var(--quiet);
        border-radius: 8px;
      }
      #capture-fields [role="option"] {
        user-select: none;
        padding: 6px 10px;
        cursor: pointer;
        white-space: pre-wrap;
        unicode-bidi: isolate;
      }
      #capture-fields [role="option"]:hover { background: var(--soft); }
      #capture-fields [aria-selected="true"] { outline: 2px solid var(--brand); outline-offset: -2px; }
      .capture-preview {
        padding: 8px 10px;
        border-radius: 8px;
        background: light-dark(#f3f7f5, #101a17);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        unicode-bidi: isolate;
      }
      label { display: grid; gap: 6px; font-weight: 600; }
      input, button {
        border-radius: 8px;
        font: inherit;
        color: inherit;
        padding: 7px 12px;
        max-width: 100%;
        border: 1px solid var(--quiet);
      }
      input {
        width: 100%;
        font-weight: 400;
        background: var(--paper);
      }
      input:focus {
        border-color: var(--brand);
        outline: 1px solid var(--brand);
        box-shadow: 0 0 0 4px color-mix(in srgb, var(--brand) 16%, transparent);
      }
      button:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
      [role="alert"] { color: var(--danger); }
      [role="alert"]:empty { display: none; }
      footer { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
      button { cursor: pointer; background: transparent; font-weight: 600; }
      button:enabled:hover { background: var(--soft); }
      button.save { color: var(--paper); background: var(--brand); border-color: transparent; }
      button.save:enabled:hover { background: color-mix(in srgb, var(--brand) 85%, light-dark(black, white)); }
      button:disabled { opacity: 0.65; cursor: default; }
      @media (forced-colors: active) {
        :is(input:focus, button:focus-visible) { outline: 2px solid Highlight; outline-offset: 2px; }
      }
    `);
    shadow.adoptedStyleSheets = [sheet];
    shadow.append(panel);
    document.documentElement.append(host);

    signal.addEventListener("abort", () => {
      panels.delete(host);
      host.remove();
    });
    if (!rect) return host;
    const anchor = rect;
    function place() {
      if (!allowed()) return;
      const { width, height } = panel.getBoundingClientRect();
      const viewport =
        document.compatMode === "BackCompat" && document.body
          ? document.body
          : document.documentElement;
      const right = viewport.clientWidth - width - 8;
      const bottom = viewport.clientHeight - height - 8;
      const below = anchor.bottom + 8;
      const above = anchor.top - height - 8;
      const top = below <= bottom || above < 8 ? below : above;
      host.style.left = Math.max(8, Math.min(anchor.left, right)) + "px";
      host.style.top = Math.max(8, Math.min(top, bottom)) + "px";
    }

    place();
    const resize = new ResizeObserver(place);
    resize.observe(panel);
    window.addEventListener("resize", place, { signal });
    signal.addEventListener("abort", () => resize.disconnect());
    return host;
  }

  // The input and its active descendant share the prompt's private shadow tree.
  function fieldList(
    key: HTMLInputElement,
    signal: AbortSignal,
    accept: (name: string) => void,
  ) {
    const list = document.createElement("div");
    list.id = "capture-fields";
    list.role = "listbox";
    list.ariaLabel = label("captureFieldName");
    list.hidden = true;
    key.role = "combobox";
    key.ariaAutoComplete = "list";
    key.ariaExpanded = "false";
    key.setAttribute("aria-controls", list.id);
    let version = 0;
    let active = -1;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let confirming = false;

    function clear() {
      version++;
      clearTimeout(timer);
      active = -1;
      confirming = false;
      list.hidden = true;
      list.replaceChildren();
      key.ariaExpanded = "false";
      key.removeAttribute("aria-activedescendant");
    }
    clearFields = clear;
    signal.addEventListener("abort", () => {
      clear();
      clearFields = undefined;
    });
    key.addEventListener("blur", clear, { signal });
    key.addEventListener("compositionstart", clear, { signal });

    function request(choice?: string) {
      const prefix = key.value;
      const sourceUrl = location.href;
      clear();
      if (!prefix.trim() || !allowed() || key.readOnly) return;
      const ticket = version;
      confirming = choice !== undefined;
      function current() {
        return (
          ticket === version &&
          !signal.aborted &&
          allowed() &&
          location.href === sourceUrl &&
          key.matches(":focus") &&
          key.value === prefix &&
          !key.readOnly
        );
      }
      async function lookup() {
        try {
          if (!current()) return;
          const names: unknown = await browser.runtime.sendMessage({
            type: "field-suggestions",
            prefix,
            sourceUrl,
          });
          if (!current() || !Array.isArray(names) || !names.length) return;
          if (choice !== undefined) {
            if (names.includes(choice)) accept(choice);
            return;
          }
          for (const name of names) {
            const option = document.createElement("div");
            option.role = "option";
            option.ariaSelected = "false";
            option.id = "field-choice-" + list.childElementCount;
            option.textContent = name;
            option.addEventListener("mousedown", (event) =>
              event.preventDefault(),
            );
            option.addEventListener("click", (event) => {
              if (event.isTrusted && current()) request(name);
            });
            list.append(option);
          }
          list.hidden = false;
          key.ariaExpanded = "true";
        } catch {
          // A failed suggestion request must never block free entry.
        } finally {
          if (ticket === version) confirming = false;
        }
      }
      if (confirming) void lookup();
      else timer = setTimeout(() => void lookup(), 90);
    }

    function handle(event: KeyboardEvent) {
      if (list.hidden) return confirming && event.key === "Enter";
      const items = list.children;
      if (event.key === "Escape") clear();
      else if (event.key === "Enter" && active !== -1)
        request(items[active].textContent!);
      else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey)
          return false;
        const down = event.key === "ArrowDown";
        if (active !== -1) items[active].ariaSelected = "false";
        if (active === -1) active = down ? 0 : items.length - 1;
        else active = (active + (down ? 1 : -1) + items.length) % items.length;
        const item = items[active];
        item.ariaSelected = "true";
        key.setAttribute("aria-activedescendant", item.id);
        item.scrollIntoView({ block: "nearest" });
      } else {
        if (
          event.key === "Home" ||
          event.key === "End" ||
          event.key === "ArrowLeft" ||
          event.key === "ArrowRight"
        )
          clear();
        return false;
      }
      return true;
    }
    return { list, request, handle, clear };
  }

  function renderPrompt(
    value: string,
    rect: DOMRect,
    declaration: ReturnType<typeof typeFor>,
    initialKey = "",
  ) {
    const focus = focusedElement();
    const events = new AbortController();
    const options = { signal: events.signal };
    let pending = false;
    let enteredKey = initialKey;
    const tooLarge = new TextEncoder().encode(value).length > 8192;
    const prompt = document.createElement("form");
    const heading = document.createElement("h2");
    heading.id = "capture-title";
    heading.textContent = label("extensionName");
    prompt.setAttribute("aria-labelledby", heading.id);
    const preview = document.createElement("div");
    preview.className = "capture-preview";
    preview.textContent = value;
    const field = document.createElement("label");
    field.textContent = label("captureFieldName");
    const key = document.createElement("input");
    key.value = initialKey;
    key.autocomplete = "off";
    key.spellcheck = false;
    field.append(key);
    const error = document.createElement("div");
    error.id = "capture-feedback";
    error.role = "alert";
    key.setAttribute("aria-describedby", error.id);
    const save = document.createElement("button");
    save.type = "button";
    save.className = "save";
    save.textContent = label("captureSave");
    save.disabled = tooLarge;
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = label("captureCancel");
    if (tooLarge) error.textContent = label("captureValueTooLarge");
    const actions = document.createElement("footer");
    actions.append(cancel, save);
    const fields = fieldList(key, events.signal, (name) => {
      enteredKey = key.value = name;
      error.textContent = "";
    });
    prompt.append(heading, preview, field, fields.list, error, actions);
    const host = mountCapture(prompt, events.signal, rect);

    function close() {
      const restore = allowed() && document.activeElement === host;
      events.abort();
      snapshot = undefined;
      dismiss = undefined;
      if (restore && focus instanceof HTMLElement)
        focus.focus({ preventScroll: true });
    }

    snapshot = () =>
      pending ? undefined : { value, rect, declaration, key: enteredKey };
    dismiss = close;
    cancel.addEventListener("click", close, options);
    key.addEventListener(
      "input",
      (event) => {
        if (!allowed()) return;
        if (event.isTrusted) {
          enteredKey = key.value;
          if (!tooLarge) {
            error.textContent = "";
            if (!(event as InputEvent).isComposing) fields.request();
          }
        }
      },
      options,
    );
    prompt.addEventListener(
      "keydown",
      (event) => {
        if (!allowed()) return;
        event.stopPropagation();
        if (event.isComposing || !event.isTrusted) return;
        if (event.target === key && fields.handle(event)) {
          event.preventDefault();
          return;
        }
        if (event.key === "Escape" && !pending) close();
        if (event.key === "Enter" && event.composedPath()[0] === key) {
          event.preventDefault();
          submit();
        }
      },
      options,
    );
    document.addEventListener(
      "pointerdown",
      (event) => {
        if (!allowed()) return;
        if (!pending && !event.composedPath().includes(host)) close();
      },
      options,
    );
    prompt.addEventListener(
      "submit",
      (event) => {
        if (allowed()) event.preventDefault();
      },
      options,
    );
    save.addEventListener(
      "click",
      (event) => {
        if (!allowed()) return;
        if (event.isTrusted) submit();
      },
      options,
    );

    function submit() {
      if (!allowed()) return;
      if (!pending && !tooLarge) {
        const trimmedKey = enteredKey.trim();
        const detector = scope.socstashDetection as Detector;
        if (!detector.validKey(trimmedKey)) {
          error.textContent = label("captureInvalidKey");
        } else {
          sendCapture(trimmedKey);
        }
      }
    }

    function sendCapture(trimmedKey: string) {
      if (!allowed()) return;
      fields.clear();
      pending = true;
      prompt.ariaBusy = "true";
      save.textContent = label("captureSaving");
      save.disabled = true;
      key.readOnly = true;
      cancel.disabled = true;
      const draft = {
        key: trimmedKey,
        value,
        ...declaration,
        sourceUrl: location.href,
        pageTitle: document.title,
      };
      void browser.runtime
        .sendMessage({ type: "stash-append", draft })
        .then((response) => {
          if (!events.signal.aborted) showCaptureResult(response);
        })
        .catch(() => {
          if (allowed() && !events.signal.aborted) {
            close();
            showStatus(label("captureFailed"), "error");
          }
        });
    }

    function showCaptureResult(response: unknown) {
      if (!allowed()) return;
      const result = response as CaptureReply;
      if (result.status !== "Saved" && result.status !== "Duplicate") {
        pending = false;
        prompt.ariaBusy = "false";
        save.textContent = label("captureSave");
        save.disabled = false;
        key.readOnly = false;
        cancel.disabled = false;
        error.textContent = label(
          result.status === "InvalidKey"
            ? "captureInvalidKey"
            : "captureFailed",
        );
      } else {
        close();
        showStatus(manualCaptureFeedback(result), captureOutcome(result));
      }
    }

    key.focus({ preventScroll: true });
  }

  function start() {
    if (!listeners) {
      listeners = new AbortController();
      toasts = createToastStack(listeners.signal);
      listenForSelection(listeners.signal);
      monitorFields(listeners.signal);
    }
  }

  // Firefox Ctrl-click selects the cell node itself, even without a drag.
  function selectedCandidateCell(
    target: EventTarget | null,
    selection: Selection | null,
  ) {
    if (!(target instanceof Element) || !selection) return false;
    const cell = target.closest("th, td");
    if (
      !cell ||
      !candidates.some(
        ({ label, value }) => cell.contains(label) || cell.contains(value),
      )
    )
      return false;

    for (let index = 0; index < selection.rangeCount; index++) {
      const range = selection.getRangeAt(index);
      if (
        range.startContainer === cell.parentNode &&
        range.endContainer === range.startContainer &&
        range.endOffset === range.startOffset + 1 &&
        range.startContainer.childNodes[range.startOffset] === cell
      )
        return true;
    }
    return false;
  }

  function listenForSelection(signal: AbortSignal) {
    const options = { signal };
    document.addEventListener(
      "pointerdown",
      (event) => {
        if (!allowed()) return;
        modifierLatched =
          event.isTrusted && event.button === 0 && event.ctrlKey && !dismiss;
        pointerStart = modifierLatched
          ? {
              x: event.clientX,
              y: event.clientY,
              selection: document.getSelection()?.toString() ?? "",
            }
          : undefined;
        pendingCandidate = undefined;
      },
      options,
    );
    document.addEventListener(
      "pointerup",
      (event) => {
        if (!allowed()) return;
        if (event.isTrusted && modifierLatched && pointerStart) {
          const selection = document.getSelection();
          const text = selection?.toString() ?? "";
          const moved =
            Math.hypot(
              event.clientX - pointerStart.x,
              event.clientY - pointerStart.y,
            ) > 4;
          const dragged =
            moved &&
            (selection?.isCollapsed === false || selectedField() !== undefined);
          const changed = text.length > 0 && text !== pointerStart.selection;
          const ctrlClick = event.ctrlKey && !moved;
          if (
            dragged ||
            (changed &&
              !(
                ctrlClick &&
                selectedCandidateCell(event.composedPath()[0], selection)
              ))
          ) {
            openPrompt();
          } else if (ctrlClick) {
            const within = (rect: DOMRect) =>
              event.clientX >= rect.left &&
              event.clientX <= rect.right &&
              event.clientY >= rect.top &&
              event.clientY <= rect.bottom;
            pendingCandidate = candidates
              .filter(
                (candidate) =>
                  (!candidate.column &&
                    within(candidate.label.getBoundingClientRect())) ||
                  within(candidate.value.getBoundingClientRect()),
              )
              .sort((a, b) => {
                const first = a.value.getBoundingClientRect();
                const second = b.value.getBoundingClientRect();
                return (
                  first.width * first.height - second.width * second.height
                );
              })[0];
          }
        }
        modifierLatched = false;
        pointerStart = undefined;
      },
      options,
    );
    document.addEventListener(
      "pointercancel",
      () => {
        modifierLatched = false;
        pointerStart = undefined;
        pendingCandidate = undefined;
      },
      options,
    );
    document.addEventListener(
      "keydown",
      (event) => {
        if (!allowed()) return;
        if (event.isTrusted && event.key === "Control" && !event.repeat)
          showHighlights();
        if (
          event.isTrusted &&
          event.ctrlKey &&
          event.shiftKey &&
          event.code === "Space" &&
          !event.repeat
        ) {
          openChooser();
          if (chooser) event.preventDefault();
        }
        if (
          event.isTrusted &&
          event.ctrlKey &&
          event.shiftKey &&
          event.code === "KeyX" &&
          !event.repeat &&
          !dismiss
        ) {
          openPrompt();
          if (dismiss) event.preventDefault();
        }
      },
      options,
    );
    document.addEventListener(
      "keyup",
      (event) => {
        if (!allowed()) return;
        if (event.isTrusted && event.key === "Control") hideHighlights();
      },
      options,
    );
    document.addEventListener(
      "click",
      (event) => {
        if (!allowed()) return;
        if (event.isTrusted && event.ctrlKey && pendingCandidate) {
          const selected = pendingCandidate;
          pendingCandidate = undefined;
          event.preventDefault();
          event.stopImmediatePropagation();
          captureCandidate(selected);
        }
      },
      { signal, capture: true },
    );
    window.addEventListener("scroll", moveHighlights, {
      signal,
      capture: true,
    });
    window.addEventListener("resize", moveHighlights, options);
    window.addEventListener("blur", hideHighlights, options);
    document.addEventListener("input", moveHighlights, options);
    document.addEventListener("change", moveHighlights, options);
  }

  function stop() {
    allowed = () => false;
    discardDraft?.();
    generation++;
    listeners?.abort();
    listeners = undefined;
    modifierLatched = false;
    pointerStart = undefined;
    hideHighlights();
    closeChooser();
    dismiss?.();
    toasts = undefined;
  }

  function interrupt() {
    const draft = snapshot?.();
    const route = location.href.split("#", 1)[0];
    stop();
    if (!draft) return;
    const interrupted = new AbortController();
    const deadline = Date.now() + 5000;
    function discard() {
      discardDraft = undefined;
      restoreDraft = undefined;
      interrupted.abort();
    }
    discardDraft = discard;
    restoreDraft = () => {
      discard();
      if (Date.now() < deadline && location.href.split("#", 1)[0] === route)
        renderPrompt(draft.value, draft.rect, draft.declaration, draft.key);
    };
    const options = { signal: interrupted.signal, capture: true };
    document.addEventListener("pointerdown", discard, options);
    document.addEventListener("keydown", discard, options);
    window.addEventListener("pagehide", discard, options);
    const timeout = setTimeout(discard, 5000);
    interrupted.signal.addEventListener("abort", () => clearTimeout(timeout));
  }

  scope.socstashCapture = {
    setTheme,
    setPosition,
    refreshFields() {
      clearFields?.();
      refreshFields?.();
    },
    start(check: () => boolean) {
      allowed = check;
      if (!allowed()) return;
      start();
      restoreDraft?.();
    },
    stop,
    interrupt,
    feedback(text: string, outcome: FeedbackOutcome = "notice") {
      showStatus(text, outcome);
    },
  };
})();
