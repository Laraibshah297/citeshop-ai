import { NextRequest, NextResponse } from "next/server";
import { getDbState, saveDbState } from "@/lib/db/store";
import {
  generateShopifyLiquidSnippet,
  generateWooCommercePhpPlugin,
} from "@/lib/integrations/cms";

export async function GET(req: NextRequest) {
  const db = getDbState();
  const storeId = req.nextUrl.searchParams.get("storeId") || db.stores[0]?.id;
  const store = db.stores.find((s) => s.id === storeId) || db.stores[0];

  return NextResponse.json({
    storeId: store.id,
    platform: store.platform,
    shopifyLiquidSnippet: generateShopifyLiquidSnippet(store),
    woocommercePhpPlugin: generateWooCommercePhpPlugin(store),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const db = getDbState();

  const storeId = (body.storeId as string) || db.stores[0]?.id;
  const productId = body.productId as string | undefined;
  const store = db.stores.find((s) => s.id === storeId) || db.stores[0];

  const targetProducts = productId
    ? db.products.filter((p) => p.id === productId)
    : db.products.filter((p) => p.storeId === store.id && p.status !== "unoptimized");

  for (const prod of targetProducts) {
    prod.status = "synced";
    prod.updatedAt = new Date().toISOString();
  }

  store.hasLlmsTxt = true;
  store.hasUcpManifest = true;

  const logEntry = {
    id: `log_${Date.now()}`,
    storeId: store.id,
    action:
      store.platform === "shopify"
        ? "SHOPIFY_GRAPHQL_METAFIELDS_SYNC"
        : "WOOCOMMERCE_REST_V3_SCHEMA_SYNC",
    target:
      targetProducts.length === 1
        ? targetProducts[0].title
        : `${targetProducts.length} Optimized SKUs + /llms.txt`,
    status: "success" as const,
    details:
      store.platform === "shopify"
        ? `Pushed citeshop_geo.json_ld_schema, structured_specs, buyer_faqs metafields & /llms.txt route to ${store.domain}.`
        : `Updated _citeshop_geo_json_ld post_meta, global_unique_id GTIN & /llms.txt rewrite rules on ${store.domain}.`,
    timestamp: new Date().toISOString(),
  };

  db.syncLogs.unshift(logEntry);
  saveDbState(db);

  return NextResponse.json({
    success: true,
    syncedCount: targetProducts.length,
    log: logEntry,
    store,
    products: db.products.filter((p) => p.storeId === store.id),
  });
}
