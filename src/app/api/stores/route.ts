import { NextRequest, NextResponse } from "next/server";
import {
  getDbState,
  recalculateStoreMetrics,
  resetDbState,
  saveDbState,
} from "@/lib/db/store";
import { importOrScrapeLiveStore } from "@/lib/integrations/cms";
import { compileStoreAgenticFeeds } from "@/lib/agents/pipeline";
import { PlatformType } from "@/types/citeshop";

export async function GET(req: NextRequest) {
  const db = getDbState();
  const storeId = req.nextUrl.searchParams.get("storeId");

  for (const store of db.stores) {
    const storeProds = db.products.filter((p) => p.storeId === store.id);
    if (!store.llmsTxtContent || !store.ucpJsonContent) {
      const feeds = compileStoreAgenticFeeds(store, storeProds);
      store.llmsTxtContent = feeds.llmsTxt;
      store.ucpJsonContent = feeds.ucpJson;
    }
  }

  const activeStore =
    (storeId && db.stores.find((s) => s.id === storeId)) || db.stores[0];
  const products = db.products.filter((p) => p.storeId === activeStore.id);

  return NextResponse.json({
    user: db.users[0],
    stores: db.stores,
    activeStore,
    products,
    allProductsCount: db.products.length,
    optimizationsCount: db.optimizations.length,
    syncLogs: db.syncLogs.slice(0, 20),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const db = getDbState();

  if (body.action === "reset_demo") {
    const fresh = resetDbState();
    return NextResponse.json({
      success: true,
      message: "Database reset to initial seed state.",
      stores: fresh.stores,
      activeStore: fresh.stores[0],
      products: fresh.products.filter((p) => p.storeId === fresh.stores[0].id),
    });
  }

  // Connect or live-scrape a new Shopify or WooCommerce store
  const domain = String(body.domain || "").trim();
  if (!domain) {
    return NextResponse.json(
      { error: "Please provide a valid store domain (e.g. gymshark.com or mystore.myshopify.com)." },
      { status: 400 }
    );
  }

  const platform: PlatformType =
    body.platform === "woocommerce" ? "woocommerce" : "shopify";

  const { store, products, sourceMode } = await importOrScrapeLiveStore({
    name: body.name,
    domain,
    platform,
    userId: db.users[0].id,
    returnWindowDays: Number(body.returnWindowDays) || 30,
    freeReturns: body.freeReturns !== false,
  });

  const feeds = compileStoreAgenticFeeds(store, products);
  store.llmsTxtContent = feeds.llmsTxt;
  store.ucpJsonContent = feeds.ucpJson;

  db.stores.unshift(store);
  db.products.unshift(...products);
  db.syncLogs.unshift({
    id: `log_${Date.now()}`,
    storeId: store.id,
    action: sourceMode === "live_api" ? "LIVE_STOREFRONT_IMPORT" : "CATALOG_SYNTHESIS_IMPORT",
    target: store.domain,
    status: "success",
    details:
      sourceMode === "live_api"
        ? `Live-scraped ${products.length} products from https://${store.domain} public JSON feed. Initial avg GEO score: ${store.avgGeoScore}/100.`
        : `Connected ${store.domain} (${platform.toUpperCase()}) with ${products.length} catalog SKUs. Initial avg GEO score: ${store.avgGeoScore}/100.`,
    timestamp: new Date().toISOString(),
  });

  saveDbState(db);
  recalculateStoreMetrics(store.id);

  return NextResponse.json({
    success: true,
    sourceMode,
    store,
    products,
  });
}
