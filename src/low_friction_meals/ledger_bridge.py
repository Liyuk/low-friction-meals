"""100% schema-compatible bridge for Liyuk/home-ledger-harness receipts & whitelist_prices.json."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any

from .inventory import add_or_restock_item, compute_expires_on, load_json

VALID_STATUSES: tuple[str, ...] = (
    "active",
    "cancelled_pair",
    "duplicate_merged",
    "special_excluded",
)
VALID_SCOPES: tuple[str, ...] = (
    "daily_grocery",
    "daily_household",
    "daily_dining",
    "road_trip",
    "special_refund_or_zero",
    "duplicate",
)
VALID_RECEIPT_TYPES: tuple[str, ...] = (
    "grocery",
    "household",
    "household_retail",
    "dining",
    "pet",
    "pharmacy",
    "travel_rental",
    "gas",
    "entertainment",
    "service",
    "gift",
    "verbal_note",
    "other",
)
BRIDGE_FOOD_CATEGORIES: tuple[str, ...] = (
    "肉禽",
    "海鲜",
    "蔬菜",
    "水果",
    "蛋奶豆制品",
    "主食粮油调味",
    "熟食速食冷冻",
    "零食饮料烘焙",
)
REQUIRED_RECEIPT_FIELDS: tuple[str, ...] = (
    "image_file",
    "status",
    "scope",
    "receipt_type",
    "date",
    "time",
    "store_std",
    "store_name",
    "store_address_or_city",
    "subtotal",
    "tax",
    "tip",
    "total",
    "total_savings",
    "payment_method",
    "notes",
    "items",
)
REQUIRED_ITEM_FIELDS: tuple[str, ...] = (
    "category",
    "product_name_zh",
    "product_name_en",
    "raw_name",
    "quantity",
    "weight_lb",
    "unit_price",
    "unit_type",
    "line_total",
    "discount",
)

# Built-in deterministic SKU rules matching Liyuk/home-ledger-harness grocery receipts
BUILTIN_SKU_RULES: list[dict[str, Any]] = [
    {
        "match_tokens": ["gyoza", "potsticker", "dumpling", "水饺", "煎饺", "馄饨", "包子", "烧卖"],
        "item_id": "chicken_gyoza_t1",
        "tier": 1,
        "slot_role": "instant_meal",
        "prep_friction": "zero_prep",
        "prep_window_days": 90,
        "servings_per_unit": 4.0,
        "tags": ["dumpling", "gyoza", "freezer", "tier1_fast"],
    },
    {
        "match_tokens": ["ramen", "sun noodle", "instant noodle", "方便面", "拉面", "拌面", "螺蛳粉"],
        "item_id": "ramen_noodles_t1",
        "tier": 1,
        "slot_role": "instant_meal",
        "prep_friction": "zero_prep",
        "prep_window_days": 30,
        "servings_per_unit": 2.0,
        "tags": ["noodle", "ramen", "instant", "tier1_fast"],
    },
    {
        "match_tokens": ["instant rice", "udon bowl", "frozen fried rice", "自热", "方便米饭", "即食汤"],
        "item_id": "ready_meal_bowls_t1",
        "tier": 1,
        "slot_role": "instant_meal",
        "prep_friction": "zero_prep",
        "prep_window_days": 90,
        "servings_per_unit": 2.0,
        "tags": ["instant", "ready_bowl", "tier1_fast"],
    },
    {
        "match_tokens": ["nishiki", "tamanishiki", "calrose", "rice 15lb", "jasmine rice", "珍珠米", "大米"],
        "item_id": "calrose_rice",
        "tier": 2,
        "slot_role": "staple_dry",
        "prep_friction": "zero_prep",
        "prep_window_days": 180,
        "servings_per_unit": 24.0,
        "whitelist_id": "calrose_rice",
        "tags": ["rice", "raw_rice", "staple"],
    },
    {
        "match_tokens": ["oats & pasta", "rolled oats", "pasta", "燕麦", "意面", "挂面"],
        "item_id": "oats_and_pasta",
        "tier": 2,
        "slot_role": "staple_dry",
        "prep_friction": "zero_prep",
        "prep_window_days": 180,
        "servings_per_unit": 10.0,
        "tags": ["oats", "pasta", "noodle", "staple"],
    },
    {
        "match_tokens": ["soy sauce", "miso", "kikkoman", "酱油", "味噌", "生抽"],
        "item_id": "soy_miso_sauce",
        "tier": 2,
        "slot_role": "condiment",
        "prep_friction": "zero_prep",
        "prep_window_days": 180,
        "servings_per_unit": 20.0,
        "tags": ["condiment", "soy_sauce", "miso"],
    },
    {
        "match_tokens": ["sourdough", "酸种面包", "吐司"],
        "item_id": "sourdough_bread",
        "tier": 2,
        "slot_role": "staple_dry",
        "prep_friction": "zero_prep",
        "prep_window_days": 7,
        "servings_per_unit": 8.0,
        "whitelist_id": "sourdough_bread",
        "tags": ["bread", "toast", "staple"],
    },
    {
        "match_tokens": ["eggs", "egg", "鸡蛋"],
        "item_id": "organic_eggs_24",
        "tier": 2,
        "slot_role": "protein",
        "prep_friction": "zero_prep",
        "prep_window_days": 21,
        "servings_per_unit": 12.0,
        "whitelist_id": "organic_eggs_24",
        "tags": ["egg", "protein"],
    },
    {
        "match_tokens": ["tofu", "豆腐"],
        "item_id": "organic_tofu",
        "tier": 2,
        "slot_role": "protein",
        "prep_friction": "rinse_only",
        "prep_window_days": 7,
        "servings_per_unit": 2.0,
        "whitelist_id": "organic_tofu",
        "tags": ["tofu", "protein"],
    },
    {
        "match_tokens": ["greek yogurt", "酸奶"],
        "item_id": "greek_yogurt",
        "tier": 2,
        "slot_role": "protein",
        "prep_friction": "zero_prep",
        "prep_window_days": 14,
        "servings_per_unit": 6.0,
        "whitelist_id": "greek_yogurt",
        "tags": ["yogurt", "breakfast", "protein"],
    },
    {
        "match_tokens": ["whole milk", "oat milk", "soymilk", "鲜奶", "燕麦奶", "豆浆"],
        "item_id": "milk_or_soy",
        "tier": 2,
        "slot_role": "staple_dry",
        "prep_friction": "zero_prep",
        "prep_window_days": 10,
        "servings_per_unit": 6.0,
        "whitelist_id": "organic_milk",
        "tags": ["milk", "breakfast"],
    },
    {
        "match_tokens": ["cheddar", "cheese", "奶酪"],
        "item_id": "sharp_cheddar",
        "tier": 2,
        "slot_role": "protein",
        "prep_friction": "zero_prep",
        "prep_window_days": 30,
        "servings_per_unit": 10.0,
        "tags": ["cheese", "topping"],
    },
    {
        "match_tokens": ["chicken thigh", "chkn thigh", "鸡腿肉"],
        "item_id": "chicken_thighs",
        "tier": 2,
        "slot_role": "protein",
        "prep_friction": "chop_required",
        "prep_window_days": 45,
        "servings_per_unit": 6.0,
        "whitelist_id": "chicken_thighs",
        "tags": ["chicken", "protein", "meat"],
    },
    {
        "match_tokens": ["ground beef", "牛肉馅"],
        "item_id": "ground_beef",
        "tier": 2,
        "slot_role": "protein",
        "prep_friction": "zero_prep",
        "prep_window_days": 45,
        "servings_per_unit": 6.0,
        "whitelist_id": "ground_beef",
        "tags": ["beef", "protein", "meat"],
    },
    {
        "match_tokens": ["pork belly", "五花肉"],
        "item_id": "pork_belly",
        "tier": 2,
        "slot_role": "protein",
        "prep_friction": "chop_required",
        "prep_window_days": 7,
        "servings_per_unit": 4.0,
        "whitelist_id": "pork_belly",
        "tags": ["pork", "protein", "meat"],
    },
    {
        "match_tokens": ["ribeye", "beef steak", "牛排", "肋眼"],
        "item_id": "choice_ribeye_t3",
        "tier": 3,
        "slot_role": "weekend_novelty",
        "prep_friction": "zero_prep",
        "prep_window_days": 7,
        "servings_per_unit": 3.0,
        "tags": ["steak", "protein", "weekend_novelty"],
    },
    {
        "match_tokens": ["sockeye", "salmon", "三文鱼"],
        "item_id": "sockeye_salmon",
        "tier": 2,
        "slot_role": "protein",
        "prep_friction": "zero_prep",
        "prep_window_days": 45,
        "servings_per_unit": 7.0,
        "whitelist_id": "sockeye_salmon",
        "tags": ["salmon", "fish", "protein"],
    },
    {
        "match_tokens": ["shrimp", "虾仁"],
        "item_id": "frozen_shrimp",
        "tier": 2,
        "slot_role": "staple_frozen",
        "prep_friction": "zero_prep",
        "prep_window_days": 90,
        "servings_per_unit": 8.0,
        "whitelist_id": "frozen_shrimp",
        "tags": ["shrimp", "protein", "freezer"],
    },
    {
        "match_tokens": ["bok choy", "上海青"],
        "item_id": "baby_bok_choy",
        "tier": 2,
        "slot_role": "produce_easy",
        "prep_friction": "rinse_only",
        "prep_window_days": 4,
        "servings_per_unit": 3.0,
        "whitelist_id": "baby_bok_choy",
        "tags": ["leafy_veg", "veg", "bok_choy"],
    },
    {
        "match_tokens": ["spinach", "菠菜"],
        "item_id": "baby_spinach",
        "tier": 2,
        "slot_role": "produce_easy",
        "prep_friction": "rinse_only",
        "prep_window_days": 4,
        "servings_per_unit": 4.0,
        "whitelist_id": "baby_spinach",
        "tags": ["leafy_veg", "veg", "spinach"],
    },
    {
        "match_tokens": ["carrot", "胡萝卜"],
        "item_id": "organic_carrots",
        "tier": 2,
        "slot_role": "produce_easy",
        "prep_friction": "chop_required",
        "prep_window_days": 14,
        "servings_per_unit": 4.0,
        "whitelist_id": "organic_carrots",
        "tags": ["root_veg", "veg", "carrot"],
    },
    {
        "match_tokens": ["broccoli", "西兰花"],
        "item_id": "broccoli_crowns",
        "tier": 2,
        "slot_role": "produce_easy",
        "prep_friction": "chop_required",
        "prep_window_days": 6,
        "servings_per_unit": 4.0,
        "whitelist_id": "broccoli_crowns",
        "tags": ["hearty_veg", "veg", "broccoli"],
    },
    {
        "match_tokens": ["shiitake", "mushroom", "香菇"],
        "item_id": "shiitake_mushrooms",
        "tier": 2,
        "slot_role": "produce_easy",
        "prep_friction": "rinse_only",
        "prep_window_days": 5,
        "servings_per_unit": 3.0,
        "whitelist_id": "shiitake_mushrooms",
        "tags": ["mushroom", "veg"],
    },
    {
        "match_tokens": ["tomato", "tomatoes", "番茄", "圣女果"],
        "item_id": "vine_tomatoes",
        "tier": 2,
        "slot_role": "produce_easy",
        "prep_friction": "rinse_only",
        "prep_window_days": 6,
        "servings_per_unit": 5.0,
        "tags": ["tomato", "veg"],
    },
    {
        "match_tokens": ["potato", "potatoes", "土豆"],
        "item_id": "yukon_potatoes",
        "tier": 2,
        "slot_role": "produce_prep",
        "prep_friction": "chop_required",
        "prep_window_days": 21,
        "servings_per_unit": 10.0,
        "whitelist_id": "yukon_potatoes",
        "tags": ["potato", "hearty_veg", "veg"],
    },
    {
        "match_tokens": ["ginger", "scallion", "green onion", "姜", "葱"],
        "item_id": "ginger_scallion",
        "tier": 2,
        "slot_role": "condiment",
        "prep_friction": "chop_required",
        "prep_window_days": 10,
        "servings_per_unit": 8.0,
        "tags": ["aromatic", "condiment"],
    },
    {
        "match_tokens": ["avocado", "牛油果"],
        "item_id": "hass_avocados",
        "tier": 2,
        "slot_role": "produce_easy",
        "prep_friction": "rinse_only",
        "prep_window_days": 5,
        "servings_per_unit": 4.0,
        "whitelist_id": "hass_avocados",
        "tags": ["avocado", "topping", "fruit"],
    },
    {
        "match_tokens": ["blueberr", "蓝莓"],
        "item_id": "organic_blueberries",
        "tier": 2,
        "slot_role": "produce_easy",
        "prep_friction": "rinse_only",
        "prep_window_days": 6,
        "servings_per_unit": 5.0,
        "whitelist_id": "organic_blueberries",
        "tags": ["berry", "breakfast", "fruit"],
    },
    {
        "match_tokens": ["honeycrisp", "apple", "苹果"],
        "item_id": "honeycrisp_apples",
        "tier": 2,
        "slot_role": "produce_easy",
        "prep_friction": "zero_prep",
        "prep_window_days": 14,
        "servings_per_unit": 6.0,
        "whitelist_id": "honeycrisp_apples",
        "tags": ["fruit", "snack"],
    },
    {
        "match_tokens": ["banana", "香蕉"],
        "item_id": "organic_bananas",
        "tier": 2,
        "slot_role": "produce_easy",
        "prep_friction": "zero_prep",
        "prep_window_days": 5,
        "servings_per_unit": 1.0,
        "whitelist_id": "organic_bananas",
        "tags": ["fruit", "breakfast"],
    },
    {
        "match_tokens": ["matcha", "bakery", "麻薯", "点心", "pastry"],
        "item_id": "matcha_bakery_t3",
        "tier": 3,
        "slot_role": "weekend_novelty",
        "prep_friction": "zero_prep",
        "prep_window_days": 4,
        "servings_per_unit": 3.0,
        "tags": ["weekend_novelty", "treat"],
    },
    {
        "match_tokens": ["mixed nuts", "坚果"],
        "item_id": "mixed_nuts_t3",
        "tier": 3,
        "slot_role": "weekend_novelty",
        "prep_friction": "zero_prep",
        "prep_window_days": 90,
        "servings_per_unit": 8.0,
        "tags": ["nuts", "snack", "weekend_novelty"],
    },
]

# Non-meal beverages/pouches that are valid grocery lines in home-ledger-harness but shouldn't clutter cooking slots
NON_MEAL_SKIP_TOKENS: tuple[str, ...] = (
    "coffee",
    "roast beans",
    "sparkling water",
    "sparkling wtr",
    "pouches",
    "咖啡",
    "气泡水",
    "果泥",
)


def validate_receipt_record(receipt: dict[str, Any]) -> list[str]:
    """Validate receipt against Liyuk/home-ledger-harness receipt.schema.json contract."""
    errors: list[str] = []
    for field in REQUIRED_RECEIPT_FIELDS:
        if field not in receipt:
            errors.append(f"Missing required receipt field: {field}")
    if errors:
        return errors

    if receipt["status"] not in VALID_STATUSES:
        errors.append(f"{receipt['image_file']}: invalid status {receipt['status']}")
    if receipt["scope"] not in VALID_SCOPES:
        errors.append(f"{receipt['image_file']}: invalid scope {receipt['scope']}")
    if receipt["receipt_type"] not in VALID_RECEIPT_TYPES:
        errors.append(f"{receipt['image_file']}: invalid receipt_type {receipt['receipt_type']}")

    items = receipt.get("items", [])
    if not isinstance(items, list):
        errors.append(f"{receipt['image_file']}: items must be a list")
        return errors

    line_sum = 0.0
    for idx, item in enumerate(items):
        for field in REQUIRED_ITEM_FIELDS:
            if field not in item:
                errors.append(f"{receipt['image_file']} item[{idx}] missing {field}")
        line_sum += float(item.get("line_total", 0.0))

    reconciled = round(line_sum + float(receipt["tax"]) + float(receipt["tip"]), 2)
    declared_total = round(float(receipt["total"]), 2)
    if abs(reconciled - declared_total) > 0.01:
        errors.append(
            f"{receipt['image_file']}: $0.00 reconciliation mismatch "
            f"(items+tax+tip=${reconciled:.2f} != total=${declared_total:.2f})"
        )
    return errors


def load_whitelist_index(whitelist_path: str | Path | None) -> tuple[dict[str, Any], dict[str, dict[str, Any]]]:
    if not whitelist_path:
        return {}, {}
    path = Path(whitelist_path)
    if not path.exists():
        return {}, {}
    data = load_json(path)
    skus: list[dict[str, Any]] = []
    if "snapshots" in data and isinstance(data["snapshots"], list) and data["snapshots"]:
        skus = list(data["snapshots"][-1].get("skus", []))
    elif "skus" in data and isinstance(data["skus"], list):
        skus = list(data["skus"])
    by_id = {sku["id"]: sku for sku in skus if sku.get("id")}
    return data, by_id


def _receipt_hash(receipt: dict[str, Any]) -> str:
    canonical = json.dumps(receipt, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:16]


def _classify_item(
    item: dict[str, Any],
    custom_rules: list[dict[str, Any]],
) -> dict[str, Any] | None:
    haystack = " ".join(
        [
            str(item.get("raw_name", "")),
            str(item.get("product_name_en", "")),
            str(item.get("product_name_zh", "")),
        ]
    ).lower()

    if any(tok in haystack for tok in NON_MEAL_SKIP_TOKENS):
        return {"skip_reason": "non_meal_beverage_or_snack"}

    for rule in [*custom_rules, *BUILTIN_SKU_RULES]:
        tokens = [str(t).lower() for t in rule.get("match_tokens", [])]
        if any(tok in haystack for tok in tokens):
            return rule

    # Category-level fallback for unmapped food items
    cat = item.get("category", "")
    if cat == "熟食速食冷冻":
        return {
            "item_id": f"t1_{hashlib.sha1(haystack.encode('utf-8')).hexdigest()[:8]}",
            "tier": 1,
            "slot_role": "instant_meal",
            "prep_friction": "zero_prep",
            "prep_window_days": 60,
            "servings_per_unit": 2.0,
            "tags": ["instant", "tier1_fast"],
            "_unmapped": True,
        }
    return None


def ingest_receipts_payload(
    state: dict[str, Any],
    payload: dict[str, Any],
    *,
    custom_rules: list[dict[str, Any]] | None = None,
    whitelist_data: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Idempotently ingest a home-ledger-harness receipt JSON payload into 3-tier kitchen stock."""
    rules = custom_rules or []
    wl_by_id: dict[str, dict[str, Any]] = {}
    if whitelist_data:
        snaps = whitelist_data.get("snapshots") or []
        skus = snaps[-1].get("skus", []) if snaps else whitelist_data.get("skus", [])
        wl_by_id = {sku["id"]: sku for sku in skus if sku.get("id")}

    if "receipts" in payload and isinstance(payload["receipts"], list):
        receipts = payload["receipts"]
    elif "image_file" in payload and "items" in payload:
        receipts = [payload]
    else:
        raise ValueError("Payload must contain 'receipts' array or a single receipt object")

    ingested_list = state.setdefault("ingested_receipts", [])
    seen_line_keys: set[str] = set()
    for rec in ingested_list:
        rid = rec.get("receipt_id", "")
        for lidx in rec.get("line_indices", []):
            seen_line_keys.add(f"{rid}#{lidx}")

    unmapped_queue = state.setdefault("unmapped_skus", [])
    seen_unmapped_keys = {f"{u['receipt_id']}#{u['line_idx']}" for u in unmapped_queue}

    added_items = 0
    skipped_duplicates = 0
    skipped_non_grocery = 0
    skipped_non_meal = 0
    tier3_cap_warnings: list[str] = []
    validation_errors: list[str] = []
    applied_events: list[dict[str, Any]] = []
    dining_totals: list[float] = []

    for receipt in receipts:
        errs = validate_receipt_record(receipt)
        if errs:
            validation_errors.extend(errs)
            continue

        if receipt["status"] != "active":
            skipped_non_grocery += 1
            continue

        if receipt.get("scope") == "daily_dining" or receipt.get("receipt_type") == "dining":
            dining_totals.append(float(receipt.get("total", 0.0)))
            skipped_non_grocery += 1
            continue

        if receipt.get("scope") != "daily_grocery" and receipt.get("receipt_type") != "grocery":
            skipped_non_grocery += 1
            continue

        receipt_id = str(receipt["image_file"])
        r_hash = _receipt_hash(receipt)
        r_date = str(receipt["date"])
        store_std = str(receipt["store_std"])

        new_lines_for_receipt: list[int] = []
        receipt_added = 0

        for line_idx, item in enumerate(receipt.get("items", [])):
            line_key = f"{receipt_id}#{line_idx}"
            if line_key in seen_line_keys:
                skipped_duplicates += 1
                continue

            cat = item.get("category", "")
            if cat not in BRIDGE_FOOD_CATEGORIES:
                # Non-food household item on a mixed Costco/Target receipt (e.g. paper towels/diapers)
                seen_line_keys.add(line_key)
                new_lines_for_receipt.append(line_idx)
                continue

            rule = _classify_item(item, rules)
            if rule and rule.get("skip_reason"):
                skipped_non_meal += 1
                seen_line_keys.add(line_key)
                new_lines_for_receipt.append(line_idx)
                continue

            if rule is None:
                if line_key not in seen_unmapped_keys:
                    unmapped_queue.append(
                        {
                            "receipt_id": receipt_id,
                            "line_idx": line_idx,
                            "category": cat,
                            "raw_name": item["raw_name"],
                            "product_name_en": item["product_name_en"],
                            "product_name_zh": item["product_name_zh"],
                            "suggested_tier": 2,
                        }
                    )
                    seen_unmapped_keys.add(line_key)
                seen_line_keys.add(line_key)
                new_lines_for_receipt.append(line_idx)
                continue

            qty = max(1.0, float(item.get("quantity", 1.0)))
            servings = round(qty * float(rule["servings_per_unit"]), 2)
            line_total = max(0.0, float(item.get("line_total", 0.0)))
            unit_cost = round(line_total / max(1.0, servings), 2)
            wid = rule.get("whitelist_id")
            wl_entry = wl_by_id.get(wid) if wid else None

            preferred_store = (wl_entry.get("best_buy_store") if wl_entry else None) or store_std
            baseline_price = (wl_entry.get("household_actual") or {}).get("price") if wl_entry else None
            price_unit = wl_entry.get("unit") if wl_entry else None

            pantry_entry = {
                "item_id": rule["item_id"],
                "name_zh": rule.get("name_zh") or item["product_name_zh"],
                "name_en": rule.get("name_en") or item["product_name_en"],
                "tier": int(rule["tier"]),
                "slot_role": rule["slot_role"],
                "servings_remaining": servings,
                "prep_friction": rule["prep_friction"],
                "prep_window_days": int(rule["prep_window_days"]),
                "restocked_on": r_date,
                "expires_on": compute_expires_on(r_date, int(rule["prep_window_days"])),
                "unit_cost_usd": unit_cost,
                "whitelist_id": wid,
                "preferred_store": preferred_store,
                "baseline_price_usd": baseline_price,
                "price_unit": price_unit,
                "is_prep_chain_base": False,
                "tags": list(rule.get("tags", [])),
                "last_receipt": {
                    "receipt_id": receipt_id,
                    "line_idx": line_idx,
                    "date": r_date,
                    "store_std": store_std,
                    "raw_name": item["raw_name"],
                    "line_total": round(line_total, 2),
                },
            }

            updated_item, cap_warn = add_or_restock_item(
                state,
                pantry_entry,
                allow_tier3_overflow=True,
            )
            if cap_warn:
                tier3_cap_warnings.append(
                    f"Tier-3 impulse cap warning: {updated_item['name_en']} ({receipt_id})"
                )

            seen_line_keys.add(line_key)
            new_lines_for_receipt.append(line_idx)
            added_items += 1
            receipt_added += 1
            applied_events.append(
                {
                    "receipt_id": receipt_id,
                    "line_idx": line_idx,
                    "date": r_date,
                    "store_std": store_std,
                    "item_id": updated_item["item_id"],
                    "name_en": updated_item["name_en"],
                    "tier": updated_item["tier"],
                    "servings_added": servings,
                    "unit_cost_usd": unit_cost,
                }
            )

            if rule.get("_unmapped") and line_key not in seen_unmapped_keys:
                unmapped_queue.append(
                    {
                        "receipt_id": receipt_id,
                        "line_idx": line_idx,
                        "category": cat,
                        "raw_name": item["raw_name"],
                        "product_name_en": item["product_name_en"],
                        "product_name_zh": item["product_name_zh"],
                        "suggested_tier": int(rule["tier"]),
                    }
                )
                seen_unmapped_keys.add(line_key)

        if new_lines_for_receipt:
            existing_rec = next((r for r in ingested_list if r.get("receipt_id") == receipt_id), None)
            if existing_rec:
                merged = sorted(set(existing_rec.get("line_indices", [])) | set(new_lines_for_receipt))
                existing_rec["line_indices"] = merged
                existing_rec["items_added"] = int(existing_rec.get("items_added", 0)) + receipt_added
                existing_rec["file_hash"] = r_hash
            else:
                ingested_list.append(
                    {
                        "receipt_id": receipt_id,
                        "file_hash": r_hash,
                        "date": r_date,
                        "store_std": store_std,
                        "line_indices": sorted(new_lines_for_receipt),
                        "items_added": receipt_added,
                    }
                )
            if r_date > str(state.get("as_of_date", "")):
                state["as_of_date"] = r_date

    if validation_errors:
        raise ValueError("Receipt schema/reconciliation error(s): " + "; ".join(validation_errors))

    return {
        "added_items": added_items,
        "skipped_duplicates": skipped_duplicates,
        "skipped_non_grocery": skipped_non_grocery,
        "skipped_non_meal": skipped_non_meal,
        "tier3_cap_warnings": tier3_cap_warnings,
        "applied_events": applied_events,
        "dining_receipt_totals": dining_totals,
    }


