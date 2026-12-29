// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { positionActions } from "./field-actions.js";

type Subscriber = {
  invokeMethodAsync(name: string, ...args: unknown[]): Promise<unknown>;
};

export function observeEvidence(listener: Subscriber, signal: AbortSignal) {
  const options = { signal };
  document.addEventListener(
    "toggle",
    ({ target }) => {
      if (
        !(target instanceof HTMLElement) ||
        !target.matches(".section-menu:popover-open")
      )
        return;
      const trigger = target.previousElementSibling;
      if (trigger instanceof HTMLElement) {
        positionActions(trigger, target);
        target.querySelector("button")?.focus({ preventScroll: true });
      }
    },
    { signal, capture: true },
  );
  document.addEventListener(
    "click",
    ({ target }) => {
      if (target instanceof Element) {
        target
          .closest<HTMLElement>(".section-menu:popover-open")
          ?.hidePopover();
      }
    },
    options,
  );

  let dragging:
    | { root: HTMLElement; from: string; revision: number; sequence: number }
    | undefined;
  let destination: HTMLElement | undefined;
  let frame = 0;
  let step = 0;
  function scroll() {
    if (!dragging || !step) {
      frame = 0;
      return;
    }
    const scroller = dragging.root.closest(".expanded .group-rows");
    (scroller ?? window).scrollBy(0, step);
    frame = requestAnimationFrame(scroll);
  }
  function finish() {
    dragging?.root.removeAttribute("data-drag");
    destination?.removeAttribute("data-hover");
    dragging = undefined;
    destination = undefined;
    cancelAnimationFrame(frame);
    frame = 0;
  }
  document.addEventListener(
    "dragstart",
    (event) => {
      if (!(event.target instanceof HTMLElement) || !event.dataTransfer) return;
      const handle = event.target.closest<HTMLElement>("[data-grip]");
      const root = handle?.closest<HTMLElement>("[data-evidence]");
      if (!handle || !root) return;
      const row = handle.closest<HTMLElement>("[data-copy-sequence]");
      dragging = {
        root,
        from: handle.dataset.from ?? "",
        sequence: Number(row?.dataset.copySequence ?? 0),
        revision: Number(root.dataset.revision),
      };
      // Keep the entire payload in memory. Do not export captured data to drag recipients.
      event.dataTransfer.setData("application/x-socstash-internal", "move");
      event.dataTransfer.effectAllowed = "move";
      root.dataset.drag = handle.dataset.grip;
    },
    options,
  );
  document.addEventListener(
    "dragover",
    (event) => {
      if (!dragging) return;
      const { root, from, sequence } = dragging;
      const box = root
        .closest(".expanded .group-rows")
        ?.getBoundingClientRect();
      step =
        event.clientY < (box?.top ?? 0) + 32
          ? -8
          : event.clientY > (box?.bottom ?? innerHeight) - 32
            ? 8
            : 0;
      if (step && !frame) frame = requestAnimationFrame(scroll);
      const target =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>(
              sequence
                ? "[data-section-target]"
                : ".section-heading[data-section-target]",
            )
          : null;
      destination?.removeAttribute("data-hover");
      destination = undefined;
      if (
        !target ||
        !root.contains(target) ||
        from === target.dataset.sectionTarget
      )
        return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      destination = target;
      const boxTarget = target.getBoundingClientRect();
      target.dataset.hover =
        !sequence &&
        event.clientY > boxTarget.top + boxTarget.height / 2 &&
        target.dataset.sectionTarget
          ? "after"
          : "before";
    },
    options,
  );
  document.addEventListener(
    "drop",
    (event) => {
      if (
        !dragging ||
        !destination ||
        !(event.target instanceof Node) ||
        !destination.contains(event.target)
      ) {
        finish();
        return;
      }
      event.preventDefault();
      const { root, revision, from, sequence } = dragging;
      const target =
        destination.dataset.hover === "after"
          ? destination
              .closest(".sub-section")
              ?.nextElementSibling?.querySelector<HTMLElement>(
                "[data-section-target]",
              )
          : destination;
      void listener
        .invokeMethodAsync(
          "DropEvidence",
          root.dataset.evidence,
          revision,
          from || null,
          target?.dataset.sectionTarget || null,
          sequence,
        )
        .catch(() => undefined);
      finish();
    },
    options,
  );
  document.addEventListener("dragend", finish, options);
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") finish();
    },
    options,
  );
  signal.addEventListener("abort", finish);
}
