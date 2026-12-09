import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  ASSUMPTIONS,
  SITE_URL,
  VENDORS,
  comparePlatforms,
  estimateSoc2Cost,
  formatUsd,
  formatUsdRange,
  getCompliancePlatforms,
  getVendorById,
  type AuditorTierOption,
  type AuditType,
  type CloudEnvOption,
  type ObservationMonths,
  type PlatformOption,
} from "./calculator.js";

const DEFAULT_BENCHMARKS_URL = `${SITE_URL}/api/benchmarks.json`;

export async function fetchLiveOrBundledBenchmarks(
  url = process.env.COSTOFSOC2_BENCHMARKS_URL?.trim() || DEFAULT_BENCHMARKS_URL
): Promise<{ source: "live" | "bundled"; url: string; data: unknown }> {
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      return { source: "live", url, data };
    }
  } catch {
    // Fall back gracefully to the bundled verified snapshot
  }

  return {
    source: "bundled",
    url: `${SITE_URL}/2026-soc-2-pricing-benchmark`,
    data: {
      site: "Cost of SOC 2",
      url: SITE_URL,
      lastVerifiedAt: ASSUMPTIONS.last_verified_at,
      platforms: getCompliancePlatforms(),
      auditorTiers: VENDORS.filter((v) => v.category === "cpa_auditor_tier"),
      pentest: getVendorById("pentest-web-api"),
    },
  };
}

