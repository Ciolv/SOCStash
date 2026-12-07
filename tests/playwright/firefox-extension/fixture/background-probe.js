// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

const output = document.querySelector("#background-result");
document
  .querySelector("#background")
  .addEventListener("click", async (event) => {
    event.currentTarget.disabled = true;
    try {
      const initialBootId = await browser.runtime.sendMessage({
        type: "fixture-background-id",
      });
      // The test profile sets the Firefox event-page idle timeout to one second.
      await new Promise((resolve) => setTimeout(resolve, 4000));
      const appendFirst = await browser.runtime.sendMessage({
        type: "fixture-run-ordering",
        appendFirst: true,
      });
      const selectFirst = await browser.runtime.sendMessage({
        type: "fixture-run-ordering",
        appendFirst: false,
      });
      output.textContent = JSON.stringify(
        { initialBootId, appendFirst, selectFirst },
        null,
        2,
      );
    } catch (error) {
      output.textContent = String(error);
    }
  });

const recovery = document.querySelector("#recovery-result");

async function interruptAt(phase) {
  let listen;
  const arrived = new Promise((resolve) => {
    listen = (message) => {
      if (message.type === "fixture-checkpoint" && message.phase === phase) {
        resolve(message.bootId);
      }
    };
  });
  browser.runtime.onMessage.addListener(listen);
  try {
    const pending = browser.runtime.sendMessage({
      type: "fixture-run-recovery",
      phase,
    });
    const interruptedBootId = await Promise.race([
      arrived,
      pending.then(() => {
        throw new Error("Command completed before its checkpoint.");
      }),
    ]);
    // Attach the rejection observer before Firefox closes the pending response port.
    const reply = pending.then(
      () => "resolved",
      () => "rejected",
    );
    await new Promise((resolve) => setTimeout(resolve, 5000));
    const restored = await browser.runtime.sendMessage({
      type: "fixture-snapshot",
    });
    return { interruptedBootId, restored, reply: await reply };
  } finally {
    browser.runtime.onMessage.removeListener(listen);
  }
}

for (const phase of ["before", "after"]) {
  document
    .querySelector(`#recover-${phase}`)
    .addEventListener("click", async (event) => {
      event.currentTarget.disabled = true;
      try {
        recovery.textContent = JSON.stringify(
          await interruptAt(phase),
          null,
          2,
        );
      } catch (error) {
        recovery.textContent = String(error);
      }
    });
}

document.querySelector("#snapshot").addEventListener("click", async () => {
  const state = await browser.runtime.sendMessage({ type: "fixture-snapshot" });
  recovery.textContent = JSON.stringify(state, null, 2);
});
