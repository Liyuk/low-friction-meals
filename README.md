# 🍳 Low-Friction Home Kitchen (`low-friction-meals`)

**Local-first home kitchen planner & creator video recipe shelf: match 27 curated cooking videos (**Chef Wang / Magic Ingredients / Laofangu / Cunlv / J. Kenji López-Alt**) directly to your fridge, track your personal tweak notes, build store-grouped grocery lists, and sync `home-ledger-harness` receipts.**

[![Live 4-Week Demo](https://img.shields.io/badge/Live_Demo-Interactive_Kitchen_Dashboard-1d4ed8?style=for-the-badge)](https://liyuk.github.io/low-friction-meals/)
[![Release v2.0.0](https://img.shields.io/badge/Release-v2.0.0-111827?style=for-the-badge)](https://github.com/Liyuk/low-friction-meals/releases/tag/v2.0.0)
[![Python 3.12 Stdlib](https://img.shields.io/badge/Python_3.12-Stdlib_Only-047857?style=for-the-badge)](#quickstart)
[![Strict TypeScript](https://img.shields.io/badge/TypeScript-Strict_Zero--CDN-3178c6?style=for-the-badge)](#quickstart)
[![License: MIT](https://img.shields.io/badge/License-MIT-6d28d9?style=for-the-badge)](./LICENSE)

[English](./README.md) · [简体中文](./README.zh-CN.md)

👉 **[Explore the Live Bilingual Dashboard (`?lang=en` / `?lang=zh`, Zero CDN)](https://liyuk.github.io/low-friction-meals/?lang=en)**  
📖 **[Project Story (`PROJECT_STORY.md`)](./docs/PROJECT_STORY.md)** · 🥢 **[Community & Creator Distillation](./docs/COMMUNITY_DISTILLATION.md)** · 🔍 **[Competitive Landscape](./docs/COMPETITIVE_LANDSCAPE.md)**

---

## Previews (Bilingual `中文 / EN` · `v2.0.0`)

### 1. Tonight's Pick (`?tab=tonight&lang=en`)
*Pick how tired you are (`Exhausted 10m / Normal 20m / Weekend 40m`) + pan limit (`0 / 1 / 2+ pans`) + tap fridge items to prioritize — shows the top 2–3 best-matched creator videos (`✅ All Ready` and spoiling items first), freezer backups, and one-click `"Cooked It"` with a 1-line tweak note.*

![Tonight's Pick English View](docs/screenshots/hero.webp)

### 2. Creator Video Recipe Shelf (`?tab=videos&lang=zh`)
*27 curated dishes across **美食作家王刚 (Chef Wang)**, **小高姐 Magic Ingredients**, **老饭骨 (Laofangu)**, **村驴 (Cunlv)**, and **J. Kenji López-Alt** with strictly verified video URLs, live `cunlv-menu`-style fridge readiness (`✅ 家里全齐` / `🟡 仅缺 1 样` / `🔵 缺 2 样+`), 3-line steps, pitfall tips, editable personal tweak notes, custom video adding, and JSON export/import.*

![Creator Video Recipe Shelf](docs/screenshots/video-shelf.webp)

### 3. Fridge, Store-Grouped Grocery & `home-ledger-harness` Receipt Sync (`?tab=fridge&lang=zh`)
*Track freezer backups, spoiling items, and coarse fridge stock alongside a store-grouped grocery list (`Trader Joe's`, `Uwajimaya`, `Costco`, `QFC`) and idempotent `$0.00`-reconciled `home-ledger-harness` receipt JSON import.*

![Fridge Grocery and Receipt Sync](docs/screenshots/fridge-ledger.webp)

---

## What's Inside (`v2.0.0`)

1. **Creator Video Recipe Shelf & Fridge Matcher ([`src/low_friction_meals/video_shelf.py`](./src/low_friction_meals/video_shelf.py))**
   - **27 real dishes** across 5 trusted creators with verified video URLs (`VERIFIED_VIDEO_URLS`).
   - Canonical ingredient matching (`ings_norm` + default-ON *"Assume basic pantry seasonings on hand"*) instantly tags every dish as `✅ All Ready`, `🟡 Missing 1` (with inline swaps), or `🔵 Missing 2+`.
   - Browser persistence (`localStorage` + JSON export/import) for custom Bilibili/YouTube videos, favorites, and personal seasoning tweak notes.
2. **Coarse Kitchen Inventory & Meal Planner ([`inventory.py`](./src/low_friction_meals/inventory.py), [`planner.py`](./src/low_friction_meals/planner.py))**
   - Keeps track of freezer quick meals (`>= 4` target), coarse fridge stock (`plenty | low | out`) with expiry alerts, a 3-item cap on weekend impulse treats (`Tier3CapError`), and <= 3 picks so weeknights never stall in decision fatigue.
3. **100% Schema-Compatible `home-ledger-harness` Receipt Bridge ([`ledger_bridge.py`](./src/low_friction_meals/ledger_bridge.py))**
   - Enforces `$0.00` line-item reconciliation, skips `cancelled_pair` & `daily_dining` slips, deduplicates idempotently by `(receipt_id, line_idx)`, and tags grocery checklists with `whitelist_prices.json` store anchors.

---

## Quickstart

Requirements: **Python 3.12+** (zero pip dependencies) and **Node.js 24+** (`typescript` only).

```bash
git clone https://github.com/Liyuk/low-friction-meals.git
cd low-friction-meals

# 1. Install TypeScript devDependency & typecheck strict frontend
npm ci
npm run typecheck

# 2. Build deterministic demo dataset & standalone docs/index.html, then run all tests
python3 scripts/build_demo.py
PYTHONPATH=src python3 -m unittest discover -s tests -v

# 3. Query creator videos & kitchen state from CLI
PYTHONPATH=src python3 -m low_friction_meals videos --pick --mood exhausted_10m --max-pans 1
PYTHONPATH=src python3 -m low_friction_meals status
PYTHONPATH=src python3 -m low_friction_meals restock
PYTHONPATH=src python3 -m low_friction_meals verify
```

---

## License

MIT — see [`LICENSE`](./LICENSE).
