// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

type Subscriber = {
  invokeMethodAsync(name: string, ...args: unknown[]): Promise<unknown>;
};

type Point = { x: number; y: number };

export function positionActions(
  trigger: HTMLElement,
  popover: HTMLElement,
  point?: Point,
) {
  const rect = trigger.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const maxLeft = clientWidth - popover.offsetWidth - 4;
  const maxTop = clientHeight - popover.offsetHeight - 4;
  const left = point?.x ?? rect.right - popover.offsetWidth;
  const below = point?.y ?? rect.bottom;
  const above = (point?.y ?? rect.top) - popover.offsetHeight;
  const top = below <= maxTop || above < 4 ? below : above;
  popover.style.left = Math.max(4, Math.min(left, maxLeft)) + "px";
  popover.style.top = Math.max(4, Math.min(top, maxTop)) + "px";
}

export function observeFieldActions(
  listener: Subscriber,
  signal: AbortSignal,
  cancelPending: () => void,
) {
  const menu = document.getElementById("pair-actions");
  if (!menu) return;
  const options = { signal };
  let owner: HTMLElement | null = null;
  function run(row: HTMLElement, command: string) {
    cancelPending();
    if (!row.isConnected || !row.checkVisibility()) return;
    void listener
      .invokeMethodAsync(
        "RunFieldAction",
        row.dataset.copyStash,
        Number(row.dataset.copySequence),
        command,
        row.dataset.section ?? null,
      )
      .catch(() => undefined);
  }
  function open(row: HTMLElement, popover: HTMLElement, point?: Point) {
    if (!row.isConnected || !row.checkVisibility()) return;
    const trigger = row.querySelector<HTMLButtonElement>(".pair-more:enabled");
    if (!trigger) return;
    cancelPending();
    owner = row;
    const visibility: Record<string, boolean> = {
      link: row.hasAttribute("data-link"),
      unlink: row.hasAttribute("data-shared"),
      remove: row.hasAttribute("data-section"),
      relink: row.hasAttribute("data-relink"),
      delete: !row.hasAttribute("data-shared"),
      "delete-all": row.hasAttribute("data-shared"),
    };
    for (const button of popover.querySelectorAll<HTMLButtonElement>(
      "[data-field-action]",
    )) {
      button.hidden = visibility[button.dataset.fieldAction ?? ""] === false;
    }
    trigger.focus({ preventScroll: true });
    popover.showPopover();
    positionActions(trigger, popover, point);
    popover.querySelector("button")?.focus({ preventScroll: true });
  }
  window.addEventListener(
    "resize",
    () => {
      if (!menu.matches(":popover-open")) return;
      const trigger = owner?.querySelector<HTMLButtonElement>(".pair-more");
      if (trigger?.isConnected && trigger.checkVisibility())
        positionActions(trigger, menu);
      else menu.hidePopover();
    },
    options,
  );
  // Firefox can fire contextmenu on press and light-dismiss an auto popover on release.
  let pending: { row: HTMLElement; point: Point } | undefined;
  function cancelContextMenu() {
    pending = undefined;
  }
  window.addEventListener("blur", cancelContextMenu, options);
  document.addEventListener("pointercancel", cancelContextMenu, options);
  document.addEventListener("pointerdown", cancelContextMenu, options);
  document.addEventListener(
    "mouseup",
    (event) => {
      if (event.button !== 2 || !pending) return;
      const { row, point } = pending;
      pending = undefined;
      open(row, menu, point);
    },
    options,
  );
  document.addEventListener(
    "contextmenu",
    (event) => {
      if (
        !(event.target instanceof Element) ||
        event.target.closest(".pair-editor") ||
        document.getSelection()?.isCollapsed === false
      )
        return;
      const row = event.target.closest<HTMLElement>("[data-copy-stash]");
      if (!row) return;
      event.preventDefault();
      const point = { x: event.clientX, y: event.clientY };
      if (event.buttons & 2) {
        cancelPending();
        pending = { row, point };
      } else {
        open(row, menu, event.button === 2 ? point : undefined);
      }
    },
    options,
  );
  document.addEventListener(
    "click",
    ({ target }) => {
      if (!(target instanceof Element)) return;
      const row = target.closest<HTMLElement>("[data-copy-stash]");
      if (row && target.closest(".pair-more")) {
        open(row, menu);
        return;
      }
      const command = target.closest<HTMLButtonElement>(
        "button[data-field-action]",
      )?.dataset.fieldAction;
      if (!command) return;
      if (row) run(row, command);
      else if (owner && menu.contains(target)) {
        menu.hidePopover();
        run(owner, command);
      }
    },
    options,
  );
  document.addEventListener(
    "keydown",
    (event) => {
      const { target, key } = event;
      if (key === "Escape") cancelContextMenu();
      if (
        !(target instanceof HTMLElement) ||
        event.isComposing ||
        event.defaultPrevented
      )
        return;
      const actions = target.closest(".action-menu[popover]");
      if (actions) {
        if (key === "ArrowDown" || key === "ArrowUp") {
          event.preventDefault();
          const items = Array.from(
            actions.querySelectorAll<HTMLButtonElement>(
              "button:enabled:not([hidden])",
            ),
          );
          const index = items.indexOf(target as HTMLButtonElement);
          if (index < 0) return;
          items[
            (index + (key === "ArrowDown" ? 1 : -1) + items.length) %
              items.length
          ]?.focus();
        }
        return;
      }
      const row = target.closest<HTMLElement>("[data-copy-stash]");
      if (!row || target.closest(".pair-editor")) return;
      const field = target.dataset.copyField;
      if (key === "ContextMenu" || (event.shiftKey && key === "F10")) {
        event.preventDefault();
        open(row, menu);
      } else if (
        field &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        ["F2", "Enter", " "].includes(key)
      ) {
        event.preventDefault();
        if (!event.repeat) run(row, key === "F2" ? "edit-" + field : field);
      }
    },
    options,
  );
  menu.addEventListener(
    "toggle",
    () => {
      if (!menu.matches(":popover-open")) owner = null;
    },
    options,
  );
}
