# 🍳 Low-Friction Home Kitchen (`low-friction-meals`)

**Local-first home kitchen planner & creator video recipe shelf: match **104 curated cooking videos** across **9 MECE main-ingredient categories** (**Chef Wang / Magic Ingredients / Laofangu / Cunlv / J. Kenji López-Alt / Amanda Tastes / Chef Sui Po / Foodvideo / Shangshi Kitchen**) directly to your fridge, organize dishes into personal bookmark folders, switch to Blank Kitchen Mode to build your own fridge & shelf, cook hands-free in Mobile Stove Mode (with Screen Wake Lock + timer), and sync `home-ledger-harness` receipts.**

[![Live Kitchen Dashboard](https://img.shields.io/badge/Live_Demo-Interactive_Kitchen_Dashboard-C94A32?style=for-the-badge)](https://liyuk.github.io/low-friction-meals/)
[![Release v2.2.0](https://img.shields.io/badge/Release-v2.2.0-292524?style=for-the-badge)](https://github.com/Liyuk/low-friction-meals/releases/tag/v2.2.0)
[![Python 3.12 Stdlib](https://img.shields.io/badge/Python_3.12-Stdlib_Only-486B43?style=for-the-badge)](#quickstart)
[![Strict TypeScript](https://img.shields.io/badge/TypeScript-Strict_Zero--CDN-B46914?style=for-the-badge)](#quickstart)
[![License: MIT](https://img.shields.io/badge/License-MIT-7B4B6A?style=for-the-badge)](./LICENSE)

[English](./README.md) · [简体中文](./README.zh-CN.md)

👉 **[Explore the Live Bilingual Dashboard (`?lang=en` / `?lang=zh`, Zero CDN)](https://liyuk.github.io/low-friction-meals/?lang=en)**  
📖 **[Project Story (`PROJECT_STORY.md`)](./docs/PROJECT_STORY.md)** · 🥢 **[Community & Creator Distillation](./docs/COMMUNITY_DISTILLATION.md)** · 🔍 **[Competitive Landscape](./docs/COMPETITIVE_LANDSCAPE.md)** · 🤝 **[Contributing](./CONTRIBUTING.md)** · 🔒 **[Security](./SECURITY.md)**

---

## Previews (Warm Ceramic & Linen Cookbook · Bilingual `中文 / EN` · `v2.2.0`)

### 1. Tonight's Pick & Blank Kitchen Switcher (`?tab=tonight&lang=en`)
*Start with the sample kitchen or tap **Start My Own Kitchen (Blank Mode)** to clear the sample pantry while keeping all 104 curated videos. Pick your energy (`Exhausted 10m / Normal 20m / Weekend 40m`) + pan limit (`0 / 1 / 2+ pans`) + tap fridge items to prioritize — shows the top 2–3 best-matched creator videos (`✅ All Ready` and spoiling items first), freezer backups, and Mobile Stove Mode.*

![Tonight's Pick English View](docs/screenshots/hero.webp)

### 2. Mobile Stove Mode with Screen Wake Lock (`390×844`)
*Accessible from **any** dish card on Tab 1 or Tab 2: giant high-contrast typography for arm's-length stove reading, one-hand tap checkboxes for ingredients & each step, a built-in `1m / 3m / 5m / 10m` stove timer, pitfall reminder, and **Screen Wake Lock** (`navigator.wakeLock?.request('screen')`) toggle with graceful fallback.*

<img src="docs/screenshots/mobile-stove.webp" alt="Mobile Stove Mode 390x844 View" width="390" />

### 3. Creator Video Recipe Shelf · 9 MECE Ingredient Groups & Bookmark Folders (`?tab=videos&lang=zh`)
*104 curated dishes strictly partitioned into **9 MECE main-ingredient categories** (`🥚 Eggs`, `🐷 Pork`, `🐔 Poultry`, `🥩 Beef & Lamb`, `🦐 Seafood`, `🧈 Tofu & Soy`, `🥬 Veggies`, `🍜 Staples`, `🥣 Soups`) with live `✅ All Ready` counts per category, **personal bookmark folders** (`★ Favorites`, `🔥 Go-To Hits`, `📌 Weekend Try`, `⚡ 10m Rescue`, `＋ My Custom`) with 1-click card tagging, creator & cooking-method filters, editable personal tweak notes, custom Bilibili/YouTube adding, and JSON export/import.*

![Creator Video Recipe Shelf](docs/screenshots/video-shelf.webp)

### 4. Fridge, Store-Grouped Grocery & `home-ledger-harness` Receipt Sync (`?tab=fridge&lang=zh`)
*Quick-tap common staples or custom fridge items in Blank Mode, track freezer backups and spoiling alerts alongside a store-grouped grocery list (`Trader Joe's`, `Uwajimaya`, `Costco`, `QFC`), and idempotently import `$0.00`-reconciled `home-ledger-harness` receipt JSON.*

![Fridge Grocery and Receipt Sync](docs/screenshots/fridge-ledger.webp)

---

## What's Inside (`v2.2.0`)

1. **9-Category MECE Video Shelf & Multi-Folder Bookmarks ([`web/src/tabs/videos.ts`](./web/src/tabs/videos.ts), [`web/src/tabs/tonight.ts`](./web/src/tabs/tonight.ts))**
   - **9 mutually exclusive ingredient groups** showing both total dish counts and live `✅ N ready` counts from your fridge.
   - **Personal bookmark folders** (`Favorites`, `Go-To Hits`, `Weekend Try`, `10m Rescue`, `My Custom`) persisted in `localStorage` with 1-click tagging buttons and full JSON backup/restore.
   - **Creator + Cooking Method (`Stir-Fry / Braise & Stew / Steam & Boil / One-Pot Staple / Cold & No-Cook`) + Mood + Pans + Fridge Match** filtering.
2. **Blank Kitchen Mode + Warm Ceramic & Linen Cookbook UI ([`web/src/`](./web/src/), [`web/styles.css`](./web/styles.css))**
   - One-click **"Start My Own Kitchen (Blank Mode)"** clears sample pantry/logs while keeping all 104 curated creator videos, and persists your custom fridge items, custom videos, folders, and tweak notes in browser `localStorage`.
3. **Mobile Stove Mode (`web/src/stove.ts`)**
   - Available on every dish card: arm's-length typography, one-hand tap ingredient/step checkboxes, quick timer with chime, inline tweak capture, and browser Screen Wake Lock (`navigator.wakeLock?.request('screen')`) with clear status & fallback.
4. **Verified 104-Dish Creator Catalog & Fridge Matcher ([`src/low_friction_meals/video_shelf.py`](./src/low_friction_meals/video_shelf.py))**
   - **104 real dishes** across 9 trusted creators with verified video URLs (`VERIFIED_VIDEO_URLS`).
   - Canonical ingredient matching (`ings_norm` + default-ON *"Assume basic pantry seasonings on hand"*) instantly tags every dish as `✅ All Ready`, `🟡 Missing 1` (with inline swaps), or `🔵 Missing 2+`.
5. **Coarse Kitchen Inventory & `home-ledger-harness` Receipt Bridge ([`inventory.py`](./src/low_friction_meals/inventory.py), [`planner.py`](./src/low_friction_meals/planner.py), [`ledger_bridge.py`](./src/low_friction_meals/ledger_bridge.py))**
   - Tracks freezer quick meals (`>= 4` target), coarse fridge stock (`plenty | low | out`) with expiry alerts, a 3-item cap on weekend impulse treats (`Tier3CapError`), `<= 3` anti-paralysis picks, and idempotent `$0.00`-reconciled receipt ingestion.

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
PYTHONPATH=src python3 -m low_friction_meals videos --group eggs --method stir_fry
PYTHONPATH=src python3 -m low_friction_meals status
PYTHONPATH=src python3 -m low_friction_meals restock
PYTHONPATH=src python3 -m low_friction_meals verify
```

---

## License

MIT — see [`LICENSE`](./LICENSE).
