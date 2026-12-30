// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { matcher, readSettings } from "./group-matching.js";
import { savedOutcomes } from "../templates/library-store.js";

// Other fields are opaque to the host. Core compares them before writing the notebook.
export type DefaultInsertion = { id: string; url: string };

export type StashRequest =
  | {
      type: "stash-section";
      id: string;
      section: unknown;
      noteVersion?: number;
    }
  | {
      type: "stash-insights";
      insight: unknown;
      id?: string;
      creationUrl?: string;
    }
  | { type: "stash-note"; id: string; notes: unknown; noteVersion: number }
  | {
      type: "stash-note";
      id: string;
      insertion: DefaultInsertion;
      append: boolean;
    }
  | { type: "stash-bookmarks"; id: string; bookmarks: unknown }
  | { type: "stash-read"; windowId?: number }
  | { type: "stash-create"; creationUrl?: string; tabTitle?: string }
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
        source?: AlertSource;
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
        source?: AlertSource;
      };
    };

export type UrlEdit = {
  expectedUrl: string | null;
  expectedSource: string | null;
  url: string | null;
};

export type StashDeletion = {
  evidenceRevision?: number;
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
  insertion?: DefaultInsertion | null;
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

type WorkspaceExports = {
  Apply: Apply;
  NormalizeUrl(url: string): string;
  OrderPatterns(patterns: string[]): Int32Array;
  Suggest(keys: string, prefix: string): string;
};

let runtime: Promise<WorkspaceExports> | undefined;
function loadDispatch() {
  const url = browser.runtime.getURL("_framework/dotnet.js");
  runtime ??= import(url)
    .then(async ({ dotnet }) => {
      const host = await dotnet.withDiagnosticTracing(false).create();
      const exports = await host.getAssemblyExports("SOCStash.Browser.Firefox");
      return exports.SOCStash.Browser.Firefox.Stashes
        .StashDispatch as WorkspaceExports;
    })
    .catch((error: unknown) => {
      runtime = undefined;
      throw error;
    });
  return runtime;
}

export async function backgroundOrder() {
  return (await loadDispatch()).OrderPatterns;
}

export async function suggestKeys(
  keys: string[],
  prefix: string,
): Promise<string[]> {
  const { Suggest } = await loadDispatch();
  return JSON.parse(Suggest(JSON.stringify(keys), prefix));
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

const pendingStatistics = "pendingStatistics";
export const emptyInsights = { enabled: true, policies: [], counts: [] };

export async function statisticsPointer() {
  const pointer =
    typeof browser === "undefined"
      ? undefined
      : (await browser.storage?.local?.get("statisticsSnapshot"))
          ?.statisticsSnapshot;
  return typeof pointer === "string" ? pointer : null;
}

// A settings publication names one staged replacement. Until a normal write
// folds it into current, every read must see the same published counts.
function workspace<T>(
  db: IDBDatabase,
  mode: "readonly" | "readwrite",
  pointer: string | null,
  operation: (raw: string, store: IDBObjectStore) => T,
) {
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction("stashState", mode);
    const store = transaction.objectStore("stashState");
    const current = store.get("current");
    const pending = store.get(pendingStatistics);
    let result: T;
    pending.onsuccess = () => {
      try {
        let raw: string = current.result ?? "null";
        if (pointer && pending.result?.id === pointer) {
          const state = JSON.parse(raw) ?? {
            activeId: "00000000-0000-0000-0000-000000000000",
            stashes: [],
          };
          state.insights = {
            ...(state.insights ?? emptyInsights),
            counts: pending.result.counts,
          };
          raw = JSON.stringify(state);
          if (mode === "readwrite") store.put(raw, "current");
        }
        if (pending.result && mode === "readwrite")
          store.delete(pendingStatistics);
        result = operation(raw, store);
      } catch (error) {
        transaction.abort();
        reject(error);
      }
    };
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Stash transaction aborted."));
    transaction.oncomplete = () => resolve(result);
  });
}

// Called with the exclusive preferences lock. A crash before publication
// leaves an invisible stage, reclaimed by the next write.
export async function withStatisticsReplacement(
  counts: unknown[],
  publish: (pointer: Record<string, string>) => Promise<void>,
) {
  const db = await openDatabase();
  try {
    const id = crypto.randomUUID();
    const previous = await statisticsPointer();
    await workspace(db, "readwrite", previous, (_, store) => {
      store.put({ id, counts }, pendingStatistics);
    });
    try {
      await publish({ statisticsSnapshot: id });
    } catch (error) {
      await workspace(
        db,
        "readwrite",
        await statisticsPointer(),
        () => undefined,
      );
      throw error;
    }
  } finally {
    db.close();
  }
}

export async function transact(
  db: IDBDatabase,
  apply: Apply,
  command: StashRequest,
  idleMinutes?: number,
  labelFormat?: string,
) {
  return workspace(db, "readwrite", await statisticsPointer(), (raw, store) => {
    const reply: Reply = JSON.parse(
      apply(raw, JSON.stringify({ ...command, idleMinutes, labelFormat })),
    );
    if (reply.changed) store.put(JSON.stringify(reply.state), "current");
    return reply;
  });
}

async function groupDefault(command: StashRequest, host: WorkspaceExports) {
  let url: string | null | undefined;
  let previous: string | null = null;
  if (command.type === "stash-create") url = command.creationUrl;
  else if (command.type === "stash-url-edit") {
    url = command.urlEdit.url;
    previous = command.urlEdit.expectedUrl;
  } else if (command.type === "stash-note" && "insertion" in command) {
    url = command.insertion.url;
  }
  if (!url) return;
  const { groups } = await readSettings();
  if (!groups.some((group) => group.defaultTemplate)) return;
  const match = matcher(groups, host.OrderPatterns);
  const group = match(host.NormalizeUrl(url));
  if (!group?.defaultTemplate) return;
  const { items, revision } = await savedOutcomes();
  return {
    pattern: group.pattern,
    previousPattern: match(previous)?.pattern,
    name: group.defaultTemplate,
    items,
    revision,
  };
}

export async function dispatch(
  command: StashRequest | (() => Promise<StashRequest>),
  authorize?: () => Promise<boolean>,
  idleMinutes?: number,
) {
  const host = await loadDispatch();
  const db = await openDatabase();
  let reply: Reply;
  try {
    if (authorize && !(await authorize()))
      throw new Error("Capture is not authorized.");
    const request = typeof command === "function" ? await command() : command;
    // A settings read failure must not block URL edits or new investigations.
    const setting = await groupDefault(request, host).catch(() => undefined);
    const resolved = { ...request, groupDefault: setting };
    reply = await transact(
      db,
      host.Apply,
      resolved,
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
    return await workspace(
      db,
      "readonly",
      await statisticsPointer(),
      (raw) => raw,
    );
  } finally {
    db.close();
  }
}

export type AlertSource = {
  id: string;
  index?: string;
  rule?: string;
  host?: string;
  user?: string;
  timestamp?: string;
  detail?: boolean;
};
