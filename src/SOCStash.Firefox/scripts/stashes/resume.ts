// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import type {
  FirefoxApi,
  Port,
  NavigationEvent,
} from "../activation/firefox.js";
import type { createStashRetention } from "./retention.js";

export { translate } from "../activation/controls.js";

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

type Settings = { enabled: boolean; minutes: number; hosts: string[] };
type Session = { opened?: string; later: Record<string, number> };
type Offer = {
  token: string;
  port: Port;
  id: string;
  until: number;
  url: string;
};
const setting = "resumeSettings";
const sessionKey = (tabId: number) => "resumeTab:" + tabId;

export async function readResumeSettings(
  storage?: FirefoxApi["storage"]["local"],
): Promise<Settings> {
  if (!storage && (typeof browser === "undefined" || !browser.storage?.local))
    return { enabled: true, minutes: 10, hosts: [] };
  storage ??= browser.storage.local;
  const saved = (await storage.get(setting))[setting] as
    Partial<Settings> | undefined;
  const minutes = saved?.minutes;
  return {
    enabled: saved?.enabled !== false,
    minutes:
      minutes && Number.isInteger(minutes) && minutes >= 1 && minutes <= 720
        ? minutes
        : 10,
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
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 720)
    throw new RangeError();
  await navigator.locks.request(setting, async () => {
    const { hosts } = await readResumeSettings();
    await browser.storage.local.set({
      [setting]: {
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
    if (area === "local" && setting in changes)
      void listener.invokeMethodAsync("RefreshResume").catch(() => undefined);
  };
  browser.storage.onChanged.addListener(changed);
  return { dispose: () => browser.storage.onChanged.removeListener?.(changed) };
}

export function observeResume(
  api: FirefoxApi,
  allowed: (url: string) => Promise<boolean>,
  retention: ReturnType<typeof createStashRetention>,
  instruments: Map<string, Set<Port>>,
) {
  const pending = new Map<number, NavigationEvent>();
  const offers = new Map<number, Offer>();
  const session = api.storage.session;
  let enabled = true;
  let queue = Promise.resolve();

  function enqueue(action: () => Promise<void>) {
    // Event-page wake-up, delivery and replies must see tab exclusions in order.
    queue = queue.then(action).catch(() => undefined);
    return queue;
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

  async function current(tabId: number, documentId: string, url: string) {
    if (!enabled) return false;
    const frame = await api.webNavigation.getFrame({ tabId, frameId: 0 });
    return (
      frame?.documentId === documentId &&
      frame.url === url &&
      (await allowed(url))
    );
  }

  async function offer(tabId: number, event?: NavigationEvent) {
    if (!enabled) return;
    const tab = await api.tabs.get(tabId);
    if (!tab.url || !(await allowed(tab.url))) return;
    const frame = await api.webNavigation.getFrame({ tabId, frameId: 0 });
    if (
      !frame ||
      frame.url !== tab.url ||
      (event &&
        ((event.documentId && event.documentId !== frame.documentId) ||
          event.url !== frame.url))
    )
      return;
    const port = instruments.get(frame.documentId)?.values().next().value;
    if (!port || port.sender?.tab?.id !== tabId) return;
    pending.delete(tabId);
    const { url, documentId } = frame;
    const parsed = URL.parse(url);
    if (!parsed) return;
    const settings = await readResumeSettings(api.storage.local);
    if (!settings.enabled || settings.hosts.includes(parsed.hostname)) return;
    const data = await load(tabId);
    const key = parsed.hostname + parsed.pathname + parsed.hash;
    if (data.opened || data.later[key] > Date.now()) return;
    const previous = offers.get(tabId);
    if (
      previous?.port === port &&
      previous.url === url &&
      previous.until > Date.now()
    )
      return;
    hide(tabId);
    const { offer } = await retention.run({
      type: "stash-offer",
      creationUrl: url,
    });
    if (!offer || !(await current(tabId, documentId, url))) return;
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
    }, 15000);
    offers.set(tabId, {
      token,
      port,
      id: offer.id,
      url,
      until: Date.now() + 15000,
    });
  }

  async function answer(
    port: Port,
    reply: Extract<ResumeMessage, { type: "resume-answer" }>,
  ) {
    const tabId = port.sender?.tab?.id;
    const documentId = port.sender?.documentId;
    if (tabId === undefined || !documentId) return;
    const offer = offers.get(tabId);
    if (offer?.port !== port || offer.token !== reply.token) return;
    offers.delete(tabId);
    if (reply.action === "dismiss" || offer.until < Date.now()) return;
    const { url, id } = offer;
    const authorized = () => current(tabId, documentId, url);
    if (!(await authorized())) return;
    const settings = await readResumeSettings(api.storage.local);
    const { hostname, pathname, hash } = new URL(url);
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
      data.later[hostname + pathname + hash] =
        Date.now() + settings.minutes * 60000;
      await session.set({ [sessionKey(tabId)]: data });
    } else if (reply.action === "mute") {
      await navigator.locks.request(setting, async () => {
        const latest = await readResumeSettings(api.storage.local);
        if (!latest.hosts.includes(hostname)) latest.hosts.push(hostname);
        await api.storage.local.set({ [setting]: latest });
      });
    }
  }

  function committed(event: NavigationEvent) {
    if (event.frameId !== 0) return;
    return enqueue(async () => {
      if (!enabled) return;
      const { tabId, url } = event;
      hide(tabId);
      pending.delete(tabId);
      const data = await load(tabId);
      if (data.opened) {
        if (url === "about:blank") return;
        if (new URL(data.opened).href === url) return;
        delete data.opened;
        await session.set({ [sessionKey(tabId)]: data });
      }
      if (!URL.canParse(url) || !/^https?:/.test(url) || !(await allowed(url)))
        return;
      pending.set(tabId, event);
      // A late reconnect or a newly granted site is not a new navigation.
      setTimeout(() => {
        if (pending.get(tabId) === event) pending.delete(tabId);
      }, 15000);
      await offer(tabId, event);
    });
  }

  const activated = ({ tabId }: { tabId: number }) =>
    enqueue(() => offer(tabId));
  const removed = (tabId: number) =>
    enqueue(async () => {
      pending.delete(tabId);
      offers.delete(tabId);
      await session.remove(sessionKey(tabId));
    });
  function navigated({ tabId, frameId }: NavigationEvent) {
    if (frameId !== 0) return;
    return enqueue(async () => {
      pending.delete(tabId);
      hide(tabId);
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
    for (const [id, offer] of offers)
      if (!enabled || settings.hosts.includes(new URL(offer.url).hostname))
        hide(id);
  }

  listen(true);
  void enqueue(refresh);

  return {
    clearOffers,
    refresh: () => enqueue(refresh),
    connect(port: Port) {
      const tabId = port.sender?.tab?.id;
      if (tabId === undefined) return;
      port.onMessage.addListener((message) => {
        if (enabled && message.type === "resume-answer")
          void enqueue(() => answer(port, message));
      });
      port.onDisconnect.addListener(() => {
        if (offers.get(tabId)?.port === port) offers.delete(tabId);
      });
      if (enabled)
        void enqueue(async () => {
          const event = pending.get(tabId);
          if (event) await offer(tabId, event);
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
