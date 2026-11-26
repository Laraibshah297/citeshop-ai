# DESIGN.md — CiteShop Design System (v2.0 Human-Crafted Editorial)

## 1. Design Direction: "Warm Swiss Editorial"

We explicitly reject generic "AI dashboard" clichés (no neon purple-to-cyan gradients, no glowing drop shadows, no sparkle icons, no numbered sidebar menus, no dark-navy glassmorphism).

Instead, CiteShop uses a **Warm Swiss Editorial** language inspired by **Shopify Editions, Stripe Press, Anthropic, and Linear Light**:
- **Warm Paper & Crisp Card Surfaces:** Grounded in natural warm stone (`#F7F6F2` canvas, `#EFECE6` recessed tracks, `#FFFFFF` elevated sheets) with hairline warm borders (`#E4E1D8`).
- **Ink & Botanical Forest Accents:** Primary actions use solid **Carbon Ink (`#161615`)**; verified structured data uses **Botanical Forest (`#166534`)**; warnings use **Warm Ochre (`#B45309`)**; errors use **Terracotta Crimson (`#B91C1C`)**.
- **Editorial Serif + Geometric Sans + Tabular Mono:** Pairing *Instrument Serif* display headings with *Plus Jakarta Sans* UI controls and *JetBrains Mono* for schema, SKUs, and scores.

---

## 2. Color Tokens

| Semantic Token | Hex | Role |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F7F6F2` | Warm paper application background |
| `--bg-sidebar` | `#F1EFE9` | Tactile left navigation rail |
| `--bg-surface` | `#FFFFFF` | Primary cards, tables, and inspector sheets |
| `--bg-subtle` | `#FAF9F6` | Table headers, recessed code blocks, segmented tracks |
| `--border-hairline` | `#E4E1D8` | Crisp 1px structural dividers |
| `--border-strong` | `#CFCBC0` | Input focus & active card borders |
| `--ink-primary` | `#161615` | Primary text & primary solid buttons |
| `--ink-secondary` | `#57554F` | Body copy, descriptions, table metadata |
| `--ink-muted` | `#8A877E` | Timestamps, column labels, placeholders |
| `--accent-forest` | `#166534` | Verified GEO readiness, passing schema checks |
| `--accent-forest-bg` | `#EAF5EE` | Subtle green badge fill |
| `--accent-ochre` | `#9A3412` | Partial schema / attention needed |
| `--accent-ochre-bg` | `#FEF3C7` | Subtle amber badge fill |

---

## 3. Typography

- **Display / Page Titles:** `Instrument Serif`, regular, `-0.02em` tracking (`28px–34px`) — gives editorial warmth and human authorship.
- **UI Body & Controls:** `Plus Jakarta Sans`, `400 / 500 / 600` weights (`13px–15px`) — clean, legible, never shouty.
- **Technical & Tabular Data:** `JetBrains Mono`, `400 / 500`, `font-variant-numeric: tabular-nums` (`12px`) — used strictly for SKUs, GTINs, JSON-LD, `/llms.txt`, and scores.

---

## 4. Motion & Tactility

- **Curve:** `cubic-bezier(0.16, 1, 0.3, 1)` at `180ms` for drawers, tabs, and row selections.
- **Buttons:** Tactile `1px` border + subtle bottom shadow (`0 1px 2px rgba(22,22,21,0.06)`), `active:translate-y-[0.5px]` press response—never bouncy cartoons.
