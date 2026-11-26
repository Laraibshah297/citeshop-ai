# DESIGN.md — CiteShop AI UI/UX & Visual Design System

## 1. Design Philosophy: "Precision Agentic Obsidian"

CiteShop AI is designed to feel like an elite, next-generation developer & merchant command center—blending the clarity of **Linear**, the commerce polish of **Shopify Polaris Dark**, and the real-time telemetry aesthetics of **Vercel**.

### Core UX Principles
1. **Instant Value in < 10 Seconds:** Users can paste any live Shopify or WooCommerce domain (or click a 1-click Live Store Preset), watch the animated 3-Layer GEO Scanner run, and immediately see their 0–100 Agentic Score.
2. **Visible Before-vs-After ROI:** Every AI optimization displays side-by-side proof: *Before Score (e.g., 34/100)* vs. *After Score (e.g., 96/100)*, missing attributes highlighted in amber/rose, and newly synthesized JSON-LD, Metafields, and AI Buyer Answers highlighted in emerald/indigo.
3. **Tactile Micro-Animations:** Smooth score radial gauges, staggered card entrances, live agent execution stepper badges, and interactive tab transitions.

---

## 2. Color System & Semantic Tokens

| Token / Usage | Hex / Tailwind Value | Visual Purpose |
| :--- | :--- | :--- |
| **Background Primary** | `#07090E` (`bg-[#07090E]`) | Deep obsidian canvas for reduced eye strain and glowing accents |
| **Surface / Card** | `#0F131D` (`bg-[#0F131D]/90`) | Glassmorphic elevated cards with `backdrop-blur-xl` |
| **Surface Interactive** | `#161C2A` (`hover:bg-[#161C2A]`) | Hover and active selection states |
| **Border Subtle** | `rgba(255,255,255,0.08)` (`border-white/10`) | Crisp 1px hairlines separating data panels |
| **Accent Primary (Indigo)** | `#6366F1` -> `#8B5CF6` | Primary CTAs, active navigation pills, agent intelligence badges |
| **Accent Cyan (Agentic)** | `#06B6D4` (`text-cyan-400`) | MCP Server telemetry, UCP protocol feeds, live stream indicators |
| **Status Success (GEO Ready)** | `#10B981` (`text-emerald-400`) | GEO Score >= 80, validated JSON-LD schema, passing checks |
| **Status Warning (Partial)** | `#F59E0B` (`text-amber-400`) | GEO Score 50–79, missing secondary metafields |
| **Status Critical (Invisible)**| `#F43F5E` (`text-rose-400`) | GEO Score < 50, blocked AI crawlers, missing price/return schema |

---

## 3. Typography & Hierarchy

- **UI Sans Font:** `Inter` / System Geometric Sans (`font-sans antialiased tracking-tight`)
- **Code & Telemetry Monospace:** `JetBrains Mono` / `Fira Code` (`font-mono text-xs tabular-nums`) used for JSON-LD schema, `/llms.txt` feeds, GraphQL mutations, MCP JSON-RPC payloads, and numeric scores.
- **Scale:**
  - Hero KPI / Score Readout: `text-3xl` to `text-4xl font-extrabold tracking-tight tabular-nums`
  - Section Headers: `text-lg font-bold text-white`
  - Data Labels & Badges: `text-xs font-semibold uppercase tracking-wider text-slate-400`

---

## 4. Layout & Navigation Architecture

```
+-----------------------------------------------------------------------------------+
| TOP COMMAND BAR: Brand Logo | Store Selector | Gemini Engine Status | Auth User   |
+------------------+----------------------------------------------------------------+
| LEFT SIDEBAR     | MAIN WORKSPACE CANVAS (Dynamic Animated Views)                 |
|                  |                                                                |
| 1. Command Center|  +------------------+ +------------------+ +-----------------+ |
| 2. Catalog Audit |  | Avg GEO Score    | | AI Citation Rate | | Schema Coverage | |
| 3. AI Optimizer  |  | 34 -> 94 / 100   | | 18% -> 91%       | | 100% Validated  | |
| 4. Prompt Sim    |  +------------------+ +------------------+ +-----------------+ |
| 5. LLMs.txt & UCP|                                                                |
| 6. CMS Sync      |  [Interactive Split View: Product List <-> 5-Agent Optimizer]  |
| 7. MCP Server    |  - Live 3-Layer Radar Breakdown (Access / Schema / Proof)      |
| 8. Diagnostics   |  - 1-Click "Run 5-Agent Optimization" with Step Progress       |
|                  |  - Tabs: Enriched Specs | JSON-LD | Shopify/Woo | AI Simulator |
+------------------+----------------------------------------------------------------+
```

---

## 5. Animation & Micro-Interaction Guidelines

- **Agent Pipeline Stepper:** When the user triggers **"Run 5-Agent GEO Optimization"**, each of the 5 agents (*Auditor -> Spec Extractor -> Schema Architect -> LLMs.txt Compiler -> Prompt Simulator*) lights up sequentially with a pulsing ring and real-time latency readout.
- **Score Gauge Transitions:** SVG circular progress rings animate smoothly using CSS `stroke-dashoffset` transitions (`transition-all duration-700 ease-out`).
- **Interactive Copy & Download Feedback:** Every code block (`application/ld+json`, `llms.txt`, Shopify Liquid snippet, WooCommerce PHP plugin, MCP config) includes instant 1-click copy with checkmark feedback and direct file download.
