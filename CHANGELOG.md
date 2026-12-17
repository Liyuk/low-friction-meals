# Changelog

All notable changes to `low-friction-meals` are documented in this file.

## [2.3.0] - 2026-12-17

### Changed & Added
- **Strict Orthogonal 2D MECE Taxonomy (`src/low_friction_meals/video_shelf.py`, `src/low_friction_meals/demo_gen.py`, `web/src/`)**:
  - Replaced mixed ingredient/format `INGREDIENT_GROUPS` (`staples`, `soups`) with **10 strict raw primary-ingredient groups**: `pork` (`20`), `beef_lamb` (`16`), `poultry` (`21`), `seafood` (`25`), `eggs_dairy` (`19`), `tofu_soy` (`21`), `vegetables` (`24`), `mushrooms` (`16`), `cured_frozen_pantry` (`22`), `grains_noodles` (`23`) — zero dish-format leakage.
  - Replaced mixed `cooking_method` with **5 strict orthogonal `DISH_FORMATS`**: `stir_fry` (`🔥 下饭炒菜`, 67), `braise_steam` (`🍲 蒸煮炖焖`, 64), `soup_hotpot` (`🥣 汤羹暖锅`, 30), `one_pot_staple` (`🍚 一锅主食`, 30), `cold_no_cook` (`🥗 凉拌免开火`, 16).
  - Reclassified cross-category dishes orthogonally (e.g. `红烧牛肉面` → `beef_lamb × one_pot_staple`, `玉米排骨汤` → `pork × soup_hotpot`, `番茄煎蛋汤` → `eggs_dairy × soup_hotpot`).
- **Deduplicated & Expanded 207-Dish Starter Pack (`VERIFIED_VIDEO_URLS`)**:
  - Removed 18 near-duplicate variants from the `v2.2.0` catalog and expanded via verified YouTube/Bilibili tutorials across 11 creators/channels (adding `田园时光美食` & `家常精选厨房`) to **207 unique dishes** with every ingredient group `>= 16` and every dish format `>= 16`.
  - Expanded `INGREDIENT_CATALOG`, `PANTRY_ID_TO_TOKENS`, and `PANTRY_TAG_TO_TOKENS` for salmon, cod, squid, clams, scallops, oysters, duck, century/salted/quail eggs, milk, tofu skin/fuzhu/dougan/bean sprouts, 6 mushroom varieties, cauliflower/broccoli/zucchini/yam/lotus root/pumpkin/spinach, Chinese sausage/cured pork/spam/kimchi/frozen dumplings/canned tuna & sardines/fish balls/meatballs/zhacai.
- **First-Class Batch Bilibili / YouTube URL Importer & 2D Orthogonal UI (`web/src/tabs/videos.ts`, `web/styles.css`)**:
  - Reframed Tab 2 honestly as **Starter Pack (207 verified videos) + My Bilibili/YouTube Shelf**.
  - Added Row 1 (10-cell primary ingredient grid with live `✅ N ready` fridge counts) + Row 2 (5-pill orthogonal dish format bar).
  - Added **`＋ 批量导入 B站/YouTube 收藏`** modal parsing multi-line Bilibili share snippets (`【菜名】 https://www.bilibili.com/video/BV...`), YouTube watch/shorts/youtu.be links, and `URL | Title` lines with auto-inferred group/format/ingredients, editable preview rows, and batch save to `localStorage`.
  - Updated CLI `videos --group` (10 choices) and `--format` (preserving `--method` alias), plus `verify` thresholds (`>= 180` dishes, `>= 12` per group, `>= 8` per format).

## [2.2.0] - 2026-12-17

