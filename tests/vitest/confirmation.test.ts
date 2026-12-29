// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

// @vitest-environment jsdom

import { afterEach, expect, it, vi } from "vitest";
import { confirmationSync } from "../../src/SOCStash.Browser.Firefox/scripts/confirmation.js";

afterEach(() => {
  document.body.replaceChildren();
});

it("opens only visible decisions and routes native cancellation through the safe action", () => {
  document.body.innerHTML = `
    <button id="trigger">Remove</button>
    <section>
      <dialog class="confirmation-dialog">
        <button data-dismiss>Cancel</button>
        <button>Delete</button>
      </dialog>
    </section>`;
  const trigger = document.querySelector<HTMLButtonElement>("#trigger")!;
  const dialog = document.querySelector("dialog")!;
  const cancel = dialog.querySelector("button")!;
  const onCancel = vi.fn();
  cancel.addEventListener("click", onCancel);
  let visible = false;
  dialog.parentElement!.checkVisibility = () => visible;
  dialog.showModal = vi.fn(() => {
    dialog.open = true;
    cancel.focus();
  });
  dialog.close = vi.fn(() => {
    dialog.open = false;
    cancel.blur();
  });
  trigger.focus();
  const sync = confirmationSync(new AbortController().signal);
  sync();
  expect(dialog.showModal).not.toHaveBeenCalled();
  visible = true;
  sync();
  sync();
  expect(dialog.showModal).toHaveBeenCalledOnce();
  dialog.ariaBusy = "true";
  expect(dialog.dispatchEvent(new Event("cancel", { cancelable: true }))).toBe(
    false,
  );
  expect(onCancel).not.toHaveBeenCalled();
  dialog.ariaBusy = null;
  dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
  expect(onCancel).toHaveBeenCalledOnce();
  visible = false;
  sync();
  expect(dialog.close).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(trigger);
});
