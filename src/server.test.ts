import { describe, expect, it } from "vitest";
import {
  ASSUMPTIONS,
  COMMUNITY_QUOTES_DATASET,
  CONTRACT_RENEWAL_TRAPS,
  buildCalculatorShareUrl,
  comparePlatforms,
  estimateSoc2Cost,
  getCommunityQuotesByVendor,
  getVendorById,
} from "./calculator.js";
import { createCostOfSoc2Server } from "./server.js";

describe("costofsoc2-mcp deterministic engine (2026-12-10)", () => {
  it("computes calibrated Year 1 & Year 2 Vanta estimates with shareable costofsoc2.com link", () => {
    const res = estimateSoc2Cost({
      headcount: 25,
      platform: "vanta",
      auditType: "type2",
      observationMonths: 3,
      auditorTier: "boutique-cpa",
    });

    // Vanta 21-50 ($12k-$20k) + Boutique CPA Type II ($8k-$18k) + Pentest ($4.5k-$10k)
    expect(res.year1.cashOutOfPocket.low).toBe(24500);
    expect(res.year1.cashOutOfPocket.high).toBe(48000);
    expect(res.year1.cashOutOfPocket.median).toBe(36250);
    expect(res.year1.breakdown.addons).toEqual({ low: 0, median: 0, high: 0 });
    expect(res.interactiveUrl).toContain("https://costofsoc2.com/?");
    expect(res.interactiveUrl).toContain("platform=vanta");
    expect(res.interactiveUrl).toContain("mode=initial_quote");
    expect(res.provenance).toBe("community_range");
    expect(res.lastVerifiedAt).toBe("2026-12-10");
    expect(res.contractRenewalTraps).toHaveLength(5);
  });

  it("models Negotiated Startup Floor below Initial List Quote and splits Extra Frameworks & Trust Center", () => {
    const initial = estimateSoc2Cost({
      headcount: 15,
      platform: "vanta",
      quoteMode: "initial_quote",
    });
    const floor = estimateSoc2Cost({
      headcount: 15,
      platform: "vanta",
      quoteMode: "negotiated_floor",
    });
    const withAddons = estimateSoc2Cost({
      headcount: 15,
      platform: "drata",
      quoteMode: "initial_quote",
      extraFrameworksCount: 2,
      includeTrustCenter: true,
    });

    expect(floor.year1.breakdown.platform.median).toBeLessThan(
      initial.year1.breakdown.platform.median
    );
    expect(floor.year1.cashOutOfPocket.median).toBeLessThan(
      initial.year1.cashOutOfPocket.median
    );
    expect(withAddons.year1.breakdown.addons.low).toBe(12500);
    expect(withAddons.year1.breakdown.addons.high).toBe(27500);
    expect(withAddons.year2.breakdown.addons.median).toBeGreaterThan(
      withAddons.year1.breakdown.addons.median
    );
    expect(withAddons.interactiveUrl).toContain("frameworks=2");
    expect(withAddons.interactiveUrl).toContain("trust=true");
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

  it("ranks all 6 platforms deterministically by 2-year cash median across quote modes", () => {
    const cmpInitial = comparePlatforms({
      headcount: 35,
      auditType: "type2",
      quoteMode: "initial_quote",
    });
    const cmpFloor = comparePlatforms({
      headcount: 35,
      auditType: "type2",
      quoteMode: "negotiated_floor",
    });

    expect(cmpInitial.rankedByTwoYearCashMedian).toHaveLength(6);
    expect(cmpFloor.rankedByTwoYearCashMedian).toHaveLength(6);
    for (let i = 1; i < cmpInitial.rankedByTwoYearCashMedian.length; i += 1) {
      expect(
        cmpInitial.rankedByTwoYearCashMedian[i].twoYearCash.median
      ).toBeGreaterThanOrEqual(
        cmpInitial.rankedByTwoYearCashMedian[i - 1].twoYearCash.median
      );
    }
    expect(cmpFloor.rankedByTwoYearCashMedian[0].twoYearCash.median).toBeLessThan(
      cmpInitial.rankedByTwoYearCashMedian[0].twoYearCash.median
    );
    expect(cmpInitial.compareUrl).toBe(
      "https://costofsoc2.com/compare/soc-2-platforms"
    );
  });

  it("bundles audited community quotes with strict firsthand vs hearsay provenance and 5 traps", () => {
    expect(ASSUMPTIONS.last_verified_at).toBe("2026-12-10");
    expect(COMMUNITY_QUOTES_DATASET.collected_at).toBe("2026-12-10");
    expect(COMMUNITY_QUOTES_DATASET.quotes.length).toBeGreaterThanOrEqual(12);
    expect(getCommunityQuotesByVendor("vanta").length).toBeGreaterThanOrEqual(5);
    expect(getCommunityQuotesByVendor("drata").length).toBeGreaterThanOrEqual(3);
    expect(getCommunityQuotesByVendor("sprinto").length).toBeGreaterThanOrEqual(1);
    expect(getCommunityQuotesByVendor("cpa").length).toBeGreaterThanOrEqual(3);
    expect(CONTRACT_RENEWAL_TRAPS).toHaveLength(5);

    for (const quote of COMMUNITY_QUOTES_DATASET.quotes) {
      expect(["community_firsthand", "community_hearsay"]).toContain(
        quote.source_type
      );
    }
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