### Added
- **104 Real Verified Dishes with Strict 9-Category MECE Main-Ingredient Taxonomy (`src/low_friction_meals/video_shelf.py`)**:
  - Expanded catalog from 27 → **104 verified dishes** (`VERIFIED_VIDEO_URLS`) across **美食作家王刚 (Chef Wang)**, **小高姐 Magic Ingredients**, **老饭骨 (Laofangu)**, **村驴 (Cunlv)**, **J. Kenji López-Alt**, **曼食慢语 (Amanda Tastes)**, **特厨隋坡 (Chef Sui Po)**, **美食台 (Foodvideo)**, and **尚食厨房 (Shangshi Kitchen)**.
  - Every dish belongs to **exact ONE** of the **9 MECE `INGREDIENT_GROUPS`**: `🥚 蛋类快手` (`eggs`, 10), `🐷 猪肉经典` (`pork`, 15), `🐔 鸡鸭禽肉` (`poultry`, 10), `🥩 牛肉羊肉` (`beef_lamb`, 10), `🦐 虾鱼海鲜` (`seafood`, 10), `🧈 豆腐豆制品` (`tofu`, 10), `🥬 素菜菌菇` (`veggies`, 13), `🍜 粉面饭主食` (`staples`, 17), `🥣 汤羹炖煲` (`soups`, 9).
  - Added `cooking_method` (`stir_fry` / `braise_stew` / `steam_boil` / `one_pot_staple` / `cold_no_cook`) and expanded `INGREDIENT_CATALOG` / `PANTRY_ID_TO_TOKENS` / `PANTRY_TAG_TO_TOKENS`.
  - CLI `videos` subcommand now supports `--group` and `--method` filters plus all 9 creators.
- **9-Cell MECE Category Bar & Personal Multi-Folder Bookmarks (`web/src/tabs/videos.ts`, `web/src/tabs/tonight.ts`, `web/src/app.ts`, `web/styles.css`)**:
  - 9-cell MECE ingredient category bar displaying BOTH total recipe count AND live `✅ 家里全齐 N 道` count per category.
  - Personal bookmark folders (`全部菜谱` | `★ 我的收藏` | `🔥 拿手常做` | `📌 周末想试` | `⚡ 10分钟救急` | `＋ 我的自添`) persisted in `localStorage` (`lfm_video_folders_v22`) with 1-click folder tagging pills on every recipe card and `v2.2.0` JSON export/import.
  - Filter by Creator + Cooking Method (`全部做法 / 快炒 / 焖炖 / 蒸煮 / 一锅主食 / 凉拌`) + Mood + Pans + Fridge Match.

## [2.1.0] - 2026-12-17

### Added
- **Blank Kitchen Mode & Personal Fridge Builder (`web/src/app.ts`, `web/src/engine.ts`, `web/src/tabs/tonight.ts`, `web/src/tabs/fridge.ts`)**:
  - Top-level **"开始我自己的厨房（清空演示） / Start My Own Kitchen (Blank Mode)"** and **"恢复示例厨房 / Load Sample Kitchen"** workspace controls.
  - Clearing the demo resets sample pantry items, receipt history, and 28-day sample logs while preserving all **27 curated creator videos**, custom Bilibili/YouTube videos, favorites, and personal tweak notes.
  - Full `localStorage` persistence (`lfm_kitchen_workspace_v21`) plus one-tap staple presets and a custom fridge item builder so users can stock their real kitchen in seconds.
- **Mobile Stove Mode with Screen Wake Lock (`web/src/stove.ts`, `web/styles.css`)**:
  - Accessible from every dish card on both **Tonight's Pick** and **Video Recipe Shelf**.
  - Giant high-contrast typography optimized for `390×844` mobile screens held at arm's length by the stove, one-hand tap checkboxes for ingredients & steps, inline pitfall & tweak notes, and a built-in `1m / 3m / 5m / 10m` stove timer with Web Audio chime.
  - Browser Screen Wake Lock (`navigator.wakeLock?.request('screen')`) toggle with explicit status indicator (*"🔆 防息屏已开启 / Screen Kept Awake"*) and graceful unsupported fallback.
- **OSS Customization & Expanded Project Story**:
  - Added [`CONTRIBUTING.md`](./CONTRIBUTING.md), [`SECURITY.md`](./SECURITY.md), and `.github/ISSUE_TEMPLATE/{submit-cooking-video.yml,bug-report.yml,config.yml}`.
  - Expanded [`docs/PROJECT_STORY.md`](./docs/PROJECT_STORY.md) with architecture diagram, community distillation, verified competitor matrix, 4-week walkthrough, and Mobile Stove Mode showcase.
  - Updated `pyproject.toml` (`2.1.0`, `[project.urls]`, `keywords`, `classifiers`, `[project.scripts]`) and `package.json` (`2.1.0`).

