// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

type Subscriber = {
  invokeMethodAsync(name: string, ...args: unknown[]): Promise<unknown>;
};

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
      )
      .catch(() => undefined);
  }
  function open(row: HTMLElement, popover: HTMLElement) {
    const trigger = row.querySelector<HTMLButtonElement>(".pair-more:enabled");
    if (!trigger) return;
    cancelPending();
    owner = row;
    trigger.focus({ preventScroll: true });
    popover.showPopover();
    const rect = trigger.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    const left = Math.min(
      rect.right - popover.offsetWidth,
      clientWidth - popover.offsetWidth - 4,
    );
    const top =
      rect.bottom + popover.offsetHeight < clientHeight
        ? rect.bottom
        : rect.top - popover.offsetHeight;
    popover.style.left = Math.max(4, left) + "px";
    popover.style.top = Math.max(4, top) + "px";
    popover.querySelector("button")?.focus({ preventScroll: true });
  }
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
      open(row, menu);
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
      if (
        !(target instanceof HTMLElement) ||
        event.isComposing ||
        event.defaultPrevented
      )
        return;
      if (menu.contains(target)) {
        if (key === "ArrowDown" || key === "ArrowUp") {
          event.preventDefault();
          const items = Array.from(menu.querySelectorAll("button"));
          const index = items.findIndex((item) => item === target);
          items[
            (index + (key === "ArrowDown" ? 1 : -1) + items.length) %
              items.length
          ].focus();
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
