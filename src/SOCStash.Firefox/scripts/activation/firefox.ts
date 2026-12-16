// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import type { RenameMessage, RenameReply } from "../stashes/rename-session.js";
import type { RetentionRequest } from "../stashes/retention.js";
import type {
  ShortcutMessage,
  ShortcutPortMessage,
} from "../stashes/shortcut.js";
import type { StashRequest } from "../stashes/store.js";
import type { Entry, EntryStatus } from "./plan.js";

export type EntryView = Entry & { status: EntryStatus };
export type ActivationRequest =
  | { type: "activation-list" }
  | { type: "activation-begin"; pattern: string; token: string }
  | {
      type: "activation-save";
      pattern: string;
      granted?: boolean;
      token?: string;
    }
  | { type: "activation-remove"; pattern: string };

export type Target = { tabId: number; documentIds: string[] };
export type Registration = {
  id: string;
  matches: string[];
  js: string[];
  persistAcrossSessions: false;
  allFrames: false;
};

export type Tab = { id?: number; url?: string; windowId?: number };
export type Sender = {
  url?: string;
  documentId?: string;
  tab?: Tab;
  frameId?: number;
  id?: string;
};
type PortMessage =
  | { type: "capture-ready" | "capture-stop" }
  | RenameMessage
  | RenameReply
  | ShortcutPortMessage;
export type Port = {
  name: string;
  sender?: Sender;
  disconnect(): void;
  postMessage(message: PortMessage): void;
  onMessage: {
    addListener(listener: (message: PortMessage) => void): void;
  };
  onDisconnect: { addListener(listener: () => void): void };
};

type Signal = { addListener(listener: () => void): void };

export interface FirefoxApi {
  permissions: {
    getAll(): Promise<{ origins?: string[] }>;
    contains(query: { origins: string[] }): Promise<boolean>;
    request(query: { origins: string[] }): Promise<boolean>;
    remove(query: { origins: string[] }): Promise<boolean>;
    onAdded: Signal;
    onRemoved: Signal;
  };
  scripting: {
    getRegisteredContentScripts(): Promise<{ id: string }[]>;
    registerContentScripts(scripts: Registration[]): Promise<void>;
    unregisterContentScripts(filter: { ids: string[] }): Promise<void>;
    executeScript(injection: {
      target: Target;
      files: string[];
    }): Promise<{ error?: unknown }[]>;
  };
  storage: {
    local: {
      get(key: string): Promise<Record<string, unknown>>;
      set(data: Record<string, unknown>): Promise<void>;
    };
    session: FirefoxApi["storage"]["local"] & {
      remove(key: string): Promise<void>;
    };
    onChanged: {
      addListener(
        listener: (changes: Record<string, unknown>, area: string) => void,
      ): void;
    };
  };
  windows: { getCurrent(): Promise<{ id?: number }> };
  tabs: {
    query(query: {
      active?: boolean;
      currentWindow?: boolean;
      windowId?: number;
    }): Promise<Tab[]>;
    onRemoved: { addListener(listener: (tabId: number) => void): void };
    onActivated: {
      addListener(
        listener: (info: { tabId: number; windowId: number }) => void,
      ): void;
    };
  };
  commands: {
    getAll(): Promise<{ name?: string; shortcut?: string }[]>;
    onCommand: {
      addListener(listener: (name: string, tab: Tab) => void): void;
    };
    onChanged: Signal;
  };
  webNavigation: {
    onBeforeNavigate: {
      addListener(
        listener: (details: { tabId: number; frameId: number }) => void,
      ): void;
    };
    getFrame(target: {
      tabId: number;
      frameId: 0;
    }): Promise<{ documentId: string; url: string } | null>;
  };
  runtime: {
    onStartup: Signal;
    onInstalled: Signal;
    onConnect: { addListener(listener: (port: Port) => void): void };
    id: string;
    getURL(path: string): string;
    onMessage: {
      addListener(
        listener: (
          message:
            | ActivationRequest
            | StashRequest
            | ShortcutMessage
            | RetentionRequest
            | { type: "stash-changed" }
            | { type: "take-rename-recovery"; windowId: number },
          sender: Sender,
        ) => Promise<unknown> | void,
      ): void;
      removeListener(listener: (message: { type: string }) => void): void;
    };
    sendMessage(message: ActivationRequest): Promise<EntryView[]>;
    sendMessage(
      message:
        | StashRequest
        | ShortcutMessage
        | RetentionRequest
        | { type: "stash-changed" }
        | { type: "take-rename-recovery"; windowId: number },
    ): Promise<unknown>;
    connect(options: { name: string }): Port;
  };
  i18n: { getMessage(key: string, substitutions?: string): string };
  sidebarAction: { open(): Promise<void> };
}

declare global {
  const browser: FirefoxApi;
}
