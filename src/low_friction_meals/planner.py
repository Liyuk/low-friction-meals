"""Energy- & cleanup-routed modular meal picker with hard anti-paralysis cap and 5-minute retro."""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any

from .inventory import (
    add_or_restock_item,
    classify_urgency,
    compute_expires_on,
    days_until_expiry,
    deduct_servings,
    get_waterline_status,
)

ARCHETYPES: tuple[str, ...] = (
    "one_pot",
    "base_plus_topping",
    "freezer_rescue",
    "fridge_sweep",
)
ENERGY_LEVELS: tuple[str, ...] = (
    "exhausted_5m",
    "normal_15m",
    "weekend_40m",
)
MAX_PICK_CHOICES: int = 3


def _pick_best_item_for_slot(
    items: list[dict[str, Any]],
    any_tags: list[str],
    consume_servings: float,
    virtual_remaining: dict[str, float],
    as_of_date: str,
) -> dict[str, Any] | None:
    tag_set = set(any_tags)
    candidates: list[tuple[tuple[int, int, int, str], dict[str, Any]]] = []
    for item in items:
        if item.get("stock_state") == "out":
            continue
        iid = item["item_id"]
        avail = virtual_remaining.get(iid, float(item.get("servings_remaining", 0.0)))
        if avail < min(0.25, consume_servings):
            continue
        if not (set(item.get("tags", [])) & tag_set):
            continue

        urgency = classify_urgency(item, as_of_date)
        urgency_rank = {"urgent": 0, "watch": 1, "fresh": 2, "long_shelf": 3}.get(urgency, 4)
        days_left = days_until_expiry(item, as_of_date)
        days_sort = days_left if days_left is not None else 9999
        prep_chain_rank = 0 if item.get("is_prep_chain_base") else 1
        candidates.append(((urgency_rank, prep_chain_rank, days_sort, iid), item))

    if not candidates:
        return None
    candidates.sort(key=lambda pair: pair[0])
    return candidates[0][1]


def _yesterday_iso(as_of_date: str) -> str:
    return (date.fromisoformat(as_of_date) - timedelta(days=1)).isoformat()


