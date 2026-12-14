---
name: low-friction-meals
description: Operate the local-first 3-tier kitchen scheduler — pick <=3 modular meals by energy & cleanup friction, track Tier-1 zero-thought waterline & Tier-3 impulse cap, generate store-grouped restock checklists, and idempotently ingest home-ledger-harness receipts.
---

# Low-Friction Meals Skill

Read [`AGENTS.md`](./AGENTS.md) for the full architectural invariants, schema boundaries, and verification commands.

## When to Trigger
- The user asks *"what should I eat tonight?"* with a given mood/energy level (`exhausted_10m`, `normal_20m`, `weekend_40m`) or pan limit (`0`, `1`, `2`), or wants creator video picks matched to their fridge (`videos --pick`).
- The user wants to log a cooked meal (`cook`), adjust coarse stock (`plenty | low | out`), or run a 5-minute weekly review (`retro`).
- The user wants to sync `home-ledger-harness` grocery receipts (`import-ledger`) or build a store-grouped restock list tagged with `whitelist_prices.json` (`restock`).
- The user wants to rebuild or verify the standalone zero-CDN dashboard (`scripts/build_demo.py`).

## Standard Operating Sequence
1. Keep user data isolated under `--data-dir local_data` (never overwrite `demo_data/` with personal data).
2. Run deterministic CLI commands via `PYTHONPATH=src python3 -m low_friction_meals ...`.
3. Never suggest more than 3 choices (`MAX_PICK_CHOICES = 3`), never recommend macro/calorie counting, and treat Tier-1 repeats or takeout nights as valid low-spec fallbacks.
4. Before finalizing code edits, pass `npm run typecheck`, `python3 scripts/build_demo.py`, `python3 -m unittest discover -s tests -v`, and `PYTHONPATH=src python3 -m low_friction_meals verify`.
