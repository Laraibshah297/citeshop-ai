# Product Requirements Document (PRD): CiteShop AI

**Product Name:** CiteShop AI ("Yoast SEO for AI Shopping Agents")  
**Version:** 1.0.0 (Production Release)  
**Target Ecosystems:** Shopify (OS 2.0 / GraphQL Admin API) & WordPress / WooCommerce (REST API v3 & Block/PHP Hook Plugin)  
**AI Core:** Google Gemini 2.5 Flash / Pro Multi-Agent Pipeline + Model Context Protocol (MCP) Server  

---

## 1. Executive Summary & Vision

Traditional e-commerce SEO (optimizing for ten blue links on Google) is rapidly being replaced by **Generative Engine Optimization (GEO)** and **Agentic Commerce**. Over 40% of high-intent product discovery now happens inside AI assistants (**ChatGPT Shopping, Google Gemini AI Mode, Perplexity Shopping, and Claude**), where shoppers ask multi-constraint prompts such as:

> *"Find me a lightweight waterproof laptop backpack under $120 that fits a 16-inch MacBook Pro, has a 30-day free return policy, and ships within 48 hours."*

Most Shopify and WooCommerce stores fail these queries not because their products are inferior, but because their catalog data is trapped in unstructured marketing prose, missing JSON-LD `MerchantReturnPolicy` and `OfferShippingDetails` schemas, lacking semantic metafields, and missing machine-readable `/llms.txt` and Universal Commerce Protocol (`/.well-known/ucp.json`) feeds.

**CiteShop AI** solves this end-to-end: it connects to any Shopify or WooCommerce store (via live Storefront URL scraping or authenticated Admin API keys), audits every product across a **12-Point Agentic Readiness Rubric (0–100 Score)**, runs a **5-Agent Gemini Pipeline** to enrich attributes, generate schema, build `/llms.txt` and UCP feeds, simulate AI Buyer Prompts across ChatGPT/Gemini/Perplexity, and push changes back to Shopify/WooCommerce in 1 click.

---

## 2. Target Personas

1. **DTC Shopify & WooCommerce Store Owners ($10k–$500k/mo GMV)**
   - **Pain:** Seeing organic search traffic drop as buyers shift to ChatGPT and Google AI Overviews.
   - **Goal:** Get their products cited and recommended by AI shopping assistants without hiring a $5,000/mo technical SEO agency.
2. **E-Commerce Agencies & Freelance Developers (Shopify / WordPress Partners)**
   - **Pain:** Manually adding structured `application/ld+json`, Shopify Metafields, and WooCommerce custom attributes takes 20+ hours per store.
   - **Goal:** Use CiteShop AI to audit prospect stores in 15 seconds (lead magnet) and optimize 500+ products in minutes.
3. **AI Shopping Agents & LLM Crawlers (The "Second Buyer")**
   - **Pain:** Messy HTML DOMs, missing GTIN/MPN, ambiguous shipping/return policies.
   - **Goal:** Ingest clean `/llms.txt`, `/.well-known/ucp.json`, JSON-LD schemas, and query the store via an **MCP Server**.

---

## 3. Core Functional Requirements (Features)

| ID | Feature Module | Description | Priority |
| :--- | :--- | :--- | :--- |
| **F-01** | **Live Storefront & API Connector** | Connect any real Shopify store (via `/products.json` live zero-auth scan or Admin GraphQL token) or WooCommerce store (via `/wp-json/wc/store/v1/products` or REST v3 keys), plus 1-click realistic demo catalogs. | P0 |
| **F-02** | **3-Layer GEO Scoring Engine (0–100)** | Deterministic + semantic evaluation across **Access Layer** (`llms.txt`, AI crawler rules), **Representation Layer** (JSON-LD Product, Offer, Shipping, Returns, GTIN, attributes), and **Citation Proof Layer** (FAQ pairs, comparison tables, prompt constraints). | P0 |
| **F-03** | **5-Agent AI Optimization Pipeline** | Orchestrates: (1) *Catalog Auditor Agent*, (2) *Attribute & Spec Extractor Agent*, (3) *JSON-LD & Metafield Architect Agent*, (4) *LLMs.txt & UCP Feed Compiler Agent*, and (5) *AI Shopping Prompt Simulator Agent*. | P0 |
| **F-04** | **AI Shopping Prompt Simulator** | Tests how ChatGPT Shopping, Google Gemini, and Perplexity respond to buyer prompts *Before* vs. *After* CiteShop AI optimization, calculating Citation Win Probability. | P0 |
| **F-05** | **1-Click CMS Sync & Companion Plugins** | Push optimized JSON-LD, Shopify Metafields (GraphQL `productUpdate` / `metafieldsSet`), and WooCommerce REST payloads, plus downloadable Shopify Liquid snippet & WordPress PHP plugin. | P0 |
| **F-06** | **Model Context Protocol (MCP) Server** | Built-in JSON-RPC 2.0 MCP endpoint (`/api/mcp`) and standalone CLI server (`mcp-server/index.mjs`) exposing 5 tools so external AI agents can search, audit, and optimize the catalog directly. | P0 |
| **F-07** | **Authentication, API Keys & Multi-Store DB** | Full session auth, user workspaces, API key management, persistent database storage, and webhook/audit logs. | P0 |
| **F-08** | **Built-in System Diagnostics & Debugger** | In-app interactive API & Agent Debugger allowing developers to run live health checks, inspect JSON-RPC MCP payloads, test DB latency, and verify schema validity. | P1 |

---

## 4. Monetization & SaaS Pricing Model

- **Free Tier ($0/mo):** Scan up to 15 products, view GEO Readiness Score breakdown, preview `/llms.txt`, run 3 AI optimizations.
- **Growth Plan ($39/mo):** Up to 500 products, bulk 1-click Gemini AI optimization, automated JSON-LD + Shopify Metafield & WooCommerce sync, `/llms.txt` & UCP hosting.
- **Agency / Pro Plan ($99/mo):** Unlimited stores, white-label PDF/JSON client audit reports, dedicated MCP Server endpoint, custom Gemini API key support, priority webhook auto-sync.

---

## 5. Non-Functional Requirements

- **Performance:** Catalog scan and 12-point GEO scoring for 50 products must complete in `< 1.5s`.
- **Reliability & Zero-Downtime Fallback:** The AI Agent pipeline supports live Google Gemini API (`gemini-2.5-flash`) via environment or user-supplied API key AND includes a deterministic Neural Rule + Semantic Extraction Engine so the platform runs with 100% reliability even in air-gapped or zero-key environments.
- **Security:** HMAC/Bearer token verification for API routes, sanitized HTML/JSON-LD outputs, masked credentials in UI.
