# Contributing to `low-friction-meals`

Thank you for helping make weeknight cooking calmer, clearer, and genuinely low-friction!

Before opening a pull request or submitting a new cooking video recipe, please keep these project invariants in mind.

---

## Core Engineering & Product Invariants

1. **Zero External Runtime Dependencies**:
   - Everything in [`src/low_friction_meals/`](./src/low_friction_meals/) must remain **Python 3.12+ standard library only** (no `pip` packages).
   - Everything in [`web/src/`](./web/src/) must remain **strict, framework-free TypeScript** (`typescript` is the sole `devDependency`) compiled into the single zero-CDN offline file [`docs/index.html`](./docs/index.html).
2. **Never Relax Deterministic Gates**:
   - `MAX_PICK_CHOICES = 3`: *Tonight's Pick* must never overwhelm tired cooks with more than 3 options.
   - `Tier3CapError`: Weekend impulse treats remain capped by `tier3_max_items`.
   - `$0.00` receipt reconciliation: `home-ledger-harness` receipt imports must strictly verify `round(sum(items.line_total) + tax + tip, 2) == round(total, 2)` and skip `cancelled_pair` / `daily_dining` slips.
3. **Strict Video URL Integrity**:
   - Every built-in dish in [`src/low_friction_meals/video_shelf.py`](./src/low_friction_meals/video_shelf.py) must link to a real, publicly verifiable Bilibili (`https://www.bilibili.com/video/BV...`) or YouTube (`https://www.youtube.com/watch?v=...`) URL registered in `VERIFIED_VIDEO_URLS`. Synthetic or unverified placeholder URLs will fail `tests/test_video_shelf.py` and `tests/test_demo_and_web.py`.
4. **Keep Personal Kitchen Data Local**:
   - Never commit personal receipts, grocery logs, or private paths. Use `demo_data/` for deterministic synthetic fixtures (`Seed = 20261214`) and `--data-dir local_data` for personal kitchens.

---

## Submitting a New Curated Cooking Video

You can propose a new dish either by opening a **[Submit a Curated Cooking Video](../../issues/new?template=submit-cooking-video.yml)** issue or by opening a PR updating `src/low_friction_meals/video_shelf.py`:

- Include both Chinese and English dish titles (`title_zh`, `title_en`).
- Specify realistic `mood_tier` (`exhausted_10m` | `normal_20m` | `weekend_40m`), `prep_minutes`, `cook_minutes`, and `pans_required` (`0`, `1`, or `2`).
- Split ingredients cleanly into `core_ingredients` (main fridge items) vs `pantry_staples` (everyday seasonings assumed on hand).
- Distill the video into **exactly 3 concise steps** (`steps_zh` / `steps_en`) plus **1 concrete pitfall tip** (`pitfall_zh` / `pitfall_en`) — the one detail from the video that prevents burning, watery eggs, or scorched garlic.
- Add the verified video URL to `VERIFIED_VIDEO_URLS` and update `tests/test_video_shelf.py` if total count assertions change.

---

## Local Verification Gate

Run all four checks before opening a PR:

```bash
npm ci
npm run typecheck
python3 scripts/build_demo.py
PYTHONPATH=src python3 -m unittest discover -s tests -v
PYTHONPATH=src python3 -m low_friction_meals verify
```

If you modify `web/styles.css`, `web/themes.css`, or `web/src/`, also verify the built `docs/index.html` in a real browser (including Mobile Stove Mode at `390×844` and Blank Kitchen Mode) or run `python3 scripts/capture_screenshots.py` if Playwright and `cwebp` are installed.
