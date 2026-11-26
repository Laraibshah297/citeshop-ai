# System Architecture & UML Diagrams — CiteShop AI

This document defines the production architecture, multi-agent workflow, data model, and UML diagrams for **CiteShop AI**.

---

## 1. High-Level System Architecture (UML Component Diagram)

```mermaid
flowchart TB
    subgraph Client["Next.js 15 App Router UI (React 19 + Tailwind)"]
        Dashboard["Command Center & KPI Telemetry"]
        ScannerUI["Catalog GEO Scanner & Diff Viewer"]
        SimUI["AI Buyer Prompt Simulator (ChatGPT / Gemini / Perplexity)"]
        MCPPlayground["MCP Server & System Diagnostics Console"]
    end

    subgraph API["Next.js Serverless API Layer (/api/*)"]
        AuthAPI["/api/auth (JWT Session & API Keys)"]
        StoreAPI["/api/stores (Live Shopify/Woo Scraper & Connector)"]
        ScanAPI["/api/scanner (12-Point GEO Audit Engine)"]
        AgentAPI["/api/agents/optimize (5-Agent Orchestrator)"]
        SyncAPI["/api/integrations (Shopify GraphQL & Woo REST)"]
        MCPAPI["/api/mcp (JSON-RPC 2.0 MCP Server)"]
        HealthAPI["/api/health (Diagnostics & Self-Test)"]
    end

    subgraph Agents["5-Agent Gemini Intelligence Engine"]
        A1["Agent 1: Catalog GEO Auditor"]
        A2["Agent 2: Multimodal Spec Extractor"]
        A3["Agent 3: JSON-LD & Metafield Architect"]
        A4["Agent 4: LLMs.txt & UCP Feed Compiler"]
        A5["Agent 5: AI Shopping Prompt Simulator"]
    end

    subgraph External["External Ecosystems & AI Platforms"]
        Shopify["Shopify Storefront (/products.json & Admin GraphQL)"]
        Woo["WooCommerce Store (/wp-json/wc/store/v1 & REST v3)"]
        Gemini["Google Gemini 2.5 Flash API"]
        AIClients["Claude / ChatGPT / Cursor (via MCP Protocol)"]
    end

    subgraph Storage["Persistence Layer"]
        DB[("Transactional Store DB + Prisma/Postgres Schema")]
    end

    Client --> API
    AuthAPI --> DB
    StoreAPI --> Shopify
    StoreAPI --> Woo
    StoreAPI --> DB
    ScanAPI --> A1
    AgentAPI --> A1 & A2 & A3 & A4 & A5
    A2 & A3 & A5 --> Gemini
    AgentAPI --> DB
    SyncAPI --> Shopify
    SyncAPI --> Woo
    AIClients <-->|"JSON-RPC 2.0"| MCPAPI
    MCPAPI --> Agents
    MCPAPI --> DB
```

---

## 2. Multi-Agent GEO Optimization Lifecycle (UML Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor Merchant as Merchant / Developer
    participant UI as CiteShop Dashboard
    participant API as /api/agents/optimize
    participant Auditor as Agent 1: GEO Auditor
    participant Extractor as Agent 2: Spec Extractor
    participant Architect as Agent 3: Schema Architect
    participant Compiler as Agent 4: LLMs.txt & UCP Compiler
    participant Simulator as Agent 5: AI Buyer Simulator
    participant DB as Database Store

    Merchant->>UI: Clicks "Optimize Product with 5-Agent Pipeline"
    UI->>API: POST /api/agents/optimize { storeId, productId, geminiKey? }
    API->>DB: Fetch Product & Store Policy Context
    API->>Auditor: Run 12-Point Pre-Optimization Audit
    Auditor-->>API: Initial Score (e.g., 32/100) + Missing Gaps List
    API->>Extractor: Extract Structured Attributes, Dimensions, Audience & Use-Cases
    Extractor-->>API: Normalized Specs + High-Intent Buyer FAQs
    API->>Architect: Build Schema.org JSON-LD + Shopify Metafields + Woo Attributes
    Architect-->>API: Validated JSON-LD (Product, Offer, ReturnPolicy, Shipping)
    API->>Compiler: Update Store /llms.txt & /.well-known/ucp.json Feed
    Compiler-->>API: Machine-Readable Markdown & UCP JSON
    API->>Simulator: Simulate Buyer Prompts on ChatGPT, Gemini & Perplexity
    Simulator-->>API: Before (14% Citation) vs After (94% Citation) Proof
    API->>Auditor: Re-Score Optimized Product
    Auditor-->>API: Post-Optimization Score (96/100)
    API->>DB: Persist Optimization Record, Audit Log & Updated Product
    API-->>UI: Return Full 5-Agent Artifact Bundle + Telemetry
    UI-->>Merchant: Render Animated Diff, JSON-LD, Metafields & Simulator Results
