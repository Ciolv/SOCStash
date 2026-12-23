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
  let status: AbortController | undefined;
  let listeners: AbortController | undefined;
  type Candidate = {
    label: HTMLElement;
    value: HTMLElement;
    key: string;
    text: string;
  };
  type Detector = {
    detectCandidates(
      root: Document,
      rules: undefined,
      includeRoot: (tree: ShadowRoot) => boolean,
    ): Candidate[];
    shownValue(element: HTMLElement): string;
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

  function showStatus(
    rect: DOMRect,
    message: string,
    outcome: FeedbackOutcome,
    duration = 3500,
  ) {
    if (!allowed()) return;
    status?.abort();
    const events = new AbortController();
    status = events;
    const panel = document.createElement("div");
    panel.role = "status";
    panel.dataset.outcome = outcome;
    mountCapture(panel, rect, events.signal).style.pointerEvents = "none";
    requestAnimationFrame(() => {
      if (allowed() && !events.signal.aborted) panel.textContent = message;
    });
    setTimeout(() => events.abort(), duration);
  }

  function renderHighlights() {
    if (!overlay) return;
    const root = overlay.shadowRoot!;
    root.replaceChildren();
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
      const rects =
        Math.hypot(gapX, gapY) > 32
          ? [a, b]
          : [
              {
                left: Math.min(a.left, b.left),
                top: Math.min(a.top, b.top),
                right: Math.max(a.right, b.right),
                bottom: Math.max(a.bottom, b.bottom),
              },
            ];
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

  function typeFor(value: Element | null) {
    const raw =
      value?.getAttribute("data-type") ??
      (value instanceof HTMLInputElement ? value.getAttribute("type") : null);
    if (!raw) return { rawType: null, typeCategory: null };
    return { rawType: raw, typeCategory: categoryFor(raw.toLowerCase()) };
  }

  function categoryFor(type: string) {
    if (type === "number" || type === "range") return "number";
    if (type === "boolean") return "boolean";
    if (["date", "datetime-local", "time", "month", "week"].includes(type))
      return "date";
    if (["text", "search", "email", "url", "tel"].includes(type)) return "text";
    return "unknown";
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
    const current = detector
      ?.detectCandidates(document, undefined, includeRoot)
      .find(
        (item) =>
          item.label === candidate.label && item.value === candidate.value,
      );
    const rect = candidate.value.getBoundingClientRect();
    if (!current) {
      showStatus(rect, label("detectedUnavailable"), "error", 2000);
      return;
    }
    const key = current.key.trim().replace(/:$/u, "").trimEnd();
    const draft = {
      key: current.key,
      value: current.text,
      sourceUrl: location.href,
      pageTitle: document.title,
      ...typeFor(current.value),
    };
    hideHighlights();
    void browser.runtime
      .sendMessage({ type: "stash-append-detected", detectedDraft: draft })
      .then((response) => {
        if (activeGeneration !== generation) return;
        const result = response as CaptureReply;
        const text = detectedCaptureFeedback(
          result,
          shortPreview(key),
          shortPreview(current.text),
        );
        showStatus(rect, text, captureOutcome(result), 2000);
      })
      .catch(() => {
        if (activeGeneration === generation)
          showStatus(rect, label("detectedFailed"), "error", 2000);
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
      key.textContent = candidate.key.replace(/:$/u, "").trimEnd() + ":";
      const preview = document.createElement("span");
      preview.append(key, " ", candidate.text);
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
    const host = mountCapture(panel, new DOMRect(8, 0, 0, 0), chooser.signal);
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
        ranges.length === 1 ? (element?.closest("[data-type]") ?? null) : null,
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
    rect: DOMRect,
    signal: AbortSignal,
  ) {
    const host = overlayHost();
    const shadow = host.attachShadow({ mode: "open" });
    host.style.colorScheme = scheme;
    panels.add(host);

    // Keep the extension's controls isolated from page styles and inline style policies.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`
      * { box-sizing: border-box; min-width: 0; }
      form, [role="status"], [role="group"] {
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
      [role="status"] {
        --accent: var(--brand);
        grid-template-columns: auto 1fr;
        align-items: start;
        gap: 8px;
        padding: 12px;
        border-inline-start: 3px solid var(--accent);
      }
      [role="status"]::before {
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
      [role="status"]:empty { display: none; }
      h2 { margin: 0; font-size: 15px; font-weight: 650; color: var(--brand); }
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

    function place() {
      if (!allowed()) return;
      const { width, height } = panel.getBoundingClientRect();
      const viewport =
        document.compatMode === "BackCompat" && document.body
          ? document.body
          : document.documentElement;
      const right = viewport.clientWidth - width - 8;
      const bottom = viewport.clientHeight - height - 8;
      const below = rect.bottom + 8;
      const above = rect.top - height - 8;
      const top = below <= bottom || above < 8 ? below : above;
      host.style.left = Math.max(8, Math.min(rect.left, right)) + "px";
      host.style.top = Math.max(8, Math.min(top, bottom)) + "px";
    }

    place();
    const resize = new ResizeObserver(place);
    resize.observe(panel);
    window.addEventListener("resize", place, { signal });
    signal.addEventListener("abort", () => {
      panels.delete(host);
      resize.disconnect();
      host.remove();
    });
    return host;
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
    prompt.append(heading, preview, field, error, actions);
    const host = mountCapture(prompt, rect, events.signal);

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
          if (!tooLarge) error.textContent = "";
        }
      },
      options,
    );
    prompt.addEventListener(
      "keydown",
      (event) => {
        if (!allowed()) return;
        event.stopPropagation();
        if (event.isTrusted && event.key === "Escape" && !pending) close();
        if (
          event.isTrusted &&
          event.key === "Enter" &&
          event.composedPath()[0] === key
        ) {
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
        if (
          !trimmedKey ||
          trimmedKey.length > 128 ||
          /[^\S ]/u.test(trimmedKey)
        ) {
          error.textContent = label("captureInvalidKey");
        } else {
          sendCapture(trimmedKey);
        }
      }
    }

    function sendCapture(trimmedKey: string) {
      if (!allowed()) return;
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
            showStatus(rect, label("captureFailed"), "error");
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
        showStatus(rect, manualCaptureFeedback(result), captureOutcome(result));
      }
    }

    key.focus({ preventScroll: true });
  }

  function start() {
    if (!listeners) {
      listeners = new AbortController();
      listenForSelection(listeners.signal);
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
      !candidates.some(({ label, value }) => label === cell || value === cell)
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
                  within(candidate.label.getBoundingClientRect()) ||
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
    status?.abort();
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
    start(check: () => boolean) {
      allowed = check;
      if (!allowed()) return;
      start();
      restoreDraft?.();
    },
    stop,
    interrupt,
    feedback(text: string, outcome: FeedbackOutcome = "notice") {
      if (allowed())
        showStatus(
          document.activeElement?.getBoundingClientRect() ?? new DOMRect(),
          text,
          outcome,
        );
    },
  };
})();