def pick_meals(
    state: dict[str, Any],
    blocks: list[dict[str, Any]],
    *,
    energy_level: str = "normal_15m",
    max_pans: int = 1,
    as_of_date: str | None = None,
    meal_logs: list[dict[str, Any]] | None = None,
    available_equipment: list[str] | None = None,
    max_results: int = MAX_PICK_CHOICES,
) -> dict[str, Any]:
    """Deterministically score and return at most 3 modular meal block picks."""
    if energy_level not in ENERGY_LEVELS:
        raise ValueError(f"Invalid energy_level '{energy_level}'; expected one of {ENERGY_LEVELS}")
    if max_pans not in (0, 1, 2):
        raise ValueError("max_pans must be 0, 1, or 2 (meaning 2+ pans allowed)")

    cap = min(max(1, int(max_results)), MAX_PICK_CHOICES)
    ref_date = as_of_date or str(state.get("as_of_date", "2026-12-14"))
    items = state.get("items", [])
    equip_set = set(available_equipment) if available_equipment else None

    yesterday = _yesterday_iso(ref_date)
    yesterday_blocks = {
        log.get("block_id")
        for log in (meal_logs or [])
        if log.get("date") == yesterday and log.get("block_id")
    }

    scored: list[dict[str, Any]] = []
    for block in blocks:
        pans = int(block.get("pans_required", 1))
        if pans > max_pans:
            continue

        req_eq = set(block.get("required_equipment", []))
        if equip_set is not None and req_eq and not req_eq.issubset(equip_set):
            continue

        virtual_remaining = {
            item["item_id"]: float(item.get("servings_remaining", 0.0)) for item in items
        }

        matched_slots: list[dict[str, Any]] = []
        missing_required = False
        for slot in block.get("required_slots", []):
            chosen = _pick_best_item_for_slot(
                items,
                slot.get("any_tags", []),
                float(slot.get("consume_servings", 1.0)),
                virtual_remaining,
                ref_date,
            )
            if chosen is None:
                missing_required = True
                break
            consume = float(slot.get("consume_servings", 1.0))
            virtual_remaining[chosen["item_id"]] = max(
                0.0,
                virtual_remaining[chosen["item_id"]] - consume,
            )
            matched_slots.append(
                {
                    "slot_label_zh": slot["slot_label_zh"],
                    "slot_label_en": slot["slot_label_en"],
                    "required": True,
                    "item_id": chosen["item_id"],
                    "name_zh": chosen["name_zh"],
                    "name_en": chosen["name_en"],
                    "tier": chosen["tier"],
                    "consume_servings": consume,
                    "unit_cost_usd": round(float(chosen.get("unit_cost_usd", 0.0)) * consume, 2),
                    "urgency": classify_urgency(chosen, ref_date),
                    "days_left": days_until_expiry(chosen, ref_date),
                    "is_prep_chain_base": bool(chosen.get("is_prep_chain_base", False)),
                }
            )

        if missing_required:
            continue

        for slot in block.get("optional_slots", []):
            chosen = _pick_best_item_for_slot(
                items,
                slot.get("any_tags", []),
                float(slot.get("consume_servings", 1.0)),
                virtual_remaining,
                ref_date,
            )
            if chosen is None:
                continue
            consume = float(slot.get("consume_servings", 1.0))
            virtual_remaining[chosen["item_id"]] = max(
                0.0,
                virtual_remaining[chosen["item_id"]] - consume,
            )
            matched_slots.append(
                {
                    "slot_label_zh": slot["slot_label_zh"],
                    "slot_label_en": slot["slot_label_en"],
                    "required": False,
                    "item_id": chosen["item_id"],
                    "name_zh": chosen["name_zh"],
                    "name_en": chosen["name_en"],
                    "tier": chosen["tier"],
                    "consume_servings": consume,
                    "unit_cost_usd": round(float(chosen.get("unit_cost_usd", 0.0)) * consume, 2),
                    "urgency": classify_urgency(chosen, ref_date),
                    "days_left": days_until_expiry(chosen, ref_date),
                    "is_prep_chain_base": bool(chosen.get("is_prep_chain_base", False)),
                }
            )

        # Deterministic multi-factor score
        score = 50.0
        reasons: list[str] = []

        block_energy = block.get("energy_level", "normal_15m")
        prep_mins = int(block.get("prep_minutes", 15))
        knife_req = bool(block.get("knife_required", False))
        archetype = block.get("archetype", "one_pot")

        if energy_level == "exhausted_5m":
            if archetype == "freezer_rescue":
                score += 28
                reasons.append("Tier-1 freezer rescue")
            if block_energy == "exhausted_5m" or prep_mins <= 10:
                score += 26
                reasons.append("5–10m fast start")
            elif block_energy == "weekend_40m" or prep_mins >= 25:
                score -= 45
                reasons.append("Too demanding for exhausted mode")
            else:
                score -= 10
            if not knife_req:
                score += 14
                reasons.append("No knife / board cleanup")
            else:
                score -= 24
            if pans == 0:
                score += 18
                reasons.append("0-pan cleanup")
            elif pans == 1:
                score += 6
        elif energy_level == "normal_15m":
            if block_energy == "normal_15m":
                score += 26
                reasons.append("15m weekday rhythm")
            elif block_energy == "exhausted_5m":
                score += 8
            elif prep_mins >= 30:
                score -= 22
            if archetype in ("one_pot", "base_plus_topping", "fridge_sweep"):
                score += 8
            if pans <= 1:
                score += 12
                reasons.append("1-pot easy wash")
        else:  # weekend_40m
            if block_energy == "weekend_40m":
                score += 42
                reasons.append("Weekend batch window")
            elif block_energy == "normal_15m":
                score += 10
            if block.get("prep_chain"):
                score += 22
                reasons.append(block["prep_chain"]["label_en"])
            if any(m["tier"] == 3 for m in matched_slots):
                score += 26
                reasons.append("Uses Tier-3 weekend highlight")

        rescue_items: list[dict[str, Any]] = []
        for match in matched_slots:
            boost_urg = 24 if match["required"] else 10
            boost_watch = 12 if match["required"] else 5
            if match["urgency"] == "urgent":
                score += boost_urg
                rescue_items.append(match)
            elif match["urgency"] == "watch":
                score += boost_watch
                rescue_items.append(match)
            if match["is_prep_chain_base"]:
                score += 16
                reasons.append(f"Reuses prepped base ({match['name_en']})")

        if rescue_items:
            names = ", ".join(r["name_en"] for r in rescue_items)
            reasons.append(f"Rescues expiring Tier-2: {names}")

        if archetype == "fridge_sweep" and rescue_items:
            score += 10

        if block["block_id"] in yesterday_blocks:
            if not (energy_level == "exhausted_5m" and archetype == "freezer_rescue"):
                score -= 15

        est_cost = round(sum(float(m["unit_cost_usd"]) for m in matched_slots), 2)

        scored.append(
            {
                "block_id": block["block_id"],
                "archetype": archetype,
                "name_zh": block["name_zh"],
                "name_en": block["name_en"],
                "energy_level": block_energy,
                "prep_minutes": prep_mins,
                "pans_required": pans,
                "knife_required": knife_req,
                "score": round(score, 1),
                "score_reasons": list(dict.fromkeys(reasons)),
                "est_meal_cost_usd": est_cost,
                "matched_items": matched_slots,
                "rescue_items": rescue_items,
                "prep_chain": block.get("prep_chain"),
                "steps_summary_zh": block.get("steps_summary_zh", ""),
                "steps_summary_en": block.get("steps_summary_en", ""),
            }
        )

    scored.sort(
        key=lambda row: (
            -row["score"],
            row["pans_required"],
            row["prep_minutes"],
            row["block_id"],
        )
    )
    picks = scored[:cap]

    waterline = get_waterline_status(state)
    return {
        "as_of_date": ref_date,
        "energy_level": energy_level,
        "max_pans": max_pans,
        "max_choices_cap": MAX_PICK_CHOICES,
        "total_matching_before_cap": len(scored),
        "picks": picks,
        "waterline": waterline,
        "low_spec_fallback": {
            "valid": True,
            "message_en": (
                "Low-spec fallback is always valid: grab any Tier-1 freezer/instant option or order takeout without resetting — don't let one missed night turn into two."
            ),
            "message_zh": (
                "低配兜底随时生效：今晚直接吃第 1 层速食/冷冻或点一顿外卖完全合理，不用内疚，不要让一次中断变成两次中断。"
            ),
        },
    }


