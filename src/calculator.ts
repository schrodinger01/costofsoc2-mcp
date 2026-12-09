import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SITE_URL = "https://costofsoc2.com";

export type AuditType = "type1" | "type2" | "type1_then_type2";
export type PlatformOption =
  | "vanta"
  | "drata"
  | "sprinto"
  | "delve"
  | "secureframe"
  | "thoropass"
  | "manual";
export type AuditorTierOption = "boutique-cpa" | "midmarket-cpa" | "big4-cpa";
export type CloudEnvOption = "single" | "multi" | "hybrid";
export type ObservationMonths = 3 | 6 | 12;

export interface PricingBand {
  headcount_min: number;
  headcount_max: number;
  scope: string;
  annual_usd_low: number;
  annual_usd_high: number;
  source_type: "public_list" | "community_range" | "user_submitted";
  source_notes: string;
}

export interface VendorRecord {
  id: string;
  name: string;
  category: "compliance_platform" | "cpa_auditor_tier" | "pentest_provider";
  official_url: string;
  public_pricing_url: string | null;
  pricing_transparency:
    | "public_list"
    | "partial_starting_price"
    | "opaque_demo_only";
  last_verified_at: string;
  partner_program_url: string | null;
  audit_bundled: boolean;
  renewal_uplift_low_pct: number;
  renewal_uplift_high_pct: number;
  renewal_uplift_notes: string;
  pricing_bands: PricingBand[];
}

export interface CalculatorAssumptions {
  last_verified_at: string;
  source_type: string;
  source_notes: string;
  cloud_environment_multiplier: Record<CloudEnvOption, number>;
  observation_window_audit_multiplier: Record<"3" | "6" | "12", number>;
  type1_then_type2_bundle_discount: number;
  cyber_insurance_annual_usd: {
    small_1_25: { low: number; high: number };
    growth_26_100: { low: number; high: number };
    scale_101_200: { low: number; high: number };
  };
  engineering_hours: {
    default_hourly_rate_usd: number;
    with_platform_year1: Record<AuditType, { low: number; high: number }>;
    manual_diy_year1: Record<AuditType, { low: number; high: number }>;
    year2_maintenance_ratio_with_platform: number;
    year2_maintenance_ratio_manual_diy: number;
    headcount_scaling_per_50_employees: number;
  };
}

export interface EstimateInput {
  auditType: AuditType;
  headcount: number;
  cloudEnv: CloudEnvOption;
  observationMonths: ObservationMonths;
  platform: PlatformOption;
  auditorTier: AuditorTierOption;
  includePentest: boolean;
  includeCyberInsurance: boolean;
  includeInternalHours: boolean;
  hourlyRateUsd: number;
}

export interface CostRange {
  low: number;
  median: number;
  high: number;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "..", "data");

export const VENDORS: VendorRecord[] = JSON.parse(
  fs.readFileSync(path.join(DATA_DIR, "vendors.json"), "utf8")
);

export const ASSUMPTIONS: CalculatorAssumptions = JSON.parse(
  fs.readFileSync(path.join(DATA_DIR, "calculator-assumptions.json"), "utf8")
);

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatUsdRange(low: number, high: number): string {
  if (Math.round(low) === Math.round(high)) return formatUsd(low);
  return `${formatUsd(low)} - ${formatUsd(high)}`;
}

function makeRange(low: number, high: number): CostRange {
  const l = Math.round(low);
  const h = Math.round(Math.max(low, high));
  return { low: l, median: Math.round((l + h) / 2), high: h };
}

function sumRanges(ranges: CostRange[]): CostRange {
  return makeRange(
    ranges.reduce((a, r) => a + r.low, 0),
    ranges.reduce((a, r) => a + r.high, 0)
  );
}

export function getVendorById(id: string): VendorRecord | undefined {
  return VENDORS.find((v) => v.id === id);
}

export function getCompliancePlatforms(): VendorRecord[] {
  return VENDORS.filter((v) => v.category === "compliance_platform");
}

export function getPricingBandForHeadcount(
  vendor: VendorRecord,
  headcount: number,
  scope?: string
): PricingBand {
  const candidates = scope
    ? vendor.pricing_bands.filter((b) => b.scope === scope)
    : vendor.pricing_bands;
  const matched = candidates.find(
    (b) => headcount >= b.headcount_min && headcount <= b.headcount_max
  );
  if (matched) return matched;
  const sorted = [...candidates].sort((a, b) => a.headcount_max - b.headcount_max);
  return headcount > sorted[sorted.length - 1].headcount_max
    ? sorted[sorted.length - 1]
    : sorted[0];
}

export function buildCalculatorShareUrl(input: EstimateInput): string {
  const params = new URLSearchParams({
    type: input.auditType,
    headcount: String(input.headcount),
    platform: input.platform,
    auditor: input.auditorTier,
    cloud: input.cloudEnv,
    obs: String(input.observationMonths),
    pentest: String(input.includePentest),
    insurance: String(input.includeCyberInsurance),
    eng: String(input.includeInternalHours),
    rate: String(input.hourlyRateUsd),
  });
  return `${SITE_URL}/?${params.toString()}`;
}

