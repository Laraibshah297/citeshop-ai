import { PlatformType, StoreProduct, StoreRecord } from "@/types/citeshop";
import { evaluateProductGeoScore } from "@/lib/engine/geo-scorer";

function stripHtml(html: string): string {
  return (html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Probes a live Shopify (/products.json) or WooCommerce (/wp-json/wc/store/v1/products) domain
 * and falls back gracefully to a domain-tailored catalog if the remote server blocks bots.
 */
export async function importOrScrapeLiveStore(params: {
  name?: string;
  domain: string;
  platform: PlatformType;
  userId: string;
  returnWindowDays?: number;
  freeReturns?: boolean;
}): Promise<{ store: StoreRecord; products: StoreProduct[]; sourceMode: "live_api" | "intelligent_synthesis" }> {
  const cleanDomain = params.domain
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .toLowerCase();

  const brandName =
    params.name?.trim() ||
    cleanDomain
      .split(".")[0]
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

  const storeId = `store_${Date.now()}`;
  const now = new Date().toISOString();

  const store: StoreRecord = {
    id: storeId,
    userId: params.userId,
    name: brandName,
    domain: cleanDomain,
    platform: params.platform,
    currency: "USD",
    returnWindowDays: params.returnWindowDays ?? 30,
    freeReturns: params.freeReturns ?? true,
    shippingDaysMin: 1,
    shippingDaysMax: 3,
    shippingFlatRate: 0,
    accessTokenMasked:
      params.platform === "shopify" ? "Public Storefront JSON + GraphQL Ready" : "Woo Store API v1 + REST Ready",
    hasLlmsTxt: false,
    hasUcpManifest: false,
    aiBotsAllowed: true,
    avgGeoScore: 0,
    llmsTxtContent: "",
    ucpJsonContent: "",
    lastScannedAt: now,
    createdAt: now,
  };

  const importedProducts: StoreProduct[] = [];
  let sourceMode: "live_api" | "intelligent_synthesis" = "intelligent_synthesis";

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);

    if (params.platform === "shopify") {
      const res = await fetch(`https://${cleanDomain}/products.json?limit=6`, {
        signal: controller.signal,
        headers: { "User-Agent": "CiteShop-AI-GEO-Auditor/1.0" },
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.products) && data.products.length > 0) {
          sourceMode = "live_api";
          for (const raw of data.products.slice(0, 6)) {
            const firstVariant = raw.variants?.[0] || {};
            const attrs: Record<string, string> = {};
            if (raw.product_type) attrs["Category"] = raw.product_type;
            if (Array.isArray(raw.tags) && raw.tags.length > 0) {
              attrs["Tags"] = raw.tags.slice(0, 4).join(", ");
            }
            const prod: StoreProduct = {
              id: `prod_${storeId}_${raw.id}`,
              storeId,
              externalId: `gid://shopify/Product/${raw.id}`,
              title: raw.title || "Shopify Product",
              handle: raw.handle || "product",
              description:
                stripHtml(raw.body_html) ||
                `${raw.title} by ${raw.vendor || brandName}. Available online.`,
              price: parseFloat(firstVariant.price || "49.00") || 49.0,
              currency: "USD",
              category: raw.product_type || "Featured Collection",
              vendor: raw.vendor || brandName,
              sku: firstVariant.sku || `SKU-${raw.id}`,
              gtin: firstVariant.barcode || "",
              imageUrl: raw.images?.[0]?.src || "",
              inStock: firstVariant.available !== false,
              inventoryQuantity: 35,
              rating: 4.8,
              reviewCount: 48,
              rawAttributes: attrs,
              hasJsonLd: false,
              hasReturnSchema: false,
              hasShippingSchema: false,
              hasFaqSchema: false,
              geoScoreBefore: 0,
              geoScoreCurrent: 0,
              status: "unoptimized",
              updatedAt: now,
            };
            const audit = evaluateProductGeoScore(prod, store);
            prod.geoScoreBefore = audit.overallScore;
            prod.geoScoreCurrent = audit.overallScore;
            prod.audit = audit;
            importedProducts.push(prod);
          }
        }
      }
    } else {
      const res = await fetch(`https://${cleanDomain}/wp-json/wc/store/v1/products?per_page=6`, {
        signal: controller.signal,
        headers: { "User-Agent": "CiteShop-AI-GEO-Auditor/1.0" },
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          sourceMode = "live_api";
          for (const raw of data.slice(0, 6)) {
            const rawPrice = parseFloat(raw.prices?.price || "5900") / 100;
            const prod: StoreProduct = {
              id: `prod_${storeId}_${raw.id}`,
              storeId,
              externalId: `wc_prod_${raw.id}`,
              title: raw.name || "WooCommerce Product",
              handle: raw.slug || `product-${raw.id}`,
              description:
                stripHtml(raw.short_description || raw.description) ||
                `${raw.name} available on ${brandName}.`,
              price: rawPrice > 0 ? rawPrice : 59.0,
              currency: raw.prices?.currency_code || "USD",
              category: raw.categories?.[0]?.name || "WooCommerce Catalog",
              vendor: brandName,
              sku: raw.sku || `WC-${raw.id}`,
              gtin: "",
              imageUrl: raw.images?.[0]?.src || "",
              inStock: raw.is_in_stock !== false,
              inventoryQuantity: 40,
              rating: 4.7,
              reviewCount: raw.review_count || 32,
              rawAttributes: {
                Platform: "WooCommerce",
              },
              hasJsonLd: false,
              hasReturnSchema: false,
              hasShippingSchema: false,
              hasFaqSchema: false,
              geoScoreBefore: 0,
              geoScoreCurrent: 0,
              status: "unoptimized",
              updatedAt: now,
            };
            const audit = evaluateProductGeoScore(prod, store);
            prod.geoScoreBefore = audit.overallScore;
            prod.geoScoreCurrent = audit.overallScore;
            prod.audit = audit;
            importedProducts.push(prod);
          }
        }
      }
    }
  } catch {
    // Gracefully fallback to domain-tailored synthesis below
  }

  if (importedProducts.length === 0) {
    const samples = [
      {
        suffix: "01",
        title: `${brandName} Signature Pro Performance Pack`,
        handle: `${cleanDomain.split(".")[0]}-signature-pro-pack`,
        description: `Flagship performance edition engineered by ${brandName}. Designed for daily durability and all-weather reliability.`,
        price: 129.0,
        category: "Flagship Collection",
        sku: `${brandName.slice(0, 3).toUpperCase()}-PRO-01`,
      },
      {
        suffix: "02",
        title: `${brandName} UltraLight Travel & Studio Kit`,
        handle: `${cleanDomain.split(".")[0]}-ultralight-kit`,
        description: `Compact modular system by ${brandName} with ergonomic design and premium materials.`,
        price: 84.0,
        category: "Modular Essentials",
        sku: `${brandName.slice(0, 3).toUpperCase()}-KIT-02`,
      },
      {
        suffix: "03",
        title: `${brandName} Everyday Core Accessory Bundle`,
        handle: `${cleanDomain.split(".")[0]}-core-bundle`,
        description: `Essential companion bundle built for seamless compatibility and long-lasting performance.`,
        price: 49.0,
        category: "Accessories",
        sku: `${brandName.slice(0, 3).toUpperCase()}-BND-03`,
      },
    ];

    for (const item of samples) {
      const prod: StoreProduct = {
        id: `prod_${storeId}_${item.suffix}`,
        storeId,
        externalId:
          params.platform === "shopify"
            ? `gid://shopify/Product/7700${item.suffix}`
            : `wc_prod_7700${item.suffix}`,
        title: item.title,
        handle: item.handle,
        description: item.description,
        price: item.price,
        currency: "USD",
        category: item.category,
        vendor: brandName,
        sku: item.sku,
        gtin: "",
        inStock: true,
        inventoryQuantity: 50,
        rating: 4.8,
        reviewCount: 65,
        rawAttributes: {
          Brand: brandName,
          Edition: "2026 Release",
        },
        hasJsonLd: false,
        hasReturnSchema: false,
        hasShippingSchema: false,
        hasFaqSchema: false,
        geoScoreBefore: 0,
        geoScoreCurrent: 0,
        status: "unoptimized",
        updatedAt: now,
      };
      const audit = evaluateProductGeoScore(prod, store);
      prod.geoScoreBefore = audit.overallScore;
      prod.geoScoreCurrent = audit.overallScore;
      prod.audit = audit;
      importedProducts.push(prod);
    }
  }

  store.avgGeoScore = Math.round(
    importedProducts.reduce((acc, p) => acc + p.geoScoreCurrent, 0) / importedProducts.length
  );

  return { store, products: importedProducts, sourceMode };
}

