// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

// A textarea exposes UTF-16 offsets, but no caret rectangle. Keep the suffix
// in the mirror so a word spanning the caret wraps as one unit.
function measure(field: HTMLTextAreaElement) {
  const style = getComputedStyle(field);
  const mirror = document.createElement("div");
  mirror.setAttribute("aria-hidden", "true");
  mirror.style.cssText =
    "position:fixed;inset:0 auto auto 0;visibility:hidden;box-sizing:border-box;pointer-events:none";
  for (const prop of [
    "font-family",
    "font-size",
    "font-style",
    "font-weight",
    "font-stretch",
    "font-variant-ligatures",
    "line-height",
    "padding",
    "white-space",
    "overflow-wrap",
    "word-break",
    "letter-spacing",
    "tab-size",
    "direction",
    "text-align",
    "text-indent",
    "word-spacing",
    "text-transform",
  ])
    mirror.style.setProperty(prop, style.getPropertyValue(prop));
  mirror.style.width = field.clientWidth + "px";
  const suffix = document.createElement("span");
  suffix.textContent = field.value.slice(field.selectionStart) + "\u200b";
  mirror.append(field.value.slice(0, field.selectionStart), suffix);
  document.body.append(mirror);
  try {
    const rect = suffix.getClientRects()[0];
    if (!rect) return undefined;
    const box = field.getBoundingClientRect();
    const x = box.left + field.clientLeft + rect.left - field.scrollLeft;
    const y =
      box.top + field.clientTop + rect.top + rect.height / 2 - field.scrollTop;
    const half = parseFloat(style.lineHeight) / 2 || rect.height / 2;
    return { x, y, top: y - half, bottom: y + half };
  } finally {
    mirror.remove();
  }
}

export function placement(
  x: number,
  top: number,
  bottom: number,
  width: number,
  height: number,
  listWidth: number,
  listHeight: number,
) {
  const above = top - 6;
  const below = height - bottom - 6;
  const flip = listHeight > below && above > below;
  const room = Math.max(0, flip ? above : below);
  return {
    left: Math.max(4, Math.min(x, width - listWidth - 4)),
    top: flip ? top - 2 - Math.min(room, listHeight) : bottom + 2,
    height: room,
  };
}

export function anchor(
  field: HTMLTextAreaElement,
  list: HTMLElement,
  close: () => void,
) {
  let frame = 0;
  const context = field.dataset.context;
  const bounds = document.documentElement;
  function refresh() {
    frame = 0;
    if (
      !field.isConnected ||
      field.dataset.context !== context ||
      !field.clientWidth ||
      document.activeElement !== field
    )
      return close();
    const caret = measure(field);
    if (!caret) return close();
    const { x, y, top, bottom } = caret;
    // Hit testing also covers scrolling ancestors and sticky headers.
    list.style.visibility = "hidden";
    if (document.elementFromPoint(x, y) !== field) return close();
    list.style.maxWidth =
      "min(22rem," + Math.max(0, bounds.clientWidth - 8) + "px)";
    list.style.maxHeight = "";
    const point = placement(
      x,
      top,
      bottom,
      bounds.clientWidth,
      bounds.clientHeight,
      list.offsetWidth,
      list.offsetHeight,
    );
    list.style.left = point.left + "px";
    list.style.top = point.top + "px";
    list.style.maxHeight = "min(12rem," + point.height + "px)";
    list.style.visibility = "";
  }
  function schedule(event?: Event) {
    if (!frame && event?.target !== list)
      frame = requestAnimationFrame(refresh);
  }
  const resize = new ResizeObserver(() => schedule());
  const changes = new MutationObserver(() => schedule());
  changes.observe(field, {
    attributes: true,
    attributeFilter: ["data-context"],
  });
  resize.observe(field);
  const main = field.closest("main");
  if (main) resize.observe(main);
  window.addEventListener("scroll", schedule, true);
  window.addEventListener("resize", schedule);
  list.style.visibility = "hidden";
  list.showPopover();
  schedule();
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    changes.disconnect();
    window.removeEventListener("scroll", schedule, true);
    window.removeEventListener("resize", schedule);
    if (list.isConnected) list.hidePopover();
  };
}
