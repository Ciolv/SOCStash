// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { createOperationQueue } from "../operation-queue.js";
import { writer } from "../transfer-lock.js";
import type {
  ActivationRequest,
  FileRequest,
  SiteImport,
  EntryView,
  FirefoxApi,
  RegisteredScript,
  Sender,
  Target,
} from "./firefox.js";
import {
  covers,
  expand,
  matchesDocument,
  hostScope,
  planActivation,
  registrationId,
  type Entry,
} from "./plan.js";

import {
  exportFile,
  mergePatterns,
  parseFile,
  type ImportResult,
} from "./allowlist.js";

type Settings = { entries: Entry[] };
type Connection = {
  url: string;
  documentId: string;
  tabId: number;
  stop: () => void;
  ready: (url?: string) => void;
  loaded: boolean;
};
const settingsKey = "siteActivation";
const scripts = ["js/activation/url-gate.js"];
const captureFiles = [
  "js/capture/detection.js",
  "js/activation/instrumentation.js",
];
export const instrumentationPort = "site-instrumentation";

function matchesRegistration(script: RegisteredScript, pattern: string) {
  return (
    script.matches?.length === 1 &&
    script.matches[0] === pattern &&
    script.js?.length === scripts.length &&
    script.js.every((file, i) => file === scripts[i]) &&
    !script.css?.length &&
    !script.excludeMatches?.length &&
    !script.matchOriginAsFallback &&
    !script.allFrames &&
    script.persistAcrossSessions === false &&
    (script.world ?? "ISOLATED") === "ISOLATED" &&
    (script.runAt ?? "document_idle") === "document_idle"
  );
}

