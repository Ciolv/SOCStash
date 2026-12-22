// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expect, it } from "vitest";
import {
  groupLabel,
  saveGroup,
  type Settings,
} from "../../src/SOCStash.Firefox/scripts/stashes/groups";
import { planSettings } from "../../src/SOCStash.Firefox/scripts/stashes/language-transfer";

it("keeps compact switcher labels and identifies the site in conflict feedback", () => {
  const group = { id: "a", alias: "Lab", pattern: "lab.example" };
  expect(groupLabel([group], group)).toBe("Lab");
  expect(() => saveGroup([group], "", "lab.example", "")).toThrow(
    "Lab (lab.example)",
  );
});

it("shows each affected pattern once when reviewing pool changes", () => {
  const settings: Settings = {
    version: 1,
    mode: "all",
    selected: "",
    groups: ["Lab", "Lab", "Desk", undefined].map((alias, index) => ({
      id: String(index),
      alias,
      pattern: "site" + index + ".example",
      poolId: "p",
    })),
    pools: [{ id: "p", name: "Pool", members: [], defaultId: null }],
  };
  const incoming = {
    ...settings,
    groups: [],
    pools: [{ id: "p", name: "Edited", members: [], defaultId: null }],
  };
  const plan = planSettings(settings, incoming, new Map(), []);
  expect(plan.review.rows[0].affected).toEqual([
    "Lab (site0.example)",
    "Lab (site1.example)",
    "Desk (site2.example)",
    "site3.example",
  ]);
});
