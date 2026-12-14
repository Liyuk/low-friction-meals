# 🥘 Low-Friction Meals

**Local-first, AI-harness-native solo & household meal scheduler: coarse 3-tier kitchen inventory, energy- & cleanup-routed modular meal picker (`<= 3` choices), zero-thought waterline, and 100% schema-compatible `home-ledger-harness` receipt bridge.**

[![Live 4-Week Demo](https://img.shields.io/badge/Live_Demo-4--Week_Interactive_Dashboard-1d4ed8?style=for-the-badge)](https://liyuk.github.io/low-friction-meals/)
[![Release v1.0.0](https://img.shields.io/badge/Release-v1.0.0-111827?style=for-the-badge)](https://github.com/Liyuk/low-friction-meals/releases/tag/v1.0.0)
[![Python 3.12 Stdlib](https://img.shields.io/badge/Python_3.12-Stdlib_Only-047857?style=for-the-badge)](#quickstart)
[![Strict TypeScript](https://img.shields.io/badge/TypeScript-Strict_Zero--CDN-3178c6?style=for-the-badge)](#quickstart)
[![License: MIT](https://img.shields.io/badge/License-MIT-6d28d9?style=for-the-badge)](./LICENSE)

[English](./README.md) · [简体中文](./README.zh-CN.md)

👉 **[Explore the Live 4-Week Interactive Demo (Zero CDN, 100% Synthetic)](https://liyuk.github.io/low-friction-meals/)**  
📖 **[Project Story & Design Decisions](./docs/PROJECT_STORY.md)** · 🔍 **[2026-12 Competitive Landscape](./docs/COMPETITIVE_LANDSCAPE.md)**

---

## Previews (4-Week Seattle Synthetic Demo · `Seed = 20261214`)

### 1. Tonight's Picker (`?tab=tonight`)
*Energy slider (`Exhausted 5-min / Normal 15-min / Weekend 40-min`) + pan tolerance (`0 / 1 / 2+ pans`) -> hard-capped at `<= 3` modular choices, highlighting expiring Tier-2 rescues, prep chains, real receipt `$/meal`, and one-click `"Cooked This"` stock deduction.*

![Tonight's Picker with Energy & Cleanup Routing](docs/screenshots/hero.webp)

### 2. Waterline-First Restock Checklist (`?tab=restock`)
*Restocks Tier 1 first whenever `zero_thought_meals_remaining < waterline`, then fills low/out Tier-2 modular blocks — grouped by `whitelist_prices.json` `best_buy_store` with baseline price anchors and `localStorage` checkoffs.*

![Waterline-First Restock Checklist Grouped by Store](docs/screenshots/waterline-restock.webp)

### 3. Live `home-ledger-harness` Receipt Bridge (`?tab=ledger-bridge`)
*Ingests `$0.00`-reconciled `home-ledger-harness` receipt JSONs idempotently by `(receipt_id, line_idx)` right in the browser or CLI — watching Tier-1 jump from `3 -> 9` meals while duplicate replays yield `0` double-counts.*

![Live home-ledger-harness Receipt Bridge](docs/screenshots/ledger-bridge.webp)

---

## Architecture

```mermaid
flowchart LR
    A["home-ledger-harness Receipts & Whitelist JSON"] --> B["ledger_bridge.py ($0.00 Gate & Idempotent Dedup)"]
    B --> C["3-Tier Pantry State (Tier 1 Waterline / Tier 2 Blocks / Tier 3 Cap)"]
    C --> D["planner.py (Energy x Max Pans Router, Cap <= 3 Picks)"]
    D --> E["Cooked This Deduction & Prep-Chain Base"]
    E --> C
    C --> F["Waterline Restock Checklist (Store-Grouped Whitelist Anchors)"]
    E --> G["5-Min Anti-Guilt Retro & Home vs Takeout Delta"]
    C & D & F & G --> H["Single-File Static TS Dashboard (docs/index.html)"]
```

---

## Core Capabilities

1. **Coarse 3-Tier Kitchen Inventory Engine ([`src/low_friction_meals/inventory.py`](./src/low_friction_meals/inventory.py))**
   - **Tier 1 (Zero-Thought / Grab-and-Eat)**: Dumplings, instant/fresh ramen, ready bowls — explicitly tracks `zero_thought_meals_remaining` against the household waterline (`>= 4` meals).
   - **Tier 2 (Modular Building Blocks)**: Staples, quick proteins, easy-prep produce, and go-to sauces tracked with coarse `stock_state` (`plenty | low | out`) and lightweight `prep_window_days` expiry signals.
   - **Tier 3 (Weekend / Inspiration)**: Hard-capped (`tier3_max_items`, raising `Tier3CapError`) so weekend impulse buys never rot in the back of the fridge.
2. **Energy- & Cleanup-Routed Modular Meal Picker ([`src/low_friction_meals/planner.py`](./src/low_friction_meals/planner.py))**
   - **Zero rigid recipes**: 4 structural archetypes (`one_pot`, `base_plus_topping`, `freezer_rescue`, `fridge_sweep`).
   - Scores available combinations by energy level (`exhausted_5m`, `normal_15m`, `weekend_40m`), `max_pans` (`0`, `1`, `2`), and expiring Tier-2 rescues.
   - **Hard Anti-Paralysis Cap**: never returns more than **3 choices** (`MAX_PICK_CHOICES = 3`), attaches prep chains (`"Prep base once -> serves 2 meals"`), supports one-click `"Cooked This"` deduction, honors low-spec takeout/Tier-1 nights without guilt, and builds a 5-minute weekly retro.
3. **100% Schema-Compatible `home-ledger-harness` Receipt Bridge ([`src/low_friction_meals/ledger_bridge.py`](./src/low_friction_meals/ledger_bridge.py))**
   - Directly consumes [`Liyuk/home-ledger-harness`](https://github.com/Liyuk/home-ledger-harness) receipts (`schemas/receipt.schema.json`) and price benchmarks (`whitelist_prices.json`).
   - Enforces `$0.00` line-item reconciliation, filters `status == "active"` & `daily_grocery`, deduplicates idempotently by `(receipt_id, line_idx)` + file hash, maps all 8 Chinese grocery categories into Tier 1/2/3 + expiry timers, and tags restock items with `best_buy_store` (`Costco`, `Trader Joe's`, `Uwajimaya`, `QFC`).

---

## Quickstart

Requirements: **Python 3.12+** (zero pip dependencies) and **Node.js 24+** (`typescript` only).

```bash
git clone https://github.com/Liyuk/low-friction-meals.git
cd low-friction-meals

# 1. Install TypeScript devDependency & typecheck strict frontend
npm ci
npm run typecheck

# 2. Run deterministic 4-week Seattle demo, build standalone docs/index.html, and run all tests
python3 scripts/build_demo.py
python3 -m unittest discover -s tests -v

# 3. Use the zero-dep CLI against demo_data/ or your own --data-dir local_data/
PYTHONPATH=src python3 -m low_friction_meals status
PYTHONPATH=src python3 -m low_friction_meals pick --energy exhausted_5m --max-pans 1
PYTHONPATH=src python3 -m low_friction_meals restock
PYTHONPATH=src python3 -m low_friction_meals retro
PYTHONPATH=src python3 -m low_friction_meals verify
```

### Bridging Your Own `home-ledger-harness` Data

```bash
# Point directly at your local home-ledger-harness data/ directory
PYTHONPATH=src python3 -m low_friction_meals import-ledger \
  --data-dir local_data \
  --ledger-dir /path/to/home-ledger-harness/data

# Generate store-grouped restock checklist enriched with your whitelist_prices.json
PYTHONPATH=src python3 -m low_friction_meals restock \
  --data-dir local_data \
  --whitelist /path/to/home-ledger-harness/data/whitelist_prices.json
```

---

## Who Should NOT Use This

- **Need a 500+ web recipe clipper & family cookbook calendar?** -> Use **Mealie** (`AGPL-3.0`), **Tandoor Recipes**, **RecipeSage**, or **Paprika 4** (`$14.99/yr`).
- **Need real-time mobile push/sync across household members at the supermarket without an agent/CLI?** -> Use **AnyList** or **KitchenOwl** (`AGPL-3.0`).
- **Need daily automated calorie and macro diet plans?** -> Use **Eat This Much** (`$5/mo`).
- **Want strict barcode/gram-level household ERP?** -> Use **Grocy** (`MIT`), **NoWaste**, or **KitchenPal**.

See [docs/COMPETITIVE_LANDSCAPE.md](./docs/COMPETITIVE_LANDSCAPE.md) for the full 2026-12 verified comparison matrix (including the Q4 2026 closures of Mealime and Ollie).

---

## License

MIT — see [`LICENSE`](./LICENSE).