export function createCoordinator(api: FirefoxApi, reportFailure = () => {}) {
  const enqueue = createOperationQueue();
  let active: string[] = [];
  const connections = new Set<Connection>();
  const instrumented = new Map<string, string>();
  const failures = new Set<string>();
  // Prompt intent is transient. A restarted background rejects an obsolete response.
  const pending = new Map<string, string>();

  async function load(): Promise<Settings> {
    const data = await api.storage.local
      .get(settingsKey)
      .catch((error: unknown) => {
        active = [];
        disconnectUncovered([]);
        throw error;
      });
    const saved = data[settingsKey] as Partial<Settings> | undefined;
    return { entries: saved?.entries ?? [] };
  }

  async function save(settings: Settings) {
    await api.storage.local.set({ [settingsKey]: settings });
  }

  async function granted(pattern: string) {
    return api.permissions.contains({ origins: [pattern] });
  }

  function disconnectUncovered(patterns: string[]) {
    // Revocation can beat the first port connection after executeScript returns.
    for (const [id, origin] of instrumented) {
      if (!patterns.some((pattern) => matchesDocument(pattern, origin)))
        instrumented.delete(id);
    }
    for (const connection of connections) {
      if (
        !patterns.some((pattern) => matchesDocument(pattern, connection.url))
      ) {
        connections.delete(connection);
        instrumented.delete(connection.documentId);
        connection.stop();
      }
    }
  }

  async function unregister(ids: string[]) {
    if (ids.length > 0) await api.scripting.unregisterContentScripts({ ids });
  }

  async function inspectEntry(entry: Entry): Promise<EntryView> {
    const { pattern } = entry;
    const scope = hostScope(pattern);
    const hasGrant = scope !== undefined && (await granted(scope));
    return { ...entry, status: planActivation(entry, hasGrant) };
  }

  async function applyEntry(
    entry: EntryView,
    registered: boolean,
    existingDocuments: boolean,
  ) {
    const { pattern } = entry;
    const id = registrationId(pattern);
    try {
      if (!(await granted(pattern))) {
        entry.status = "revoked";
        if (registered) await unregister([id]);
        return;
      }

      if (!registered) {
        await api.scripting.registerContentScripts([
          {
            id,
            matches: [pattern],
            js: scripts,
            persistAcrossSessions: false,
            allFrames: false,
            runAt: "document_idle",
          },
        ]);
      }
      if (existingDocuments) await activateOpenDocuments(pattern);
    } catch {
      entry.status = "failed";
      const registrations = await api.scripting.getRegisteredContentScripts();
      if (registrations.some((registration) => registration.id === id))
        await unregister([id]);
    }
  }

  async function reconcile(settings: Settings, existingDocuments: boolean) {
    try {
      return await synchronize(settings, existingDocuments);
    } catch (error) {
      // An incomplete policy refresh must not leave the previous tools enabled.
      active = [];
      disconnectUncovered([]);
      throw error;
    }
  }

  async function synchronize(settings: Settings, existingDocuments: boolean) {
    const [views, previous] = await Promise.all([
      Promise.all(settings.entries.map(inspectEntry)),
      api.scripting.getRegisteredContentScripts(),
    ]);
    for (const entry of views) {
      if (entry.status !== "active") failures.delete(entry.pattern);
      if (failures.has(entry.pattern)) entry.status = "failed";
    }
    const desired = views.filter(({ status }) => status === "active");
    const scopes = new Set(desired.map(({ pattern }) => hostScope(pattern)!));
    const desiredIds = new Map(
      [...scopes].map((scope) => [registrationId(scope), scope]),
    );
    const previousIds = new Set<string>();
    const stale: string[] = [];
    for (const script of previous) {
      const pattern = desiredIds.get(script.id);
      if (pattern && matchesRegistration(script, pattern)) {
        previousIds.add(script.id);
      } else {
        stale.push(script.id);
      }
    }
    disconnectUncovered([...scopes]);
    await unregister(stale);
    for (const scope of scopes) {
      const gate: EntryView = { pattern: scope, status: "active" };
      // Each host needs one checker regardless of how many paths it serves.
      await applyEntry(
        gate,
        previousIds.has(registrationId(scope)),
        existingDocuments,
      );
      if (gate.status === "active") continue;
      for (const entry of desired) {
        if (hostScope(entry.pattern) !== scope) continue;
        entry.status = gate.status;
        if (gate.status === "failed") failures.add(entry.pattern);
      }
    }
    active = desired
      .filter(({ status }) => status === "active")
      .map(({ pattern }) => pattern);
    disconnectUncovered(active.map((pattern) => hostScope(pattern)!));
    await Promise.all([...connections].map(refresh));
    for (const entry of desired)
      if (failures.has(entry.pattern)) entry.status = "failed";
    return views;
  }

  async function activateOpenDocuments(pattern: string) {
    const tabs = await api.tabs.query({});
    const targets = await Promise.all(
      tabs
        .filter(
          (tab): tab is { id: number; url: string } =>
            tab.id !== undefined &&
            tab.url !== undefined &&
            matchesDocument(pattern, tab.url),
        )
        .map(async ({ id: tabId }) => ({
          tabId,
          frame: await api.webNavigation.getFrame({ tabId, frameId: 0 }),
        })),
    );
    for (const { tabId, frame } of targets) {
      if (
        !frame ||
        !matchesDocument(pattern, frame.url) ||
        instrumented.has(frame.documentId)
      )
        continue;
      if (!frame.documentId) throw new Error("Missing document identity.");
      // prettier-ignore
      if (!(await granted(pattern))) //NOSONAR(S9382)
        throw new Error("Host permission changed during activation.");
      const target: Target = { tabId, documentIds: [frame.documentId] };
      // prettier-ignore
      const results = await api.scripting.executeScript({ //NOSONAR(S9382)
        target,
        files: scripts,
      });
      if (results.length !== 1 || !results[0] || results[0].error)
        throw new Error("Instrumentation did not start.");
      instrumented.set(frame.documentId, new URL(frame.url).origin);
    }
  }

  async function change(message: ActivationRequest) {
    if (
      message.type === "activation-begin" ||
      message.type === "activation-cancel"
    ) {
      const patterns = expand(message.pattern);
      if (!patterns.length || !patterns.every(hostScope))
        throw new Error("Unverified activation pattern.");
      for (const pattern of patterns) {
        if (message.type === "activation-begin")
          pending.set(pattern, message.token);
        else if (pending.get(pattern) === message.token)
          pending.delete(pattern);
      }
      return [];
    }
    const settings = await load();
    let removed: Entry | undefined;
    if (message.type === "activation-save") {
      const patterns = expand(message.pattern);
      if (!patterns.length) throw new Error("Invalid activation pattern.");
      let changed = false;
      for (const pattern of patterns) {
        if (message.token && pending.get(pattern) !== message.token) {
          await releaseUnusedGrants(settings, pattern);
          continue;
        }
        pending.delete(pattern);
        failures.delete(pattern);
        const previous = settings.entries.find(
          (entry) => entry.pattern === pattern,
        );
        const entry = previous ?? { pattern };
        if (message.granted !== undefined) entry.denied = !message.granted;
        if (!previous) settings.entries.push(entry);
        changed = true;
      }
      if (changed) await save(settings);
    } else if (message.type === "activation-remove") {
      failures.delete(message.pattern);
      pending.delete(message.pattern);
      removed = settings.entries.find(
        ({ pattern }) => pattern === message.pattern,
      );
      settings.entries = settings.entries.filter(
        ({ pattern }) => pattern !== message.pattern,
      );
      await save(settings);
    }

    const views = await reconcile(settings, message.type === "activation-save");
    if (removed && hostScope(removed.pattern)) {
      await releaseUnusedGrants(settings, removed.pattern);
    }
    return views;
  }

  async function releaseUnusedGrants(
    settings: Settings,
    removedPattern: string,
  ) {
    const needed = [
      ...settings.entries.map(({ pattern }) => pattern),
      ...pending.keys(),
    ]
      .map(hostScope)
      .filter((scope): scope is string => !!scope);
    const { origins = [] } = await api.permissions.getAll();
    for (const grant of origins) {
      if (
        !covers(grant, hostScope(removedPattern) ?? "") ||
        needed.some((pattern) => covers(grant, pattern))
      )
        continue;
      if (
        // prettier-ignore
        !(await api.permissions.remove({ origins: [grant] })) && //NOSONAR(S9382)
        // prettier-ignore
        (await granted(grant)) //NOSONAR(S9382)
      ) {
        throw new Error("Firefox did not release the optional host grant.");
      }
    }
  }

  async function importSites({
    raw,
    confirmed,
  }: SiteImport): Promise<ImportResult> {
    const document = parseFile(raw);
    if ("error" in document) return document;
    const settings = await load();
    const { entries, counts } = mergePatterns(
      settings.entries,
      document.entries,
    );
    // Inspect grants without registering scripts or changing the saved list.
    const additions = await Promise.all(
      entries.slice(settings.entries.length).map(inspectEntry),
    );
    const preview = {
      counts,
      sites: additions.map(({ pattern, status }) => ({
        pattern,
        active: status === "active",
      })),
    };
    if (confirmed !== JSON.stringify(preview)) return { preview };
    if (!counts.imported) return counts;
    const updated = { ...settings, entries };
    await save(updated);
    try {
      const views = await reconcile(updated, true);
      if (views.some((view) => view.status === "failed"))
        return { ...counts, activationFailed: true };
      return counts;
    } catch {
      return { ...counts, activationFailed: true };
    }
  }

  function transfer(message: FileRequest, fromSidebar: boolean) {
    if (!fromSidebar) return;
    return enqueue<string | ImportResult>(() =>
      writer<string | ImportResult>(async () =>
        message.type === "sites-export"
          ? exportFile((await load()).entries)
          : importSites(message),
      ),
    );
  }

  function request(
    message: ActivationRequest,
    existing = false,
  ): Promise<EntryView[]> {
    return enqueue(() =>
      writer(async () =>
        existing ? reconcile(await load(), true) : change(message),
      ),
    );
  }

  async function refresh(connection: Connection) {
    const { tabId, documentId, ready } = connection;
    const frame = await api.webNavigation
      .getFrame({ tabId, frameId: 0 })
      .catch(() => null);
    if (!connections.has(connection)) return;
    if (!frame || frame.documentId !== documentId) {
      ready(undefined);
      return;
    }
    const matches = active.filter((pattern) =>
      matchesDocument(pattern, frame.url),
    );
    if (
      !matches.length ||
      !(await hasCaptureGrant(frame.url).catch(() => false))
    ) {
      ready(undefined);
      return;
    }
    if (!connection.loaded) {
      try {
        const results = await api.scripting.executeScript({
          target: { tabId, documentIds: [documentId] },
          files: captureFiles,
        });
        if (results.length !== 1 || !results[0] || results[0].error)
          throw new Error("Capture tools did not load.");
        connection.loaded = true;
      } catch {
        ready(undefined);
        const current = await api.webNavigation
          .getFrame({ tabId, frameId: 0 })
          .catch(() => null);
        if (current?.documentId === documentId && current.url === frame.url) {
          for (const pattern of matches) failures.add(pattern);
          // Keep the failure visible even if no sidebar was open during dispatch.
          reportFailure();
        }
        return;
      }
    }
    if (!connections.has(connection)) return;
    if (!(await hasCaptureGrant(frame.url).catch(() => false))) {
      ready(undefined);
      return;
    }
    const current = await api.webNavigation
      .getFrame({ tabId, frameId: 0 })
      .catch(() => null);
    if (connections.has(connection))
      ready(
        current?.documentId === documentId && current.url === frame.url
          ? frame.url
          : undefined,
      );
  }

  function navigate(tabId: number) {
    const gates = [...connections].filter((gate) => gate.tabId === tabId);
    if (!gates.length) return Promise.resolve();
    return enqueue(async () => {
      await Promise.all(gates.map(refresh));
    });
  }

  function connect(
    url: string,
    documentId: string,
    stop: () => void,
    ready: (url?: string) => void,
    tabId: number,
  ) {
    const connection = {
      url: new URL(url).origin,
      documentId,
      tabId,
      stop,
      ready,
      loaded: false,
    };
    connections.add(connection);
    instrumented.set(documentId, connection.url);
    void enqueue(async () => {
      if (!connections.has(connection)) return;
      if (
        active.some((pattern) =>
          matchesDocument(hostScope(pattern)!, connection.url),
        )
      )
        await refresh(connection);
      else await reconcile(await load(), false);
    }).catch(stop);
    return () => {
      connections.delete(connection);
      if (![...connections].some((item) => item.documentId === documentId))
        instrumented.delete(documentId);
    };
  }

  async function hasSiteGrant(url: string, forCapture = false) {
    const { entries } = await load();
    for (const { pattern } of entries) {
      const scope = hostScope(pattern);
      if (
        scope &&
        (!forCapture || !failures.has(pattern)) &&
        matchesDocument(pattern, url) &&
        (await granted(scope))
      )
        return true;
    }
    return false;
  }

  const hasCaptureGrant = (url: string) => hasSiteGrant(url, true);

  async function authorizedUrl(sender: Sender, expected: string | undefined) {
    const tabId = sender.tab?.id;
    const documentId = sender.documentId;
    if (
      tabId === undefined ||
      sender.frameId !== 0 ||
      !documentId ||
      !sender.url ||
      !expected ||
      !URL.canParse(sender.url) ||
      !URL.canParse(expected) ||
      new URL(sender.url).origin !== new URL(expected).origin ||
      !(await hasCaptureGrant(expected))
    )
      return undefined;
    const frame = await api.webNavigation.getFrame({ tabId, frameId: 0 });
    return frame?.documentId === documentId && frame.url === expected
      ? frame.url
      : undefined;
  }

  function capture<T>(
    sender: Sender,
    operation: (authorize: () => Promise<boolean>) => Promise<T>,
  ) {
    return enqueue(() =>
      operation(async () => !!(await authorizedUrl(sender, sender.url))),
    );
  }

  // Firefox keeps MessageSender.url at injection time across history updates.
  // The draft identifies the expected route. Only the live frame supplies provenance.
  function capturePage<T>(
    sender: Sender,
    expected: string | undefined,
    operation: (url: string, authorize: () => Promise<boolean>) => Promise<T>,
  ) {
    return enqueue(async () => {
      const current = await authorizedUrl(sender, expected);
      if (!current) throw new Error("Capture is not authorized.");
      return operation(
        current,
        async () => !!(await authorizedUrl(sender, current)),
      );
    });
  }

  return {
    transfer,
    request,
    connect,
    navigate,
    capture,
    capturePage,
    hasCaptureGrant,
    hasSiteGrant,
  };
}
