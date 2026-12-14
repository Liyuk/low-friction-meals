"""Coarse 3-tier kitchen inventory engine with Tier-1 zero-thought waterline & Tier-3 impulse cap."""

from __future__ import annotations

import json
from datetime import date, timedelta
from pathlib import Path
from typing import Any

STOCK_STATES: tuple[str, ...] = ("plenty", "low", "out")
TIERS: tuple[int, ...] = (1, 2, 3)
SLOT_ROLES: tuple[str, ...] = (
    "instant_meal",
    "staple_dry",
    "staple_frozen",
    "protein",
    "produce_easy",
    "produce_prep",
    "condiment",
    "weekend_novelty",
)


class Tier3CapError(ValueError):
    """Raised when adding or activating a Tier-3 item would exceed the household cap."""


def load_json(path: str | Path) -> dict[str, Any]:
    with Path(path).open("r", encoding="utf-8") as fh:
        data = json.load(fh)
    if not isinstance(data, dict):
        raise ValueError(f"Expected JSON object in {path}")
    return data


def save_json(path: str | Path, payload: dict[str, Any]) -> None:
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def _parse_iso_date(value: str) -> date:
    return date.fromisoformat(value)


def normalize_stock_state(servings_remaining: float, low_threshold: float = 2.0) -> str:
    if servings_remaining <= 0.0:
        return "out"
    if servings_remaining <= low_threshold:
        return "low"
    return "plenty"


def compute_expires_on(restocked_on: str | None, prep_window_days: int | None) -> str | None:
    if not restocked_on or prep_window_days is None:
        return None
    base = _parse_iso_date(restocked_on)
    return (base + timedelta(days=int(prep_window_days))).isoformat()


def days_until_expiry(item: dict[str, Any], as_of_date: str) -> int | None:
    if item.get("stock_state") == "out":
        return None
    prep_days = item.get("prep_window_days")
    expires_on = item.get("expires_on")
    if not expires_on:
        expires_on = compute_expires_on(item.get("restocked_on"), prep_days)
    if not expires_on:
        return None
    delta = _parse_iso_date(expires_on) - _parse_iso_date(as_of_date)
    return delta.days


def classify_urgency(item: dict[str, Any], as_of_date: str) -> str:
    if item.get("stock_state") == "out":
        return "out"
    prep_days = item.get("prep_window_days")
    if prep_days is None or int(prep_days) >= 45:
        return "long_shelf"
    days_left = days_until_expiry(item, as_of_date)
    if days_left is None:
        return "fresh"
    if days_left <= 2:
        return "urgent"
    if days_left <= 4:
        return "watch"
    return "fresh"


def compute_zero_thought_meals_remaining(state: dict[str, Any]) -> int:
    total = 0
    for item in state.get("items", []):
        if item.get("tier") == 1 and item.get("stock_state") != "out":
            servings = float(item.get("servings_remaining", 0))
            if servings > 0:
                total += int(round(servings))
    return max(0, total)


def get_waterline_status(state: dict[str, Any]) -> dict[str, Any]:
    waterline = int(state.get("zero_thought_waterline", 4))
    remaining = compute_zero_thought_meals_remaining(state)
    deficit = max(0, waterline - remaining)
    return {
        "zero_thought_meals_remaining": remaining,
        "zero_thought_waterline": waterline,
        "deficit": deficit,
        "ok": remaining >= waterline,
        "status": "healthy" if remaining >= waterline else "below_waterline",
    }


def get_tier3_status(state: dict[str, Any]) -> dict[str, Any]:
    max_items = int(state.get("tier3_max_items", 3))
    active = [
        item for item in state.get("items", []) if item.get("tier") == 3 and item.get("stock_state") != "out"
    ]
    return {
        "active_count": len(active),
        "max_items": max_items,
        "headroom": max(0, max_items - len(active)),
        "at_or_over_cap": len(active) >= max_items,
        "active_item_ids": [item["item_id"] for item in active],
    }


def get_expiring_alerts(
    state: dict[str, Any],
    as_of_date: str | None = None,
    within_days: int = 3,
) -> list[dict[str, Any]]:
    ref_date = as_of_date or str(state.get("as_of_date", "2026-12-14"))
    alerts: list[dict[str, Any]] = []
    for item in state.get("items", []):
        if item.get("stock_state") == "out":
            continue
        if item.get("tier") not in (2, 3):
            continue
        prep_days = item.get("prep_window_days")
        if prep_days is None or int(prep_days) > 30:
            continue
        days_left = days_until_expiry(item, ref_date)
        if days_left is not None and days_left <= within_days:
            alerts.append(
                {
                    "item_id": item["item_id"],
                    "name_zh": item["name_zh"],
                    "name_en": item["name_en"],
                    "tier": item["tier"],
                    "stock_state": item["stock_state"],
                    "servings_remaining": item["servings_remaining"],
                    "days_left": days_left,
                    "urgency": classify_urgency(item, ref_date),
                    "expires_on": item.get("expires_on"),
                    "tags": list(item.get("tags", [])),
                }
            )
    alerts.sort(key=lambda row: (row["days_left"], row["tier"], row["item_id"]))
    return alerts


