// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import {
  resumeKey,
  validResumeMinutes,
  defaultResumeSettings,
  type ResumeSettings,
} from "./time-settings.js";
import { createOperationQueue } from "../operation-queue.js";
import type {
  FirefoxApi,
  Port,
  NavigationEvent,
} from "../activation/firefox.js";
import type { createStashRetention } from "./retention.js";

export { translate } from "../activation/controls.js";

export const resumePort = "stash-resume:";
export type ResumeMessage =
  | { type: "resume-hide" }
  | {
      type: "resume-banner";
      token: string;
      label: string;
      count: number;
      activity: string;
    }
  | {
      type: "resume-answer";
      token: string;
      action: "activate" | "later" | "mute" | "dismiss";
    };

type Session = { opened?: string; later: Record<string, number> };
type Trigger = {
  tabId: number;
  until: number;
  url?: string;
  documentId?: string;
  windowId?: number;
  stashId?: string;
};
type Pending = Required<Trigger>;
type Offer = {
  key: string;
  token: string;
  port: Port;
  windowId: number;
  documentId: string;
  id: string;
  until: number;
  url: string;
};
const offerLifetime = 15000;
const sessionKey = (tabId: number) => "resumeTab:" + tabId;

export async function readResumeSettings(
  storage?: FirefoxApi["storage"]["local"],
): Promise<ResumeSettings> {
  if (!storage && (typeof browser === "undefined" || !browser.storage?.local))
    return defaultResumeSettings();
  storage ??= browser.storage.local;
  const saved = (await storage.get(resumeKey))[resumeKey] as
    Partial<ResumeSettings> | undefined;
  const minutes = saved?.minutes;
  return {
    enabled: saved?.enabled !== false,
    minutes: validResumeMinutes(minutes)
      ? minutes
      : defaultResumeSettings().minutes,
    hosts: Array.isArray(saved?.hosts)
      ? saved.hosts.filter((host) => typeof host === "string")
      : [],
  };
}

export async function saveResumeSettings(
  enabled: boolean,
  minutes: number,
  restore?: string,
) {
  if (!validResumeMinutes(minutes)) throw new RangeError();
  await navigator.locks.request(resumeKey, async () => {
    const { hosts } = await readResumeSettings();
    await browser.storage.local.set({
      [resumeKey]: {
        enabled,
        minutes,
        hosts: hosts.filter((item) => item !== restore),
      },
    });
  });
}

export function observeResumeSettings(listener: {
  invokeMethodAsync(name: string): Promise<void>;
}) {
  if (typeof browser === "undefined" || !browser.storage?.onChanged)
    return null;
  const changed = (changes: Record<string, unknown>, area: string) => {
    if (area === "local" && resumeKey in changes)
      void listener.invokeMethodAsync("RefreshResume").catch(() => undefined);
  };
  browser.storage.onChanged.addListener(changed);
  return { dispose: () => browser.storage.onChanged.removeListener?.(changed) };
}