export function createCostOfSoc2Server(): McpServer {
  const server = new McpServer({
    name: "costofsoc2-mcp",
    version: "1.0.0",
  });

  server.tool(
    "estimate_soc2_cost",
    "Estimate Year 1 cash, Year 1 all-in (including engineering hours), Year 2 renewal, and 2-year SOC 2 compliance TCO across platforms (Vanta, Drata, Delve, Sprinto, Secureframe, Thoropass, or DIY), CPA auditor tiers, pentesting, and cyber insurance.",
    {
      headcount: z.number().int().min(1).max(200).default(25).describe("Company headcount (1-200)"),
      auditType: z
        .enum(["type1", "type2", "type1_then_type2"])
        .default("type2")
        .describe("SOC 2 audit scope"),
      observationMonths: z
        .union([z.literal(3), z.literal(6), z.literal(12)])
        .default(3)
        .describe("Type II observation window in months (3, 6, or 12)"),
      platform: z
        .enum([
          "vanta",
          "drata",
          "sprinto",
          "delve",
          "secureframe",
          "thoropass",
          "manual",
        ])
        .default("vanta")
        .describe("Compliance automation platform or manual DIY"),
      auditorTier: z
        .enum(["boutique-cpa", "midmarket-cpa", "big4-cpa"])
        .default("boutique-cpa")
        .describe("Independent CPA auditor tier (ignored when Thoropass bundles the audit)"),
      cloudEnv: z
        .enum(["single", "multi", "hybrid"])
        .default("single")
        .describe("Cloud infrastructure complexity"),
      includePentest: z.boolean().default(true).describe("Include annual web app/API pentest"),
      includeCyberInsurance: z
        .boolean()
        .default(false)
        .describe("Include annual cyber liability insurance"),
      includeInternalHours: z
        .boolean()
        .default(true)
        .describe("Include internal engineering opportunity cost"),
      hourlyRateUsd: z
        .number()
        .int()
        .min(50)
        .max(400)
        .default(125)
        .describe("Blended internal engineering hourly rate in USD"),
    },
    async (args) => {
      const result = estimateSoc2Cost({
        headcount: args.headcount,
        auditType: args.auditType as AuditType,
        observationMonths: args.observationMonths as ObservationMonths,
        platform: args.platform as PlatformOption,
        auditorTier: args.auditorTier as AuditorTierOption,
        cloudEnv: args.cloudEnv as CloudEnvOption,
        includePentest: args.includePentest,
        includeCyberInsurance: args.includeCyberInsurance,
        includeInternalHours: args.includeInternalHours,
        hourlyRateUsd: args.hourlyRateUsd,
      });

      const summary = [
        `SOC 2 Estimate (${result.input.headcount} employees, ${result.input.auditType}, ${result.input.platform}, ${result.input.auditorTier})`,
        `- Year 1 Cash: ${formatUsdRange(result.year1.cashOutOfPocket.low, result.year1.cashOutOfPocket.high)} (median ${formatUsd(result.year1.cashOutOfPocket.median)})`,
        `- Year 1 All-In (incl. ${result.year1.engineeringHours.low}-${result.year1.engineeringHours.high} eng hrs): ${formatUsdRange(result.year1.allInTotal.low, result.year1.allInTotal.high)} (median ${formatUsd(result.year1.allInTotal.median)})`,
        `- Year 2 Cash Renewal: ${formatUsdRange(result.year2.cashOutOfPocket.low, result.year2.cashOutOfPocket.high)} (median ${formatUsd(result.year2.cashOutOfPocket.median)})`,
        `- 2-Year Cash Total: ${formatUsdRange(result.twoYearCashOutOfPocket.low, result.twoYearCashOutOfPocket.high)} (median ${formatUsd(result.twoYearCashOutOfPocket.median)})`,
        `- Provenance: ${result.provenance} (verified ${result.lastVerifiedAt})`,
        `- Interactive Calculator: ${result.interactiveUrl}`,
      ].join("\n");

      return {
        content: [
          { type: "text", text: summary },
          { type: "text", text: JSON.stringify(result, null, 2) },
        ],
      };
    }
  );

  server.tool(
    "get_vendor_pricing",
    "Look up verified community/procurement pricing bands, audit bundling status, and Year 2 renewal notes for a SOC 2 compliance platform, CPA auditor tier, or pentest provider.",
    {
      vendorId: z
        .enum([
          "vanta",
          "drata",
          "sprinto",
          "delve",
          "secureframe",
          "thoropass",
          "boutique-cpa",
          "midmarket-cpa",
          "big4-cpa",
          "pentest-web-api",
        ])
        .describe("Vendor or service tier ID"),
    },
    async ({ vendorId }) => {
      const vendor = getVendorById(vendorId);
      if (!vendor) {
        return {
          isError: true,
          content: [{ type: "text", text: `Unknown vendorId: ${vendorId}` }],
        };
      }

      const detailUrl =
        vendor.category === "compliance_platform"
          ? `${SITE_URL}/pricing/${vendor.id}`
          : vendor.category === "cpa_auditor_tier"
            ? `${SITE_URL}/auditors`
            : `${SITE_URL}/penetration-test-cost`;

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                ...vendor,
                costOfSoc2Url: detailUrl,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  server.tool(
    "compare_soc2_platforms",
    "Compare 2-year cash TCO across SOC 2 compliance automation platforms (Vanta, Drata, Delve, Sprinto, Secureframe, Thoropass, or DIY) on the same headcount, audit scope, and CPA auditor tier.",
    {
      platforms: z
        .array(
          z.enum([
            "vanta",
            "drata",
            "sprinto",
            "delve",
            "secureframe",
            "thoropass",
            "manual",
          ])
        )
        .min(2)
        .max(7)
        .optional()
        .describe("Platforms to compare (defaults to all 6 compliance platforms)"),
      headcount: z.number().int().min(1).max(200).default(35).describe("Company headcount (1-200)"),
      auditType: z.enum(["type1", "type2"]).default("type2").describe("Year 1 audit scope"),
      auditorTier: z
        .enum(["boutique-cpa", "midmarket-cpa", "big4-cpa"])
        .default("boutique-cpa")
        .describe("Independent CPA auditor tier"),
    },
    async (args) => {
      const comparison = comparePlatforms({
        platforms: args.platforms as PlatformOption[] | undefined,
        headcount: args.headcount,
        auditType: args.auditType,
        auditorTier: args.auditorTier as AuditorTierOption,
      });

      return {
        content: [{ type: "text", text: JSON.stringify(comparison, null, 2) }],
      };
    }
  );

  server.tool(
    "get_2026_benchmarks",
    "Fetch the live 2026 SOC 2 pricing benchmark JSON dataset from https://costofsoc2.com/api/benchmarks.json (falls back to bundled verified snapshot offline).",
    {},
    async () => {
      const payload = await fetchLiveOrBundledBenchmarks();
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                fetchedFrom: payload.source,
                benchmarkReportUrl: `${SITE_URL}/2026-soc-2-pricing-benchmark`,
                apiUrl: `${SITE_URL}/api/benchmarks.json`,
                data: payload.data,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  return server;
}
