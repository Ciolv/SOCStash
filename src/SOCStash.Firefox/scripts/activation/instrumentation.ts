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

  function showStatus(rect: DOMRect, message: string) {
    status?.remove();
    const { host, panel } = surface(rect);
    status = host;
    panel.role = "status";
    requestAnimationFrame(() => {
      panel.textContent = message;
    });
    setTimeout(() => host.remove(), 3500);
  }

  function openPrompt() {
    const selection = document.getSelection();
    const value = selection?.toString().trim() ?? "";
    if (value && selection?.rangeCount && !dismiss) {
      renderPrompt(value, selection.getRangeAt(0).getBoundingClientRect());
    }
  }

  function renderPrompt(value: string, rect: DOMRect) {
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
        if (!trimmedKey || trimmedKey.length > 128 || /\s/u.test(trimmedKey)) {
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
      const result = response as {
        status: string;
        stashNumber?: number;
        initialized?: boolean;
      };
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
        let messageKey = "captureSaved";
        if (result.status === "Duplicate") {
          messageKey = "captureDuplicate";
        } else if (result.initialized) {
          messageKey = "captureSavedInitial";
        }
        showStatus(
          rect,
          browser.i18n.getMessage(messageKey, String(result.stashNumber)),
        );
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

  function listenForSelection(signal: AbortSignal) {
    const options = { signal };
    document.addEventListener(
      "pointerdown",
      (event) => {
        modifierLatched =
          event.isTrusted && event.button === 0 && event.ctrlKey && !dismiss;
      },
      options,
    );
    document.addEventListener(
      "pointerup",
      (event) => {
        if (event.isTrusted && modifierLatched) openPrompt();
        modifierLatched = false;
      },
      options,
    );
    document.addEventListener(
      "pointercancel",
      () => {
        modifierLatched = false;
      },
      options,
    );
    document.addEventListener(
      "keydown",
      (event) => {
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
  }

  function stop() {
    listeners?.abort();
    listeners = undefined;
    modifierLatched = false;
    dismiss?.();
    status?.remove();
  }

  function connect() {
    const port = browser.runtime.connect({ name: "site-instrumentation" });
    scope[marker] = port;
    let active = false;
    port.onMessage.addListener((message) => {
      active = message.type === "capture-ready";
      if (active) start();
      else stop();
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