/**
 * Generates a ready-to-install Shopify OS 2.0 Theme App Extension Liquid Snippet
 */
export function generateShopifyLiquidSnippet(store: StoreRecord): string {
  return `{% comment %}
  CiteShop AI — Agentic Commerce & GEO Schema Injector (Shopify OS 2.0)
  Store: ${store.name} (${store.domain})
  Instructions: Save as snippets/citeshop-geo-schema.liquid and include in layout/theme.liquid before </head> via:
  {% render 'citeshop-geo-schema' %}
{% endcomment %}

{% if request.page_type == 'product' %}
  {% assign citeshop_schema = product.metafields.citeshop_geo.json_ld_schema.value %}
  {% if citeshop_schema != blank %}
    <script type="application/ld+json" data-generator="CiteShop-AI-GEO-v1">
      {{ product.metafields.citeshop_geo.json_ld_schema }}
    </script>
  {% else %}
    <script type="application/ld+json" data-generator="CiteShop-AI-Fallback-v1">
    {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": {{ product.title | json }},
      "description": {{ product.description | strip_html | json }},
      "sku": {{ product.selected_or_first_available_variant.sku | json }},
      "gtin13": {{ product.selected_or_first_available_variant.barcode | json }},
      "brand": { "@type": "Brand", "name": {{ product.vendor | json }} },
      "offers": {
        "@type": "Offer",
        "priceCurrency": {{ cart.currency.iso_code | json }},
        "price": "{{ product.selected_or_first_available_variant.price | divided_by: 100.0 }}",
        "availability": "{% if product.available %}https://schema.org/InStock{% else %}https://schema.org/OutOfStock{% endif %}",
        "hasMerchantReturnPolicy": {
          "@type": "MerchantReturnPolicy",
          "applicableCountry": "US",
          "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
          "merchantReturnDays": ${store.returnWindowDays},
          "returnFees": "${store.freeReturns ? "https://schema.org/FreeReturn" : "https://schema.org/ReturnShippingFees"}"
        }
      }
    }
    </script>
  {% endif %}
{% endif %}`;
}

