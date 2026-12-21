// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import type {
  ActivationRequest,
  FileRequest,
  EntryView,
  FirefoxApi,
  Sender,
  Target,
} from "./firefox.js";
import {
  covers,
  matchesDocument,
  parsePattern,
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

type Settings = { entries: Entry[]; pending: Record<string, string> };
type Connection = { url: string; documentId: string; stop: () => void };
const settingsKey = "siteActivation";
const scripts = ["js/capture/detection.js", "js/activation/instrumentation.js"];
export const instrumentationPort = "site-instrumentation";

export function createCoordinator(api: FirefoxApi) {
  let queue: Promise<unknown> = Promise.resolve();
  let active: string[] = [];
  const connections = new Set<Connection>();
  const instrumented = new Set<string>();
  const failures = new Set<string>();

  async function load(): Promise<Settings> {
    const data = await api.storage.local.get(settingsKey);
    const saved = data[settingsKey] as Partial<Settings> | undefined;
    return { entries: saved?.entries ?? [], pending: saved?.pending ?? {} };
  }

  async function save(settings: Settings) {
    await api.storage.local.set({ [settingsKey]: settings });
  }

  async function granted(pattern: string) {
    return api.permissions.contains({ origins: [pattern] });
  }

  function disconnectUncovered(patterns: string[]) {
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
    const hasGrant =
      Boolean(parsePattern(pattern)?.exact) && (await granted(pattern));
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
          },
        ]);
      }
      if (existingDocuments) await activateOpenDocuments(pattern);
    } catch {
      failures.add(pattern);
      entry.status = "failed";
      const registrations = await api.scripting.getRegisteredContentScripts();
      if (registrations.some((registration) => registration.id === id))
        await unregister([id]);
    }
  }

  async function reconcile(settings: Settings, existingDocuments: boolean) {
    const [views, previous] = await Promise.all([
      Promise.all(settings.entries.map(inspectEntry)),
      api.scripting.getRegisteredContentScripts(),
    ]);
    for (const entry of views) {
      if (entry.status !== "active") failures.delete(entry.pattern);
      if (failures.has(entry.pattern)) entry.status = "failed";
    }
    const desired = views.filter(({ status }) => status === "active");
    const previousIds = new Set(previous.map(({ id }) => id));
    const desiredIds = new Set(
      desired.map(({ pattern }) => registrationId(pattern)),
    );

    await unregister([...previousIds].filter((id) => !desiredIds.has(id)));
    active = desired.map(({ pattern }) => pattern);
    disconnectUncovered(active);
    // Overlapping patterns can target the same document. Apply each before checking the next.
    for (const entry of desired) {
      // prettier-ignore
      await applyEntry( //NOSONAR(S9382)
        entry,
        previousIds.has(registrationId(entry.pattern)),
        existingDocuments,
      );
    }
    active = desired
      .filter(({ status }) => status === "active")
      .map(({ pattern }) => pattern);
    disconnectUncovered(active);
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
        !frame?.documentId ||
        !matchesDocument(pattern, frame.url) ||
        instrumented.has(frame.documentId)
      )
        continue;
      // prettier-ignore
      if (!(await granted(pattern))) //NOSONAR(S9382)
        throw new Error("Host permission changed during activation.");
      const target: Target = { tabId, documentIds: [frame.documentId] };
      // prettier-ignore
      const results = await api.scripting.executeScript({ //NOSONAR(S9382)
        target,
        files: scripts,
      });
      if (results.length !== 1 || results[0].error)
        throw new Error("Instrumentation did not start.");
      instrumented.add(frame.documentId);
    }
  }

  async function change(message: ActivationRequest) {
    const settings = await load();
    let removed: Entry | undefined;
    if (message.type === "activation-begin") {
      const parsed = parsePattern(message.pattern);
      if (!parsed?.exact) throw new Error("Unverified activation pattern.");
      settings.pending[parsed.pattern] = message.token;
      await save(settings);
      return [];
    } else if (message.type === "activation-save") {
      const parsed = parsePattern(message.pattern);
      if (!parsed) throw new Error("Invalid activation pattern.");
      const { pattern } = parsed;
      if (message.token && settings.pending[pattern] !== message.token) {
        await releaseUnusedGrants(settings, pattern);
        return reconcile(settings, false);
      }
      delete settings.pending[pattern];
      failures.delete(pattern);
      const previous = settings.entries.find(
        (entry) => entry.pattern === pattern,
      );
      const entry = {
        pattern,
        denied:
          message.granted === undefined ? previous?.denied : !message.granted,
      };
      settings.entries = [
        ...settings.entries.filter((item) => item.pattern !== pattern),
        entry,
      ];
      await save(settings);
    } else if (message.type === "activation-remove") {
      failures.delete(message.pattern);
      delete settings.pending[message.pattern];
      removed = settings.entries.find(
        ({ pattern }) => pattern === message.pattern,
      );
      settings.entries = settings.entries.filter(
        ({ pattern }) => pattern !== message.pattern,
      );
      await save(settings);
    }

    const views = await reconcile(settings, message.type === "activation-save");
    if (removed && parsePattern(removed.pattern)?.exact) {
      await releaseUnusedGrants(settings, removed.pattern);
    }
    return views;
  }

  async function releaseUnusedGrants(
    settings: Settings,
    removedPattern: string,
  ) {
    const needed = [
      ...settings.entries
        .map(({ pattern }) => pattern)
        .filter((pattern) => parsePattern(pattern)?.exact),
      ...Object.keys(settings.pending),
    ];
    const { origins = [] } = await api.permissions.getAll();
    for (const grant of origins) {
      if (
        !covers(grant, removedPattern) ||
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

  async function importSites(raw: string): Promise<ImportResult> {
    const document = parseFile(raw);
    if ("error" in document) return document;
    const settings = await load();
    const { entries, counts } = mergePatterns(
      settings.entries,
      document.entries,
    );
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

  function enqueue<T>(operation: () => Promise<T>) {
    const result = queue.then(operation);
    queue = result.catch(() => undefined);
    return result;
  }

  function transfer(message: FileRequest, fromSidebar: boolean) {
    if (!fromSidebar) return;
    return enqueue<string | ImportResult>(async () =>
      message.type === "sites-export"
        ? exportFile((await load()).entries)
        : importSites(message.raw),
    );
  }

  function request(
    message: ActivationRequest,
    existing = false,
  ): Promise<EntryView[]> {
    return enqueue(async () =>
      existing ? reconcile(await load(), true) : change(message),
    );
  }

  function connect(
    url: string,
    documentId: string,
    stop: () => void,
    ready = () => {},
  ) {
    const connection = { url, documentId, stop };
    connections.add(connection);
    instrumented.add(documentId);
    void request({ type: "activation-list" }).then(
      () => {
        disconnectUncovered(active);
        if (connections.has(connection)) ready();
      },
      () => stop(),
    );
    return () => {
      connections.delete(connection);
      if (![...connections].some((item) => item.documentId === documentId))
        instrumented.delete(documentId);
    };
  }

  async function hasSiteGrant(url: string, forCapture = false) {
    const { entries } = await load();
    let authorized = false;
    for (const { pattern } of entries) {
      if (
        parsePattern(pattern)?.exact &&
        (!forCapture || !failures.has(pattern)) &&
        matchesDocument(pattern, url) &&
        (await granted(pattern))
      ) {
        authorized = true;
        break;
      }
    }
    return authorized;
  }

  const hasCaptureGrant = (url: string) => hasSiteGrant(url, true);

  function capture<T>(
    sender: Sender,
    operation: (authorize: () => Promise<boolean>) => Promise<T>,
  ) {
    const authorize = async () => {
      const tabId = sender.tab?.id;
      const documentId = sender.documentId;
      const frame =
        tabId !== undefined && sender.frameId === 0 && documentId && sender.url
          ? await api.webNavigation.getFrame({ tabId, frameId: 0 })
          : null;
      return (
        frame !== null &&
        frame.documentId === documentId &&
        (await hasCaptureGrant(frame.url))
      );
    };
    return enqueue(() => operation(authorize));
  }

  return { transfer, request, connect, capture, hasCaptureGrant, hasSiteGrant };
}
