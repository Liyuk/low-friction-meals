# AGENTS.md — Operating Manual for AI Coding Agents & Harnesses

`low-friction-meals` is a **local-first, AI-harness-native solo & household meal scheduler**.
It replaces rigid recipe books and high-friction kitchen ERPs with:
1. **Coarse 3-Tier Kitchen Inventory** (`Tier 1 Zero-Thought Waterline`, `Tier 2 Modular Blocks` with `plenty | low | out` + `prep_window_days`, `Tier 3 Weekend Cap`).
2. **Energy- & Cleanup-Routed Modular Meal Picker** (`One-Pot`, `Base + Topping`, `Freezer Rescue`, `Fridge Sweep`, hard-capped at **<= 3 choices**).
3. **Zero-Double-Entry `home-ledger-harness` Receipt Bridge** (reads `schemas/receipt.schema.json` & `whitelist_prices.json` idempotently).

---

## 1. Core Architectural Invariants (Never Violate)

1. **Zero External Runtime Dependencies**:
   - Everything under `src/low_friction_meals/` MUST stay 100% Python 3.12 standard library. Never add `pip` dependencies.
   - `web/` MUST stay strict, framework-free TypeScript (`typescript` is the sole `devDependency`) compiled into a standalone, zero-CDN `docs/index.html`.
2. **Keep Personal Data Isolated**:
   - Committed demo fixtures live in `demo_data/`.
   - Real household state (`local_data/`, `data/`, `inbox/`, `outputs/`) is gitignored. Pass `--data-dir <path>` on CLI invocations for real kitchens.
3. **Never Bypass Deterministic Gates**:
   - Never fabricate or relax the `$0.00` receipt reconciliation check (`round(sum(line_total) + tax + tip, 2) == round(total, 2)`).
   - Never raise `MAX_PICK_CHOICES` above `3` — the anti-paralysis cap is a core product guarantee.
   - Never relax `Tier3CapError` (`tier3_max_items`).
4. **Do Not Turn Modular Blocks into Rigid Recipes**:
   - Keep `meal_blocks.json` focused on 4 structural archetypes and short 1–2 sentence assembly reminders, not 20-step recipes or calorie/macro spreadsheets.

---

## 2. Repository Map

| Path | Purpose | Committed? |
| --- | --- | --- |
| `src/low_friction_meals/inventory.py` | 3-tier inventory, Tier-1 waterline, Tier-2 prep windows, Tier-3 cap, store-grouped restock | Yes |
| `src/low_friction_meals/planner.py` | Energy × max-pans router, <=3 cap, prep chains, `"Cooked This"`, 5-min retro | Yes |
| `src/low_friction_meals/video_shelf.py` | 27-dish verified creator video shelf, `cunlv-menu`-style fridge matching & mood picker | Yes |
| `src/low_friction_meals/ledger_bridge.py` | Idempotent `home-ledger-harness` receipt & `whitelist_prices.json` bridge | Yes |
| `src/low_friction_meals/demo_gen.py` | Deterministic 4-week Seattle synthetic demo generator (`Seed = 20261214`) | Yes |
| `src/low_friction_meals/cli.py` | Zero-dep CLI (`python3 -m low_friction_meals`) | Yes |
| `schemas/*.schema.json` | Draft 2020-12 JSON Schemas for config, pantry state, meal blocks, and logs | Yes |
| `web/src/` | Strict TypeScript browser dashboard (`types.ts`, `engine.ts`, `components.ts`, `tabs/*.ts`, `app.ts`) | Yes |
| `scripts/build_demo.py` | Compiles TS -> `web/compiled/` and bundles zero-CDN `docs/index.html` | Yes |
| `scripts/capture_screenshots.py` | Runs Playwright interactive checks + captures `docs/screenshots/*.png` & `.webp` | Yes |
| `demo_data/` | Deterministic 4-week Seattle fixtures + compatible `home_ledger_sample/` | Yes |
| `local_data/` / `data/` | User's real local kitchen JSON files | **No (gitignored)** |

---

## 3. Zero-Typing AI Kitchen Clerk Workflows

When the user talks naturally in chat, translate intent into deterministic CLI mutations:

### A. Sync New Receipts from `home-ledger-harness`
User: *"刚用 home-ledger-harness 入账了本周小票，帮我同步到厨房并看看缺什么。"*
1. Run:
   ```bash
   PYTHONPATH=src python3 -m low_friction_meals import-ledger --data-dir local_data --ledger-dir /path/to/home-ledger-harness/data
   PYTHONPATH=src python3 -m low_friction_meals restock --data-dir local_data --whitelist /path/to/home-ledger-harness/data/whitelist_prices.json
   ```
2. If `unmapped_skus` is non-empty in `local_data/pantry_state.json`, inspect the items once with the user, add matching rules into `local_data/kitchen_config.json` (`sku_mapping_rules`), and re-run `import-ledger` (safe because ingestion is idempotent by `(receipt_id, line_idx)`).

### B. Pick Dinner Based on Tonight's Energy & Cleanup Tolerance
User: *"今晚很累，最多洗一口锅，给我两三个不用动脑的选项。"*
```bash
PYTHONPATH=src python3 -m low_friction_meals pick --data-dir local_data --energy exhausted_5m --max-pans 1
```

### C. Log Cooking or Coarse Stock Changes
User: *"刚煎了冷冻煎饺，顺手把快蔫的上海青也用掉了。"*
```bash
PYTHONPATH=src python3 -m low_friction_meals cook freezer_gyoza_rescue --data-dir local_data
```
Or update an item coarsely:
```bash
PYTHONPATH=src python3 -m low_friction_meals set-stock baby_bok_choy out --data-dir local_data
```

### D. Weekly 5-Minute Anti-Guilt Retro
```bash
PYTHONPATH=src python3 -m low_friction_meals retro --data-dir local_data
```

---

## 4. Verification Gate Before Pushing

Always run all checks and confirm 100% pass before committing or pushing:

```bash
npm run typecheck
python3 scripts/build_demo.py
python3 -m unittest discover -s tests -v
PYTHONPATH=src python3 -m low_friction_meals verify
```
