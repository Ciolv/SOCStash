// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

(() => {
  const marker = "socstashActivation";
  const scope = globalThis as typeof globalThis & Record<string, unknown>;

  const label = (key: string) => browser.i18n.getMessage(key);
  let modifierLatched = false;
  let dismiss: (() => void) | undefined;
  let status: HTMLElement | undefined;
  let listeners: AbortController | undefined;
  type Candidate = {
    label: HTMLElement;
    value: HTMLElement;
    key: string;
    text: string;
  };
  type Detector = {
    detectCandidates(): Candidate[];
    shownValue(element: HTMLElement): string;
  };
  let candidates: Candidate[] = [];
  let overlay: HTMLElement | undefined;
  let observer: MutationObserver | undefined;
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  let geometryFrame: number | undefined;
  let chooser: HTMLElement | undefined;
  let generation = 0;
  let pointerStart: { x: number; y: number; selection: string } | undefined;
  let pendingCandidate: Candidate | undefined;

  function surface(rect: DOMRect) {
    const host = document.createElement("div");
    host.style.cssText = "all:initial;position:fixed;z-index:2147483647";
    host.style.left = `${Math.max(4, Math.min(rect.left, innerWidth - 288))}px`;
    host.style.top = `${Math.max(4, Math.min(rect.bottom + 4, innerHeight - 160))}px`;
    const shadow = host.attachShadow({ mode: "open" });
    const panel = document.createElement("div");
    panel.style.cssText =
      "background:#fff;color:#161616;padding:12px;border:1px solid #444;border-radius:6px;" +
      "font:16px system-ui;max-width:min(256px,calc(100vw - 34px));overflow-wrap:anywhere";
    shadow.append(panel);
    document.documentElement.append(host);
    return { host, panel };
  }

  function showStatus(rect: DOMRect, message: string, duration = 3500) {
    status?.remove();
    const { host, panel } = surface(rect);
    status = host;
    panel.role = "status";
    requestAnimationFrame(() => {
      panel.textContent = message;
    });
    setTimeout(() => host.remove(), duration);
  }

  function renderHighlights() {
    if (!overlay) return;
    const root = overlay.shadowRoot!;
    root.replaceChildren();
    // Prefer the site's scheme, falling back to the browser on unthemed pages.
    const scheme = getComputedStyle(document.documentElement).colorScheme;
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
        const outline = document.createElement("div");
        outline.style.cssText =
          `position:fixed;pointer-events:none;box-sizing:border-box;` +
          "border:2px solid light-dark(#08744c,#76e1ad);border-radius:6px;" +
          "box-shadow:0 0 0 1px light-dark(#fff,#101a17);" +
          `left:${rect.left}px;top:${rect.top}px;` +
          `width:${rect.right - rect.left}px;height:${rect.bottom - rect.top}px`;
        outline.style.colorScheme = scheme === "normal" ? "light dark" : scheme;
        root.append(outline);
      }
    }
  }

  function scan() {
    const detector = scope.socstashDetection as Detector | undefined;
    candidates = detector?.detectCandidates() ?? [];
    renderHighlights();
  }

  function showHighlights() {
    if (overlay || dismiss) return;
    overlay = document.createElement("div");
    overlay.style.cssText =
      "all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483646";
    overlay.ariaHidden = "true";
    overlay.attachShadow({ mode: "open" });
    document.documentElement.append(overlay);
    scan();
    observer = new MutationObserver(() => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(scan, 100);
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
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
    return label(detectedMessageKey(result.status)).replace(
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

  function detectedMessageKey(status: string) {
    switch (status) {
      case "Saved":
        return "detectedSaved";
      case "Duplicate":
        return "detectedDuplicate";
      case "ValueTooLarge":
        return "detectedTooLarge";
      default:
        return "detectedFailed";
    }
  }

  function captureCandidate(candidate: Candidate) {
    const activeGeneration = generation;
    const detector = scope.socstashDetection as Detector | undefined;
    const current = detector
      ?.detectCandidates()
      .find(
        (item) =>
          item.label === candidate.label && item.value === candidate.value,
      );
    const rect = candidate.value.getBoundingClientRect();
    if (!current) {
      showStatus(rect, label("detectedUnavailable"), 2000);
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
        const text = detectedCaptureFeedback(result, key, current.text);
        showStatus(rect, text, 2000);
      })
      .catch(() => {
        if (activeGeneration === generation)
          showStatus(rect, label("detectedFailed"), 2000);
      });
  }

  function closeChooser() {
    chooser?.remove();
    chooser = undefined;
  }

  function openChooser() {
    if (chooser || dismiss) return;
    scan();
    if (candidates.length === 0) return;
    const previous = document.activeElement;
    const { host, panel } = surface(new DOMRect(8, 8, 0, 0));
    chooser = host;
    panel.setAttribute("role", "group");
    panel.setAttribute("aria-label", label("detectedChoose"));
    panel.style.cssText += ";max-height:60vh;overflow:auto";
    for (const candidate of candidates) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `${candidate.key.replace(/:$/u, "").trimEnd()}: ${candidate.text}`;
      button.style.cssText =
        "display:block;max-width:100%;overflow-wrap:anywhere";
      button.addEventListener("click", (event) => {
        if (!event.isTrusted) return;
        closeChooser();
        if (previous instanceof HTMLElement)
          previous.focus({ preventScroll: true });
        captureCandidate(candidate);
      });
      panel.append(button);
    }
    panel.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.isTrusted && event.key === "Escape") {
        closeChooser();
        if (previous instanceof HTMLElement)
          previous.focus({ preventScroll: true });
      }
    });
    panel.querySelector("button")?.focus({ preventScroll: true });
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
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node instanceof HTMLElement) {
        if (
          node.checkVisibility({
            opacityProperty: true,
            visibilityProperty: true,
          })
        )
          parts.push(
            node instanceof HTMLBRElement ? "\n" : detector.shownValue(node),
          );
      } else if (
        node instanceof Text &&
        node.parentElement?.checkVisibility({
          opacityProperty: true,
          visibilityProperty: true,
        })
      ) {
        const start = node === range.startContainer ? range.startOffset : 0;
        const end = node === range.endContainer ? range.endOffset : node.length;
        parts.push(node.data.slice(start, end));
      }
    }
    return parts.join("");
  }

  function selectedContent() {
    const active = document.activeElement;
    if (
      active instanceof HTMLTextAreaElement ||
      active instanceof HTMLInputElement
    ) {
      if (active instanceof HTMLInputElement && active.type === "password")
        return;
      const { selectionStart, selectionEnd } = active;
      if (
        selectionStart !== null &&
        selectionEnd !== null &&
        selectionEnd > selectionStart
      ) {
        return {
          text: active.value.slice(selectionStart, selectionEnd),
          rect: active.getBoundingClientRect(),
          declaration: typeFor(active),
        };
      }
    }
    const selection = document.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return;
    const range = selection.getRangeAt(0);
    const common = range.commonAncestorContainer;
    const element = common instanceof Element ? common : common.parentElement;
    const detector = scope.socstashDetection as Detector | undefined;
    const mixed =
      common instanceof Element &&
      common.querySelector("input,textarea,select");
    const text =
      mixed && detector ? mixedText(range, detector) : selection.toString();
    return {
      text,
      rect: range.getBoundingClientRect(),
      declaration: typeFor(element?.closest("[data-type]") ?? null),
    };
  }

  function openPrompt() {
    if (dismiss || chooser) return;
    const selected = selectedContent();
    const value = selected?.text.trim();
    if (selected && value)
      renderPrompt(value, selected.rect, selected.declaration);
  }

  function renderPrompt(
    value: string,
    rect: DOMRect,
    declaration: ReturnType<typeof typeFor>,
  ) {
    const focus = document.activeElement;
    const { host, panel } = surface(rect);
    const events = new AbortController();
    const options = { signal: events.signal };
    let pending = false;
    let enteredKey = "";
    const tooLarge = new TextEncoder().encode(value).length > 8192;
    const prompt = document.createElement("form");
    const preview = document.createElement("div");
    preview.style.cssText =
      "white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
    preview.textContent = value;
    const field = document.createElement("label");
    field.textContent = label("captureFieldName");
    const key = document.createElement("input");
    key.style.cssText = "display:block;box-sizing:border-box;width:100%";
    key.autocomplete = "off";
    key.spellcheck = false;
    field.append(key);
    const error = document.createElement("div");
    error.id = "capture-feedback";
    error.role = "alert";
    key.setAttribute("aria-describedby", error.id);
    const save = document.createElement("button");
    save.type = "button";
    save.textContent = label("captureSave");
    save.disabled = tooLarge;
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = label("captureCancel");
    if (tooLarge) error.textContent = label("captureValueTooLarge");
    prompt.append(preview, field, error, save, cancel);
    panel.append(prompt);

    function close() {
      const restore = document.activeElement === host;
      events.abort();
      host.remove();
      dismiss = undefined;
      if (restore && focus instanceof HTMLElement)
        focus.focus({ preventScroll: true });
    }

    dismiss = close;
    cancel.addEventListener("click", close, options);
    key.addEventListener(
      "input",
      (event) => {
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
        if (!pending && !event.composedPath().includes(host)) close();
      },
      options,
    );
    prompt.addEventListener(
      "submit",
      (event) => event.preventDefault(),
      options,
    );
    save.addEventListener(
      "click",
      (event) => {
        if (event.isTrusted) submit();
      },
      options,
    );

    function submit() {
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
      pending = true;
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
          if (!events.signal.aborted) {
            close();
            showStatus(rect, label("captureFailed"));
          }
        });
    }

    function showCaptureResult(response: unknown) {
      const result = response as CaptureReply;
      if (result.status !== "Saved" && result.status !== "Duplicate") {
        pending = false;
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
        showStatus(rect, manualCaptureFeedback(result));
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
        if (event.isTrusted && modifierLatched && pointerStart) {
          const selection = document.getSelection();
          const text = selection?.toString() ?? "";
          const moved =
            Math.hypot(
              event.clientX - pointerStart.x,
              event.clientY - pointerStart.y,
            ) > 4;
          const dragged = moved && selection?.isCollapsed === false;
          const changed = text.length > 0 && text !== pointerStart.selection;
          const ctrlClick = event.ctrlKey && !moved;
          if (
            dragged ||
            (changed &&
              !(ctrlClick && selectedCandidateCell(event.target, selection)))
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
        if (event.isTrusted && event.key === "Control" && !event.repeat)
          showHighlights();
        if (
          event.isTrusted &&
          event.ctrlKey &&
          event.shiftKey &&
          event.code === "KeyY" &&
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
        if (event.isTrusted && event.key === "Control") hideHighlights();
      },
      options,
    );
    document.addEventListener(
      "click",
      (event) => {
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

  let hideResume: (() => void) | undefined;
  type ResumeReply = Extract<
    import("../stashes/resume.js").ResumeMessage,
    { type: "resume-answer" }
  >;

  function showResume(
    message: Extract<
      import("../stashes/resume.js").ResumeMessage,
      { type: "resume-banner" }
    >,
    port: import("./firefox.js").Port,
  ) {
    hideResume?.();
    const host = document.createElement("div");
    host.style.cssText =
      "all:initial;position:fixed;z-index:2147483647;width:min(23rem,96vw);pointer-events:none";
    const shadow = host.attachShadow({ mode: "closed" });
    const panel = document.createElement("section");
    panel.style.cssText =
      "background:Canvas;color:CanvasText;border:1px solid GrayText;border-radius:12px;" +
      "padding:12px;font:1rem/1.4 system-ui;overflow-wrap:anywhere;box-shadow:0 3px 14px #0003";
    const text = document.createElement("div");
    text.setAttribute("role", "status");
    const values = [
      message.label,
      String(message.count),
      new Date(message.activity).toLocaleString(),
    ];
    text.textContent = label("resumeSummary").replace(
      /\{([012])\}/g,
      (_, n: string) => values[Number(n)],
    );
    panel.append(text);
    shadow.append(panel);
    const events = new AbortController();
    const timer = setTimeout(() => reply("dismiss"), 15000);
    function close() {
      clearTimeout(timer);
      events.abort();
      host.remove();
      hideResume = undefined;
    }
    function reply(action: ResumeReply["action"]) {
      close();
      try {
        port.postMessage({
          type: "resume-answer",
          token: message.token,
          action,
        });
      } catch {
        /* The document port has already closed. */
      }
    }
    hideResume = close;
    function action(key: string, answer: ResumeReply["action"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label(key);
      button.style.cssText =
        "font:inherit;pointer-events:auto;margin:6px 6px 0 0;min-height:36px;max-width:100%";
      button.onclick = (event) => {
        if (event.isTrusted) reply(answer);
      };
      panel.append(button);
    }
    action("stashActivate", "activate");
    action("resumeLater", "later");
    action("resumeMute", "mute");
    panel.onkeydown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        reply("dismiss");
      }
    };
    document.documentElement.prepend(host);
    function place() {
      const controls = document.querySelectorAll(
        "button,input,textarea,select,a[href],[role=button],[contenteditable],[tabindex]",
      );
      const rect = host.getBoundingClientRect();
      if (rect.height + 16 <= innerHeight && rect.width + 16 <= innerWidth) {
        const boxes = Array.from(controls, (c) => c.getBoundingClientRect());
        for (const y of [innerHeight - rect.height - 8, 8]) {
          for (const x of [innerWidth - rect.width - 8, 8]) {
            if (
              boxes.some(
                (b) =>
                  b.right > x &&
                  b.left < x + rect.width &&
                  b.bottom > y &&
                  b.top < y + rect.height,
              )
            )
              continue;
            host.style.top = y + "px";
            host.style.left = x + "px";
            return;
          }
        }
      }
      reply("dismiss");
    }
    const options = { signal: events.signal };
    window.addEventListener("pagehide", close, options);
    window.addEventListener("resize", place, options);
    window.addEventListener("scroll", place, { ...options, capture: true });
    place();
  }

  function stop() {
    hideResume?.();
    generation++;
    listeners?.abort();
    listeners = undefined;
    modifierLatched = false;
    pointerStart = undefined;
    hideHighlights();
    closeChooser();
    dismiss?.();
    status?.remove();
  }

  function connect() {
    const port = browser.runtime.connect({ name: "site-instrumentation" });
    scope[marker] = port;
    let active = false;
    port.onMessage.addListener((message) => {
      if (message.type === "resume-banner") {
        if (active) showResume(message, port);
      } else if (message.type === "resume-hide") {
        hideResume?.();
      } else if (message.type === "stash-shortcut-feedback") {
        if (active)
          showStatus(
            document.activeElement?.getBoundingClientRect() ?? new DOMRect(),
            message.text,
          );
      } else if (message.type === "capture-ready") {
        active = true;
        start();
      } else if (message.type === "capture-stop") {
        active = false;
        stop();
      }
    });
    port.onDisconnect.addListener(() => {
      if (scope[marker] === port) {
        stop();
        delete scope[marker];
        if (active) connect();
      }
    });
  }

  if (!scope[marker]) connect();
})();