def cook_meal(
    state: dict[str, Any],
    blocks: list[dict[str, Any]],
    block_id: str,
    *,
    as_of_date: str | None = None,
    meal_logs: list[dict[str, Any]] | None = None,
    friction_note: str = "",
    create_prep_chain: bool = True,
    meal_slot: str = "dinner",
) -> dict[str, Any]:
    """Execute one-click 'Cooked This' deduction, materialize prep-chain base, and append meal log."""
    ref_date = as_of_date or str(state.get("as_of_date", "2026-12-14"))
    block = next((b for b in blocks if b["block_id"] == block_id), None)
    if block is None:
        raise KeyError(f"Unknown meal block_id: {block_id}")

    items = state.get("items", [])
    virtual_remaining = {
        item["item_id"]: float(item.get("servings_remaining", 0.0)) for item in items
    }

    consumed: list[dict[str, Any]] = []
    for slot in block.get("required_slots", []):
        consume = float(slot.get("consume_servings", 1.0))
        chosen = _pick_best_item_for_slot(
            items,
            slot.get("any_tags", []),
            consume,
            virtual_remaining,
            ref_date,
        )
        if chosen is None:
            raise ValueError(
                f"Cannot cook '{block_id}': missing available item for required slot '{slot['slot_label_en']}'"
            )
        virtual_remaining[chosen["item_id"]] = max(0.0, virtual_remaining[chosen["item_id"]] - consume)
        deduct_servings(state, chosen["item_id"], consume)
        consumed.append(
            {
                "item_id": chosen["item_id"],
                "servings_used": consume,
                "est_cost_usd": round(float(chosen.get("unit_cost_usd", 0.0)) * consume, 2),
            }
        )

    for slot in block.get("optional_slots", []):
        consume = float(slot.get("consume_servings", 1.0))
        chosen = _pick_best_item_for_slot(
            items,
            slot.get("any_tags", []),
            consume,
            virtual_remaining,
            ref_date,
        )
        if chosen is None:
            continue
        virtual_remaining[chosen["item_id"]] = max(0.0, virtual_remaining[chosen["item_id"]] - consume)
        deduct_servings(state, chosen["item_id"], consume)
        consumed.append(
            {
                "item_id": chosen["item_id"],
                "servings_used": consume,
                "est_cost_usd": round(float(chosen.get("unit_cost_usd", 0.0)) * consume, 2),
            }
        )

    prep_chain_created: str | None = None
    prep_chain = block.get("prep_chain")
    if prep_chain and create_prep_chain:
        base_id = prep_chain["produces_base_id"]
        extra_servings = int(prep_chain.get("serves_extra_meals", 1))
        base_cost = round(sum(c["est_cost_usd"] for c in consumed) / max(1, extra_servings + 1), 2)
        base_item = {
            "item_id": base_id,
            "name_zh": prep_chain.get("base_name_zh", prep_chain["label_zh"]),
            "name_en": prep_chain.get("base_name_en", prep_chain["label_en"]),
            "tier": 2,
            "slot_role": "staple_dry",
            "stock_state": "plenty" if extra_servings >= 2 else "low",
            "servings_remaining": float(extra_servings),
            "prep_friction": "zero_prep",
            "prep_window_days": 3,
            "restocked_on": ref_date,
            "expires_on": compute_expires_on(ref_date, 3),
            "unit_cost_usd": base_cost,
            "is_prep_chain_base": True,
            "tags": list(prep_chain.get("base_tags", ["prepped_base", "rice"])),
        }
        add_or_restock_item(state, base_item)
        prep_chain_created = base_id

    est_meal_cost = round(sum(c["est_cost_usd"] for c in consumed), 2)
    logs_list = meal_logs if meal_logs is not None else []
    log_id = f"log_{ref_date.replace('-', '')}_{len(logs_list) + 1:03d}"
    entry = {
        "log_id": log_id,
        "date": ref_date,
        "meal_slot": meal_slot,
        "block_id": block["block_id"],
        "block_name_en": block["name_en"],
        "block_name_zh": block["name_zh"],
        "archetype": block["archetype"],
        "energy_level": block["energy_level"],
        "pans_used": int(block["pans_required"]),
        "consumed_items": consumed,
        "wasted_items": [],
        "friction_note": friction_note,
        "prep_chain_created": prep_chain_created,
        "is_low_spec_mode": block["archetype"] == "freezer_rescue",
        "est_meal_cost_usd": est_meal_cost,
    }
    if meal_logs is not None:
        meal_logs.append(entry)

    return {
        "log_entry": entry,
        "waterline": get_waterline_status(state),
        "prep_chain_created": prep_chain_created,
    }