### Changed
- **Warm Home Cookbook / Ceramic & Linen Visual Redesign (`web/styles.css`, `web/themes.css`, `scripts/build_demo.py`)**:
  - Replaced the blue/white `home-ledger-harness` aesthetic with warm linen paper (`#FAF5EE`), ceramic cards (`#FFFDF9`), cast-iron ink (`#292524`), tomato terracotta (`#C94A32`), basil olive (`#486B43`), editorial serif dish titles, and dashed recipe-card dividers, plus **Sage Parchment** and **Cast-Iron Dark** themes.
  - Removed developer/seed chrome badges (`4 周演示账本 (2026-12-14)`, `Seed`, `Zero external CDN`) from the hero header and banner.

## [2.0.0] - 2026-12-14

### Added
- **Creator Video Recipe Shelf & Fridge Matching Engine (`src/low_friction_meals/video_shelf.py`)**:
  - Curated **27 verified dishes** across **美食作家王刚 (Chef Wang)**, **小高姐 Magic Ingredients**, **老饭骨 (Laofangu)**, **村驴 (Cunlv)**, and **J. Kenji López-Alt** with strictly verified video URLs (`VERIFIED_VIDEO_URLS`).
  - Live `cunlv-menu`-inspired 3-tier fridge readiness matching (`✅ 家里全齐` / `🟡 仅缺 1 样` / `🔵 缺 2 样+`), inline substitution hints, and a default-ON **"Assume basic pantry seasonings on hand"** toggle.
  - Every card displays 3 concise steps, a real kitchen pitfall tip, a clickable **"Watch Video / 打开视频"** link, and an editable **"My Tweak Note / 我的手感笔记"** persisted locally.
  - CLI `videos` subcommand (`python3 -m low_friction_meals videos --pick --mood exhausted_10m --max-pans 1`).
- **Full De-AI & Bilingual (`中文 / EN`) 4-Tab Dashboard (`web/src/`, `docs/index.html`)**:
  - **1. Tonight's Pick (`?tab=tonight`)**: Mood (`累瘫 10 分钟 / 正常 20 分钟 / 周末认真做`) + max pans (`0 / 1 / 2+`) + tap-to-filter fridge ingredient chips -> top 2–3 matched creator videos + freezer backups with one-click `"Cooked It"` stock deduction & 1-line tweak note capture.
  - **2. Video Recipe Shelf (`?tab=videos`)**: Search by dish/creator/ingredient/tweak note, filter by creator/mood/pans/fridge match, **Add Custom Video** form, star favorites, inline tweak note editor, and full JSON export/import via `localStorage`.
  - **3. Fridge & Grocery (`?tab=fridge`)**: Warm human pantry overview (*冷冻救急还剩几顿 / 这几样菜快放坏了 / 周末想吃的*), store-grouped grocery checklist with `whitelist_prices.json` price comparisons, and 100% compatible `home-ledger-harness` receipt JSON import.
  - **4. Cooking Log (`?tab=log`)**: Human-first cooking journal with quick entry form and 5-minute weekly reflection.
- **Community Distillation (`docs/COMMUNITY_DISTILLATION.md`)**: Synthesis of open-source patterns from `HowToCook`, `CookCLI`, and `cunlv-menu` alongside the 5 creator workflows.

## [1.0.0] - 2026-12-14

### Added
- **Coarse 3-Tier Kitchen Inventory Engine (`src/low_friction_meals/inventory.py`)**:
  - Tier 1 (`Zero-Thought / Grab-and-Eat`) tracking `zero_thought_meals_remaining` against a configurable waterline (`>= 4` meals).
  - Tier 2 (`Modular Building Blocks`) with coarse `plenty | low | out` stock states and `prep_window_days` expiry urgency alerts.
  - Tier 3 (`Weekend / Inspiration`) guarded by a hard `tier3_max_items` cap (`Tier3CapError`).
  - Waterline-first restock generator enriched by `whitelist_prices.json` best-buy store anchors.
- **Energy- & Cleanup-Routed Modular Meal Picker (`src/low_friction_meals/planner.py`)**:
  - 4 modular block archetypes (`one_pot`, `base_plus_topping`, `freezer_rescue`, `fridge_sweep`) with zero rigid multi-step recipes.
  - Deterministic scoring across `exhausted_5m`, `normal_15m`, `weekend_40m` energy levels and `0 / 1 / 2+` pan cleanup tolerances.
- **100% Schema-Compatible `home-ledger-harness` Receipt Bridge (`src/low_friction_meals/ledger_bridge.py`)**.
- **Deterministic 4-Week Seattle Synthetic Demo (`Seed = 20261214`) & CLI (`python3 -m low_friction_meals`)**.
