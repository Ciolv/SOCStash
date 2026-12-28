// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { afterEach, expect, it, vi } from "vitest";
import { createCoordinator } from "../../src/SOCStash.Browser.Firefox/scripts/activation/coordinator";
import type { FirefoxApi } from "../../src/SOCStash.Browser.Firefox/scripts/activation/firefox";
import { fieldSuggestions } from "../../src/SOCStash.Browser.Firefox/scripts/capture/field-suggestions";
import { createStashRetention } from "../../src/SOCStash.Browser.Firefox/scripts/stashes/retention";
import {
  backgroundOrder,
  suggestKeys,
  type dispatch,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/store";

vi.mock("../../src/SOCStash.Browser.Firefox/scripts/stashes/store", () => ({
  backgroundOrder: vi.fn(async () => () => Int32Array.of(0, 1, 2)),
  suggestKeys: vi.fn(),
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

function fixture() {
  const url = "https://logs.example/case/1";
  const tab = { id: 1, active: true, windowId: 3, url };
  const frame = { documentId: "doc", url };
  const sender = { id: "unit", tab, frameId: 0, ...frame };
  const message = {
    type: "field-suggestions" as const,
    prefix: "ho",
    sourceUrl: url,
  };
  const grant = { enabled: true };
  const group = { id: "logs", pattern: "logs.example" };
  const api = {
    runtime: { id: "unit" },
    permissions: { contains: async () => grant.enabled },
    storage: {
      local: {
        get: async () => ({
          siteActivation: { entries: [{ pattern: "https://logs.example/*" }] },
          socstashSettings: {
            groups: [
              { ...group },
              { id: "unused", pattern: "https://unused.test/*" },
            ],
          },
        }),
      },
    },
    webNavigation: { getFrame: async () => frame },
    tabs: { get: async () => tab },
    windows: { getCurrent: async () => ({ id: 3, focused: true }) },
  } as unknown as FirefoxApi;
  vi.stubGlobal("browser", api);
  const state = {
    activeId: "here",
    stashes: [
      {
        id: "here",
        creationUrl: url,
        pairs: [{ key: "host", value: "private" }],
      },
      {
        id: "there",
        creationUrl: "https://other.example/",
        pairs: [{ key: "host.other", value: "secret" }],
      },
    ],
  };
  const apply = vi.fn(async (_command, authorize) => {
    if (!(await authorize())) throw new Error("Unauthorized");
    return { state };
  });
  const retention = createStashRetention(
    api.storage.local,
    apply as unknown as typeof dispatch,
    vi.fn(),
  );
  const coordinator = createCoordinator(api);
  return {
    state,
    grant,
    frame,
    tab,
    group,
    message,
    sender,
    apply,
    lookup: () =>
      fieldSuggestions(api, coordinator, retention, sender, message),
  };
}

it("rejects foreign, blank, stale and cross-group lookups without disclosing keys", async () => {
  const { state, message, sender, apply, lookup } = fixture();
  sender.id = "foreign";
  expect(await lookup()).toEqual([]);
  sender.id = "unit";
  message.prefix = " ";
  expect(await lookup()).toEqual([]);
  message.prefix = "ho";
  sender.documentId = "old";
  expect(await lookup()).toEqual([]);
  expect(apply).not.toHaveBeenCalled();
  sender.documentId = "doc";
  state.activeId = "there";
  expect(await lookup()).toEqual([]);
  expect(suggestKeys).not.toHaveBeenCalled();
});

it.each(["revocation", "replacement", "route", "background", "regroup"])(
  "withholds late results on %s",
  async (change) => {
    const { grant, frame, tab, group, lookup } = fixture();
    vi.mocked(suggestKeys).mockImplementation(async () => {
      if (change === "revocation") grant.enabled = false;
      if (change === "replacement") frame.documentId = "new";
      if (change === "route") frame.url += "/new";
      if (change === "background") tab.active = false;
      if (change === "regroup") group.pattern = "other.example";
      return ["host"];
    });
    expect(await lookup()).toEqual([]);
    expect(suggestKeys).toHaveBeenCalledWith(["host"], "ho");
  },
);

it("withholds suggestions when the background cannot resolve group precedence", async () => {
  const { lookup, apply } = fixture();
  vi.mocked(backgroundOrder).mockRejectedValueOnce(
    new Error("runtime unavailable"),
  );
  expect(await lookup()).toEqual([]);
  expect(apply).not.toHaveBeenCalled();
  expect(suggestKeys).not.toHaveBeenCalled();
});
