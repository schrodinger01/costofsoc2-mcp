import { describe, expect, it } from "vitest";
import {
  buildCalculatorShareUrl,
  comparePlatforms,
  estimateSoc2Cost,
  getVendorById,
} from "./calculator.js";
import { createCostOfSoc2Server } from "./server.js";

describe("costofsoc2-mcp deterministic engine", () => {
  it("computes realistic Year 1 & Year 2 Vanta estimates with shareable costofsoc2.com link", () => {
    const res = estimateSoc2Cost({
      headcount: 25,
      platform: "vanta",
      auditType: "type2",
      observationMonths: 3,
      auditorTier: "boutique-cpa",
    });

    expect(res.year1.cashOutOfPocket.low).toBe(26500);
    expect(res.year1.cashOutOfPocket.high).toBe(52000);
    expect(res.year1.cashOutOfPocket.median).toBe(39250);
    expect(res.interactiveUrl).toContain("https://costofsoc2.com/?");
    expect(res.interactiveUrl).toContain("platform=vanta");
    expect(res.provenance).toBe("community_range");
  });

  it("sets separate CPA audit to $0 for Thoropass bundled audit", () => {
    const res = estimateSoc2Cost({
      headcount: 25,
      platform: "thoropass",
      auditType: "type2",
    });

    expect(res.auditBundled).toBe(true);
    expect(res.year1.breakdown.audit).toEqual({ low: 0, median: 0, high: 0 });
  });

  it("ranks all 6 platforms deterministically by 2-year cash median", () => {
    const cmp = comparePlatforms({ headcount: 35, auditType: "type2" });
    expect(cmp.rankedByTwoYearCashMedian).toHaveLength(6);
    for (let i = 1; i < cmp.rankedByTwoYearCashMedian.length; i += 1) {
      expect(cmp.rankedByTwoYearCashMedian[i].twoYearCash.median).toBeGreaterThanOrEqual(
        cmp.rankedByTwoYearCashMedian[i - 1].twoYearCash.median
      );
    }
    expect(cmp.compareUrl).toBe("https://costofsoc2.com/compare/soc-2-platforms");
  });

  it("resolves vendors and builds valid share URLs & MCP server instance", () => {
    expect(getVendorById("drata")?.name).toBe("Drata");
    expect(getVendorById("delve")?.name).toBe("Delve");
    const url = buildCalculatorShareUrl(estimateSoc2Cost().input);
    expect(url.startsWith("https://costofsoc2.com/?")).toBe(true);

    const server = createCostOfSoc2Server();
    expect(server).toBeDefined();
  });
});