export function estimateSoc2Cost(raw: Partial<EstimateInput> = {}) {
  const input: EstimateInput = {
    auditType: raw.auditType ?? "type2",
    headcount: Math.min(200, Math.max(1, Math.round(raw.headcount ?? 25))),
    cloudEnv: raw.cloudEnv ?? "single",
    observationMonths: raw.observationMonths ?? 3,
    platform: raw.platform ?? "vanta",
    auditorTier: raw.auditorTier ?? "boutique-cpa",
    includePentest: raw.includePentest ?? true,
    includeCyberInsurance: raw.includeCyberInsurance ?? false,
    includeInternalHours: raw.includeInternalHours ?? true,
    hourlyRateUsd: Math.min(400, Math.max(50, Math.round(raw.hourlyRateUsd ?? 125))),
  };

  const platformVendor =
    input.platform === "manual" ? undefined : getVendorById(input.platform);
  const auditor = getVendorById(input.auditorTier);
  const pentestVendor = getVendorById("pentest-web-api");
  if (!auditor || !pentestVendor) {
    throw new Error("Missing auditor or pentest record in bundled dataset");
  }

  const auditBundled = Boolean(platformVendor?.audit_bundled);
  const cloudMul = ASSUMPTIONS.cloud_environment_multiplier[input.cloudEnv];
  const obsKey = String(input.observationMonths) as "3" | "6" | "12";
  const obsMul = ASSUMPTIONS.observation_window_audit_multiplier[obsKey];
  const y2ObsMul = ASSUMPTIONS.observation_window_audit_multiplier["12"];
  const headcountAuditFactor =
    input.headcount <= 25 ? 1.0 : input.headcount <= 75 ? 1.12 : 1.25;
  const manualFriction = input.platform === "manual" ? 1.15 : 1.0;

  // Platform software
  let y1Platform = makeRange(0, 0);
  let y2Platform = makeRange(0, 0);
  let upliftLow = 0;
  let upliftHigh = 0;
  if (platformVendor) {
    const band = getPricingBandForHeadcount(platformVendor, input.headcount);
    const platCloud =
      input.cloudEnv === "hybrid" ? 1.1 : input.cloudEnv === "multi" ? 1.05 : 1.0;
    y1Platform = makeRange(
      band.annual_usd_low * platCloud,
      band.annual_usd_high * platCloud
    );
    upliftLow = platformVendor.renewal_uplift_low_pct;
    upliftHigh = platformVendor.renewal_uplift_high_pct;
    y2Platform = makeRange(
      y1Platform.low * (1 + upliftLow / 100),
      y1Platform.high * (1 + upliftHigh / 100)
    );
  }

  // CPA audit fee
  let y1Audit = makeRange(0, 0);
  let y2Audit = makeRange(0, 0);
  if (!auditBundled) {
    const t1 = getPricingBandForHeadcount(auditor, input.headcount, "soc2_type1");
    const t2 = getPricingBandForHeadcount(auditor, input.headcount, "soc2_type2");
    if (input.auditType === "type1") {
      const f = cloudMul * headcountAuditFactor * manualFriction;
      y1Audit = makeRange(t1.annual_usd_low * f, t1.annual_usd_high * f);
    } else if (input.auditType === "type2") {
      const f = cloudMul * headcountAuditFactor * obsMul * manualFriction;
      y1Audit = makeRange(t2.annual_usd_low * f, t2.annual_usd_high * f);
    } else {
      const d = 1 - ASSUMPTIONS.type1_then_type2_bundle_discount;
      const f1 = cloudMul * headcountAuditFactor * manualFriction;
      const f2 = cloudMul * headcountAuditFactor * obsMul * manualFriction;
      y1Audit = makeRange(
        (t1.annual_usd_low * f1 + t2.annual_usd_low * f2) * d,
        (t1.annual_usd_high * f1 + t2.annual_usd_high * f2) * d
      );
    }
    const y2Base = cloudMul * headcountAuditFactor * y2ObsMul * manualFriction;
    y2Audit = makeRange(
      t2.annual_usd_low * y2Base * (1 + auditor.renewal_uplift_low_pct / 100),
      t2.annual_usd_high * y2Base * (1 + auditor.renewal_uplift_high_pct / 100)
    );
  }

  // Pentest & Insurance
  const pentestBand = getPricingBandForHeadcount(pentestVendor, input.headcount);
  const pentest = input.includePentest
    ? makeRange(pentestBand.annual_usd_low, pentestBand.annual_usd_high)
    : makeRange(0, 0);

  const insBands = ASSUMPTIONS.cyber_insurance_annual_usd;
  const insRaw =
    input.headcount <= 25
      ? insBands.small_1_25
      : input.headcount <= 100
        ? insBands.growth_26_100
        : insBands.scale_101_200;
  const insurance = input.includeCyberInsurance
    ? makeRange(insRaw.low, insRaw.high)
    : makeRange(0, 0);

  // Engineering hours
  const engCfg = ASSUMPTIONS.engineering_hours;
  const baseTable =
    input.platform === "manual"
      ? engCfg.manual_diy_year1
      : engCfg.with_platform_year1;
  const hcScale =
    1 + Math.floor(Math.max(0, input.headcount - 1) / 50) * engCfg.headcount_scaling_per_50_employees;
  const y1Hours = {
    low: Math.round(baseTable[input.auditType].low * hcScale * cloudMul),
    high: Math.round(baseTable[input.auditType].high * hcScale * cloudMul),
  };
  const y2Ratio =
    input.platform === "manual"
      ? engCfg.year2_maintenance_ratio_manual_diy
      : engCfg.year2_maintenance_ratio_with_platform;
  const y2Hours = {
    low: Math.round(baseTable.type2.low * y2Ratio * hcScale * cloudMul),
    high: Math.round(baseTable.type2.high * y2Ratio * hcScale * cloudMul),
  };
  const y1Eng = input.includeInternalHours
    ? makeRange(y1Hours.low * input.hourlyRateUsd, y1Hours.high * input.hourlyRateUsd)
    : makeRange(0, 0);
  const y2Eng = input.includeInternalHours
    ? makeRange(y2Hours.low * input.hourlyRateUsd, y2Hours.high * input.hourlyRateUsd)
    : makeRange(0, 0);

  const y1Cash = sumRanges([y1Platform, y1Audit, pentest, insurance]);
  const y1Total = sumRanges([y1Cash, y1Eng]);
  const y2Cash = sumRanges([y2Platform, y2Audit, pentest, insurance]);
  const y2Total = sumRanges([y2Cash, y2Eng]);

  return {
    input,
    auditBundled,
    year1: {
      cashOutOfPocket: y1Cash,
      allInTotal: y1Total,
      engineeringHours: y1Hours,
      breakdown: {
        platform: y1Platform,
        audit: y1Audit,
        pentest,
        insurance,
        engineering: y1Eng,
      },
    },
    year2: {
      cashOutOfPocket: y2Cash,
      allInTotal: y2Total,
      engineeringHours: y2Hours,
      platformRenewalUpliftPct: { low: upliftLow, high: upliftHigh },
      breakdown: {
        platform: y2Platform,
        audit: y2Audit,
        pentest,
        insurance,
        engineering: y2Eng,
      },
    },
    twoYearCashOutOfPocket: sumRanges([y1Cash, y2Cash]),
    twoYearAllInTotal: sumRanges([y1Total, y2Total]),
    provenance: "community_range" as const,
    lastVerifiedAt: ASSUMPTIONS.last_verified_at,
    interactiveUrl: buildCalculatorShareUrl(input),
    source: SITE_URL,
  };
}

