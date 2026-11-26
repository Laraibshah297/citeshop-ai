import fs from "fs";
import path from "path";
import os from "os";
import {
  ProductOptimizationBundle,
  StoreProduct,
  StoreRecord,
  SyncLogEntry,
  UserProfile,
} from "@/types/citeshop";
import { evaluateProductGeoScore } from "@/lib/engine/geo-scorer";
import { generateApiKey } from "@/lib/auth/session";

export interface DatabaseState {
  users: UserProfile[];
  stores: StoreRecord[];
  products: StoreProduct[];
  optimizations: ProductOptimizationBundle[];
  syncLogs: SyncLogEntry[];
}

const RUNTIME_DB_PATH = path.join(os.tmpdir(), "citeshop-ai-runtime-db-v1.json");

function createInitialSeedState(): DatabaseState {
  const now = new Date().toISOString();

  const founderUser: UserProfile = {
    id: "usr_founder_01",
    email: "founder@citeshop.ai",
    name: "Haroon (Founder & Lead Architect)",
    role: "founder",
    plan: "agency",
    apiKey: "cs_live_9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c",
    createdAt: now,
  };

  const stores: StoreRecord[] = [
    {
      id: "store_shopify_01",
      userId: founderUser.id,
      name: "AetherGear Technical Carry",
      domain: "aethergear-carry.myshopify.com",
      platform: "shopify",
      currency: "USD",
      returnWindowDays: 30,
      freeReturns: true,
      shippingDaysMin: 1,
      shippingDaysMax: 2,
      shippingFlatRate: 0,
      accessTokenMasked: "shpat_••••••••••••••••4f9a",
      hasLlmsTxt: false,
      hasUcpManifest: false,
      aiBotsAllowed: true,
      avgGeoScore: 38,
      llmsTxtContent: "",
      ucpJsonContent: "",
      lastScannedAt: now,
      createdAt: now,
    },
    {
      id: "store_woo_02",
      userId: founderUser.id,
      name: "Luminary Studio Acoustics",
      domain: "luminaryacoustics.com",
      platform: "woocommerce",
      currency: "USD",
      returnWindowDays: 45,
      freeReturns: true,
      shippingDaysMin: 2,
      shippingDaysMax: 4,
      shippingFlatRate: 0,
      accessTokenMasked: "ck_••••••••••••••••88b1",
      hasLlmsTxt: false,
      hasUcpManifest: false,
      aiBotsAllowed: true,
      avgGeoScore: 41,
      llmsTxtContent: "",
      ucpJsonContent: "",
      lastScannedAt: now,
      createdAt: now,
    },
    {
      id: "store_shopify_03",
      userId: founderUser.id,
      name: "Verdant Clinical Botanics",
      domain: "verdantbotanics.myshopify.com",
      platform: "shopify",
      currency: "USD",
      returnWindowDays: 60,
      freeReturns: true,
      shippingDaysMin: 1,
      shippingDaysMax: 3,
      shippingFlatRate: 0,
      accessTokenMasked: "shpat_••••••••••••••••91c2",
      hasLlmsTxt: false,
      hasUcpManifest: false,
      aiBotsAllowed: true,
      avgGeoScore: 35,
      llmsTxtContent: "",
      ucpJsonContent: "",
      lastScannedAt: now,
      createdAt: now,
    },
  ];

  const rawProducts: Omit<StoreProduct, "geoScoreBefore" | "geoScoreCurrent" | "audit">[] = [
    // Store 1: AetherGear (Shopify)
    {
      id: "prod_ag_01",
      storeId: "store_shopify_01",
      externalId: "gid://shopify/Product/884120911",
      title: "Apex 24L Waterproof Commuter Pack",
      handle: "apex-24l-waterproof-commuter-pack",
      description:
        "Our flagship sleek everyday backpack built for modern creators and daily rain commutes. Ultra-durable shell with padded laptop sleeve and hidden passport pocket.",
      price: 119.0,
      compareAtPrice: 149.0,
      currency: "USD",
      category: "Backpacks & Technical Carry",
      vendor: "AetherGear",
      sku: "AG-APEX-24L-BLK",
      gtin: "",
      imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      inventoryQuantity: 64,
      rating: 4.9,
      reviewCount: 184,
      rawAttributes: {
        Color: "Obsidian Black",
        Style: "Commuter",
      },
      hasJsonLd: false,
      hasReturnSchema: false,
      hasShippingSchema: false,
      hasFaqSchema: false,
      status: "unoptimized",
      updatedAt: now,
    },
    {
      id: "prod_ag_02",
      storeId: "store_shopify_01",
      externalId: "gid://shopify/Product/884120912",
      title: "Nomad 40L Carry-On Travel Duffel",
      handle: "nomad-40l-carry-on-travel-duffel",
      description:
        "Airline carry-on compliant 40L convertible duffel backpack. Features ballistic nylon, lockable YKK AquaGuard zippers, and stowable ergonomic shoulder straps.",
      price: 165.0,
      compareAtPrice: 195.0,
      currency: "USD",
      category: "Travel Bags & Luggage",
      vendor: "AetherGear",
      sku: "AG-NOMAD-40L-OLV",
      gtin: "",
      imageUrl: "https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      inventoryQuantity: 38,
      rating: 4.8,
      reviewCount: 97,
      rawAttributes: {
        Capacity: "40 Liters",
        Color: "Tactical Olive",
      },
      hasJsonLd: true,
      hasReturnSchema: false,
      hasShippingSchema: false,
      hasFaqSchema: false,
      status: "unoptimized",
      updatedAt: now,
    },
    {
      id: "prod_ag_03",
      storeId: "store_shopify_01",
      externalId: "gid://shopify/Product/884120913",
      title: "VoltGuard Tech Cable & SSD Organizer Pouch",
      handle: "voltguard-tech-cable-ssd-organizer",
      description:
        "Weatherproof origami-style tech pouch for chargers, power banks, SD cards, and cables. Stands upright on any desk.",
      price: 45.0,
      currency: "USD",
      category: "Tech Organizers",
      vendor: "AetherGear",
      sku: "AG-VOLT-PCH-01",
      gtin: "",
      imageUrl: "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      inventoryQuantity: 140,
      rating: 4.9,
      reviewCount: 215,
      rawAttributes: {
        Color: "Carbon Grey",
      },
      hasJsonLd: false,
      hasReturnSchema: false,
      hasShippingSchema: false,
      hasFaqSchema: false,
      status: "unoptimized",
      updatedAt: now,
    },
    {
      id: "prod_ag_04",
      storeId: "store_shopify_01",
      externalId: "gid://shopify/Product/884120914",
      title: "AeroSling 7L Crossbody Camera & EDC Bag",
      handle: "aerosling-7l-crossbody-camera-bag",
      description:
        "Quick-access magnetic buckle sling designed for mirrorless cameras, iPad Mini, and daily urban carry.",
      price: 79.0,
      currency: "USD",
      category: "Slings & Crossbody",
      vendor: "AetherGear",
      sku: "AG-SLING-7L-BLK",
      gtin: "",
      imageUrl: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      inventoryQuantity: 52,
      rating: 4.7,
      reviewCount: 64,
      rawAttributes: {
        Volume: "7L",
      },
      hasJsonLd: false,
      hasReturnSchema: false,
      hasShippingSchema: false,
      hasFaqSchema: false,
      status: "unoptimized",
      updatedAt: now,
    },

    // Store 2: Luminary Studio Acoustics (WooCommerce)
    {
      id: "prod_la_01",
      storeId: "store_woo_02",
      externalId: "wc_prod_4401",
      title: "HaloPro Planar Magnetic Studio Headphones",
      handle: "halopro-planar-magnetic-studio-headphones",
      description:
        "Reference-grade open-back planar magnetic headphones engineered for mixing, mastering, and audiophile spatial accuracy. Detachable balanced OFC cable included.",
      price: 299.0,
      compareAtPrice: 349.0,
      currency: "USD",
      category: "Studio Headphones",
      vendor: "Luminary Acoustics",
      sku: "LA-HALO-PM1",
      gtin: "",
      imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      inventoryQuantity: 29,
      rating: 4.9,
      reviewCount: 132,
      rawAttributes: {
        Driver: "Planar Magnetic",
        Type: "Open-Back",
      },
      hasJsonLd: true,
      hasReturnSchema: false,
      hasShippingSchema: false,
      hasFaqSchema: false,
      status: "unoptimized",
      updatedAt: now,
    },
    {
      id: "prod_la_02",
      storeId: "store_woo_02",
      externalId: "wc_prod_4402",
      title: "VoxStream USB-C & XLR Podcast Dynamic Microphone",
      handle: "voxstream-usbc-xlr-podcast-dynamic-mic",
      description:
        "Dual-output broadcast dynamic microphone with built-in low-noise preamp, tap-to-mute capacitive sensor, and cardioid room-noise rejection.",
      price: 149.0,
      currency: "USD",
      category: "Microphones & Podcasting",
      vendor: "Luminary Acoustics",
      sku: "LA-VOX-DX2",
      gtin: "",
      imageUrl: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      inventoryQuantity: 85,
      rating: 4.8,
      reviewCount: 209,
      rawAttributes: {
        Connection: "USB-C + XLR",
      },
      hasJsonLd: false,
      hasReturnSchema: false,
      hasShippingSchema: false,
      hasFaqSchema: false,
      status: "unoptimized",
      updatedAt: now,
    },
    {
      id: "prod_la_03",
      storeId: "store_woo_02",
      externalId: "wc_prod_4403",
      title: "IsoMount Low-Profile Boom Arm Desk Stand",
      handle: "isomount-low-profile-boom-arm",
      description:
        "Under-monitor low-profile aluminum microphone boom arm with internal magnetic cable channels and 360-degree silent ball head.",
      price: 89.0,
      currency: "USD",
      category: "Studio Mounts & Desk Gear",
      vendor: "Luminary Acoustics",
      sku: "LA-ISO-ARM",
      gtin: "",
      imageUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      inventoryQuantity: 47,
      rating: 4.7,
      reviewCount: 78,
      rawAttributes: {
        Material: "CNC Aluminum",
      },
      hasJsonLd: false,
      hasReturnSchema: false,
      hasShippingSchema: false,
      hasFaqSchema: false,
      status: "unoptimized",
      updatedAt: now,
    },

    // Store 3: Verdant Clinical Botanics (Shopify)
    {
      id: "prod_vb_01",
      storeId: "store_shopify_03",
      externalId: "gid://shopify/Product/992011001",
      title: "PhytoBarrier 15% Vitamin C + Ferulic Brightening Serum",
      handle: "phytobarrier-15-vitamin-c-ferulic-serum",
      description:
        "Clinical antioxidant glow serum formulated with stabilized L-Ascorbic Acid, Ferulic Acid, and Hyaluronic Acid for hyperpigmentation and sensitive skin barrier repair.",
      price: 58.0,
      currency: "USD",
      category: "Clinical Serums & Treatments",
      vendor: "Verdant Botanics",
      sku: "VB-VITC-30ML",
      gtin: "",
      imageUrl: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      inventoryQuantity: 112,
      rating: 4.9,
      reviewCount: 310,
      rawAttributes: {
        Size: "30ml / 1 fl oz",
      },
      hasJsonLd: false,
      hasReturnSchema: false,
      hasShippingSchema: false,
      hasFaqSchema: false,
      status: "unoptimized",
      updatedAt: now,
    },
    {
      id: "prod_vb_02",
      storeId: "store_shopify_03",
      externalId: "gid://shopify/Product/992011002",
      title: "Ceramide Cloud Night Recovery Peptide Cream",
      handle: "ceramide-cloud-night-recovery-peptide-cream",
      description:
        "Fragrance-free biomimetic ceramide moisturizer that locks in 72-hour hydration for dry, retinoid-treated, or compromised skin barriers.",
      price: 48.0,
      currency: "USD",
      category: "Moisturizers & Barrier Repair",
      vendor: "Verdant Botanics",
      sku: "VB-CERA-50ML",
      gtin: "",
      imageUrl: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80",
      inStock: true,
      inventoryQuantity: 94,
      rating: 4.8,
      reviewCount: 165,
      rawAttributes: {
        Size: "50ml",
      },
      hasJsonLd: false,
      hasReturnSchema: false,
      hasShippingSchema: false,
      hasFaqSchema: false,
      status: "unoptimized",
      updatedAt: now,
    },
  ];

  const products: StoreProduct[] = rawProducts.map((p) => {
    const store = stores.find((s) => s.id === p.storeId);
    const dummyProd: StoreProduct = {
      ...p,
      geoScoreBefore: 0,
      geoScoreCurrent: 0,
    };
    const audit = evaluateProductGeoScore(dummyProd, store);
    return {
      ...dummyProd,
      geoScoreBefore: audit.overallScore,
      geoScoreCurrent: audit.overallScore,
      audit,
    };
  });

  // Update each store's average GEO score
  for (const store of stores) {
    const storeProds = products.filter((p) => p.storeId === store.id);
    if (storeProds.length > 0) {
      store.avgGeoScore = Math.round(
        storeProds.reduce((sum, p) => sum + p.geoScoreCurrent, 0) / storeProds.length
      );
    }
  }

  const syncLogs: SyncLogEntry[] = [
    {
      id: "log_01",
      storeId: "store_shopify_01",
      action: "CATALOG_IMPORT",
      target: "aethergear-carry.myshopify.com",
      status: "success",
      details: "Imported 4 products via Shopify Storefront & Admin connector. Initial avg GEO score: 34/100.",
      timestamp: now,
    },
    {
      id: "log_02",
      storeId: "store_woo_02",
      action: "CATALOG_IMPORT",
      target: "luminaryacoustics.com",
      status: "success",
      details: "Connected WooCommerce REST API v3. Identified 3 products missing MerchantReturnPolicy and llms.txt.",
      timestamp: now,
    },
  ];

  return {
    users: [founderUser],
    stores,
    products,
    optimizations: [],
    syncLogs,
  };
}

