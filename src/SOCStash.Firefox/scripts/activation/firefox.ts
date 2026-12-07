// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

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

type Tab = { id?: number; url?: string };
type Sender = { url?: string; documentId?: string; tab?: Tab };
type Port = {
  name: string;
  sender?: Sender;
  disconnect(): void;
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
    onChanged: {
      addListener(
        listener: (changes: Record<string, unknown>, area: string) => void,
      ): void;
    };
  };
  tabs: {
    query(query: { active?: boolean; currentWindow?: boolean }): Promise<Tab[]>;
  };
  webNavigation: {
    getFrame(target: {
      tabId: number;
      frameId: 0;
    }): Promise<{ documentId: string; url: string } | null>;
  };
  runtime: {
    onStartup: Signal;
    onInstalled: Signal;
    onConnect: { addListener(listener: (port: Port) => void): void };
    onMessage: {
      addListener(
        listener: (
          message: ActivationRequest,
        ) => Promise<EntryView[]> | undefined,
      ): void;
    };
    sendMessage(message: ActivationRequest): Promise<EntryView[]>;
    connect(options: { name: string }): Port;
  };
  i18n: { getMessage(key: string): string };
  sidebarAction: { open(): Promise<void> };
}

declare global {
  const browser: FirefoxApi;
}
