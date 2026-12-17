import { STATUSES, type Body, type Code, type Nolan, type Register, type Status } from "./types";

// Every figure shown in the app is computed here from `bodies` and `codes`.

export interface RegisterIndex {
  codeById: Map<string, Code>;
  /** Lowercase body names, same order as `register.bodies`. */
  lowerNames: string[];
  /** Categories, largest first. */
  categories: { name: string; count: number }[];
  /** Bodies counted per code id. */
  coveredByCode: Map<string, number>;
  /** For each own code, the body it belongs to. */
  ownerByCode: Map<string, Body>;
}

const cache = new WeakMap<Register, RegisterIndex>();

export function getIndex(register: Register): RegisterIndex {
  const hit = cache.get(register);
  if (hit) return hit;

  const codeById = new Map(register.codes.map((code) => [code.id, code]));
  const lowerNames = register.bodies.map((body) => body.name.toLowerCase());
  const byCategory = new Map<string, number>();
  const coveredByCode = new Map<string, number>();
  const ownerByCode = new Map<string, Body>();
  for (const body of register.bodies) {
    byCategory.set(body.category, (byCategory.get(body.category) ?? 0) + 1);
    if (!body.codeId) continue;
    coveredByCode.set(body.codeId, (coveredByCode.get(body.codeId) ?? 0) + 1);
    if (!ownerByCode.has(body.codeId) && codeById.get(body.codeId)?.kind === "own") ownerByCode.set(body.codeId, body);
  }
  const categories = [...byCategory]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const index = { codeById, lowerNames, categories, coveredByCode, ownerByCode };
  cache.set(register, index);
  return index;
}

export interface Summary {
  total: number;
  byStatus: Record<Status, number>;
  sharedCodes: number;
  ownCodes: number;
}

export function summarise(register: Register): Summary {
  const byStatus: Record<Status, number> = { shared: 0, own: 0, none: 0, unchecked: 0 };
  for (const body of register.bodies) byStatus[body.status] = (byStatus[body.status] ?? 0) + 1;
  return {
    total: register.bodies.length,
    byStatus,
    sharedCodes: register.codes.filter((code) => code.kind === "shared").length,
    ownCodes: register.codes.filter((code) => code.kind === "own").length,
  };
}

export const SEARCH_LIMIT = 50;

export interface BodyQuery {
  q?: string | undefined;
  category?: string | undefined;
  status?: string | undefined;
  codeId?: string | undefined;
}

/** Case-insensitive name search. Returns the first `limit` matches and the full match count. */
export function searchBodies(register: Register, query: BodyQuery, limit = SEARCH_LIMIT, offset = 0) {
  const { lowerNames } = getIndex(register);
  const needle = (query.q ?? "").trim().toLowerCase();
  const { category, status, codeId } = query;
  const results: Body[] = [];
  let total = 0;
  const bodies = register.bodies;
  for (let i = 0; i < bodies.length; i++) {
    const body = bodies[i] as Body;
    if (category && body.category !== category) continue;
    if (status && body.status !== status) continue;
    if (codeId && body.codeId !== codeId) continue;
    if (needle && !(lowerNames[i] as string).includes(needle)) continue;
    if (total >= offset && results.length < limit) results.push(body);
    total++;
  }
  return { results, total };
}

export interface CodeRow extends Code {
  /** Bodies on the register that point at this code. */
  covered: number;
}

export function codeRows(register: Register): CodeRow[] {
  const { coveredByCode } = getIndex(register);
  return register.codes.map((code) => ({ ...code, covered: coveredByCode.get(code.id) ?? 0 }));
}

export interface SectorRow {
  sector: string;
  bodies: number;
  /** The shared code covering the most bodies in this sector, if any. */
  mainCode: Code | null;
  /** Bodies in this sector with their own code. */
  ownCodes: number;
}

export function sectorRows(register: Register): SectorRow[] {
  const { categories, codeById } = getIndex(register);
  const shared = new Map<string, Map<string, number>>();
  const own = new Map<string, number>();
  for (const body of register.bodies) {
    if (body.status === "own") own.set(body.category, (own.get(body.category) ?? 0) + 1);
    if (body.status === "shared" && body.codeId) {
      const counts = shared.get(body.category) ?? new Map<string, number>();
      counts.set(body.codeId, (counts.get(body.codeId) ?? 0) + 1);
      shared.set(body.category, counts);
    }
  }
  return categories.map(({ name, count }) => {
    const top = [...(shared.get(name) ?? [])].sort((a, b) => b[1] - a[1])[0];
    return {
      sector: name,
      bodies: count,
      mainCode: top ? (codeById.get(top[0]) ?? null) : null,
      ownCodes: own.get(name) ?? 0,
    };
  });
}

/** Bodies by the Nolan coverage of the code that applies to them. */
export function nolanByBody(register: Register) {
  const { codeById } = getIndex(register);
  const counts: Record<Nolan, number> = { all: 0, some: 0, none: 0, unmarked: 0 };
  let noCode = 0;
  for (const body of register.bodies) {
    const code = body.codeId ? codeById.get(body.codeId) : undefined;
    if (code) counts[code.nolan] = (counts[code.nolan] ?? 0) + 1;
    else noCode++;
  }
  return { counts, noCode };
}

