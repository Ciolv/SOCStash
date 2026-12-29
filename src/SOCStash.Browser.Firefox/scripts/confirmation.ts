// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

// Blazor owns the decision and removes the dialog when it finishes.
// The browser owns modal focus, the backdrop and native cancel requests.
export function confirmationSync(signal: AbortSignal) {
  let current: HTMLDialogElement | undefined;
  let opener: Element | null = null;

  function dismiss(event: Event) {
    event.preventDefault();
    const dialog = event.currentTarget;
    if (dialog instanceof HTMLDialogElement && dialog.ariaBusy !== "true")
      dialog.querySelector<HTMLButtonElement>("button[data-dismiss]")?.click();
  }

  return () => {
    // Inactive sidebar pages retain their drafts. A delayed response must
    // never make the page inert behind a confirmation in a hidden view.
    const next = Array.from(
      document.querySelectorAll<HTMLDialogElement>(
        "dialog.confirmation-dialog",
      ),
    ).find((dialog) => dialog.parentElement?.checkVisibility());
    if (next === current) return;
    if (current) {
      current.removeEventListener("cancel", dismiss);
      if (current.open) current.close();
      if (document.activeElement === document.body) {
        const id = current.dataset.returnFocus;
        const target = id ? document.getElementById(id) : opener;
        if (target instanceof HTMLElement && target.isConnected) target.focus();
      }
    }
    current = next;
    opener = next ? document.activeElement : null;
    if (next) {
      next.addEventListener("cancel", dismiss, { signal });
      next.showModal();
    }
  };
}