def find_item(state: dict[str, Any], item_id: str) -> dict[str, Any] | None:
    for item in state.get("items", []):
        if item.get("item_id") == item_id:
            return item
    return None


def set_stock_state(
    state: dict[str, Any],
    item_id: str,
    stock_state: str,
) -> dict[str, Any]:
    if stock_state not in STOCK_STATES:
        raise ValueError(f"Invalid stock_state '{stock_state}'; expected one of {STOCK_STATES}")
    item = find_item(state, item_id)
    if item is None:
        raise KeyError(f"Unknown pantry item_id: {item_id}")

    if item.get("tier") == 3 and item.get("stock_state") == "out" and stock_state != "out":
        t3 = get_tier3_status(state)
        if t3["active_count"] >= t3["max_items"]:
            raise Tier3CapError(
                f"Cannot reactivate Tier-3 item '{item_id}': cap {t3['active_count']}/{t3['max_items']} reached."
            )

    item["stock_state"] = stock_state
    current = float(item.get("servings_remaining", 0))
    if stock_state == "out":
        item["servings_remaining"] = 0.0
    elif stock_state == "low":
        item["servings_remaining"] = round(min(max(current, 1.0), 2.0), 2)
    else:  # plenty
        item["servings_remaining"] = round(max(current, 4.0), 2)
    return item


def deduct_servings(
    state: dict[str, Any],
    item_id: str,
    servings: float,
) -> dict[str, Any]:
    if servings < 0:
        raise ValueError("servings to deduct must be >= 0")
    item = find_item(state, item_id)
    if item is None:
        raise KeyError(f"Unknown pantry item_id: {item_id}")
    remaining = max(0.0, round(float(item.get("servings_remaining", 0.0)) - servings, 2))
    item["servings_remaining"] = remaining
    low_thresh = 1.0 if item.get("tier") == 1 else 2.0
    item["stock_state"] = normalize_stock_state(remaining, low_threshold=low_thresh)
    return item


def add_or_restock_item(
    state: dict[str, Any],
    new_item: dict[str, Any],
    *,
    allow_tier3_overflow: bool = False,
) -> tuple[dict[str, Any], bool]:
    """Insert or increment an item in pantry state. Returns (item, cap_overflow_warning)."""
    tier = int(new_item["tier"])
    if tier not in TIERS:
        raise ValueError(f"Invalid tier: {tier}")
    if new_item["slot_role"] not in SLOT_ROLES:
        raise ValueError(f"Invalid slot_role: {new_item['slot_role']}")

    existing = find_item(state, new_item["item_id"])
    added_servings = float(new_item.get("servings_remaining", 0.0))
    cap_warning = False

    if existing is not None:
        was_out = existing.get("stock_state") == "out"
        if tier == 3 and was_out and added_servings > 0:
            t3 = get_tier3_status(state)
            if t3["active_count"] >= t3["max_items"]:
                if not allow_tier3_overflow:
                    raise Tier3CapError(
                        f"Tier-3 cap ({t3['max_items']} items) reached; finish or clear an existing weekend item first."
                    )
                cap_warning = True

        existing["servings_remaining"] = round(
            float(existing.get("servings_remaining", 0.0)) + added_servings,
            2,
        )
        low_thresh = 1.0 if tier == 1 else 2.0
        existing["stock_state"] = normalize_stock_state(existing["servings_remaining"], low_threshold=low_thresh)
        if new_item.get("unit_cost_usd", 0) > 0:
            existing["unit_cost_usd"] = round(float(new_item["unit_cost_usd"]), 2)
        if new_item.get("restocked_on"):
            existing["restocked_on"] = new_item["restocked_on"]
            existing["expires_on"] = compute_expires_on(
                new_item["restocked_on"],
                new_item.get("prep_window_days", existing.get("prep_window_days")),
            )
        if new_item.get("last_receipt"):
            existing["last_receipt"] = new_item["last_receipt"]
        if new_item.get("preferred_store"):
            existing["preferred_store"] = new_item["preferred_store"]
        if new_item.get("baseline_price_usd") is not None:
            existing["baseline_price_usd"] = new_item["baseline_price_usd"]
        if new_item.get("price_unit"):
            existing["price_unit"] = new_item["price_unit"]
        if new_item.get("whitelist_id"):
            existing["whitelist_id"] = new_item["whitelist_id"]
        return existing, cap_warning

    if tier == 3 and added_servings > 0:
        t3 = get_tier3_status(state)
        if t3["active_count"] >= t3["max_items"]:
            if not allow_tier3_overflow:
                raise Tier3CapError(
                    f"Tier-3 cap ({t3['max_items']} items) reached; refusing '{new_item['item_id']}'."
                )
            cap_warning = True

    record = dict(new_item)
    low_thresh = 1.0 if tier == 1 else 2.0
    record["stock_state"] = record.get("stock_state") or normalize_stock_state(added_servings, low_threshold=low_thresh)
    if record["stock_state"] not in STOCK_STATES:
        raise ValueError(f"Invalid stock_state: {record['stock_state']}")
    if record.get("restocked_on") and not record.get("expires_on"):
        record["expires_on"] = compute_expires_on(record["restocked_on"], record.get("prep_window_days"))
    state.setdefault("items", []).append(record)
    return record, cap_warning


