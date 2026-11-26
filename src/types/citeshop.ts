export type PlatformType = "shopify" | "woocommerce";

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: "founder" | "agency" | "developer";
  plan: "free" | "growth" | "agency";
  apiKey: string;
  createdAt: string;
}

export interface GeoCheckItem {
  id: string;
  layer: "access" | "representation" | "proof";
  label: string;
  passed: boolean;
  pointsEarned: number;
  maxPoints: number;
  impact: "critical" | "high" | "medium";
  recommendation: string;
}

export interface GeoAuditResult {
  overallScore: number;
  accessScore: number;         // max 25
  representationScore: number; // max 45
  proofScore: number;          // max 30
  grade: "A+" | "A" | "B" | "C" | "D" | "F";
  aiCitationProbability: number; // 0-100%
  checks: GeoCheckItem[];
  criticalGaps: string[];
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface PromptSimulationResult {
  engine: "ChatGPT Shopping" | "Google Gemini AI Mode" | "Perplexity Shopping";
  buyerPrompt: string;
  beforeRank: string;
  afterRank: string;
  beforeCited: boolean;
  afterCited: boolean;
  beforeResponseSnippet: string;
  afterResponseSnippet: string;
  confidenceDelta: string;
}

export interface AgentStepTelemetry {
  agentId: number;
  agentName: string;
  role: string;
  status: "completed" | "fallback";
  latencyMs: number;
  summary: string;
}

export interface ProductOptimizationBundle {
  id: string;
  productId: string;
  extractedSpecs: Record<string, string>;
  generatedFaqs: FAQItem[];
  targetBuyerPrompts: string[];
  enrichedDescription: string;
  comparisonHighlights: string[];
  jsonLdSchema: Record<string, unknown>;
  shopifyGraphqlPayload: Record<string, unknown>;
  woocommerceRestPayload: Record<string, unknown>;
  llmsTxtSnippet: string;
  promptSimulations: PromptSimulationResult[];
  agentTelemetry: AgentStepTelemetry[];
  scoreBefore: number;
  scoreAfter: number;
  aiModelUsed: string;
  durationMs: number;
  createdAt: string;
}

export interface StoreProduct {
  id: string;
  storeId: string;
  externalId: string;
  title: string;
  handle: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  currency: string;
  category: string;
  vendor: string;
  sku: string;
  gtin?: string;
  imageUrl?: string;
  inStock: boolean;
  inventoryQuantity: number;
  rating: number;
  reviewCount: number;
  rawAttributes: Record<string, string>;
  hasJsonLd: boolean;
  hasReturnSchema: boolean;
  hasShippingSchema: boolean;
  hasFaqSchema: boolean;
  geoScoreBefore: number;
  geoScoreCurrent: number;
  status: "unoptimized" | "optimized" | "synced";
  audit?: GeoAuditResult;
  latestOptimization?: ProductOptimizationBundle;
  updatedAt: string;
}

export interface StoreRecord {
  id: string;
  userId: string;
  name: string;
  domain: string;
  platform: PlatformType;
  currency: string;
  returnWindowDays: number;
  freeReturns: boolean;
  shippingDaysMin: number;
  shippingDaysMax: number;
  shippingFlatRate: number;
  accessTokenMasked: string;
  hasLlmsTxt: boolean;
  hasUcpManifest: boolean;
  aiBotsAllowed: boolean;
  avgGeoScore: number;
  llmsTxtContent: string;
  ucpJsonContent: string;
  lastScannedAt: string;
  createdAt: string;
}

export interface SyncLogEntry {
  id: string;
  storeId: string;
  action: string;
  target: string;
  status: "success" | "warning" | "error";
  details: string;
  timestamp: string;
}