def ingest_ledger_dir(
    state: dict[str, Any],
    ledger_dir: str | Path,
    *,
    custom_rules: list[dict[str, Any]] | None = None,
    whitelist_path: str | Path | None = None,
) -> dict[str, Any]:
    """Read all receipts/*.json + whitelist_prices.json from a home-ledger-harness data dir."""
    root = Path(ledger_dir)
    if not root.exists():
        raise FileNotFoundError(f"Ledger directory not found: {root}")

    wl_file = Path(whitelist_path) if whitelist_path else (root / "whitelist_prices.json")
    whitelist_data, _ = load_whitelist_index(wl_file if wl_file.exists() else None)

    receipts_dir = root / "receipts"
    if receipts_dir.is_dir():
        receipt_files = sorted(receipts_dir.glob("*.json"))
    else:
        receipt_files = sorted(root.glob("*.json"))

    totals = {
        "files_processed": 0,
        "added_items": 0,
        "skipped_duplicates": 0,
        "skipped_non_grocery": 0,
        "skipped_non_meal": 0,
        "tier3_cap_warnings": [],
        "applied_events": [],
        "dining_receipt_totals": [],
    }
    for path in receipt_files:
        if path.name in ("whitelist_prices.json", "household_config.json", "base_costs.json", "assets_liabilities.json"):
            continue
        payload = load_json(path)
        res = ingest_receipts_payload(
            state,
            payload,
            custom_rules=custom_rules,
            whitelist_data=whitelist_data,
        )
        totals["files_processed"] += 1
        totals["added_items"] += res["added_items"]
        totals["skipped_duplicates"] += res["skipped_duplicates"]
        totals["skipped_non_grocery"] += res["skipped_non_grocery"]
        totals["skipped_non_meal"] += res["skipped_non_meal"]
        totals["tier3_cap_warnings"].extend(res["tier3_cap_warnings"])
        totals["applied_events"].extend(res["applied_events"])
        totals["dining_receipt_totals"].extend(res["dining_receipt_totals"])
    return totals