def _match_whitelist_for_item(
    item: dict[str, Any],
    whitelist_skus: list[dict[str, Any]],
) -> dict[str, Any] | None:
    wid = item.get("whitelist_id")
    if wid:
        for sku in whitelist_skus:
            if sku.get("id") == wid:
                return sku
    item_en = item.get("name_en", "").lower()
    item_zh = item.get("name_zh", "")
    for sku in whitelist_skus:
        if sku.get("name_zh") and sku["name_zh"] in item_zh:
            return sku
        sku_en = sku.get("name_en", "").lower()
        if sku_en and (sku_en in item_en or item_en in sku_en):
            return sku
    return None


def _count_unlocked_blocks(item: dict[str, Any], blocks: list[dict[str, Any]]) -> int:
    tags = set(item.get("tags", []))
    if not tags:
        return 0
    count = 0
    for block in blocks:
        req_slots = block.get("required_slots", [])
        if any(tags & set(slot.get("any_tags", [])) for slot in req_slots):
            count += 1
    return count


def compute_restock_checklist(
    state: dict[str, Any],
    blocks: list[dict[str, Any]] | None = None,
    whitelist_data: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Build waterline-first restock list grouped by whitelist best_buy_store."""
    meal_blocks = blocks or []
    wl_skus: list[dict[str, Any]] = []
    if whitelist_data:
        if "snapshots" in whitelist_data and isinstance(whitelist_data["snapshots"], list):
            snaps = whitelist_data["snapshots"]
            if snaps:
                wl_skus = list(snaps[-1].get("skus", []))
        elif "skus" in whitelist_data and isinstance(whitelist_data["skus"], list):
            wl_skus = list(whitelist_data["skus"])

    waterline = get_waterline_status(state)
    needed: list[dict[str, Any]] = []

    for item in state.get("items", []):
        tier = int(item.get("tier", 2))
        if tier == 3:
            # Tier 3 is weekend/inspiration only; never auto-triggers grocery restock.
            continue
        if item.get("is_prep_chain_base"):
            # Prepped bases are created from cooking, not bought directly.
            continue

        s_state = item.get("stock_state", "out")
        is_t1_needed = tier == 1 and (not waterline["ok"] or s_state in ("out", "low"))
        is_t2_needed = tier == 2 and s_state in ("out", "low")
        if not (is_t1_needed or is_t2_needed):
            continue

        matched_sku = _match_whitelist_for_item(item, wl_skus)
        best_store = (
            (matched_sku.get("best_buy_store") if matched_sku else None)
            or item.get("preferred_store")
            or "Local Grocery"
        )
        baseline_price = (
            (matched_sku.get("household_actual") or {}).get("price")
            if matched_sku
            else item.get("baseline_price_usd")
        )
        price_unit = (matched_sku.get("unit") if matched_sku else None) or item.get("price_unit") or "$/ea"
        saving_tip = (matched_sku.get("saving_tip") if matched_sku else None) or ""
        market_prices = (matched_sku.get("market_prices") if matched_sku else None) or []

        alt_note = ""
        for mp in market_prices:
            if mp.get("store") != best_store:
                alt_note = f"vs {mp.get('store')}: ${mp.get('price_low'):.2f}–${mp.get('price_high'):.2f}"
                break

        priority = 1 if (tier == 1 and not waterline["ok"]) else (2 if tier == 1 else 3)
        priority_label = (
            "P1 · Tier-1 Waterline Rescue"
            if priority == 1
            else ("P2 · Tier-1 Top-Up" if priority == 2 else "P2 · Modular Block")
        )

        needed.append(
            {
                "item_id": item["item_id"],
                "name_zh": item["name_zh"],
                "name_en": item["name_en"],
                "tier": tier,
                "slot_role": item["slot_role"],
                "stock_state": s_state,
                "servings_remaining": item.get("servings_remaining", 0),
                "priority": priority,
                "priority_label": priority_label,
                "best_buy_store": best_store,
                "baseline_price_usd": baseline_price,
                "price_unit": price_unit,
                "alt_store_note": alt_note,
                "saving_tip": saving_tip,
                "unlocks_blocks_count": _count_unlocked_blocks(item, meal_blocks),
                "whitelist_id": matched_sku.get("id") if matched_sku else item.get("whitelist_id"),
            }
        )

    needed.sort(
        key=lambda row: (
            row["priority"],
            0 if row["stock_state"] == "out" else 1,
            -row["unlocks_blocks_count"],
            row["best_buy_store"],
            row["item_id"],
        )
    )

    by_store: dict[str, list[dict[str, Any]]] = {}
    for row in needed:
        by_store.setdefault(row["best_buy_store"], []).append(row)

    store_groups = []
    for store_name, items in by_store.items():
        est_store_total = round(
            sum(float(entry["baseline_price_usd"] or 0.0) for entry in items),
            2,
        )
        store_groups.append(
            {
                "store": store_name,
                "count": len(items),
                "est_total_usd": est_store_total,
                "items": items,
            }
        )
    store_groups.sort(key=lambda g: (min(x["priority"] for x in g["items"]), -g["count"], g["store"]))

    return {
        "waterline": waterline,
        "total_needed_items": len(needed),
        "est_total_usd": round(sum(g["est_total_usd"] for g in store_groups), 2),
        "items": needed,
        "by_store": store_groups,
    }


def summarize_inventory(state: dict[str, Any], as_of_date: str | None = None) -> dict[str, Any]:
    ref_date = as_of_date or str(state.get("as_of_date", "2026-12-14"))
    items = state.get("items", [])
    tiers: dict[int, list[dict[str, Any]]] = {1: [], 2: [], 3: []}
    for item in items:
        enriched = dict(item)
        enriched["days_left"] = days_until_expiry(item, ref_date)
        enriched["urgency"] = classify_urgency(item, ref_date)
        tiers[int(item["tier"])].append(enriched)

    return {
        "as_of_date": ref_date,
        "waterline": get_waterline_status(state),
        "tier3": get_tier3_status(state),
        "expiring_alerts": get_expiring_alerts(state, ref_date, within_days=3),
        "counts": {
            "tier1_items": len(tiers[1]),
            "tier2_items": len(tiers[2]),
            "tier3_items": len(tiers[3]),
            "out_items": sum(1 for i in items if i.get("stock_state") == "out"),
            "low_items": sum(1 for i in items if i.get("stock_state") == "low"),
        },
        "tiers": {
            "tier1": tiers[1],
            "tier2": tiers[2],
            "tier3": tiers[3],
        },
    }


def validate_pantry_state(state: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    for key in ("as_of_date", "zero_thought_waterline", "tier3_max_items", "items"):
        if key not in state:
            errors.append(f"Missing required top-level key: {key}")
    if int(state.get("zero_thought_waterline", 0)) < 1:
        errors.append("zero_thought_waterline must be >= 1")
    if int(state.get("tier3_max_items", 0)) < 1:
        errors.append("tier3_max_items must be >= 1")

    seen_ids: set[str] = set()
    for idx, item in enumerate(state.get("items", [])):
        iid = item.get("item_id", "")
        if not iid:
            errors.append(f"items[{idx}] missing item_id")
        elif iid in seen_ids:
            errors.append(f"Duplicate item_id: {iid}")
        seen_ids.add(iid)

        if item.get("tier") not in TIERS:
            errors.append(f"{iid}: invalid tier {item.get('tier')}")
        if item.get("slot_role") not in SLOT_ROLES:
            errors.append(f"{iid}: invalid slot_role {item.get('slot_role')}")
        if item.get("stock_state") not in STOCK_STATES:
            errors.append(f"{iid}: invalid stock_state {item.get('stock_state')}")
        if float(item.get("servings_remaining", -1)) < 0:
            errors.append(f"{iid}: negative servings_remaining")

    t3 = get_tier3_status(state)
    if t3["active_count"] > t3["max_items"]:
        errors.append(f"Tier-3 active items ({t3['active_count']}) exceeds cap ({t3['max_items']})")
    return errors
