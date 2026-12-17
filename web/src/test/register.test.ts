import { describe, expect, it } from "vitest";

import { content, inHundred } from "@/content";
import { codeRows, nolanByBody, searchBodies, SEARCH_LIMIT, summarise } from "@/data/derive";
import { buildSample } from "@/data/sample";
import { formatShare } from "@/lib/format";

describe("headline figures", () => {
  it("words shares as 'N in 100' without rounding a partial share to all or nothing", () => {
    expect(inHundred(992, 1000)).toBe("99 in 100");
    expect(inHundred(999, 1000)).toBe("99 in 100");
    expect(inHundred(5, 1000)).toBe("fewer than 1 in 100");
    expect(inHundred(1000, 1000)).toBe("100 in 100");
    expect(inHundred(0, 1000)).toBe("0 in 100");
  });

  it("builds the figures sentence from counts", () => {
    expect(content.report.figures(992, 5, 1000)).toBe(
      "99 in 100 bodies are covered by a shared code; fewer than 1 in 100 publish their own.",
    );
  });

  it("changes the headline when shared codes stop being near-universal", () => {
    expect(content.report.headline(0.99, 0.005)).toBe(
      "Almost every public body falls under a shared code. Few write their own.",
    );
    expect(content.report.headline(0.6, 0.3)).toBe(
      "Most public bodies fall under a shared code. Some write their own.",
    );
  });

  it("formats shares to one decimal place", () => {
    expect(formatShare(3968, 4000)).toBe("99.2%");
    expect(formatShare(1, 40000)).toBe("less than 0.1%");
  });
});

describe("sample register", () => {
  const register = buildSample();
  const summary = summarise(register);

  it("is deterministic", () => {
    expect(buildSample()).toEqual(register);
  });

  it("mimics the shape of the real register", () => {
    expect(register.meta.sample).toBe(true);
    expect(summary.total).toBeGreaterThan(3900);
    expect(summary.total).toBeLessThan(4100);
    expect(summary.byStatus.shared / summary.total).toBeGreaterThan(0.985);
    expect(summary.sharedCodes).toBe(12);
    expect(summary.ownCodes).toBe(20);
    expect(register.codes.filter((code) => code.kind === "own" && code.url === null)).toHaveLength(2);
    expect(new Set(register.bodies.map((body) => body.name)).size).toBe(summary.total);
  });

  it("computes every count from the bodies", () => {
    const { shared, own, none, unchecked } = summary.byStatus;
    expect(shared + own + none + unchecked).toBe(register.bodies.length);
    expect(register.meta.total).toBe(register.bodies.length);
    for (const row of codeRows(register)) expect(row.covered).toBe(row.bodies);
    const nolan = nolanByBody(register);
    const counted = Object.values(nolan.counts).reduce((sum, value) => sum + value, 0);
    expect(counted + nolan.noCode).toBe(register.bodies.length);
    expect(nolan.noCode).toBe(none + unchecked);
  });
});

describe("body search", () => {
  const register = buildSample();

  it("caps results at 50 and still reports the full match count", () => {
    const { results, total } = searchBodies(register, { q: "EXAMPLE" });
    expect(results).toHaveLength(SEARCH_LIMIT);
    expect(total).toBe(register.bodies.length);
  });

  it("matches case-insensitively and applies filters", () => {
    const { results, total } = searchBodies(register, { q: "parish council", status: "shared" });
    expect(total).toBeGreaterThan(0);
    for (const body of results) {
      expect(body.name.toLowerCase()).toContain("parish council");
      expect(body.status).toBe("shared");
    }
  });
});
