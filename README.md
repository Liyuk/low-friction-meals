# 🍳 Tonight's Dinner · Low-Friction Home Kitchen (`low-friction-meals`)

**Too tired to decide what to cook? Pick your energy level and how many pans you're willing to wash, and instantly get `≤3` fridge-matched cooking videos from your saved creators — no scrolling paralysis, no 20-step recipes, plus a 1-tap `#menu=` partner vote link and 3:4 PNG menu cards.**

> 👉 **[Open Web App (No Install Required · 100% Local & Offline)](https://liyuk.github.io/low-friction-meals/?lang=en)**

[English](./README.md) · [简体中文](./README.zh-CN.md) · [Share & Launch Kit](./docs/SHARE_KIT.md) · [Project Story](./docs/PROJECT_STORY.md)

---

## 3 Everyday Workflows That Remove Weeknight Friction

### 1. 3-Second Tonight's Dinner Picker (Energy × Pans × 10s Fridge Setup)
The hardest part of weeknight cooking isn't technique — it's deciding what to make with what's actually in your fridge before you give up and order takeout.
- Pick two things: **how tired you are** (`Exhausted 10m / Normal 20m / Weekend 40m`) and **cleanup limit** (`0 / 1 / 2+ pans`).
- Tap **⚡ 10s Fridge Setup** to toggle what you have on hand, or tap **expiring items** (like 1-day-left bok choy or tofu) to use them first.
- Hard-capped at **≤ 3 picks** so you never freeze in choice overload — or tap **🎲 Lucky Pick** to let it choose one, with freezer backups & guilt-free takeout at the bottom.

![Tonight's Dinner English View](docs/screenshots/hero.webp)

### 2. Shareable `#menu=` Partner Vote Link & 3:4 PNG Menu Cards
End the daily *"What do you want for dinner?" / "I don't know, whatever"* loop without creating an account or installing an app:
- **Two-Player `#menu=` Vote Link**: Click **📤 Share Menu** to pack your top 2–3 dinner candidates into a single URL hash. Your partner or roommate opens it, picks their favorite, and copies a 1-tap reply back to chat.
- **3:4 Vertical PNG Menu Card**: Generate a clean 1080×1440 cookbook-style PNG card locally in your browser (for Tonight's Menu, a single dish, or your Weeknight Survival Top List) ready for WeChat, Xiaohongshu, or X.

### 3. 27 Verified Creator Videos + Personal Tweak Notes + Grocery Checklist
Curated **27 real dishes** from **Chef Wang (美食作家王刚)**, **Magic Ingredients (小高姐)**, **Laofangu (老饭骨)**, **Cunlv (村驴)**, and **J. Kenji López-Alt** with strictly verified video URLs:
- Live fridge readiness badges (`✅ All Ready` / `🟡 Missing 1` with inline swaps / `🔵 Missing 2+`), assuming basic pantry staples (oil, salt, soy sauce, garlic) are already on hand.
- Every card shows **3 concise steps**, a **real kitchen pitfall tip**, and an editable **My Tweak Note** saved locally — plus you can add your own YouTube/Bilibili links.
- **My Fridge** tracks freezer backups, spoiling items, and a store-grouped, WeChat-copyable grocery checklist.

![Creator Video Recipe Shelf](docs/screenshots/video-shelf.webp)

![Fridge Grocery and Receipt Sync](docs/screenshots/fridge-ledger.webp)

---

## For Developers & Advanced Usage

[![Release v2.1.0](https://img.shields.io/badge/Release-v2.1.0-111827?style=flat-square)](https://github.com/Liyuk/low-friction-meals/releases/tag/v2.1.0)
[![Python 3.12 Stdlib](https://img.shields.io/badge/Python_3.12-Stdlib_Only-047857?style=flat-square)](#for-developers--advanced-usage)
[![Strict TypeScript](https://img.shields.io/badge/TypeScript-Strict_Zero--CDN-3178c6?style=flat-square)](#for-developers--advanced-usage)
[![MIT License](https://img.shields.io/badge/License-MIT-6d28d9?style=flat-square)](./LICENSE)

- **Zero External Runtime Dependencies**: Backend is 100% Python 3.12 standard library; frontend is strict, framework-free TypeScript compiled into a single zero-CDN HTML file (`docs/index.html`).
- **`home-ledger-harness` `$0.00` Receipt Sync**: Import `receipt.schema.json` payloads in **My Fridge → ⚙️ Advanced Tools** or via CLI with strict `$0.00` line-item reconciliation, `cancelled_pair` / `daily_dining` filtering, and `(receipt_id, line_idx)` idempotency.

```bash
git clone https://github.com/Liyuk/low-friction-meals.git
cd low-friction-meals

# 1. Typecheck & build standalone docs/index.html
npm ci && npm run typecheck
python3 scripts/build_demo.py

# 2. Run all tests & verification gates
python3 -m unittest discover -s tests -v
PYTHONPATH=src python3 -m low_friction_meals verify

# 3. Query creator videos & restock checklist from CLI
PYTHONPATH=src python3 -m low_friction_meals videos --pick --mood exhausted_10m --max-pans 1
PYTHONPATH=src python3 -m low_friction_meals restock
```

Further reading: [`PROJECT_STORY.md`](./docs/PROJECT_STORY.md) · [`COMMUNITY_DISTILLATION.md`](./docs/COMMUNITY_DISTILLATION.md) · [`COMPETITIVE_LANDSCAPE.md`](./docs/COMPETITIVE_LANDSCAPE.md) · [`LICENSE`](./LICENSE)
