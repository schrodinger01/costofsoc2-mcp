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
export type QuoteMode = "negotiated_floor" | "initial_quote";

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

export interface RangePair {
  low: number;
  high: number;
}

export interface CalculatorAssumptions {
  last_verified_at: string;
  source_type: string;
  source_notes: string;
  cloud_environment_multiplier: Record<CloudEnvOption, number>;
  observation_window_audit_multiplier: Record<"3" | "6" | "12", number>;
  quote_mode_multipliers: Record<
    QuoteMode,
    {
      platform: RangePair;
      bundled_platform: RangePair;
      boutique_cpa: RangePair;
      enterprise_cpa: RangePair;
    }
  >;
  addon_pricing_annual_usd: {
    extra_framework_per_item: Record<QuoteMode, RangePair>;
    trust_center_module: Record<QuoteMode, RangePair>;
  };
  type1_then_type2_bundle_discount: number;
  cyber_insurance_annual_usd: {
    small_1_25: RangePair;
    growth_26_100: RangePair;
    scale_101_200: RangePair;
  };
  engineering_hours: {
    default_hourly_rate_usd: number;
    with_platform_year1: Record<AuditType, RangePair>;
    manual_diy_year1: Record<AuditType, RangePair>;
    year2_maintenance_ratio_with_platform: number;
    year2_maintenance_ratio_manual_diy: number;
    headcount_scaling_per_50_employees: number;
  };
}

export interface CommunityQuote {
  vendor_id: string;
  scope: string;
  audit_included: boolean | null;
  annual_usd_low: number;
  annual_usd_high: number;
  quote_stage: string;
  source_type: "community_firsthand" | "community_hearsay";
  source_platform: "reddit" | "trustpilot";
  source_url: string | null;
  reported_date: string;
  headcount: number | null;
  notes: string;
}

export interface CommunityQuotesDataset {
  collected_at: string;
  disclaimer: string;
  quotes: CommunityQuote[];
}

export interface ContractRenewalTrap {
  id: string;
  title: string;
  summary: string;
  evidence: string;
  mitigation: string;
  relatedVendors: readonly string[];
}

