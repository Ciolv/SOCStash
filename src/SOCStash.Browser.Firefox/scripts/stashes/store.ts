// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

export type StashRequest =
  | {
      type: "stash-insights";
      insight: unknown;
      id?: string;
      creationUrl?: string;
    }
  | { type: "stash-note"; id: string; notes: unknown; noteVersion: number }
  | { type: "stash-bookmarks"; id: string; bookmarks: unknown }
  | { type: "stash-read"; windowId?: number }
  | { type: "stash-create"; creationUrl?: string }
  | { type: "stash-sweep" | "stash-peek" }
  | {
      type: "stash-language";
      id: string;
      language: {
        expectedUrl: string | null;
        expectedOverride: string | null;
        id: string | null;
        eligible: string[];
      };
    }
  | { type: "stash-url-edit"; id: string; urlEdit: UrlEdit }
  | { type: "stash-offer"; creationUrl: string }
  | { type: "stash-resume"; creationUrl: string; id: string }
  | { type: "stash-url-read"; id: string; creationUrl: string }
  | { type: "stash-select"; id: string }
  | { type: "stash-pin"; id: string; pinned: boolean }
  | {
      type: "stash-rename";
      id: string;
      rename: { expectedName: string | null; name: string };
    }
  | {
      type: "stash-delete" | "stash-restore";
      id: string;
      pair: CapturedPair;
      noteVersion?: number;
    }
  | { type: "stash-delete-whole"; id: string; deletion: StashDeletion }
  | {
      type: "stash-clear";
      id: string;
      pairs: CapturedPair[];
      noteVersion?: number;
    }
  | {
      type: "stash-append-detected";
      insight?: unknown;
      detectedDraft: {
        key: string;
        value: string;
        sourceUrl: string;
        pageTitle: string;
        rawType: string | null;
      };
    }
  | {
      type: "stash-edit" | "stash-delete-duplicate";
      noteVersion?: number;
      id: string;
      edit: {
        seq: number;
        expectedKey: string;
        expectedValue: string;
        key: string;
        value: string;
      };
    }
  | {
      type: "stash-append";
      insight?: unknown;
      draft: {
        key: string;
        value: string;
        sourceUrl: string;
        pageTitle: string;
        rawType?: string | null;
      };
    };

export type UrlEdit = {
  expectedUrl: string | null;
  expectedSource: string | null;
  url: string | null;
};

export type StashDeletion = {
  noteVersion?: number;
  bookmarks?: { url: string; name: string | null }[];
  creationUrl?: string | null;
  creationUrlSource?: string | null;
  name: string | null;
  pinned: boolean;
  pairs: CapturedPair[];
  active: boolean;
};

export type CapturedPair = {
  key: string;
  value: string;
  seq: number;
  position: number;
  captureTimestamp: string;
  sourceUrl: string;
  pageTitle: string;
  captureMethod: string;
  modifiedAt?: string | null;
  declaredType?: { raw: string | null; category: string } | null;
};

type Reply = {
  plan?: import("../capture/insights.js").CapturePlan | null;
  offer?: {
    key: string;
    id: string;
    number: number;
    name: string | null;
    count: number;
    activity: string;
  } | null;
  state: unknown;
  changed: boolean;
  status?: string;
  removedPair?: CapturedPair | null;
  stashNumber?: number;
  stashName?: string | null;
  creationUrl?: string | null;
  initialized: boolean;
  idleMinutes: number;
  nextExpiry: string | null;
};

type Apply = (state: string, command: string) => string;

let runtime: Promise<Apply> | undefined;
function loadDispatch() {
  const url = browser.runtime.getURL("_framework/dotnet.js");
  runtime ??= import(url)
    .then(async ({ dotnet }) => {
      const host = await dotnet.withDiagnosticTracing(false).create();
      const exports = await host.getAssemblyExports("SOCStash.Browser.Firefox");
      return exports.SOCStash.Browser.Firefox.Stashes.StashDispatch
        .Apply as Apply;
    })
    .catch((error: unknown) => {
      runtime = undefined;
      throw error;
    });
  return runtime;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("socstash-stashes", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("stashState");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error); //NOSONAR S6671
  });
}

export function transact(
  db: IDBDatabase,
  apply: Apply,
  command: StashRequest,
  idleMinutes?: number,
  labelFormat?: string,
) {
  return new Promise<Reply>((resolve, reject) => {
    const transaction = db.transaction("stashState", "readwrite");
    const store = transaction.objectStore("stashState");
    const read = store.get("current");
    let reply: Reply;
    read.onsuccess = () => {
      try {
        reply = JSON.parse(
          apply(
            read.result ?? "null",
            JSON.stringify({ ...command, idleMinutes, labelFormat }),
          ),
        );
        if (reply.changed) store.put(JSON.stringify(reply.state), "current");
      } catch (error) {
        transaction.abort();
        reject(error);
      }
    };
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Stash transaction aborted."));
    transaction.oncomplete = () => resolve(reply);
  });
}

export async function dispatch(
  command: StashRequest | (() => Promise<StashRequest>),
  authorize?: () => Promise<boolean>,
  idleMinutes?: number,
) {
  const apply = await loadDispatch();
  const db = await openDatabase();
  let reply: Reply;
  try {
    if (authorize && !(await authorize()))
      throw new Error("Capture is not authorized.");
    const request = typeof command === "function" ? await command() : command;
    reply = await transact(
      db,
      apply,
      request,
      idleMinutes,
      browser.i18n?.getMessage("stashLabel"),
    );
  } finally {
    db.close();
  }
  return reply;
}

// A normal stash read can prune or initialize the workspace. Review must do neither.
export async function peekStoredState() {
  const db = await openDatabase();
  try {
    return await new Promise<string>((resolve, reject) => {
      const read = db
        .transaction("stashState")
        .objectStore("stashState")
        .get("current");
      read.onerror = () => reject(read.error);
      read.onsuccess = () => resolve(read.result ?? "null");
    });
  } finally {
    db.close();
  }
}