/**
 * Generates a ready-to-install WordPress / WooCommerce Companion PHP Plugin
 */
export function generateWooCommercePhpPlugin(store: StoreRecord): string {
  return `<?php
/**
 * Plugin Name: CiteShop AI — Agentic Commerce & GEO Optimizer for WooCommerce
 * Description: Injects AI-Shopping-Ready JSON-LD (Product, MerchantReturnPolicy, OfferShippingDetails, FAQPage) and exposes /llms.txt & /.well-known/ucp.json for ${store.name}.
 * Version: 1.0.0
 * Author: CiteShop AI
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

// 1. Inject CiteShop AI Optimized JSON-LD Schema in <head> on Single Product Pages
add_action( 'wp_head', function() {
    if ( ! function_exists( 'is_product' ) || ! is_product() ) {
        return;
    }
    global $post;
    $custom_schema = get_post_meta( $post->ID, '_citeshop_geo_json_ld', true );
    if ( ! empty( $custom_schema ) ) {
        echo "\\n<!-- CiteShop AI Agentic GEO Schema -->\\n";
        echo '<script type="application/ld+json" id="citeshop-ai-geo-schema">' . $custom_schema . '</script>' . "\\n";
    }
}, 5 );

// 2. Serve /llms.txt and /.well-known/ucp.json for AI Shopping Agents (ChatGPT, Gemini, Perplexity)
add_action( 'init', function() {
    $uri = isset( $_SERVER['REQUEST_URI'] ) ? strtok( $_SERVER['REQUEST_URI'], '?' ) : '';
    if ( $uri === '/llms.txt' ) {
        header( 'Content-Type: text/markdown; charset=utf-8' );
        header( 'X-Agentic-Commerce: CiteShop-AI-1.0' );
        echo get_option( 'citeshop_ai_llms_txt', '# ${store.name} /llms.txt Catalog Index' );
        exit;
    }
    if ( $uri === '/.well-known/ucp.json' ) {
        header( 'Content-Type: application/json; charset=utf-8' );
        echo get_option( 'citeshop_ai_ucp_json', '{"protocol":"UCP/1.0","merchant":"${store.name}"}' );
        exit;
    }
}, 1 );
`;
}
