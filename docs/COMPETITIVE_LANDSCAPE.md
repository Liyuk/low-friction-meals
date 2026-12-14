# Competitive Landscape: `low-friction-meals`

> **Verification Date:** 2026-12-14  
> **Primary Source Material:**  
> - Liyuk, *"一个人吃饭的低摩擦系统"* (`2022-01-30`)  
> - Liyuk, *[`home-ledger-harness`](https://github.com/Liyuk/home-ledger-harness)* (`2026-12-13`) and its Draft 2020-12 JSON Schemas (`receipt.schema.json`, `whitelist_prices.schema.json`)

---

## 1. Core Thesis & Explicit Non-Goals

Everyday home cooking usually fails **before the stove turns on**: after a long workday, deciding what to eat requires auditing the fridge, estimating prep time, checking cleanup cost, and picking from dozens of options. When cognitive bandwidth is depleted, the default collapses to takeout.

`low-friction-meals` models kitchen operations as an **activation-energy and decision-friction system** coupled directly to household grocery receipts:

1. **Coarse 3-Tier Kitchen Inventory (Functional Roles, Not ERP Accounting)**
   - **Tier 1 — Zero-Thought / Grab-and-Eat**: Frozen dumplings/gyoza, ramen noodles, heat-and-eat bowls. Legitimate daily infrastructure tracked via **`zero_thought_meals_remaining`** against a household waterline (`>= 4` meals).
   - **Tier 2 — Interchangeable Modular Building Blocks**: Staples + quick proteins + easy-prep produce + go-to sauces tracked via coarse states (`plenty | low | out`) and lightweight `prep_window_days` expiry signals.
   - **Tier 3 — Weekend / Inspiration**: Explicitly capped (`tier3_max_items`, default `3`) so impulse buys never rot behind weekday staples.
2. **Modular Meal Blocks Instead of Rigid Recipes**
   - Daily cooking runs on **4 modular block archetypes** (`One-Pot`, `Base + Topping`, `Freezer Rescue`, `Fridge Sweep`), scored by **Energy Level** (`Exhausted 5-min`, `Normal 15-min`, `Weekend 40-min`), **Cleanup Friction** (`0 / 1 / 2+ pans`), and expiring Tier-2 items — hard-capped at **<= 3 choices** (`MAX_PICK_CHOICES = 3`).
3. **Zero-Double-Entry `home-ledger-harness` Bridge**
   - Ingests `home-ledger-harness` `$0.00`-reconciled grocery receipts idempotently by `(receipt_id, line_idx)` and enriches restock checklists with `whitelist_prices.json` `best_buy_store` and baseline price anchors.

### Explicit Non-Goals
`low-friction-meals` deliberately refuses to become:
- **A macro/calorie calculator or diet-coaching engine**
- **A barcode-scanning gram/ml ERP** (no Grocy-style condiment gram bookkeeping)
- **A 500-recipe web clipper or social cookbook CMS**
- **A Dockerized Postgres/Redis/Valkey multi-user SaaS**
- **A duplicate financial accounting engine** (consumes `home-ledger-harness` JSON read-only or runs standalone)

---

## 2. Competitor Comparison Matrix (Verified 2026-12)

All repository metrics, licenses, release tags, commit dates, and commercial pricing figures below were verified on **2026-12-14** via `gh api`, `gh search`, and live vendor documentation.

| Name & URL | License / Pricing (2026-12) | Verified 2026-12 Traction | Core Positioning | Architecture & Deployment Friction | Privacy / Data Boundary | AI Integration | Real Strengths | Real Limitations |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Mealie**<br>https://github.com/mealie-recipes/mealie | **AGPL-3.0** OSS; $0 self-hosted | **14,161** stars (`1,768` forks; `v3.33.0` on `2026-12-12`; pushed `2026-12-14`) | Self-hosted recipe manager, meal planner calendar & shopping list | **Medium**: Python (FastAPI) + Vue SPA; Docker Compose + SQLite or PostgreSQL | 100% self-hosted DB (backups, not hand-editable plain JSON) | OpenAI-compatible / Ollama ingredient parser & **Import with AI** (`v3.23`) | #1 OSS community; strong recipe URL clipping, 35+ langs, households & REST API | **No native pantry inventory module**; recipe-centric rather than energy/cleanup modular blocks |
| **Grocy**<br>https://github.com/grocy/grocy | **MIT** OSS; $0 self-hosted | **9,756** stars (`848` forks; `v4.7.1` on `2026-09-04`; pushed `2026-12-13`) | *"ERP Beyond Your Fridge"* — full household stock, chore & battery manager | **Medium**: PHP 8.5 + SQLite + JS (Docker / HA add-on / Grocy Desktop) | 100% self-hosted SQLite; optional Open Food Facts lookups | None natively (pure deterministic ERP + REST API) | Deepest OSS stock mechanics: min stock, best-before tracking, recipe **"Due Score"** | **High ERP maintenance friction**: assumes barcode scanning & manual unit-exact logging — high week-2 abandonment |
| **Tandoor Recipes**<br>https://github.com/TandoorRecipes/recipes | **AGPL-3.0 + Commons Clause v1.0**; SaaS `€1.99–€4.99/mo` | **8,776** stars (`915` forks; `2.7.9` on `2026-12-01`; pushed `2026-12-13`) | Power-user recipe database, meal planner, cookbooks & scaling | **Medium-High**: Django + PostgreSQL + Vue; Docker/K8s | Self-hosted Postgres + media (or `app.tandoor.dev`) | LiteLLM (`ai_helper.py`) with BYO keys | Dynamic scaling, batch merging, `food_availability_helper.py` | Commons Clause restricts commercial hosting; requires Django + Postgres ops; full-recipe focus |
| **KitchenOwl**<br>https://github.com/TomBursch/kitchenowl | **AGPL-3.0** OSS; $0 self-hosted | **3,929** stars (`299` forks; `v0.9.1` on `2026-11-30`; pushed `2026-11-30`) | Shared household grocery list, meal planner, recipes & expense tracker | **Medium**: Python (Flask) + Flutter web & native iOS/Android apps; Docker Compose | 100% self-hosted SQLite/Postgres; offline mobile list cache | Built-in LLM recipe generation + optional MCP server (`/mcp`) | Best OSS mobile UX for live-synced household grocery lists | No 3-tier inventory or receipt SKU bridge; expense totals lack unit prices; requires Docker backend |
| **Paprika 4**<br>https://www.paprikaapp.com | Proprietary SaaS; Free (≤50 recipes) / **`$14.99/yr`** (launched `2026-11-06`) | **4.9★** across **54,000+** US App Store ratings | Polished native cross-platform recipe box, grocery list & pantry | **Zero server**: native iOS, macOS, Android, Windows apps | Closed-source `Paprika Cloud Sync` | iOS 27 Siri AI + recipe photo/cookbook scanning | Unmatched native polish, offline cook mode, aisle-sorted grocery lists | Manual pantry only; no receipt ingestion or energy/cleanup routing; v4 shifted to annual subscription |
| **AnyList**<br>https://www.anylist.com | Proprietary SaaS; Free / **`$9.99/yr`** solo / **`$14.99/yr`** household | Commercial category leader; Meal Planning update `2026-01` | Fast real-time shared grocery list app + recipe box | **Zero server**: iOS, Android, Mac, Watch & Web | Closed cloud sync (`Purple Cover, Inc.`) | Siri/Alexa voice input only | Gold standard for collaborative supermarket lists and store filtering | **No pantry inventory or expiry tracking**; manual recipe box only |
| **Eat This Much**<br>https://www.eatthismuch.com | Proprietary SaaS; Free (1-day) / **`$5/mo`** (`$59.99/yr`) | Claims **6M+ planners**, **310M+ meals** | Automated macro/calorie diet meal-plan generator | **Zero server**: hosted web & mobile + delivery funnels | Closed US SaaS | Constraint solver optimizing macro targets | Effortless daily menu generation for gym/keto/deficit goals | English-only algorithmic menus; macro spreadsheet framing vs low-friction home cooking |
| **Samsung Food**<br>https://samsungfood.com | Proprietary SaaS; Free / **Food+ `$6.99/mo`** (`$59.99/yr`) | **4.8★** on App Store & Google Play | Social recipe hub, appliance-linked cooking & AI meal planner | **Zero server**: Web, mobile, extension + Samsung Fridge sync | Closed Samsung ecosystem | Food+ AI personalized 7-day plans & macro rewrites | Huge free recipe database, strong web clipper | Manual Food List upkeep outside Samsung appliances; no receipt SKU bridge or cleanup-aware blocks |
| **`low-friction-meals`**<br>https://github.com/Liyuk/low-friction-meals | **MIT** OSS; $0 local-first | **v1.0.0** (`2026-12-14`) | 3-tier kitchen inventory, energy/cleanup modular picker & `home-ledger-harness` receipt bridge | **Zero server**: Python 3.12 stdlib + Strict TS single-file HTML (`docs/index.html`) | 100% local plain JSON; gitignored `local_data/` | AI-Harness-Native (`AGENTS.md` + `SKILL.md`), zero runtime LLM needed | Zero-typing receipt-to-pantry sync, `<=3` anti-paralysis cap, Tier-1 waterline & Tier-3 cap | Deliberately skips 500-recipe web clipping, calorie/macro math, and live multi-user mobile push |

---

## 3. Market Shakeout & Additional Open-Source Context (2026-12)

1. **Q4 2026 Commercial Meal-Planner Shutdown Wave**:
   - **Mealime** shut down on **October 21, 2026** (folded by Albertsons into retailer *Meals Hub*).
   - **Ollie** (`olliemeal.com`, Khosla-backed AI meal planner, 90,000+ users, 4.8★) shut down on **November 6, 2026**.
   - **PlateJoy** shut down in **2025**.
   - *Strategic signal*: VC-backed and grocer-owned meal planners carry acute platform mortality and lock-in risk, reinforcing local-first, plain-JSON, zero-server durability.
2. **Commercial Pantry & Receipt Specialists**:
   - **NoWaste** (`$6.99/yr`), **KitchenPal** (`$14.99/yr`), **Cooklist** (`$5.99–$9.99/mo`, loyalty-card sync that breaks on Costco/Uwajimaya/local grocers), **Fango** (`€2.99/mo`, receipt expiry only, zero meal planning), **Pantry Persona** (`$7.99/mo`, closed cloud ChatGPT/Claude MCP connector), **SuperCook** (free recipe matcher, zero quantities/dates).
3. **Additional Open-Source Peers**:
   - **Norish** (`norish-recipes/norish`, **1,658** stars, `AGPL-3.0`, `v0.28.0-beta`) — requires 4-container Docker stack (Next.js + Postgres 17 + Valkey 9 + Obscura Chromium).
   - **CookCLI / Cooklang** (`cooklang/cookcli`, **1,473** stars, `MIT`, Rust `v0.42.0`) — plain-text `.cook` recipes + TOML `pantry.conf`, but requires unit-exact manual bookkeeping (`500%ml` vs `200%ml`).
   - **RecipeSage** (`julianpoy/RecipeSage`, **1,034** stars, `AGPL-3.0`, `v4.1.6`) — multi-container recipe PWA without pantry tiers or energy routing.

---

## 4. Four Structural Whitespaces Addressed

1. **Strict ERP vs. Ignored Pantry Chasm**: Replaces Grocy/CookCLI gram bookkeeping with coarse 3-tier stock (`plenty | low | out`), `prep_window_days`, and a Tier-1 `zero_thought_waterline`.
2. **Canonical 500-Recipe Scroll vs. Energy/Cleanup Modular Blocks**: Replaces searching full recipes with 4 structural archetypes (`One-Pot`, `Base + Topping`, `Freezer Rescue`, `Fridge Sweep`) routed by energy + pan tolerance and hard-capped at `<= 3` options.
3. **Closed Receipt Clouds vs. Open `home-ledger-harness` Bridge**: Reuses `$0.00`-reconciled `home-ledger-harness` receipts idempotently (`(receipt_id, line_idx)`) and attaches `whitelist_prices.json` `best_buy_store` anchors to the restock checklist.
4. **Post-Shutdown Zero-Server Survivability**: Pure Python 3.12 stdlib + strict framework-free TypeScript compiled into a standalone offline HTML dashboard (`docs/index.html`) operable by any AI coding agent (`AGENTS.md` / `SKILL.md`).

---

## 5. Who Should NOT Use `low-friction-meals`

- **Collecting 500+ web recipes, social video links, and family cookbooks** -> Use **Mealie** (`AGPL-3.0`), **Tandoor Recipes**, **RecipeSage**, or **Paprika 4** (`$14.99/yr`).
- **Multi-person households needing real-time mobile supermarket push/sync without a terminal or AI coding agent** -> Use **AnyList** (`Free` / `$14.99/yr`) or **KitchenOwl** (`AGPL-3.0`).
- **Fitness/bodybuilding users wanting automated calorie & macro targets** -> Use **Eat This Much** (`$5/mo` annual).
- **Strict FIFO / barcode / gram-by-gram expiration-date trackers** -> Use **Grocy** (`MIT`), **NoWaste**, or **KitchenPal**.
- **Users wanting zero local JSON files and turnkey cloud loyalty sync** -> Use **Pantry Persona**, **Cooklist**, or **Fango**.