def log_low_spec_night(
    meal_logs: list[dict[str, Any]],
    *,
    as_of_date: str,
    note: str = "Takeout / zero-cook fallback (valid low-spec mode)",
    est_cost_usd: float = 22.50,
) -> dict[str, Any]:
    log_id = f"log_{as_of_date.replace('-', '')}_{len(meal_logs) + 1:03d}"
    entry = {
        "log_id": log_id,
        "date": as_of_date,
        "meal_slot": "dinner",
        "block_id": "low_spec_takeout",
        "block_name_en": "Low-Spec Mode (Takeout / Zero-Cook)",
        "block_name_zh": "低配兜底夜（外卖 / 不开火）",
        "archetype": "low_spec_fallback",
        "energy_level": "exhausted_5m",
        "pans_used": 0,
        "consumed_items": [],
        "wasted_items": [],
        "friction_note": note,
        "prep_chain_created": None,
        "is_low_spec_mode": True,
        "est_meal_cost_usd": round(est_cost_usd, 2),
    }
    meal_logs.append(entry)
    return entry


def compute_weekly_retro(
    state: dict[str, Any],
    meal_logs: list[dict[str, Any]],
    *,
    as_of_date: str | None = None,
    takeout_baseline_usd: float = 22.50,
) -> dict[str, Any]:
    """Compute the 5-minute anti-guilt retro answering the 3 essay questions."""
    ref_date = as_of_date or str(state.get("as_of_date", "2026-12-14"))

    block_counts: dict[str, dict[str, Any]] = {}
    wasted_records: list[dict[str, Any]] = []
    friction_notes: list[dict[str, Any]] = []
    home_costs: list[float] = []
    low_spec_count = 0

    for log in meal_logs:
        bid = log.get("block_id", "unknown")
        is_takeout = bid == "low_spec_takeout"
        if log.get("is_low_spec_mode"):
            low_spec_count += 1
        if not is_takeout:
            home_costs.append(float(log.get("est_meal_cost_usd", 0.0)))
            slot = block_counts.setdefault(
                bid,
                {
                    "block_id": bid,
                    "name_en": log.get("block_name_en", bid),
                    "name_zh": log.get("block_name_zh", bid),
                    "archetype": log.get("archetype", ""),
                    "count": 0,
                    "avg_cost_usd": 0.0,
                    "_sum_cost": 0.0,
                },
            )
            slot["count"] += 1
            slot["_sum_cost"] += float(log.get("est_meal_cost_usd", 0.0))

        for wasted in log.get("wasted_items", []):
            wasted_records.append(
                {
                    "date": log.get("date"),
                    "item_id": wasted.get("item_id"),
                    "note": wasted.get("note", ""),
                }
            )
        if log.get("friction_note"):
            friction_notes.append(
                {
                    "date": log.get("date"),
                    "block_id": bid,
                    "pans_used": log.get("pans_used", 0),
                    "note": log["friction_note"],
                }
            )

    top_repeated = []
    for row in block_counts.values():
        row["avg_cost_usd"] = round(row["_sum_cost"] / max(1, row["count"]), 2)
        del row["_sum_cost"]
        top_repeated.append(row)
    top_repeated.sort(key=lambda r: (-r["count"], r["block_id"]))

    # Also detect items currently expired or due in <= 1 day as system-design signals
    stale_suggestions: list[dict[str, Any]] = []
    for item in state.get("items", []):
        if item.get("stock_state") == "out":
            continue
        days_left = days_until_expiry(item, ref_date)
        if days_left is not None and days_left <= 1 and (item.get("prep_window_days") or 99) <= 21:
            stale_suggestions.append(
                {
                    "item_id": item["item_id"],
                    "name_en": item["name_en"],
                    "name_zh": item["name_zh"],
                    "days_left": days_left,
                    "suggestion": "Route into Fridge Sweep tonight, or shrink next pack size / swap to frozen equivalent.",
                }
            )

    avg_home = round(sum(home_costs) / max(1, len(home_costs)), 2) if home_costs else 0.0
    delta_per_meal = round(max(0.0, takeout_baseline_usd - avg_home), 2)

    return {
        "as_of_date": ref_date,
        "total_logged_meals": len(meal_logs),
        "home_cooked_meals": len(home_costs),
        "low_spec_nights": low_spec_count,
        "q1_most_repeated": top_repeated[:4],
        "q2_unused_or_wasted": {
            "logged_waste": wasted_records,
            "at_risk_now": stale_suggestions,
            "system_fix": (
                "Shrink leafy-green pack sizes or swap slow-moving perishables to frozen equivalents rather than blaming willpower."
            ),
        },
        "q3_friction_hotspots": friction_notes[-5:],
        "cost_comparison": {
            "avg_home_meal_usd": avg_home,
            "takeout_baseline_usd": round(takeout_baseline_usd, 2),
            "savings_per_home_meal_usd": delta_per_meal,
            "est_total_saved_usd": round(delta_per_meal * len(home_costs), 2),
        },
    }