let memoryState: DatabaseState | null = null;

export function getDbState(): DatabaseState {
  if (memoryState) return memoryState;
  try {
    if (fs.existsSync(RUNTIME_DB_PATH)) {
      const raw = fs.readFileSync(RUNTIME_DB_PATH, "utf8");
      memoryState = JSON.parse(raw) as DatabaseState;
      return memoryState;
    }
  } catch {
    // Fallback to seed state if temp file is corrupted
  }
  memoryState = createInitialSeedState();
  saveDbState(memoryState);
  return memoryState;
}

export function saveDbState(state: DatabaseState): void {
  memoryState = state;
  try {
    fs.writeFileSync(RUNTIME_DB_PATH, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Ignore read-only file errors in strict edge environments; memoryState remains active
  }
}

export function resetDbState(): DatabaseState {
  memoryState = createInitialSeedState();
  saveDbState(memoryState);
  return memoryState;
}

export function recalculateStoreMetrics(storeId: string): StoreRecord | undefined {
  const db = getDbState();
  const store = db.stores.find((s) => s.id === storeId);
  if (!store) return undefined;

  const storeProducts = db.products.filter((p) => p.storeId === storeId);
  for (const prod of storeProducts) {
    const audit = evaluateProductGeoScore(prod, store);
    prod.audit = audit;
    prod.geoScoreCurrent = audit.overallScore;
  }

  if (storeProducts.length > 0) {
    store.avgGeoScore = Math.round(
      storeProducts.reduce((sum, p) => sum + p.geoScoreCurrent, 0) / storeProducts.length
    );
  }
  store.lastScannedAt = new Date().toISOString();
  saveDbState(db);
  return store;
}

export function rotateUserApiKey(userId: string): string {
  const db = getDbState();
  const user = db.users.find((u) => u.id === userId) || db.users[0];
  const newKey = generateApiKey("cs_live");
  user.apiKey = newKey;
  saveDbState(db);
  return newKey;
}
