import { GeoAuditResult, GeoCheckItem, StoreProduct, StoreRecord } from "@/types/citeshop";

/**
 * CiteShop AI — 3-Layer, 12-Point Deterministic + Semantic GEO Scoring Engine (0–100)
 * Layer 1: AI Crawler Access (25 points)
 * Layer 2: Structured Catalog Representation (45 points)
 * Layer 3: Citation & Buyer-Prompt Proof (30 points)
 */
export function evaluateProductGeoScore(
  product: StoreProduct,
  store?: Pick<StoreRecord, "hasLlmsTxt" | "hasUcpManifest" | "aiBotsAllowed" | "returnWindowDays">
): GeoAuditResult {
  const hasLlmsTxt = store?.hasLlmsTxt ?? (product.status !== "unoptimized");
  const hasUcpManifest = store?.hasUcpManifest ?? (product.status !== "unoptimized");
  const aiBotsAllowed = store?.aiBotsAllowed ?? true;

  const attrCount = Object.keys(product.rawAttributes || {}).length;
  const descLength = (product.description || "").trim().length;
  const hasNumericDimensions = /\b(\d+(\.\d+)?\s*(cm|mm|in|inch|inches|kg|lb|lbs|oz|ml|l|mah|w|wh|gb|hr|hours|days))\b/i.test(
    `${product.description} ${JSON.stringify(product.rawAttributes)}`
  );
  const hasUseCaseContext = /\b(ideal for|designed for|compatible with|fits|waterproof|ergonomic|certified|warranty|organic|vegan|travel|commute|gaming|studio)\b/i.test(
    `${product.description} ${JSON.stringify(product.rawAttributes)}`
  );

  const checks: GeoCheckItem[] = [
    // LAYER 1: ACCESS LAYER (25 PTS)
    {
      id: "acc_robots_ai",
      layer: "access",
      label: "AI Crawler Directives (GPTBot, Google-Extended, PerplexityBot)",
      passed: aiBotsAllowed,
      pointsEarned: aiBotsAllowed ? 8 : 0,
      maxPoints: 8,
      impact: "critical",
      recommendation: "Allow GPTBot, OAI-SearchBot, Google-Extended, PerplexityBot, and ClaudeBot in robots.txt.",
    },
    {
      id: "acc_llms_txt",
      layer: "access",
      label: "Storefront /llms.txt Catalog Index",
      passed: hasLlmsTxt,
      pointsEarned: hasLlmsTxt ? 9 : 0,
      maxPoints: 9,
      impact: "critical",
      recommendation: "Publish a machine-readable /llms.txt index summarizing products, specs, and store policies.",
    },
    {
      id: "acc_ucp_feed",
      layer: "access",
      label: "Universal Commerce Protocol (/.well-known/ucp.json)",
      passed: hasUcpManifest,
      pointsEarned: hasUcpManifest ? 8 : 0,
      maxPoints: 8,
      impact: "high",
      recommendation: "Expose /.well-known/ucp.json so autonomous AI shopping agents can verify checkout & policy endpoints.",
    },

    // LAYER 2: REPRESENTATION LAYER (45 PTS)
    {
      id: "rep_json_ld",
      layer: "representation",
      label: "Schema.org Product & Offer JSON-LD",
      passed: product.hasJsonLd,
      pointsEarned: product.hasJsonLd ? 12 : 0,
      maxPoints: 12,
      impact: "critical",
      recommendation: "Inject complete application/ld+json Product + Offer + AggregateRating markup into theme head.",
    },
    {
      id: "rep_gtin_sku",
      layer: "representation",
      label: "Global Trade Item Number (GTIN / MPN / SKU)",
      passed: Boolean(product.gtin && product.gtin.length >= 8 && product.sku),
      pointsEarned: product.gtin && product.gtin.length >= 8 ? 8 : product.sku ? 3 : 0,
      maxPoints: 8,
      impact: "high",
      recommendation: "Include explicit GTIN-13/UPC and MPN identifiers so AI shopping engines match exact product entities.",
    },
    {
      id: "rep_return_policy",
      layer: "representation",
      label: "Explicit MerchantReturnPolicy Schema",
      passed: product.hasReturnSchema,
      pointsEarned: product.hasReturnSchema ? 9 : 0,
      maxPoints: 9,
      impact: "critical",
      recommendation: "Add hasMerchantReturnPolicy with exact returnWindowDays and free-return flags in Offer JSON-LD.",
    },
    {
      id: "rep_shipping_sla",
      layer: "representation",
      label: "Structured OfferShippingDetails & Transit SLA",
      passed: product.hasShippingSchema,
      pointsEarned: product.hasShippingSchema ? 8 : 0,
      maxPoints: 8,
      impact: "high",
      recommendation: "Declare explicit handlingTime, transitTime, and shippingRate inside OfferShippingDetails schema.",
    },
    {
      id: "rep_metafields",
      layer: "representation",
      label: "Rich Metafield & Attribute Density (>= 5 Structured Specs)",
      passed: attrCount >= 5,
      pointsEarned: attrCount >= 5 ? 8 : attrCount >= 3 ? 4 : 1,
      maxPoints: 8,
      impact: "critical",
      recommendation: "Populate at least 5 structured key-value metafields (Material, Weight, Dimensions, Compatibility, Warranty).",
    },

    // LAYER 3: CITATION & PROMPT PROOF LAYER (30 PTS)
    {
      id: "prf_numeric_specs",
      layer: "proof",
      label: "Quantitative & Measurable Spec Density",
      passed: hasNumericDimensions && descLength >= 140,
      pointsEarned: hasNumericDimensions && descLength >= 140 ? 8 : hasNumericDimensions ? 4 : 1,
      maxPoints: 8,
      impact: "high",
      recommendation: "Replace vague adjectives with exact measurements (e.g., '16-inch laptop compartment, 0.85 kg weight').",
    },
    {
      id: "prf_faq_schema",
      layer: "proof",
      label: "Conversational Q&A / FAQPage Schema Pairs",
      passed: product.hasFaqSchema,
      pointsEarned: product.hasFaqSchema ? 8 : 0,
      maxPoints: 8,
      impact: "high",
      recommendation: "Embed 3-5 high-intent buyer Q&A pairs answering sizing, compatibility, and care constraints.",
    },
    {
      id: "prf_prompt_context",
      layer: "proof",
      label: "Multi-Constraint Buyer Prompt Alignment",
      passed: hasUseCaseContext && attrCount >= 4,
      pointsEarned: hasUseCaseContext && attrCount >= 4 ? 8 : hasUseCaseContext ? 4 : 2,
      maxPoints: 8,
      impact: "high",
      recommendation: "Include explicit 'Best For / Compatibility / Use-Case' statements matching natural AI shopping prompts.",
    },
    {
      id: "prf_social_proof",
      layer: "proof",
      label: "Verified Review Aggregate & Trust Signals",
      passed: product.reviewCount >= 10 && product.rating >= 4.0,
      pointsEarned: product.reviewCount >= 10 ? 6 : 3,
      maxPoints: 6,
      impact: "medium",
      recommendation: "Expose AggregateRating (ratingValue + reviewCount) in structured schema for LLM citation confidence.",
    },
  ];

  const accessScore = checks
    .filter((c) => c.layer === "access")
    .reduce((acc, c) => acc + c.pointsEarned, 0);
  const representationScore = checks
    .filter((c) => c.layer === "representation")
    .reduce((acc, c) => acc + c.pointsEarned, 0);
  const proofScore = checks
    .filter((c) => c.layer === "proof")
    .reduce((acc, c) => acc + c.pointsEarned, 0);

  const overallScore = Math.min(100, accessScore + representationScore + proofScore);

  let grade: GeoAuditResult["grade"] = "F";
  if (overallScore >= 92) grade = "A+";
  else if (overallScore >= 82) grade = "A";
  else if (overallScore >= 70) grade = "B";
  else if (overallScore >= 55) grade = "C";
  else if (overallScore >= 40) grade = "D";

  const aiCitationProbability = Math.min(
    98,
    Math.max(8, Math.round(overallScore * 0.96))
  );

  const criticalGaps = checks
    .filter((c) => !c.passed)
    .map((c) => c.label);

  return {
    overallScore,
    accessScore,
    representationScore,
    proofScore,
    grade,
    aiCitationProbability,
    checks,
    criticalGaps,
  };
}