export function observeResume(
  api: FirefoxApi,
  allowed: (url: string) => Promise<boolean>,
  retention: ReturnType<typeof createStashRetention>,
  serialize = createOperationQueue(),
) {
  const sidebars = new Map<number, Port>();
  const pending = new Map<number, Pending>();
  const offers = new Map<number, Offer>();
  const session = api.storage.session;
  let enabled = true;

  function enqueue(action: () => Promise<void>) {
    // Event-page wake-up, delivery and replies must see tab exclusions in order.
    return serialize(action).catch(() => undefined);
  }

  async function load(tabId: number): Promise<Session> {
    const key = sessionKey(tabId);
    const data = (await session.get(key))[key] as Session | undefined;
    return data ?? { later: {} };
  }

  function hide(tabId: number) {
    const offer = offers.get(tabId);
    offers.delete(tabId);
    try {
      offer?.port.postMessage({ type: "resume-hide" });
    } catch {
      /* Port already closed. */
    }
  }

  function clearOffers() {
    for (const id of offers.keys()) hide(id);
  }

  async function current(
    tabId: number,
    {
      documentId,
      url,
      windowId,
      port,
    }: Pick<Offer, "documentId" | "url" | "windowId" | "port">,
  ) {
    if (!enabled) return false;
    const frame = await api.webNavigation.getFrame({ tabId, frameId: 0 });
    if (
      frame?.documentId !== documentId ||
      frame.url !== url ||
      !(await allowed(url))
    )
      return false;
    const tab = await api.tabs.get(tabId);
    return (
      tab.active === true &&
      tab.windowId === windowId &&
      sidebars.get(windowId) === port
    );
  }

  async function eligibleDocument(event: Trigger) {
    const { tabId, until } = event;
    if (!enabled || until <= Date.now()) return;
    const tab = await api.tabs.get(tabId);
    const { windowId } = tab;
    // A commit can reach Firefox before tabs.get reflects the new URL.
    const expectedUrl = event.url ?? tab.url;
    if (
      !tab.active ||
      windowId === undefined ||
      (event.windowId !== undefined && event.windowId !== windowId) ||
      !expectedUrl ||
      !(await allowed(expectedUrl))
    )
      return;
    const frame = await api.webNavigation.getFrame({ tabId, frameId: 0 });
    if (
      !frame ||
      frame.url !== expectedUrl ||
      (event.documentId && event.documentId !== frame.documentId)
    )
      return;
    const { url, documentId } = frame;
    const parsed = URL.parse(url);
    if (!parsed) return;
    const settings = await readResumeSettings(api.storage.local);
    if (!settings.enabled || settings.hosts.includes(parsed.hostname)) return;
    const data = await load(tabId);
    if (data.opened) return;
    return { document: { url, documentId, windowId }, later: data.later };
  }

  function waitForSidebar(match: Pending) {
    const { windowId, until } = match;
    pending.set(windowId, match);
    setTimeout(() => {
      if (pending.get(windowId) === match) pending.delete(windowId);
    }, until - Date.now());
  }

  async function offer(event: Trigger) {
    const eligible = await eligibleDocument(event);
    if (!eligible) return;
    const { document, later } = eligible;
    const { tabId, until, stashId } = event;
    const { url, documentId, windowId } = document;
    const port = sidebars.get(windowId);
    const previous = offers.get(tabId);
    if (
      previous &&
      previous.port === port &&
      previous.url === url &&
      previous.documentId === documentId &&
      previous.until > Date.now()
    )
      return;
    hide(tabId);
    const { offer } = await retention.run({
      type: "stash-offer",
      creationUrl: url,
    });
    if (
      !offer ||
      (later[offer.key] ?? 0) > Date.now() ||
      (stashId !== undefined && stashId !== offer.id) ||
      until <= Date.now()
    )
      return;
    if (!port) {
      if (stashId === undefined)
        waitForSidebar({ ...document, tabId, until, stashId: offer.id });
      return;
    }
    if (!(await current(tabId, { ...document, port })) || until <= Date.now())
      return;
    const token = crypto.randomUUID();
    const label =
      offer.name ??
      api.i18n.getMessage("stashLabel").replace("{0}", String(offer.number));
    port.postMessage({
      type: "resume-banner",
      token,
      label,
      count: offer.count,
      activity: offer.activity,
    });
    setTimeout(() => {
      if (offers.get(tabId)?.token === token) hide(tabId);
    }, offerLifetime);
    offers.set(tabId, {
      token,
      port,
      windowId,
      documentId,
      id: offer.id,
      key: offer.key,
      url,
      until: Date.now() + offerLifetime,
    });
  }

  async function answer(
    port: Port,
    reply: Extract<ResumeMessage, { type: "resume-answer" }>,
  ) {
    const entry = [...offers].find(
      ([, candidate]) =>
        candidate.port === port && candidate.token === reply.token,
    );
    if (!entry) return;
    const [tabId, offer] = entry;
    offers.delete(tabId);
    if (reply.action === "dismiss" || offer.until < Date.now()) return;
    const { url, id } = offer;
    const authorized = async () =>
      (await current(tabId, offer)) && offer.until > Date.now();
    if (!(await authorized())) return;
    const settings = await readResumeSettings(api.storage.local);
    const { hostname } = new URL(url);
    if (!settings.enabled || settings.hosts.includes(hostname)) return;
    if (reply.action === "activate") {
      await retention.run(
        { type: "stash-resume", id, creationUrl: url },
        authorized,
      );
    } else if (reply.action === "later") {
      const data = await load(tabId);
      for (const [key, until] of Object.entries(data.later))
        if (until <= Date.now()) delete data.later[key];
      data.later[offer.key] = Date.now() + settings.minutes * 60000;
      await session.set({ [sessionKey(tabId)]: data });
    } else if (reply.action === "mute") {
      await navigator.locks.request(resumeKey, async () => {
        const latest = await readResumeSettings(api.storage.local);
        if (!latest.hosts.includes(hostname)) latest.hosts.push(hostname);
        await api.storage.local.set({ [resumeKey]: latest });
      });
    }
  }

  function withdraw(tabId: number, history?: NavigationEvent) {
    // A delayed history event can describe the exact location already checked on tab activation.
    const unchanged = (entry?: Offer | Pending) =>
      history?.documentId &&
      history.documentId === entry?.documentId &&
      history.url === entry.url;
    if (!unchanged(offers.get(tabId))) hide(tabId);
    for (const [windowId, event] of pending)
      if (event.tabId === tabId && !unchanged(event)) pending.delete(windowId);
  }

  function committed(event: NavigationEvent) {
    if (event.frameId !== 0) return;
    const until = Date.now() + offerLifetime;
    void enqueue(async () => {
      if (!enabled) return;
      const { tabId, url } = event;
      withdraw(tabId);
      const data = await load(tabId);
      if (data.opened) {
        if (url === "about:blank") return;
        if (new URL(data.opened).href === url) return;
        delete data.opened;
        await session.set({ [sessionKey(tabId)]: data });
      }
      if (!URL.canParse(url) || !/^https?:/.test(url)) return;
      await offer({ ...event, until });
    });
  }

  const activated = ({
    tabId,
    windowId,
  }: {
    tabId: number;
    windowId: number;
  }) => {
    const until = Date.now() + offerLifetime;
    void enqueue(async () => {
      pending.delete(windowId);
      for (const [id, previous] of offers)
        if (previous.windowId === windowId && id !== tabId) hide(id);
      await offer({ tabId, windowId, until });
    });
  };
  const removed = (tabId: number) => {
    void enqueue(async () => {
      withdraw(tabId);
      await session.remove(sessionKey(tabId));
    });
  };
  function navigated(event: NavigationEvent) {
    if (event.frameId !== 0) return;
    void enqueue(async () => {
      withdraw(event.tabId, event);
    });
  }
  function listen(on: boolean) {
    const event = on ? "addListener" : "removeListener";
    api.tabs.onActivated[event](activated);
    api.tabs.onRemoved[event]?.(removed);
    api.webNavigation.onCommitted?.[event](committed);
    api.webNavigation.onHistoryStateUpdated?.[event](navigated);
    api.webNavigation.onReferenceFragmentUpdated?.[event](navigated);
  }
  async function refresh() {
    const settings = await readResumeSettings(api.storage.local);
    if (enabled !== settings.enabled) {
      enabled = settings.enabled;
      listen(enabled);
      pending.clear();
    }
    const unavailable = async (url: string) =>
      !enabled ||
      settings.hosts.includes(new URL(url).hostname) ||
      !(await allowed(url));
    for (const [id, offer] of offers)
      if (await unavailable(offer.url)) hide(id);
    for (const [windowId, match] of pending)
      if (await unavailable(match.url)) pending.delete(windowId);
  }

  listen(true);
  void enqueue(refresh);

  return {
    clearOffers,
    refresh: () => enqueue(refresh),
    connect(port: Port, windowId: number) {
      sidebars.set(windowId, port);
      port.onMessage.addListener((message) => {
        if (enabled && message.type === "resume-answer")
          void enqueue(() => answer(port, message));
      });
      port.onDisconnect.addListener(() => {
        if (sidebars.get(windowId) === port) sidebars.delete(windowId);
        for (const [id, offer] of offers)
          if (offer.port === port) offers.delete(id);
      });
      void enqueue(async () => {
        if (!enabled || sidebars.get(windowId) !== port) return;
        const event = pending.get(windowId);
        pending.delete(windowId);
        if (event) await offer(event);
      });
    },
    async open(options: { windowId: number; active: boolean; url: string }) {
      // Queue the create call itself so early activation and commit events cannot race its returned ID.
      let opened = false;
      await enqueue(async () => {
        const tab = await api.tabs.create(options);
        opened = true;
        if (tab.id !== undefined)
          await session.set({
            [sessionKey(tab.id)]: { opened: options.url, later: {} },
          });
      });
      return opened;
    },
  };
}