export function comparePlatforms(options: {
  platforms?: PlatformOption[];
  headcount?: number;
  auditType?: "type1" | "type2";
  auditorTier?: AuditorTierOption;
}) {
  const headcount = options.headcount ?? 35;
  const auditType = options.auditType ?? "type2";
  const auditorTier = options.auditorTier ?? "boutique-cpa";
  const selected =
    options.platforms && options.platforms.length > 0
      ? options.platforms
      : (getCompliancePlatforms().map((v) => v.id) as PlatformOption[]);

  const rows = selected.map((platform) => {
    const est = estimateSoc2Cost({
      platform,
      headcount,
      auditType,
      auditorTier,
      includePentest: true,
      includeCyberInsurance: false,
      includeInternalHours: false,
    });
    const vendor = platform === "manual" ? undefined : getVendorById(platform);
    return {
      platform,
      name: vendor?.name ?? "No Platform (DIY / Spreadsheets)",
      auditBundled: est.auditBundled,
      year1Platform: est.year1.breakdown.platform,
      year1Audit: est.year1.breakdown.audit,
      year1Cash: est.year1.cashOutOfPocket,
      year2Cash: est.year2.cashOutOfPocket,
      twoYearCash: est.twoYearCashOutOfPocket,
      renewalUpliftPct: est.year2.platformRenewalUpliftPct,
      pricingPageUrl: vendor ? `${SITE_URL}/pricing/${vendor.id}` : SITE_URL,
    };
  });

  rows.sort((a, b) => a.twoYearCash.median - b.twoYearCash.median);

  return {
    scenario: {
      headcount,
      auditType,
      auditorTier,
      observationMonths: 3,
      includePentest: true,
      engineeringHoursIncluded: false,
    },
    rankedByTwoYearCashMedian: rows,
    provenance: "community_range" as const,
    lastVerifiedAt: ASSUMPTIONS.last_verified_at,
    compareUrl: `${SITE_URL}/compare/soc-2-platforms`,
  };
}
