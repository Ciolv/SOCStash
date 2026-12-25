// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

// Isolated world, top-level documents only. No page content access here.
(() => {
  type Tools = {
    start(check: () => boolean): void;
    setTheme(theme: import("./theme.js").Appearance): void;
    setPosition(position: import("./theme.js").ToastPosition): void;
    refreshFields?(): void;
    stop(): void;
    interrupt(): void;
    feedback(
      text: string,
      outcome: import("./firefox.js").FeedbackOutcome,
    ): void;
  };
  const scope = globalThis as typeof globalThis & {
    socstashActivation?: ReturnType<typeof browser.runtime.connect>;
    socstashCapture?: Tools;
  };
  const route = () => location.href.split("#", 1)[0];

  function connect() {
    const port = browser.runtime.connect({ name: "site-instrumentation" });
    scope.socstashActivation = port;
    let established = false;
    let authorized: string | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    function pause() {
      authorized = undefined;
      clearInterval(timer);
      scope.socstashCapture?.stop();
    }
    function allowed() {
      if (!authorized || port !== scope.socstashActivation) return false;
      if (route() === authorized) return true;
      recheck();
      return false;
    }
    function recheck() {
      pause();
      try {
        port.postMessage({ type: "capture-check" });
      } catch {
        // A disconnected background must authorize the new route before use.
      }
    }
    window.addEventListener("pagehide", pause);
    window.addEventListener("pageshow", recheck);
    port.onMessage.addListener((message) => {
      if (scope.socstashActivation !== port) return;
      if (message.type === "capture-stop") {
        established = false;
        pause();
      } else if (message.type === "capture-idle") {
        established = true;
        pause();
      } else if (message.type === "capture-ready") {
        established = true;
        const expected = message.url.split("#", 1)[0];
        if (route() !== expected) {
          pause();
          return;
        }
        scope.socstashCapture?.setTheme(message.theme);
        scope.socstashCapture?.setPosition(message.position);
        if (authorized === expected) return;
        if (authorized) pause();
        authorized = expected;
        // Clear idle overlays even if history notifications are delayed.
        timer = setInterval(allowed, 100);
        scope.socstashCapture?.start(allowed);
      } else if (message.type === "refresh-fields" && allowed()) {
        scope.socstashCapture?.refreshFields?.();
      } else if (message.type === "capture-theme" && allowed()) {
        scope.socstashCapture?.setTheme(message.theme);
      } else if (message.type === "capture-position" && allowed()) {
        scope.socstashCapture?.setPosition(message.position);
      } else if (message.type === "page-feedback" && allowed()) {
        scope.socstashCapture?.feedback(message.text, message.outcome);
      }
    });
    port.onDisconnect.addListener(() => {
      if (scope.socstashActivation !== port) return;
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("pageshow", recheck);
      clearInterval(timer);
      if (allowed()) scope.socstashCapture?.interrupt();
      else pause();
      authorized = undefined;
      delete scope.socstashActivation;
      if (established) connect();
    });
  }

  if (!scope.socstashActivation) connect();
})();