export interface EstimateInput {
  auditType: AuditType;
  headcount: number;
  cloudEnv: CloudEnvOption;
  observationMonths: ObservationMonths;
  platform: PlatformOption;
  auditorTier: AuditorTierOption;
  quoteMode: QuoteMode;
  extraFrameworksCount: number;
  includeTrustCenter: boolean;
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

export const COMMUNITY_QUOTES_DATASET: CommunityQuotesDataset = JSON.parse(
  fs.readFileSync(path.join(DATA_DIR, "community-quotes.seed.json"), "utf8")
);

export const CONTRACT_RENEWAL_TRAPS: readonly ContractRenewalTrap[] = [
  {
    id: "audit-excluded",
    title: "1. Platform Fee Excludes the Independent CPA Audit",
    summary:
      "Most GRC platform quotes cover compliance automation software only — not the licensed CPA firm required to sign your SOC 2 report.",
    evidence:
      "Multiple Reddit r/soc2 reports (2025-08) confirm $15k-$20k+ Vanta/Drata quotes exclude CPA fees; standalone audits add $2.5k-$3k at the extreme startup floor or $8k-$10k+ typically.",
    mitigation:
      "Demand separate line items for platform software vs. CPA audit before signing, and benchmark 2-3 independent CPA SOWs.",
    relatedVendors: ["vanta", "drata", "sprinto", "delve", "secureframe"],
  },
  {
    id: "year2-renewal-jump",
    title: "2. Year 2 Renewal Cliff After Year 1 Promo Discounts",
    summary:
      "Introductory startup, accelerator, or prepaid Year 1 discounts commonly expire around month 10 when renewal negotiations begin.",
    evidence:
      "A verified Trustpilot firsthand report (2024-04) documented a $3,000 Sprinto Year 1 promo jumping to a $5,000 Year 2 charge attempt (+67%); Reddit buyers report Vanta/Drata uplifts of 10%-25%+ at renewal.",
    mitigation:
      "Write a hard Year 2 renewal cap (e.g., 5%-10% max uplift) and fixed headcount tier bands directly into your Year 1 order form.",
    relatedVendors: ["vanta", "drata", "sprinto", "delve", "secureframe", "thoropass"],
  },
  {
    id: "unbundling-extra-frameworks",
    title: "3. Extra Framework Upsells & Feature Unbundling",
    summary:
      "Adding ISO 27001, HIPAA, HITRUST, NIST, or a paid Trust Center is priced per item, and previously bundled features may be split out at renewal.",
    evidence:
      "Reddit r/soc2 reports cite +$2.5k-$10k per extra framework or Trust Center (with Vanta per-framework pricing cited rising $7.5k -> $10k) and a firsthand Drata 3-framework contract at $50,000/yr, plus reports of Drata unbundling features at renewal.",
    mitigation:
      "Lock add-on pricing for ISO 27001, HIPAA, and Trust Center in writing up front if you expect to expand frameworks within 24 months.",
    relatedVendors: ["vanta", "drata", "sprinto"],
  },
  {
    id: "no-midterm-cancellation",
    title: "4. Rigid Annual Lock-In & No Mid-Term Cancellation",
    summary:
      "Annual compliance contracts are generally non-cancellable and non-refundable even if onboarding stalls or your roadmap shifts.",
    evidence:
      "Two Trustpilot Vanta reviews (2026-08, 2026-10) report full annual contract balances enforced despite zero platform usage; the Trustpilot Sprinto review (2024-04) reported a $3,000 prepaid promo refund refused prior to onboarding.",
    mitigation:
      "Confirm audit readiness and timeline before signing an annual order form, and negotiate a 30-day onboarding exit or milestone clause if possible.",
    relatedVendors: ["vanta", "sprinto", "drata"],
  },
  {
    id: "auto-renewal-disputes",
    title: "5. Auto-Renewal Notice Deadlines & Access Disputes",
    summary:
      "Missing a 30- to 60-day written non-renewal notice window can lock in another full year — and billing disputes can cut off evidence access.",
    evidence:
      "A verified Trustpilot Vanta report (2026-06) cited $8,250 paid on an auto-renewal year followed by revoked platform access, refused refund, and an offer to pay ~$2,500 more to extend.",
    mitigation:
      "Strike automatic renewal clauses or set a mandatory calendar alert 90 days before contract end, and export all policies/evidence before renewal talks.",
    relatedVendors: ["vanta", "drata", "sprinto"],
  },
];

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

export function getCommunityQuotesByVendor(vendorId: string): CommunityQuote[] {
  if (vendorId === "boutique-cpa" || vendorId === "cpa") {
    return COMMUNITY_QUOTES_DATASET.quotes.filter((q) =>
      q.vendor_id.startsWith("cpa_auditor_")
    );
  }
  return COMMUNITY_QUOTES_DATASET.quotes.filter((q) => q.vendor_id === vendorId);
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
    mode: input.quoteMode,
    frameworks: String(input.extraFrameworksCount),
    trust: String(input.includeTrustCenter),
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
    quoteMode: raw.quoteMode ?? "initial_quote",
    extraFrameworksCount: Math.min(
      3,
      Math.max(0, Math.round(raw.extraFrameworksCount ?? 0))
    ),
    includeTrustCenter: raw.includeTrustCenter ?? false,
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
  const modeCfg = ASSUMPTIONS.quote_mode_multipliers[input.quoteMode];

  // 1. Platform software
  let y1Platform = makeRange(0, 0);
  let y2Platform = makeRange(0, 0);
  let upliftLow = 0;
  let upliftHigh = 0;
  if (platformVendor) {
    const band = getPricingBandForHeadcount(platformVendor, input.headcount);
    const platCloud =
      input.cloudEnv === "hybrid" ? 1.1 : input.cloudEnv === "multi" ? 1.05 : 1.0;
    const platMode = platformVendor.audit_bundled
      ? modeCfg.bundled_platform
      : modeCfg.platform;

    y1Platform = makeRange(
      band.annual_usd_low * platCloud * platMode.low,
      band.annual_usd_high * platCloud * platMode.high
    );
    upliftLow = platformVendor.renewal_uplift_low_pct;
    upliftHigh = platformVendor.renewal_uplift_high_pct;
    y2Platform = makeRange(
      y1Platform.low * (1 + upliftLow / 100),
      y1Platform.high * (1 + upliftHigh / 100)
    );
  }

  // 2. Standalone CPA audit fee
  let y1Audit = makeRange(0, 0);
  let y2Audit = makeRange(0, 0);
  if (!auditBundled) {
    const t1 = getPricingBandForHeadcount(auditor, input.headcount, "soc2_type1");
    const t2 = getPricingBandForHeadcount(auditor, input.headcount, "soc2_type2");
    const auditMode =
      input.auditorTier === "boutique-cpa"
        ? modeCfg.boutique_cpa
        : modeCfg.enterprise_cpa;

    if (input.auditType === "type1") {
      const f = cloudMul * headcountAuditFactor * manualFriction;
      y1Audit = makeRange(
        t1.annual_usd_low * f * auditMode.low,
        t1.annual_usd_high * f * auditMode.high
      );
    } else if (input.auditType === "type2") {
      const f = cloudMul * headcountAuditFactor * obsMul * manualFriction;
      y1Audit = makeRange(
        t2.annual_usd_low * f * auditMode.low,
        t2.annual_usd_high * f * auditMode.high
      );
    } else {
      const d = 1 - ASSUMPTIONS.type1_then_type2_bundle_discount;
      const f1 = cloudMul * headcountAuditFactor * manualFriction;
      const f2 = cloudMul * headcountAuditFactor * obsMul * manualFriction;
      y1Audit = makeRange(
        (t1.annual_usd_low * f1 + t2.annual_usd_low * f2) * auditMode.low * d,
        (t1.annual_usd_high * f1 + t2.annual_usd_high * f2) * auditMode.high * d
      );
    }
    const y2Base = cloudMul * headcountAuditFactor * y2ObsMul * manualFriction;
    y2Audit = makeRange(
      t2.annual_usd_low *
        y2Base *
        auditMode.low *
        (1 + auditor.renewal_uplift_low_pct / 100),
      t2.annual_usd_high *
        y2Base *
        auditMode.high *
        (1 + auditor.renewal_uplift_high_pct / 100)
    );
  }

  // 3. Extra Frameworks & Trust Center add-ons
  let y1Addons = makeRange(0, 0);
  let y2Addons = makeRange(0, 0);
  if (
    input.platform !== "manual" &&
    (input.extraFrameworksCount > 0 || input.includeTrustCenter)
  ) {
    const fwPair =
      ASSUMPTIONS.addon_pricing_annual_usd.extra_framework_per_item[
        input.quoteMode
      ];
    const tcPair =
      ASSUMPTIONS.addon_pricing_annual_usd.trust_center_module[input.quoteMode];
    const low =
      input.extraFrameworksCount * fwPair.low +
      (input.includeTrustCenter ? tcPair.low : 0);
    const high =
      input.extraFrameworksCount * fwPair.high +
      (input.includeTrustCenter ? tcPair.high : 0);
    y1Addons = makeRange(low, high);
    y2Addons = makeRange(
      y1Addons.low * (1 + upliftLow / 100),
      y1Addons.high * (1 + upliftHigh / 100)
    );
  }

  // 4. Pentest & Insurance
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

  // 5. Engineering hours
  const engCfg = ASSUMPTIONS.engineering_hours;
  const baseTable =
    input.platform === "manual"
      ? engCfg.manual_diy_year1
      : engCfg.with_platform_year1;
  const hcScale =
    1 +
    Math.floor(Math.max(0, input.headcount - 1) / 50) *
      engCfg.headcount_scaling_per_50_employees;
  const extraFrameworkScale = 1 + input.extraFrameworksCount * 0.25;
  const y1Hours = {
    low: Math.round(
      baseTable[input.auditType].low * hcScale * cloudMul * extraFrameworkScale
    ),
    high: Math.round(
      baseTable[input.auditType].high * hcScale * cloudMul * extraFrameworkScale
    ),
  };
  const y2Ratio =
    input.platform === "manual"
      ? engCfg.year2_maintenance_ratio_manual_diy
      : engCfg.year2_maintenance_ratio_with_platform;
  const y2Hours = {
    low: Math.round(
      baseTable.type2.low * y2Ratio * hcScale * cloudMul * extraFrameworkScale
    ),
    high: Math.round(
      baseTable.type2.high * y2Ratio * hcScale * cloudMul * extraFrameworkScale
    ),
  };
  const y1Eng = input.includeInternalHours
    ? makeRange(y1Hours.low * input.hourlyRateUsd, y1Hours.high * input.hourlyRateUsd)
    : makeRange(0, 0);
  const y2Eng = input.includeInternalHours
    ? makeRange(y2Hours.low * input.hourlyRateUsd, y2Hours.high * input.hourlyRateUsd)
    : makeRange(0, 0);

  const y1Cash = sumRanges([y1Platform, y1Audit, y1Addons, pentest, insurance]);
  const y1Total = sumRanges([y1Cash, y1Eng]);
  const y2Cash = sumRanges([y2Platform, y2Audit, y2Addons, pentest, insurance]);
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
        addons: y1Addons,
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
        addons: y2Addons,
        pentest,
        insurance,
        engineering: y2Eng,
      },
    },
    twoYearCashOutOfPocket: sumRanges([y1Cash, y2Cash]),
    twoYearAllInTotal: sumRanges([y1Total, y2Total]),
    contractRenewalTraps: CONTRACT_RENEWAL_TRAPS,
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
  quoteMode?: QuoteMode;
}) {
  const headcount = options.headcount ?? 35;
  const auditType = options.auditType ?? "type2";
  const auditorTier = options.auditorTier ?? "boutique-cpa";
  const quoteMode = options.quoteMode ?? "initial_quote";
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
      quoteMode,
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
      quoteMode,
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
