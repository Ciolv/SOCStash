// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import type { PairEditorMessage } from "../stashes/pair-session.js";
import type { RenameMessage, RenameReply } from "../stashes/rename-session.js";
import type { RetentionRequest } from "../stashes/retention.js";
import type {
  ShortcutMessage,
  ShortcutPortMessage,
} from "../stashes/shortcut.js";
import type { UrlEditorMessage } from "../stashes/url-session.js";
import type { UrlTabRequest } from "../stashes/url-tab.js";
import type { StashRequest } from "../stashes/store.js";
import type { Entry, EntryStatus } from "./plan.js";

export type FeedbackOutcome = "success" | "notice" | "error";
export type EntryView = Entry & { status: EntryStatus };
export type SiteImport = {
  type: "sites-import";
  raw: string;
  confirmed?: string;
};
export type FileRequest = SiteImport | { type: "sites-export" };
type ToolbarRequest = {
  type: "toolbar-enable" | "toolbar-inspect";
  pattern: string;
  tabId: number;
};
export type ActivationRequest =
  | { type: "activation-list" }
  | {
      type: "activation-begin" | "activation-cancel";
      pattern: string;
      token: string;
    }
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
  runAt: "document_idle";
};

export type RegisteredScript = {
  id: string;
  matches?: string[];
  js?: string[];
  css?: string[];
  excludeMatches?: string[];
  persistAcrossSessions?: boolean;
  allFrames?: boolean;
  matchOriginAsFallback?: boolean;
  runAt?: string;
  world?: string;
};

export type Tab = {
  title?: string;
  status?: string;
  id?: number;
  url?: string;
  windowId?: number;
  active?: boolean;
};
export type Sender = {
  url?: string;
  documentId?: string;
  tab?: Tab;
  frameId?: number;
  id?: string;
};
type Appearance = import("./theme.js").Appearance;
type ToastPosition = import("./theme.js").ToastPosition;
export type CapturePreference =
  | { type: "capture-position"; position: ToastPosition }
  | { type: "capture-theme"; theme: Appearance };
type PortMessage =
  | { type: "refresh-fields" }
  | import("../stashes/resume.js").ResumeMessage
  | {
      type: "capture-ready";
      url: string;
      theme: Appearance;
      position: ToastPosition;
    }
  | { type: "page-feedback"; text: string; outcome: FeedbackOutcome }
  | CapturePreference
  | { type: "capture-stop" | "capture-idle" | "capture-check" }
  | RenameMessage
  | RenameReply
  | PairEditorMessage
  | UrlEditorMessage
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

type Signal = {
  addListener(listener: () => void): void;
  removeListener?(listener: () => void): void;
};
type StorageChanged = (changes: Record<string, unknown>, area: string) => void;
type TabActivated = (info: { tabId: number; windowId: number }) => void;
type TabUpdated = (
  tabId: number,
  change: { url?: string; status?: string },
  tab: Tab,
) => void;

type NavigationSignal = {
  addListener(listener: (event: NavigationEvent) => void): void;
  removeListener(listener: (event: NavigationEvent) => void): void;
};
export type NavigationEvent = {
  tabId: number;
  frameId: number;
  url: string;
  documentId?: string;
};

export interface FirefoxApi {
  browserSettings?: {
    overrideContentColorScheme?: {
      get(details: Record<string, never>): Promise<{ value: string }>;
      onChange: {
        addListener(listener: (setting: { value: string }) => void): void;
      };
    };
  };
  permissions: {
    getAll(): Promise<{ origins?: string[] }>;
    contains(query: { origins: string[] }): Promise<boolean>;
    request(query: { origins: string[] }): Promise<boolean>;
    remove(query: { origins: string[] }): Promise<boolean>;
    onAdded: {
      removeListener?(listener: () => void): void;
      addListener(listener: (added?: { origins?: string[] }) => void): void;
    };
    onRemoved: Signal;
  };
  scripting: {
    getRegisteredContentScripts(): Promise<RegisteredScript[]>;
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
      addListener(listener: StorageChanged): void;
      removeListener?(listener: StorageChanged): void;
    };
  };
  windows: { getCurrent(): Promise<{ id?: number; focused?: boolean }> };
  tabs: {
    get(tabId: number): Promise<Tab>;
    query(query: {
      active?: boolean;
      currentWindow?: boolean;
      windowId?: number;
    }): Promise<Tab[]>;
    create(options: {
      windowId: number;
      active: boolean;
      url: string;
    }): Promise<Tab>;
    onRemoved: {
      addListener(listener: (tabId: number) => void): void;
      removeListener?(listener: (tabId: number) => void): void;
    };
    onUpdated: {
      addListener(listener: TabUpdated): void;
      removeListener(listener: TabUpdated): void;
    };
    onActivated: {
      addListener(listener: TabActivated): void;
      removeListener(listener: TabActivated): void;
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
    onCommitted?: NavigationSignal;
    onReferenceFragmentUpdated?: NavigationSignal;
    onHistoryStateUpdated?: NavigationSignal;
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
            | FileRequest
            | ToolbarRequest
            | ActivationRequest
            | import("../capture/field-suggestions.js").FieldRequest
            | import("../capture/insights.js").Observation
            | StashRequest
            | UrlTabRequest
            | ShortcutMessage
            | RetentionRequest
            | { type: "stash-changed" | "activation-failed" }
            | {
                type:
                  | "take-rename-recovery"
                  | "take-url-recovery"
                  | "take-pair-recovery";
                windowId: number;
              },
          sender: Sender,
        ) => Promise<unknown> | void,
      ): void;
      removeListener(listener: (message: { type: string }) => void): void;
    };
    sendMessage(
      message: ToolbarRequest & { type: "toolbar-enable" },
    ): Promise<void>;
    sendMessage(message: { type: "sites-export" }): Promise<string>;
    sendMessage(
      message: SiteImport,
    ): Promise<import("./allowlist.js").ImportResult>;
    sendMessage(
      message:
        ActivationRequest | (ToolbarRequest & { type: "toolbar-inspect" }),
    ): Promise<EntryView[]>;
    sendMessage(
      message:
        | import("../capture/field-suggestions.js").FieldRequest
        | import("../capture/insights.js").Observation
        | StashRequest
        | UrlTabRequest
        | ShortcutMessage
        | RetentionRequest
        | { type: "stash-changed" | "activation-failed" }
        | {
            type:
              | "take-rename-recovery"
              | "take-url-recovery"
              | "take-pair-recovery";
            windowId: number;
          },
    ): Promise<unknown>;
    connect(options: { name: string }): Port;
  };
  i18n: { getMessage(key: string, substitutions?: string): string };
  sidebarAction: { open(): Promise<void> };
}

declare global {
  const browser: FirefoxApi;
}
