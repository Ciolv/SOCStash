// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

const bootId = crypto.randomUUID();
const seed = {
  ActiveId: "A",
  Stashes: [
    { Id: "A", Pairs: [{ Key: "existing", Value: "first" }] },
    { Id: "B", Pairs: [{ Key: "existing", Value: "second" }] },
  ],
};

let runtime;
function managedApply() {
  runtime ??= import(browser.runtime.getURL("_framework/dotnet.js")).then(
    async ({ dotnet }) => {
      const host = await dotnet.withDiagnosticTracing(false).create();
      const exports = await host.getAssemblyExports(
        "CaptureFoundation.Fixture",
      );
      return exports.SOCStash.Browser.Firefox.CaptureFoundation.Program.Apply;
    },
  );
  return runtime;
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("capture-foundation-fixture", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("fixture");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(
        new Error("Could not open the fixture database.", {
          cause: request.error,
        }),
      );
  });
}

function checkpoint(phase) {
  void browser.runtime.sendMessage({
    type: "fixture-checkpoint",
    phase,
    bootId,
  });
}

function holdBeforeCommit(transaction, store, write) {
  write.onsuccess = () => {
    checkpoint("before");
    const deadline = performance.now() + 12000;
    function keepPending() {
      if (performance.now() >= deadline) {
        transaction.abort();
        return;
      }
      store.get("state").onsuccess = keepPending;
    }
    keepPending();
  };
}

function transact(database, change, hold = false) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      "fixture",
      change ? "readwrite" : "readonly",
    );
    const store = transaction.objectStore("fixture");
    const request = store.get("state");
    let state;
    request.onsuccess = () => {
      try {
        state = request.result;
        if (change) {
          state = change(state);
          const write = store.put(state, "state");
          if (hold) {
            holdBeforeCommit(transaction, store, write);
          }
        }
      } catch (error) {
        reject(error);
        transaction.abort();
      }
    };
    transaction.oncomplete = () => resolve(state);
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Fixture transaction aborted."));
  });
}

async function runOrdering(appendFirst) {
  const apply = await managedApply();
  const database = await openDatabase();
  try {
    await transact(database, () => seed);
    const append = (state) =>
      JSON.parse(apply(JSON.stringify(state), "append", "synthetic"));
    const select = (state) =>
      JSON.parse(apply(JSON.stringify(state), "select", "B"));
    const operations = appendFirst ? [append, select] : [select, append];
    await Promise.all(
      operations.map((operation) => transact(database, operation)),
    );
    return await transact(database);
  } finally {
    database.close();
  }
}

async function runRecovery(phase) {
  const database = await openDatabase();
  try {
    await transact(database, () => seed);
    await transact(
      database,
      (state) => ({
        ActiveId: "C",
        Stashes: [
          ...state.Stashes,
          { Id: "C", Pairs: [{ Key: "checkpoint", Value: "committed" }] },
        ],
      }),
      phase === "before",
    );
    checkpoint("after");
    // Keep the command reply pending until Firefox suspends this event page.
    await new Promise((resolve) => setTimeout(resolve, 12000));
    throw new Error("The background was not interrupted before notification.");
  } finally {
    database.close();
  }
}

async function snapshot() {
  const database = await openDatabase();
  try {
    return { bootId, state: await transact(database) };
  } finally {
    database.close();
  }
}

browser.runtime.onMessage.addListener((message) => {
  if (message.type === "fixture-background-id") {
    return Promise.resolve(bootId);
  }
  if (message.type === "fixture-run-ordering") {
    return runOrdering(message.appendFirst).then(
      (state) => ({ bootId, state }),
      (error) => ({ bootId, error: String(error) }),
    );
  }
  if (message.type === "fixture-run-recovery") {
    return runRecovery(message.phase);
  }
  if (message.type === "fixture-snapshot") {
    return snapshot();
  }
});
