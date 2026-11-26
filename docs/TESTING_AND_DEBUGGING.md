# Testing & Debugging Guide — CiteShop AI

## 1. Automated Verification Suite (`npm test`)

CiteShop AI ships with an automated end-to-end unit and integration test suite in `tests/engine.test.mjs` using Node's built-in test runner (`node --test`).

### Test Coverage Breakdown
1. **Test 1 — 3-Layer GEO Audit Engine Determinism:** Verifies that unoptimized products with thin descriptions and missing GTIN/Schema score `< 50/100` and accurately flag critical gaps (`missing_json_ld`, `thin_attributes`, `missing_return_policy`, `missing_llms_txt`).
2. **Test 2 — 5-Agent Optimization Pipeline Execution:** Verifies that running a product through the 5-Agent pipeline extracts structured attributes, builds valid `application/ld+json` with `@type: Product`, `Offer`, `MerchantReturnPolicy`, and `OfferShippingDetails`, and elevates the GEO score to `>= 90/100`.
3. **Test 3 — Shopify GraphQL & WooCommerce REST Payload Generation:** Validates that the generated Shopify `metafieldsSet` GraphQL mutation and WooCommerce REST v3 JSON payload contain all required namespaces (`citeshop_geo`) and schema fields.
4. **Test 4 — `/llms.txt` and `/.well-known/ucp.json` Feed Compilation:** Verifies that store-level agentic discovery feeds follow the Universal Commerce Protocol and `llms.txt` markdown specifications.
5. **Test 5 — MCP Server JSON-RPC 2.0 Protocol Compliance:** Tests `initialize`, `tools/list`, and `tools/call` (`audit_product_geo`, `optimize_product_schema`) against the JSON-RPC 2.0 specification.

Run all tests anytime with:
```bash
npm test
```

---

## 2. In-App Live Diagnostics & Interactive Debugger

Inside the CiteShop AI dashboard, open Tab 8 (**"Testing & Diagnostics"**) to access the built-in engineering console:
- **1-Click System Self-Test:** Executes live HTTP probes against `/api/health`, `/api/stores`, `/api/scanner`, `/api/agents/optimize`, and `/api/mcp` with millisecond latency telemetry.
- **Interactive MCP JSON-RPC Inspector:** Send live `tools/list` and `tools/call` payloads to `/api/mcp` and inspect the raw JSON-RPC response.
- **Schema.org & Agentic Validator:** Paste any JSON-LD snippet to verify required Agentic Commerce properties (`gtin`, `brand`, `offers.shippingDetails`, `offers.hasMerchantReturnPolicy`, `additionalProperty`).

---

## 3. Common Troubleshooting Runbook

| Symptom | Root Cause | Resolution |
| :--- | :--- | :--- |
| Live Store URL scan falls back to Demo Catalog | Target domain blocks public `/products.json` or Cloudflare bot challenge is active | Use Authenticated Admin Token mode or import product JSON directly |
| Gemini API returns `400 / 403 Invalid API Key` | Invalid or expired `GEMINI_API_KEY` | Pipeline automatically falls back to the built-in Neural Semantic Synthesizer so zero requests fail; update key in top navbar |
| Vercel Serverless write persistence warning | Vercel serverless `/tmp` is ephemeral across cold starts | Set `DATABASE_URL` for Postgres/Supabase in production; local & `/tmp` persistence automatically handles active sessions |
