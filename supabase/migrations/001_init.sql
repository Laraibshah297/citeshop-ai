-- CiteShop AI Production Database Migration (PostgreSQL / Supabase)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'founder',
  plan TEXT NOT NULL DEFAULT 'growth',
  api_key TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stores (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  domain TEXT UNIQUE NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('shopify', 'woocommerce')),
  currency TEXT NOT NULL DEFAULT 'USD',
  return_window_days INT NOT NULL DEFAULT 30,
  free_returns BOOLEAN NOT NULL DEFAULT TRUE,
  shipping_days_min INT NOT NULL DEFAULT 1,
  shipping_days_max INT NOT NULL DEFAULT 3,
  shipping_flat_rate NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  access_token_masked TEXT,
  has_llms_txt BOOLEAN NOT NULL DEFAULT FALSE,
  has_ucp_manifest BOOLEAN NOT NULL DEFAULT FALSE,
  ai_bots_allowed BOOLEAN NOT NULL DEFAULT TRUE,
  avg_geo_score INT NOT NULL DEFAULT 0,
  llms_txt_content TEXT,
  ucp_json_content JSONB,
  last_scanned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  external_id TEXT NOT NULL,
  title TEXT NOT NULL,
  handle TEXT NOT NULL,
  description TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  compare_at_price NUMERIC(10, 2),
  currency TEXT NOT NULL DEFAULT 'USD',
  category TEXT NOT NULL,
  vendor TEXT NOT NULL,
  sku TEXT NOT NULL,
  gtin TEXT,
  image_url TEXT,
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  inventory_quantity INT NOT NULL DEFAULT 25,
  rating NUMERIC(3, 2) NOT NULL DEFAULT 4.8,
  review_count INT NOT NULL DEFAULT 42,
  raw_attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
  has_json_ld BOOLEAN NOT NULL DEFAULT FALSE,
  has_return_schema BOOLEAN NOT NULL DEFAULT FALSE,
  has_shipping_schema BOOLEAN NOT NULL DEFAULT FALSE,
  has_faq_schema BOOLEAN NOT NULL DEFAULT FALSE,
  geo_score_before INT NOT NULL DEFAULT 0,
  geo_score_current INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'unoptimized',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS optimizations (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  extracted_specs JSONB NOT NULL,
  generated_faqs JSONB NOT NULL,
  target_buyer_prompts JSONB NOT NULL,
  enriched_description TEXT NOT NULL,
  comparison_highlights JSONB NOT NULL,
  json_ld_schema JSONB NOT NULL,
  shopify_graphql_payload JSONB NOT NULL,
  woocommerce_rest_payload JSONB NOT NULL,
  llms_txt_snippet TEXT NOT NULL,
  prompt_simulations JSONB NOT NULL,
  score_before INT NOT NULL,
  score_after INT NOT NULL,
  ai_model_used TEXT NOT NULL,
  duration_ms INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sync_logs (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  status TEXT NOT NULL,
  details TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_store_id ON products(store_id);
CREATE INDEX IF NOT EXISTS idx_optimizations_product_id ON optimizations(product_id);
CREATE INDEX IF NOT EXISTS idx_sync_logs_store_id ON sync_logs(store_id);
