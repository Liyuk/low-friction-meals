# Changelog

All notable changes to `low-friction-meals` are documented in this file.

## [2.1.0] - 2026-12-14

### Added
- **Human-First Cookbook UI & 3-Second Above-the-Fold Layout (`web/styles.css`, `web/themes.css`)**:
  - Default **Warm Kitchen (`暖纸食谱`)** theme alongside **Clean Light** and **Late Night (`深夜护眼`)** themes, plus OpenGraph / Twitter Card metadata and inline SVG favicon in `docs/index.html`.
  - Tightened header and control bar spacing so all `<= 3` dinner cards and their action buttons fit cleanly above the fold (`1440×900`) and render with zero horizontal overflow on mobile (`390×844`).
- **10-Second Fridge Setup & Lucky Pick (`web/src/tabs/tonight.ts`)**:
  - Added **⚡ 10s Fridge Setup (`10秒配我的冰箱`)** drawer to toggle common ingredients or clear demo stock cleanly, persisted in `localStorage`.
  - Added **🎲 Lucky Pick (`盲抽 1 道`)** randomizer button when even 3 choices feel like too much.
- **Zero-Backend Viral Sharing Engine (`web/src/share.ts`)**:
  - **Two-Player `#menu=` Partner Vote Mode**: Pack 1–3 dinner candidates into a URL hash (`#menu=...`) with optional sender name & note, plus a 1-tap **"✓ 就吃这道！复制回执发给 TA"** reply flow.
  - **Native `<canvas>` 3:4 PNG Menu Card Generator**: Client-side 1080×1440 cookbook poster export for Tonight's Menu, a single recipe, or your Weeknight Survival Top List (`#exportTopCardBtn`).
- **Streamlined Navigation & Distribution Pack**:
  - Consolidated top navigation into 3 everyday tabs (`🍳 今晚吃啥`, `📺 视频收藏`, `🧊 我家冰箱`), tucking `📓 做菜手账` and `⚙️ 高级工具` (receipt bridge + backup/reset) cleanly under `我家冰箱`.
  - Added `docs/SHARE_KIT.md` with ready-to-copy templates for Xiaohongshu/Jike, WeChat, Show HN, Reddit, and X.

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
