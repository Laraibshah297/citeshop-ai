# Setup & Configuration Guide — CiteShop AI

## 1. Prerequisites

- **Node.js:** v20.0+ (Tested on v24.19.0)
- **Package Manager:** `npm` v10+
- **Optional:** Google Gemini API Key (`GEMINI_API_KEY`) from Google AI Studio (can also be entered directly inside the web dashboard UI!)

---

## 2. Local Quickstart

```bash
# 1. Navigate to the project directory
cd citeshop-ai

# 2. Install dependencies
npm install

# 3. Run automated verification tests
npm test

# 4. Start the development server
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## 3. Environment Variables (`.env.local`)

CiteShop AI works out-of-the-box with zero configuration using its built-in persistent data engine and deterministic neural semantic synthesizer. To enable live Google Gemini 2.5 Flash LLM calls and external production databases, configure `.env.local`:

```env
# Optional: Google Gemini API Key (Can also be set live in the UI Top Bar!)
GEMINI_API_KEY="AIzaSy..."

# Authentication Secret
JWT_SECRET="citeshop-super-secret-jwt-key-2026"

# Optional: PostgreSQL / Supabase Connection (For Prisma / Production DB)
DATABASE_URL="postgresql://postgres:password@db.supabase.co:5432/postgres"

# Optional: Default Shopify & WooCommerce Test Credentials
SHOPIFY_ADMIN_TOKEN="shpat_..."
WOOCOMMERCE_CONSUMER_KEY="ck_..."
WOOCOMMERCE_CONSUMER_SECRET="cs_..."
```

---

## 4. Connecting a Real Shopify or WooCommerce Store

### Option A: Zero-Auth Live Public Storefront Scan (Works Instantly on Real Stores!)
1. Go to the **Command Center** or **Connect Store** modal in the app.
2. Paste any public Shopify domain (e.g., `allbirds.com`, `gymshark.com`) or WooCommerce domain.
3. CiteShop AI automatically probes `https://<domain>/products.json` (Shopify) or `https://<domain>/wp-json/wc/store/v1/products` (WooCommerce Store API), imports real products, and scores their GEO readiness live!

### Option B: Authenticated Admin API Sync (Read + Write Metafields & Schema)
1. For **Shopify**: Generate a Custom App Admin API Access Token (`shpat_...`) with `read_products, write_products` scopes.
2. For **WooCommerce**: Go to `WooCommerce > Settings > Advanced > REST API` and create a Read/Write Consumer Key & Secret.
3. Enter your credentials in the **CMS Sync & Plugins** tab or download the ready-to-install **Shopify OS 2.0 Liquid Snippet** and **WordPress/WooCommerce PHP Plugin**.

---

## 5. Connecting the Model Context Protocol (MCP) Server

CiteShop AI includes two MCP interfaces:
1. **HTTP JSON-RPC 2.0 Endpoint:** `POST /api/mcp`
2. **Standalone Stdio MCP Server:** `node mcp-server/index.mjs`

To add CiteShop AI to Claude Desktop, Cursor, or Antigravity `mcp_config.json`:

```json
{
  "mcpServers": {
    "citeshop-ai": {
      "command": "node",
      "args": ["./mcp-server/index.mjs"]
    }
  }
}
```
