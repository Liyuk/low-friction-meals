# Changelog

All notable changes to `low-friction-meals` are documented in this file.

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
  - Hard anti-paralysis cap (`<= 3` choices), prep-chain reuse (`"Prep base once -> serves 2 meals"`), one-click `"Cooked This"` stock deduction, valid low-spec fallbacks, and 5-minute anti-guilt retrospective summary.
- **100% Schema-Compatible `home-ledger-harness` Receipt Bridge (`src/low_friction_meals/ledger_bridge.py`)**:
  - `$0.00` reconciliation validation, `active` / `daily_grocery` filtering, `(receipt_id, line_idx)` idempotent deduplication, bilingual category/keyword SKU mapping, and `whitelist_prices.json` store/price enrichment.
- **Deterministic 4-Week Seattle Synthetic Demo (`Seed = 20261214`) & CLI (`python3 -m low_friction_meals`)**.
- **Strict TypeScript Single-File Dashboard (`docs/index.html`)**:
  - Zero external CDN dependencies, 4 interactive tabs (`?tab=tonight`, `?tab=inventory`, `?tab=restock`, `?tab=ledger-bridge`), live browser receipt bridge import, and `localStorage` restock checkoffs.
