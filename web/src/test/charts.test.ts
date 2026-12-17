import { describe, expect, it } from "vitest";

import { configFromQuery, configFromSearch, defaultConfig } from "@/config";
import { content } from "@/content";
import { codeLabel, codeReach, codesToReach, codeShares, ownCodesBySector, sectorStatus, summarise } from "@/data/derive";
import { buildSample } from "@/data/sample";
import { squarify, stackSegments } from "@/lib/chart-layout";

describe("review switches", () => {
  it("shows links and individual bodies by default", () => {
    expect(defaultConfig).toEqual({ showLinks: true, showRegister: true });
    expect(configFromQuery("")).toEqual({ showLinks: true, showRegister: true });
  });

  it("lets ?links= and ?register= override each switch on its own", () => {
    expect(configFromQuery("?links=0")).toEqual({ showLinks: false, showRegister: true });
    expect(configFromQuery("?register=0")).toEqual({ showLinks: true, showRegister: false });
    expect(configFromQuery("?links=0&register=0")).toEqual({ showLinks: false, showRegister: false });
  });

  it("lets 1 switch back on what the build default turned off", () => {
    const off = { showLinks: false, showRegister: false };
    expect(configFromQuery("?links=1&register=1", off)).toEqual({ showLinks: true, showRegister: true });
    expect(configFromQuery("", off)).toEqual(off);
  });

  it("ignores anything other than 0 or 1", () => {
    expect(configFromQuery("?links=no&register=2")).toEqual(defaultConfig);
  });

  it("reads the values as the router parses them, as numbers", () => {
    expect(configFromSearch({ links: 0, register: 1 })).toEqual({ showLinks: false, showRegister: true });
  });
});

describe("how many codes cover most bodies", () => {
  it("finds the smallest number of codes that reaches 90% of bodies", () => {
    expect(codesToReach([680, 260, 20, 20, 10, 10], 1000)).toEqual({ k: 2, covered: 940 });
    expect(codesToReach([10, 260, 20, 680, 20, 10], 1000)).toEqual({ k: 2, covered: 940 });
    expect(codesToReach([950, 30], 1000)).toEqual({ k: 1, covered: 950 });
    expect(codesToReach([500, 300, 100], 1000)).toEqual({ k: 3, covered: 900 });
  });

  it("reports nothing when the codes never reach 90%", () => {
    expect(codesToReach([500, 300], 1000)).toBeNull();
    expect(codesToReach([], 0)).toBeNull();
  });

  it("words the takeaway from the computed figures", () => {
    expect(content.charts.reach.takeaway(2, 940, 1000)).toBe("Two codes cover 94% of bodies.");
    expect(content.charts.reach.takeaway(1, 950, 1000)).toBe("One code covers 95% of bodies.");
  });

  it("shows at most the ten largest shared codes, largest first", () => {
    const { rows, reach } = codeReach(buildSample());
    expect(rows).toHaveLength(10);
    expect(rows.every((row) => row.kind === "shared")).toBe(true);
    expect(rows.map((row) => row.covered)).toEqual([...rows.map((row) => row.covered)].sort((a, b) => b - a));
    expect(reach?.k).toBe(2);
  });
});

describe("treemap layout", () => {
  const area = (rects: { width: number; height: number }[]) => rects.reduce((sum, rect) => sum + rect.width * rect.height, 0);

  it("fills the whole area, each rectangle in proportion to its value", () => {
    const values = [2715, 1038, 80, 38, 37, 20, 15, 12, 8, 7, 20];
    const rects = squarify(values, 928, 360);
    const total = values.reduce((sum, value) => sum + value, 0);
    expect(area(rects)).toBeCloseTo(928 * 360, 4);
    rects.forEach((rect, i) => {
      expect(rect.width * rect.height).toBeCloseTo(((values[i] ?? 0) / total) * 928 * 360, 4);
      expect(rect.x).toBeGreaterThanOrEqual(-1e-6);
      expect(rect.y).toBeGreaterThanOrEqual(-1e-6);
      expect(rect.x + rect.width).toBeLessThanOrEqual(928 + 1e-6);
      expect(rect.y + rect.height).toBeLessThanOrEqual(360 + 1e-6);
    });
  });

  it("keeps the order given and gives zero values no area", () => {
    const rects = squarify([1, 0, 3], 100, 50);
    expect(rects).toHaveLength(3);
    expect(area([rects[1] ?? { width: 1, height: 1 }])).toBe(0);
    expect((rects[2]?.width ?? 0) * (rects[2]?.height ?? 0)).toBeCloseTo(3750, 6);
    expect(area(rects)).toBeCloseTo(5000, 6);
  });

  it("sizes the register's treemap from every body that has a code", () => {
    const register = buildSample();
    const { shared, own, ownBodies } = codeShares(register);
    const { byStatus } = summarise(register);
    expect(shared.reduce((sum, row) => sum + row.covered, 0)).toBe(byStatus.shared);
    expect(ownBodies).toBe(byStatus.own);
    expect(own).toHaveLength(byStatus.own);
  });
});

describe("chart figures", () => {
  const register = buildSample();

  it("shows an own code as the body it belongs to, with the code name second", () => {
    const own = register.codes.find((code) => code.kind === "own");
    const body = register.bodies.find((candidate) => candidate.codeId === own?.id);
    expect(own && codeLabel(register, own)).toEqual({ primary: body?.name, secondary: own?.name, short: body?.name });
    const shared = register.codes.find((code) => code.kind === "shared");
    expect(shared && codeLabel(register, shared)).toEqual({ primary: shared?.name, secondary: null, short: shared?.short });
  });

  it("groups sectors under 30 bodies as other sectors without losing any body", () => {
    const { overall, rows, other, small } = sectorStatus(register);
    expect(rows.every((row) => row.bodies >= 30)).toBe(true);
    expect(small.length).toBeGreaterThan(0);
    expect(small.every((row) => row.bodies < 30)).toBe(true);
    expect(rows.reduce((sum, row) => sum + row.bodies, 0) + (other?.bodies ?? 0)).toBe(register.bodies.length);
    expect(overall.byStatus).toEqual(summarise(register).byStatus);
  });

  it("counts own codes by sector and Nolan coverage", () => {
    const { rows, total, byNolan } = ownCodesBySector(register);
    expect(total).toBe(summarise(register).ownCodes);
    expect(rows.reduce((sum, row) => sum + row.total, 0)).toBe(total);
    expect(byNolan.all + byNolan.some + byNolan.none + byNolan.unmarked).toBe(total);
    expect(rows.map((row) => row.total)).toEqual([...rows.map((row) => row.total)].sort((a, b) => b - a));
  });

  it("never draws a non-zero group narrower than the minimum, and still fills the bar", () => {
    const segments = stackSegments([3968, 20, 4, 8], 1000, 6, 2);
    expect(segments.every((segment) => segment !== null && segment.width >= 6)).toBe(true);
    const last = segments[3];
    expect((last?.x ?? 0) + (last?.width ?? 0)).toBeCloseTo(1000, 6);
    expect(stackSegments([5, 0, 5], 1000)[1]).toBeNull();
  });
});
