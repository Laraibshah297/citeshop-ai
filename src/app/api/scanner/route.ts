import { NextRequest, NextResponse } from "next/server";
import { getDbState, recalculateStoreMetrics } from "@/lib/db/store";
import { evaluateProductGeoScore } from "@/lib/engine/geo-scorer";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const db = getDbState();

  const productId = body.productId as string | undefined;
  const storeId = (body.storeId as string) || db.stores[0]?.id;

  if (productId) {
    const product = db.products.find((p) => p.id === productId);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    const store = db.stores.find((s) => s.id === product.storeId);
    const audit = evaluateProductGeoScore(product, store);
    product.audit = audit;
    product.geoScoreCurrent = audit.overallScore;
    recalculateStoreMetrics(product.storeId);

    return NextResponse.json({
      success: true,
      productId: product.id,
      audit,
    });
  }

  const updatedStore = recalculateStoreMetrics(storeId);
  const storeProducts = db.products.filter((p) => p.storeId === storeId);

  return NextResponse.json({
    success: true,
    store: updatedStore,
    products: storeProducts,
  });
}
