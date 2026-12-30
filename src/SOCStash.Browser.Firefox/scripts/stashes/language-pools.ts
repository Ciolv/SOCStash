// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

export type Pool = {
  id: string;
  name: string;
  members: string[];
  defaultId: string | null;
};

export type PoolNotice = { key: string; args: string[] };
export type PoolSettings = { pools?: Pool[]; groups: { poolId?: string }[] };

function validId(id: unknown): id is string {
  return typeof id === "string" && id.trim().length > 0;
}

export class BadPool extends Error {}

export function parsePools(input: unknown): Pool[] {
  if (input === undefined) return [];
  if (!Array.isArray(input)) throw new BadPool();
  const names = new Map<string, number>();
  const ids = new Map<string, number>();
  return input.map((item, index) => {
    if (
      !item ||
      typeof item !== "object" ||
      Object.keys(item).some(
        (key) => !["id", "name", "members", "defaultId"].includes(key),
      )
    )
      throw new BadPool();
    const { id, name, members, defaultId } = item as Pool;
    if (
      !validId(id) ||
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 64 ||
      /[\r\n\v\f\u0085\u2028\u2029]/.test(name) ||
      !Array.isArray(members) ||
      !members.every(validId) ||
      new Set(members).size !== members.length ||
      (defaultId !== null && !members.includes(defaultId))
    )
      throw new BadPool();
    const key = name.trim().toUpperCase();
    const conflict = ids.get(id) ?? names.get(key);
    if (conflict !== undefined) {
      const field = ids.has(id) ? id : name.trim();
      throw new BadPool(
        field + " (" + (conflict + 1) + ", " + (index + 1) + ")",
      );
    }
    names.set(key, index);
    ids.set(id, index);
    return { id, name: name.trim(), members, defaultId };
  });
}

export function cleanPools(saved: Pool[], registered: string[]) {
  const notices: PoolNotice[] = [];
  const pools = saved.map((pool) => {
    const removed = pool.members.filter((id) => !registered.includes(id));
    if (!removed.length) return pool;
    const members = pool.members.filter((id) => registered.includes(id));
    let defaultId = pool.defaultId;
    let key = "poolRemoved";
    if (defaultId && removed.includes(defaultId)) {
      defaultId = members.length === 1 ? (members[0] ?? null) : null;
      key = defaultId ? "poolReplaced" : "poolCleared";
    }
    notices.push({
      key,
      args: [pool.name, removed.join(", "), defaultId ?? ""],
    });
    return { ...pool, members, defaultId };
  });
  return { pools, notices };
}

function samePool(a: Pool, b: Pool) {
  return (
    a.name === b.name &&
    a.defaultId === b.defaultId &&
    a.members.length === b.members.length &&
    a.members.every((id) => b.members.includes(id))
  );
}

export function editPools(
  settings: PoolSettings,
  original: Pool | null,
  next: Pool | null,
  registered: string[],
) {
  const pools = [...(settings.pools ?? [])];
  const index = pools.findIndex((p) => p.id === original?.id);
  const current = pools[index];
  if (original && (!current || !samePool(current, original)))
    throw new BadPool();
  if (next) {
    if (
      (original && original.id !== next.id) ||
      next.members.some((id) => !registered.includes(id)) ||
      (next.members.length && !next.defaultId)
    )
      throw new BadPool();
    pools[index < 0 ? pools.length : index] = next;
  } else if (original) {
    pools.splice(index, 1);
    for (const group of settings.groups)
      if (group.poolId === original.id) delete group.poolId;
  }
  settings.pools = parsePools(pools);
}

export type Decision = "override" | "skip";
type PlanRow = {
  incoming: Pool;
  existing?: Pool;
  collision?: Pool;
  action: "reuse" | "update" | "add" | "collision" | "choose";
  decision?: Decision;
};

export function mergePools(
  saved: Pool[],
  incoming: Pool[],
  decisions: Map<string, Decision>,
) {
  const pools = [...saved];
  const rows: PlanRow[] = [];
  const mapping = new Map<string, string>();
  const byName = (list: Pool[], item: Pool) =>
    list.find((p) => p.name.toUpperCase() === item.name.toUpperCase());
  const additions: Pool[] = [];
  for (const item of incoming) {
    const index = saved.findIndex((p) => p.id === item.id);
    const existing = saved[index];
    if (!existing) {
      additions.push(item);
      continue;
    }
    const collision = byName(saved, item);
    if (collision && collision.id !== existing.id) {
      rows.push({
        incoming: item,
        existing,
        collision,
        action: "collision",
        decision: decisions.get(item.id) === "skip" ? "skip" : undefined,
      });
      continue;
    }
    const reuse = samePool(existing, item);
    rows.push({ incoming: item, existing, action: reuse ? "reuse" : "update" });
    if (!reuse) pools[index] = item;
    mapping.set(item.id, item.id);
  }
  for (const item of additions) {
    const existing = byName(pools, item);
    if (!existing) {
      pools.push(item);
      mapping.set(item.id, item.id);
      rows.push({ incoming: item, action: "add" });
      continue;
    }
    const decision = decisions.get(item.id);
    rows.push({ incoming: item, existing, action: "choose", decision });
    if (decision === "override") {
      pools[pools.indexOf(existing)] = { ...item, id: existing.id };
      mapping.set(item.id, existing.id);
    }
  }
  const complete = rows.every(
    (row) => !["choose", "collision"].includes(row.action) || row.decision,
  );
  return { pools, rows, mapping, complete };
}