```

---

## 3. Core Domain Model (UML Class Diagram)

```mermaid
classDiagram
    class User {
        +String id
        +String email
        +String name
        +String role
        +String plan
        +String apiKey
        +authenticate()
        +rotateApiKey()
    }

    class Store {
        +String id
        +String userId
        +String name
        +String domain
        +String platform
        +String currency
        +Int returnWindowDays
        +Boolean freeReturns
        +Int shippingDaysMax
        +Int avgGeoScore
        +String llmsTxtContent
        +String ucpJsonContent
        +syncCatalog()
        +compileAgentFeeds()
    }

    class Product {
        +String id
        +String storeId
        +String externalId
        +String title
        +String handle
        +String description
        +Float price
        +String currency
        +String category
        +String vendor
        +String sku
        +String gtin
        +Boolean inStock
        +Int inventoryQuantity
        +Int geoScoreBefore
        +Int geoScoreCurrent
        +String status
    }

    class GeoAuditResult {
        +Int overallScore
        +Int accessScore
        +Int representationScore
        +Int proofScore
        +List~GeoCheckItem~ checks
        +List~String~ criticalGaps
    }

    class AgentOptimizationBundle {
        +String id
        +String productId
        +Map extractedAttributes
        +List~FAQItem~ generatedFaqs
        +List~String~ targetBuyerPrompts
        +Object jsonLdSchema
        +Object shopifyMetafieldsPayload
        +Object wooCommerceRestPayload
        +String llmsTxtSnippet
        +List~SimulationResult~ promptSimulations
        +Int executionTimeMs
        +String engineUsed
    }

    User "1" --> "*" Store : owns
    Store "1" --> "*" Product : contains
    Product "1" --> "1" GeoAuditResult : evaluated_by
    Product "1" --> "0..1" AgentOptimizationBundle : optimized_by
```

---

## 4. Database Schema (UML Entity-Relationship Diagram)

```mermaid
erDiagram
    USERS ||--o{ STORES : manages
    USERS ||--o{ API_KEYS : generates
    STORES ||--o{ PRODUCTS : hosts
    STORES ||--o{ SYNC_LOGS : records
    PRODUCTS ||--o{ OPTIMIZATIONS : receives

    USERS {
        string id PK
        string email UK
        string name
        string password_hash
        string plan
        string api_key UK
        datetime created_at
    }

    STORES {
        string id PK
        string user_id FK
        string name
        string domain
        string platform "shopify | woocommerce"
        string access_token_masked
        int return_window_days
        boolean free_returns
        int avg_geo_score
        text llms_txt
        jsonb ucp_manifest
        datetime last_scanned_at
    }

    PRODUCTS {
        string id PK
        string store_id FK
        string external_id
        string title
        string handle
        text description
        decimal price
        string currency
        string sku
        string gtin
        int geo_score_before
        int geo_score_current
        string status "unoptimized | optimized | synced"
        jsonb raw_attributes
        jsonb audit_breakdown
    }

    OPTIMIZATIONS {
        string id PK
        string product_id FK
        jsonb extracted_specs
        jsonb generated_faqs
        jsonb json_ld_schema
        jsonb shopify_graphql_payload
        jsonb woocommerce_rest_payload
        jsonb prompt_simulations
        string ai_model_used
        int duration_ms
        datetime created_at
    }

    SYNC_LOGS {
        string id PK
        string store_id FK
        string action
        string status
        text details
        datetime timestamp
    }
```

---

## 5. Product Optimization & CMS Sync State Machine (UML State Diagram)

```mermaid
stateDiagram-v2
    [*] --> Imported: Store Connected / Live URL Scraped
    Imported --> Audited: Agent 1 (12-Point GEO Scan)
    Audited --> NeedsOptimization: Score < 80 (Missing Schema / Specs)
    Audited --> AgentReady: Score >= 80
    NeedsOptimization --> Optimizing: Trigger 5-Agent Gemini Pipeline
    Optimizing --> Optimized: Agents 2, 3, 4 & 5 Complete (Score 92-99)
    Optimized --> SyncingToCMS: Push via Shopify GraphQL / Woo REST
    SyncingToCMS --> SyncedLive: Confirmed on Storefront + MCP Indexed
    SyncedLive --> Audited: Re-Verify Webhook Triggered
```
