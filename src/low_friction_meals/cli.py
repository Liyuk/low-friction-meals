"""Zero-dependency CLI entrypoint for low-friction-meals."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

from .demo_gen import DEMO_SEED, generate_demo_dataset
from .inventory import (
    compute_restock_checklist,
    load_json,
    save_json,
    set_stock_state,
    summarize_inventory,
    validate_pantry_state,
)
from .ledger_bridge import ingest_ledger_dir, ingest_receipts_payload, load_whitelist_index, validate_receipt_record
from .planner import ENERGY_LEVELS, MAX_PICK_CHOICES, compute_weekly_retro, cook_meal, pick_meals
from .video_shelf import (
    CREATORS,
    DISH_FORMAT_IDS,
    INGREDIENT_GROUP_IDS,
    MOOD_TIERS,
    get_creator_catalog,
    match_recipe_to_fridge,
    pick_tonight_videos,
)

DEFAULT_DEMO_DIR = Path(__file__).resolve().parents[2] / "demo_data"


def _resolve_paths(data_dir: str | None) -> tuple[Path, Path, Path, Path, Path]:
    base = Path(data_dir) if data_dir else DEFAULT_DEMO_DIR
    return (
        base / "kitchen_config.json",
        base / "meal_blocks.json",
        base / "pantry_state.json",
        base / "meal_log.json",
        base / "home_ledger_sample" / "whitelist_prices.json",
    )


def _cmd_demo(args: argparse.Namespace) -> int:
    out_dir = Path(args.out_dir)
    bundle = generate_demo_dataset(out_dir=out_dir, seed=args.seed)
    if args.json:
        print(json.dumps(bundle["inventory_summary"], indent=2, ensure_ascii=False))
    else:
        wl = bundle["waterline"]
        t3 = bundle["tier3"]
        retro = bundle["retro"]
        print(f"Generated 4-week Seattle synthetic demo (Seed={args.seed}) in {out_dir}")
        print(
            f"  Tier-1 Zero-Thought Waterline: {wl['zero_thought_meals_remaining']} / {wl['zero_thought_waterline']} meals ({wl['status']})"
        )
        print(f"  Tier-3 Weekend Cap:            {t3['active_count']} / {t3['max_items']} active items")
        print(f"  Expiring Tier-2 Rescue Alerts: {len(bundle['expiring_alerts'])} items within 3 days")
        print(f"  Waterline Restock Checklist:   {bundle['restock']['total_needed_items']} items (~${bundle['restock']['est_total_usd']:.2f})")
        print(
            f"  28-Day Cost Delta:             ${retro['cost_comparison']['avg_home_meal_usd']:.2f}/home meal vs ${retro['cost_comparison']['takeout_baseline_usd']:.2f} takeout"
        )
    return 0


def _cmd_status(args: argparse.Namespace) -> int:
    _, _, pantry_p, _, _ = _resolve_paths(args.data_dir)
    state = load_json(pantry_p)
    summary = summarize_inventory(state, args.as_of_date)
    if args.json:
        print(json.dumps(summary, indent=2, ensure_ascii=False))
    else:
        wl = summary["waterline"]
        t3 = summary["tier3"]
        print(f"Kitchen Status (as of {summary['as_of_date']})")
        print(f"  Tier 1 Zero-Thought Meals: {wl['zero_thought_meals_remaining']} / {wl['zero_thought_waterline']} ({wl['status']})")
        print(f"  Tier 3 Weekend Cap:        {t3['active_count']} / {t3['max_items']}")
        if summary["expiring_alerts"]:
            print("  Expiring Rescue Alerts:")
            for alert in summary["expiring_alerts"]:
                print(f"    - {alert['name_en']} ({alert['name_zh']}): {alert['days_left']}d left [{alert['urgency']}]")
    return 0


def _cmd_pick(args: argparse.Namespace) -> int:
    cfg_p, blocks_p, pantry_p, log_p, _ = _resolve_paths(args.data_dir)
    config = load_json(cfg_p)
    blocks = load_json(blocks_p)["blocks"]
    state = load_json(pantry_p)
    logs = load_json(log_p).get("logs", []) if log_p.exists() else []

    res = pick_meals(
        state,
        blocks,
        energy_level=args.energy,
        max_pans=args.max_pans,
        as_of_date=args.as_of_date,
        meal_logs=logs,
        available_equipment=config.get("equipment"),
        max_results=args.limit,
    )
    if args.json:
        print(json.dumps(res, indent=2, ensure_ascii=False))
    else:
        print(f"Modular Meal Picks (energy={res['energy_level']}, max_pans={res['max_pans']}, cap<={MAX_PICK_CHOICES})")
        for idx, pick in enumerate(res["picks"], 1):
            print(
                f"  {idx}. [{pick['archetype']}] {pick['name_en']} / {pick['name_zh']} "
                f"({pick['prep_minutes']}m, {pick['pans_required']} pan, ~${pick['est_meal_cost_usd']:.2f})"
            )
            if pick["rescue_items"]:
                print(f"     Rescues: {', '.join(r['name_en'] for r in pick['rescue_items'])}")
            if pick["prep_chain"]:
                print(f"     Prep Chain: {pick['prep_chain']['label_en']}")
    return 0


def _cmd_cook(args: argparse.Namespace) -> int:
    _, blocks_p, pantry_p, log_p, _ = _resolve_paths(args.data_dir)
    blocks = load_json(blocks_p)["blocks"]
    state = load_json(pantry_p)
    log_payload = load_json(log_p) if log_p.exists() else {"logs": []}
    logs = log_payload.setdefault("logs", [])

    res = cook_meal(
        state,
        blocks,
        args.block_id,
        as_of_date=args.as_of_date,
        meal_logs=logs,
        friction_note=args.note,
    )
    save_json(pantry_p, state)
    save_json(log_p, log_payload)
    if args.json:
        print(json.dumps(res, indent=2, ensure_ascii=False))
    else:
        entry = res["log_entry"]
        wl = res["waterline"]
        print(f"Logged '{entry['block_name_en']}' (~${entry['est_meal_cost_usd']:.2f}).")
        print(f"Waterline now: {wl['zero_thought_meals_remaining']} / {wl['zero_thought_waterline']} meals.")
    return 0


def _cmd_set_stock(args: argparse.Namespace) -> int:
    _, _, pantry_p, _, _ = _resolve_paths(args.data_dir)
    state = load_json(pantry_p)
    item = set_stock_state(state, args.item_id, args.stock_state)
    save_json(pantry_p, state)
    print(f"Updated {item['item_id']} -> {item['stock_state']} ({item['servings_remaining']} servings)")
    return 0


def _cmd_restock(args: argparse.Namespace) -> int:
    _, blocks_p, pantry_p, _, default_wl = _resolve_paths(args.data_dir)
    blocks = load_json(blocks_p)["blocks"]
    state = load_json(pantry_p)
    wl_path = Path(args.whitelist) if args.whitelist else default_wl
    wl_data, _ = load_whitelist_index(wl_path if wl_path.exists() else None)
    checklist = compute_restock_checklist(state, blocks, wl_data)
    if args.json:
        print(json.dumps(checklist, indent=2, ensure_ascii=False))
    else:
        print(f"Waterline Restock Checklist ({checklist['total_needed_items']} items, ~${checklist['est_total_usd']:.2f})")
        for grp in checklist["by_store"]:
            print(f"  [{grp['store']}] ({grp['count']} items, ~${grp['est_total_usd']:.2f})")
            for row in grp["items"]:
                price_str = f"${row['baseline_price_usd']:.2f} {row['price_unit']}" if row["baseline_price_usd"] is not None else "price N/A"
                print(f"    - [{row['priority_label']}] {row['name_en']} ({row['stock_state']}) · {price_str}")
    return 0


def _cmd_import_ledger(args: argparse.Namespace) -> int:
    cfg_p, _, pantry_p, _, default_wl = _resolve_paths(args.data_dir)
    config = load_json(cfg_p) if cfg_p.exists() else {}
    state = load_json(pantry_p)
    rules = config.get("sku_mapping_rules", [])

    if args.receipt_file:
        wl_path = Path(args.whitelist) if args.whitelist else default_wl
        wl_data, _ = load_whitelist_index(wl_path if wl_path.exists() else None)
        payload = load_json(args.receipt_file)
        res = ingest_receipts_payload(state, payload, custom_rules=rules, whitelist_data=wl_data)
    elif args.ledger_dir:
        res = ingest_ledger_dir(
            state,
            args.ledger_dir,
            custom_rules=rules,
            whitelist_path=args.whitelist,
        )
    else:
        raise SystemExit("Provide either --ledger-dir or --receipt-file")

    save_json(pantry_p, state)
    if args.json:
        print(json.dumps(res, indent=2, ensure_ascii=False))
    else:
        print(
            f"Ledger bridge complete: +{res['added_items']} items ingested, "
            f"{res['skipped_duplicates']} duplicate lines skipped, "
            f"{res['skipped_non_grocery']} non-grocery/cancelled receipts ignored."
        )
    return 0


def _cmd_retro(args: argparse.Namespace) -> int:
    cfg_p, _, pantry_p, log_p, _ = _resolve_paths(args.data_dir)
    config = load_json(cfg_p)
    state = load_json(pantry_p)
    logs = load_json(log_p).get("logs", [])
    retro = compute_weekly_retro(
        state,
        logs,
        takeout_baseline_usd=float(config.get("takeout_baseline_usd", 22.50)),
    )
    if args.json:
        print(json.dumps(retro, indent=2, ensure_ascii=False))
    else:
        cc = retro["cost_comparison"]
        print(f"5-Minute Anti-Guilt Retro ({retro['home_cooked_meals']} home meals, {retro['low_spec_nights']} low-spec nights)")
        print(f"  Avg home meal: ${cc['avg_home_meal_usd']:.2f} vs takeout ${cc['takeout_baseline_usd']:.2f} (saved ~${cc['est_total_saved_usd']:.2f})")
        for top in retro["q1_most_repeated"]:
            print(f"  Repeated: {top['name_en']} ({top['count']}x)")
    return 0


def _cmd_videos(args: argparse.Namespace) -> int:
    _, _, pantry_p, _, _ = _resolve_paths(args.data_dir)
    state = load_json(pantry_p)
    catalog = get_creator_catalog()
    if args.creator:
        catalog = [r for r in catalog if r["creator_id"] == args.creator]
    if args.group:
        catalog = [r for r in catalog if r["ingredient_group"] == args.group]
    if args.dish_format:
        catalog = [r for r in catalog if r["dish_format"] == args.dish_format]

    if args.pick:
        res = pick_tonight_videos(
            state,
            mood=args.mood,
            max_pans=args.max_pans,
            recipes=catalog,
            assume_staples=not args.strict_staples,
        )
        if args.json:
            print(json.dumps(res, indent=2, ensure_ascii=False))
        else:
            print(f"Tonight's Video Picks (mood={args.mood}, max_pans={args.max_pans})")
            for idx, row in enumerate(res["picks"], 1):
                r = row["recipe"]
                m = row["match"]
                print(f"  {idx}. [{r['creator_zh']}] {r['title_zh']} / {r['title_en']} ({r['total_minutes']}m, {r['pans_required']}锅) · {m['badge_zh']}")
                print(f"     {r['video_url']}")
        return 0

    rows = []
    for r in catalog:
        m = match_recipe_to_fridge(r, state, assume_staples=not args.strict_staples)
        rows.append({"recipe": r, "match": m})
    rows.sort(key=lambda row: (row["match"]["missing_count"], row["recipe"]["total_minutes"], row["recipe"]["recipe_id"]))
    if args.json:
        print(json.dumps(rows, indent=2, ensure_ascii=False))
    else:
        print(f"Creator Video Recipe Shelf ({len(rows)} dishes)")
        for row in rows:
            r = row["recipe"]
            m = row["match"]
            print(f"  - [{r['creator_zh']}] {r['title_zh']} ({r['total_minutes']}m, {r['pans_required']}锅) · {m['badge_zh']} · {r['video_url']}")
    return 0


def _cmd_verify(args: argparse.Namespace) -> int:
    _, blocks_p, pantry_p, _, _ = _resolve_paths(args.data_dir)
    base = pantry_p.parent
    state = load_json(pantry_p)
    blocks = load_json(blocks_p)["blocks"]
    errors = validate_pantry_state(state)

    receipt_root = base / "home_ledger_sample"
    receipt_count = 0
    if (receipt_root / "receipts").is_dir():
        for rf in sorted((receipt_root / "receipts").glob("*.json")):
            payload = load_json(rf)
            for rec in payload.get("receipts", []):
                receipt_count += 1
                errors.extend(validate_receipt_record(rec))

    for mode in ENERGY_LEVELS:
        res = pick_meals(state, blocks, energy_level=mode, max_pans=2)
        if len(res["picks"]) > MAX_PICK_CHOICES:
            errors.append(f"Pick cap violated for {mode}: {len(res['picks'])}")

    catalog = get_creator_catalog()
    if len(catalog) < 180:
        errors.append(f"Expected >= 180 starter-pack video dishes, got {len(catalog)}")
    if len({r["recipe_id"] for r in catalog}) != len(catalog):
        errors.append("Duplicate recipe_id detected in CREATOR_CATALOG")
    if len({r["video_url"] for r in catalog}) != len(catalog):
        errors.append("Duplicate video_url detected in CREATOR_CATALOG")
    for gid in INGREDIENT_GROUP_IDS:
        cnt = sum(1 for r in catalog if r["ingredient_group"] == gid)
        if cnt < 12:
            errors.append(f"Ingredient group '{gid}' has {cnt} dishes (< 12)")
    for fid in DISH_FORMAT_IDS:
        cnt = sum(1 for r in catalog if r["dish_format"] == fid)
        if cnt < 8:
            errors.append(f"Dish format '{fid}' has {cnt} dishes (< 8)")

    if errors:
        print("VERIFICATION FAILED:")
        for err in errors:
            print(f"  - {err}")
        return 1

    print(
        f"VERIFIED: pantry_state OK, {receipt_count} home-ledger-harness receipts $0.00 reconciled, "
        f"{len(catalog)} starter-pack video dishes across {len(INGREDIENT_GROUP_IDS)} MECE groups x {len(DISH_FORMAT_IDS)} formats, "
        f"all 3 energy modes <= {MAX_PICK_CHOICES} choices."
    )
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="python3 -m low_friction_meals",
        description="Local-first kitchen inventory, creator video recipe shelf, and home-ledger-harness receipt bridge.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_demo = sub.add_parser("demo", help="Generate deterministic 4-week Seattle synthetic demo data")
    p_demo.add_argument("--out-dir", default=str(DEFAULT_DEMO_DIR), help="Target directory for generated demo JSONs")
    p_demo.add_argument("--seed", type=int, default=DEMO_SEED, help="Deterministic RNG seed (default: 20261214)")
    p_demo.add_argument("--json", action="store_true")
    p_demo.set_defaults(func=_cmd_demo)

    p_status = sub.add_parser("status", help="Inspect kitchen pantry, freezer backups, and expiry alerts")
    p_status.add_argument("--data-dir", default=None)
    p_status.add_argument("--as-of-date", default=None)
    p_status.add_argument("--json", action="store_true")
    p_status.set_defaults(func=_cmd_status)

    p_pick = sub.add_parser("pick", help="Get <=3 meal picks routed by energy level and max pans")
    p_pick.add_argument("--data-dir", default=None)
    p_pick.add_argument("--energy", choices=ENERGY_LEVELS, default="normal_15m")
    p_pick.add_argument("--max-pans", type=int, choices=[0, 1, 2], default=1)
    p_pick.add_argument("--limit", type=int, default=MAX_PICK_CHOICES)
    p_pick.add_argument("--as-of-date", default=None)
    p_pick.add_argument("--json", action="store_true")
    p_pick.set_defaults(func=_cmd_pick)

    p_videos = sub.add_parser("videos", help="Match creator video recipe shelf against fridge stock")
    p_videos.add_argument("--data-dir", default=None)
    p_videos.add_argument("--creator", choices=[c["creator_id"] for c in CREATORS], default=None)
    p_videos.add_argument("--group", choices=INGREDIENT_GROUP_IDS, default=None)
    p_videos.add_argument("--format", "--method", dest="dish_format", choices=DISH_FORMAT_IDS, default=None)
    p_videos.add_argument("--mood", choices=MOOD_TIERS, default="exhausted_10m")
    p_videos.add_argument("--max-pans", type=int, choices=[0, 1, 2], default=1)
    p_videos.add_argument("--pick", action="store_true", help="Show top <=3 picks for mood & pans")
    p_videos.add_argument("--strict-staples", action="store_true", help="Require pantry seasonings explicitly")
    p_videos.add_argument("--json", action="store_true")
    p_videos.set_defaults(func=_cmd_videos)

    p_cook = sub.add_parser("cook", help="Log 'Cooked This' meal, deduct stock, and trigger prep chain")
    p_cook.add_argument("block_id", help="Meal block ID to cook")
    p_cook.add_argument("--data-dir", default=None)
    p_cook.add_argument("--as-of-date", default=None)
    p_cook.add_argument("--note", default="")
    p_cook.add_argument("--json", action="store_true")
    p_cook.set_defaults(func=_cmd_cook)

    p_stock = sub.add_parser("set-stock", help="Coarse toggle item stock_state (plenty|low|out)")
    p_stock.add_argument("item_id")
    p_stock.add_argument("stock_state", choices=["plenty", "low", "out"])
    p_stock.add_argument("--data-dir", default=None)
    p_stock.set_defaults(func=_cmd_set_stock)

    p_restock = sub.add_parser("restock", help="Generate grocery checklist grouped by best_buy_store")
    p_restock.add_argument("--data-dir", default=None)
    p_restock.add_argument("--whitelist", default=None)
    p_restock.add_argument("--json", action="store_true")
    p_restock.set_defaults(func=_cmd_restock)

    p_import = sub.add_parser("import-ledger", help="Idempotently ingest home-ledger-harness receipts")
    p_import.add_argument("--data-dir", default=None)
    p_import.add_argument("--ledger-dir", default=None, help="Path to home-ledger-harness data/ or demo_data/")
    p_import.add_argument("--receipt-file", default=None, help="Single receipt JSON file to ingest")
    p_import.add_argument("--whitelist", default=None, help="Optional whitelist_prices.json path")
    p_import.add_argument("--json", action="store_true")
    p_import.set_defaults(func=_cmd_import_ledger)

    p_retro = sub.add_parser("retro", help="Run 5-minute weekly cooking review")
    p_retro.add_argument("--data-dir", default=None)
    p_retro.add_argument("--json", action="store_true")
    p_retro.set_defaults(func=_cmd_retro)

    p_verify = sub.add_parser("verify", help="Verify pantry invariants, $0.00 receipt reconciliation, and <=3 pick cap")
    p_verify.add_argument("--data-dir", default=None)
    p_verify.set_defaults(func=_cmd_verify)

    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    return int(args.func(args))


if __name__ == "__main__":
    sys.exit(main())
