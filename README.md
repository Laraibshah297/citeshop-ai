# CiteShop AI — Agentic Commerce & GEO Platform for Shopify & WooCommerce

> **"Yoast SEO for AI Shopping Agents"** — Make every Shopify and WooCommerce product discoverable, verifiable, and citable by **ChatGPT Shopping, Google Gemini AI Mode, Perplexity, and Claude**.

---

## Why CiteShop AI?

Consumers are shifting from traditional keyword search to **AI Shopping Assistants**. When a buyer asks an AI agent:
> *"Find me an ergonomic waterproof commuter backpack under $130 that fits a 16-inch laptop and has free 30-day returns"*

AI agents ignore visual banners and vague marketing prose. They parse **JSON-LD Product + Return + Shipping Schema**, **Shopify Metafields / WooCommerce Attributes**, **`/llms.txt` catalogs**, **Universal Commerce Protocol (`/.well-known/ucp.json`)** manifests, and **Model Context Protocol (MCP)** endpoints.

**CiteShop AI** audits, enriches, simulates, and syncs all of this automatically using a **5-Agent Google Gemini Pipeline**.

---

## Architecture Overview

```mermaid
flowchart LR
    Store["Shopify / WooCommerce Store"] -->|"Live Scan / API"| Auditor["Agent 1: 12-Point GEO Auditor"]
    Auditor --> Extractor["Agent 2: Gemini Spec Extractor"]
    Extractor --> Architect["Agent 3: JSON-LD & Metafield Architect"]
    Architect --> Compiler["Agent 4: /llms.txt & UCP Feed Compiler"]
    Compiler --> Simulator["Agent 5: AI Buyer Prompt Simulator"]
    Simulator -->|"1-Click Push"| CMS["Shopify GraphQL / Woo REST / MCP Server"]
```

---

## Key Production Features

1. **Live Shopify & WooCommerce Store Scanner:** Paste any public Shopify domain (`/products.json`) or WooCommerce domain (`/wp-json/wc/store/v1/products`), or switch between 3 realistic pre-loaded industry stores (DTC Apparel, Consumer Tech, Specialty Organic Beauty).
2. **3-Layer, 12-Point GEO Scoring Engine (0–100):**
   - **Layer 1: AI Crawler Access (25 pts):** `/llms.txt` availability, `/.well-known/ucp.json` manifest, `robots.txt` permissions for `GPTBot`, `Google-Extended`, `PerplexityBot`, `ClaudeBot`.
   - **Layer 2: Structured Representation (45 pts):** `application/ld+json` `Product`, `Offer`, `MerchantReturnPolicy`, `OfferShippingDetails`, GTIN/SKU identifiers, explicit variant & material specs.
   - **Layer 3: Citation & Prompt Proof (30 pts):** Direct Q&A FAQ schema, multi-constraint prompt matching, numeric specification density, comparison readiness.
3. **5-Agent Google Gemini Optimization Pipeline:** Connects directly to `gemini-2.5-flash` (via `.env` or live UI API key modal) with an instant zero-latency Neural Semantic Engine fallback.
4. **Interactive AI Buyer Prompt Simulator:** Side-by-side simulation showing how **ChatGPT Shopping**, **Google Gemini**, and **Perplexity** rank your product *Before* vs. *After* GEO optimization.
5. **1-Click Shopify & WooCommerce Sync + Downloadable Plugins:**
   - Generates exact Shopify Admin GraphQL `metafieldsSet` mutations & downloadable **Shopify OS 2.0 `.liquid` Theme App Snippet**.
   - Generates WooCommerce REST API v3 payloads & downloadable **WordPress/WooCommerce Companion Plugin (`citeshop-ai-geo.php`)**.
6. **Built-in Model Context Protocol (MCP) Server:** Full JSON-RPC 2.0 endpoint (`/api/mcp`) and standalone CLI server (`mcp-server/index.mjs`) exposing 5 tools to AI agents.
7. **In-App Automated Diagnostics & Testing Console:** Live health checks, latency profiler, MCP JSON-RPC tester, and Schema validator.

---

## Project Documentation Index

- [Product Requirements Document (PRD)](./docs/PRD.md)
- [UI/UX & Design System (DESIGN.md)](./DESIGN.md)
- [System Architecture & 5 UML Diagrams](./docs/ARCHITECTURE.md)
- [Implementation & Go-To-Market Plan](./docs/PLAN.md)
- [Setup & Integration Guide](./docs/SETUP.md)
- [Testing & Debugging Guide](./docs/TESTING_AND_DEBUGGING.md)
- [Prisma & PostgreSQL Database Schema](./prisma/schema.prisma)

---

## Quickstart

```bash
npm install
npm test
npm run dev
```