export interface CodeLabel {
  /** Name to show for the code. */
  primary: string;
  /** Shown smaller beneath the name, if any. */
  secondary: string | null;
  /** Short name for chart labels. */
  short: string;
}

/**
 * Own codes often have generic names ("Code of Conduct"), so an own code is shown as
 * the body it belongs to, with the code name as secondary text.
 */
export function codeLabel(register: Register, code: Code): CodeLabel {
  const owner = code.kind === "own" ? getIndex(register).ownerByCode.get(code.id) : undefined;
  if (!owner?.name) return { primary: code.name, secondary: null, short: code.short };
  return { primary: owner.name, secondary: code.name, short: owner.name };
}

// ---- Charts ----

/** How many codes the "which codes cover the most bodies" chart shows. */
export const REACH_LIMIT = 10;
/** The share of bodies the "N codes cover..." takeaway looks for. */
export const REACH_THRESHOLD = 0.9;
/** Sectors with fewer bodies than this are grouped as "Other sectors". */
export const SMALL_SECTOR = 30;

/** The smallest number of codes, largest first, that together cover `threshold` of all bodies. */
export function codesToReach(counts: readonly number[], total: number, threshold = REACH_THRESHOLD) {
  if (total <= 0) return null;
  const sorted = counts.filter((count) => count > 0).sort((a, b) => b - a);
  let covered = 0;
  for (let k = 0; k < sorted.length; k++) {
    covered += sorted[k] ?? 0;
    if (covered / total >= threshold) return { k: k + 1, covered };
  }
  return null;
}

const largestFirst = (a: CodeRow, b: CodeRow) => b.covered - a.covered || a.name.localeCompare(b.name);

/** The largest shared codes, and how few codes it takes to cover most bodies. */
export function codeReach(register: Register, limit = REACH_LIMIT) {
  const all = codeRows(register);
  const shared = all.filter((row) => row.kind === "shared" && row.covered > 0).sort(largestFirst);
  const total = register.bodies.length;
  return {
    total,
    rows: shared.slice(0, limit),
    sharedCount: shared.length,
    reach: codesToReach(all.map((row) => row.covered), total),
  };
}

/** Every code that covers at least one body, shared and own apart, largest first. */
export function codeShares(register: Register) {
  const rows = codeRows(register).filter((row) => row.covered > 0).sort(largestFirst);
  const own = rows.filter((row) => row.kind === "own");
  return {
    total: register.bodies.length,
    shared: rows.filter((row) => row.kind !== "own"),
    own,
    ownBodies: own.reduce((sum, row) => sum + row.covered, 0),
  };
}

export interface OwnSectorRow {
  sector: string;
  total: number;
  byNolan: Record<Nolan, number>;
}

/** Own codes counted by the sector of the code and its Nolan coverage, largest sector first. */
export function ownCodesBySector(register: Register) {
  const bySector = new Map<string, OwnSectorRow>();
  const byNolan: Record<Nolan, number> = { all: 0, some: 0, none: 0, unmarked: 0 };
  let total = 0;
  for (const code of register.codes) {
    if (code.kind !== "own") continue;
    const row = bySector.get(code.sector) ?? { sector: code.sector, total: 0, byNolan: { all: 0, some: 0, none: 0, unmarked: 0 } };
    row.total++;
    row.byNolan[code.nolan] = (row.byNolan[code.nolan] ?? 0) + 1;
    byNolan[code.nolan] = (byNolan[code.nolan] ?? 0) + 1;
    total++;
    bySector.set(code.sector, row);
  }
  const rows = [...bySector.values()].sort((a, b) => b.total - a.total || a.sector.localeCompare(b.sector));
  return { rows, total, byNolan };
}

export interface StatusRow {
  sector: string;
  bodies: number;
  byStatus: Record<Status, number>;
}

const emptyStatusRow = (sector: string): StatusRow => ({ sector, bodies: 0, byStatus: { shared: 0, own: 0, none: 0, unchecked: 0 } });

function addTo(row: StatusRow, status: Status, count = 1) {
  row.bodies += count;
  row.byStatus[status] = (row.byStatus[status] ?? 0) + count;
}

/** Bodies by status in each category, largest first; small categories are also summed as `other`. */
export function sectorStatus(register: Register, minBodies = SMALL_SECTOR) {
  const bySector = new Map<string, StatusRow>();
  const overall = emptyStatusRow("");
  for (const body of register.bodies) {
    const row = bySector.get(body.category) ?? emptyStatusRow(body.category);
    addTo(row, body.status);
    addTo(overall, body.status);
    bySector.set(body.category, row);
  }
  const all = [...bySector.values()].sort((a, b) => b.bodies - a.bodies || a.sector.localeCompare(b.sector));
  const small = all.filter((row) => row.bodies < minBodies);
  let other: StatusRow | null = null;
  if (small.length > 0) {
    other = emptyStatusRow("");
    for (const row of small) for (const status of STATUSES) addTo(other, status, row.byStatus[status] ?? 0);
  }
  return { overall, rows: all.filter((row) => row.bodies >= minBodies), other, small };
}
