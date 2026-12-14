from __future__ import annotations

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from low_friction_meals.inventory import (  # noqa: E402
    Tier3CapError,
    add_or_restock_item,
    classify_urgency,
    compute_restock_checklist,
    compute_zero_thought_meals_remaining,
    deduct_servings,
    get_expiring_alerts,
    get_tier3_status,
    get_waterline_status,
    set_stock_state,
    validate_pantry_state,
)


def _sample_state() -> dict:
    return {
        "as_of_date": "2026-12-14",
        "zero_thought_waterline": 4,
        "tier3_max_items": 3,
        "items": [
            {
                "item_id": "gyoza_t1",
                "name_zh": "煎饺",
                "name_en": "Chicken Gyoza",
                "tier": 1,
                "slot_role": "instant_meal",
                "stock_state": "low",
                "servings_remaining": 2.0,
                "prep_friction": "zero_prep",
                "prep_window_days": 90,
                "restocked_on": "2026-12-01",
                "expires_on": "2027-03-01",
                "unit_cost_usd": 0.90,
                "whitelist_id": "gyoza",
                "tags": ["gyoza"],
            },
            {
                "item_id": "bok_choy",
                "name_zh": "上海青",
                "name_en": "Baby Bok Choy",
                "tier": 2,
                "slot_role": "produce_easy",
                "stock_state": "low",
                "servings_remaining": 2.0,
                "prep_friction": "rinse_only",
                "prep_window_days": 4,
                "restocked_on": "2026-12-11",
                "expires_on": "2026-12-15",
                "unit_cost_usd": 1.00,
                "whitelist_id": "bok_choy",
                "tags": ["leafy_veg"],
            },
            {
                "item_id": "eggs_24",
                "name_zh": "鸡蛋",
                "name_en": "Organic Eggs",
                "tier": 2,
                "slot_role": "protein",
                "stock_state": "out",
                "servings_remaining": 0.0,
                "prep_friction": "zero_prep",
                "prep_window_days": 21,
                "restocked_on": "2026-12-01",
                "expires_on": "2026-12-22",
                "unit_cost_usd": 0.75,
                "whitelist_id": "eggs",
                "tags": ["egg"],
            },
            {
                "item_id": "t3_a",
                "name_zh": "牛排",
                "name_en": "Ribeye",
                "tier": 3,
                "slot_role": "weekend_novelty",
                "stock_state": "plenty",
                "servings_remaining": 3.0,
                "prep_friction": "zero_prep",
                "prep_window_days": 5,
                "restocked_on": "2026-12-13",
                "expires_on": "2026-12-18",
                "unit_cost_usd": 8.00,
                "tags": ["steak"],
            },
            {
                "item_id": "t3_b",
                "name_zh": "抹茶点心",
                "name_en": "Matcha Pastry",
                "tier": 3,
                "slot_role": "weekend_novelty",
                "stock_state": "low",
                "servings_remaining": 1.0,
                "prep_friction": "zero_prep",
                "prep_window_days": 4,
                "restocked_on": "2026-12-13",
                "expires_on": "2026-12-17",
                "unit_cost_usd": 3.00,
                "tags": ["treat"],
            },
            {
                "item_id": "t3_c",
                "name_zh": "手工拉面礼盒",
                "name_en": "Artisan Ramen Kit",
                "tier": 3,
                "slot_role": "weekend_novelty",
                "stock_state": "low",
                "servings_remaining": 2.0,
                "prep_friction": "zero_prep",
                "prep_window_days": 14,
                "restocked_on": "2026-12-13",
                "expires_on": "2026-12-27",
                "unit_cost_usd": 6.00,
                "tags": ["ramen"],
            },
        ],
        "ingested_receipts": [],
        "unmapped_skus": [],
    }


class TestInventory(unittest.TestCase):
    def test_waterline_and_stock_transitions(self) -> None:
        state = _sample_state()
        self.assertEqual(compute_zero_thought_meals_remaining(state), 2)
        wl = get_waterline_status(state)
        self.assertFalse(wl["ok"])
        self.assertEqual(wl["deficit"], 2)

        deduct_servings(state, "gyoza_t1", 1.0)
        self.assertEqual(compute_zero_thought_meals_remaining(state), 1)
        deduct_servings(state, "gyoza_t1", 1.0)
        self.assertEqual(compute_zero_thought_meals_remaining(state), 0)
        self.assertEqual(state["items"][0]["stock_state"], "out")

        set_stock_state(state, "gyoza_t1", "plenty")
        self.assertGreaterEqual(compute_zero_thought_meals_remaining(state), 4)
        self.assertTrue(get_waterline_status(state)["ok"])

    def test_tier2_expiry_urgency_and_alerts(self) -> None:
        state = _sample_state()
        bok = state["items"][1]
        self.assertEqual(classify_urgency(bok, "2026-12-14"), "urgent")
        alerts = get_expiring_alerts(state, "2026-12-14", within_days=3)
        ids = [a["item_id"] for a in alerts]
        self.assertIn("bok_choy", ids)
        self.assertNotIn("gyoza_t1", ids)  # long shelf Tier-1 freezer item excluded

    def test_tier3_max_items_cap_enforced(self) -> None:
        state = _sample_state()
        self.assertEqual(validate_pantry_state(state), [])
        t3 = get_tier3_status(state)
        self.assertEqual(t3["active_count"], 3)
        self.assertTrue(t3["at_or_over_cap"])

        with self.assertRaises(Tier3CapError):
            add_or_restock_item(
                state,
                {
                    "item_id": "t3_d",
                    "name_zh": "第4个周末菜",
                    "name_en": "4th Impulse Item",
                    "tier": 3,
                    "slot_role": "weekend_novelty",
                    "servings_remaining": 2.0,
                    "prep_friction": "zero_prep",
                    "prep_window_days": 5,
                    "unit_cost_usd": 5.0,
                    "tags": ["novelty"],
                },
            )

        # Clearing one Tier-3 item unlocks headroom
        set_stock_state(state, "t3_c", "out")
        item, warn = add_or_restock_item(
            state,
            {
                "item_id": "t3_d",
                "name_zh": "第4个周末菜",
                "name_en": "4th Impulse Item",
                "tier": 3,
                "slot_role": "weekend_novelty",
                "servings_remaining": 2.0,
                "prep_friction": "zero_prep",
                "prep_window_days": 5,
                "unit_cost_usd": 5.0,
                "tags": ["novelty"],
            },
        )
        self.assertFalse(warn)
        self.assertEqual(item["item_id"], "t3_d")
        self.assertEqual(get_tier3_status(state)["active_count"], 3)

    def test_restock_checklist_prioritizes_waterline_and_skips_tier3(self) -> None:
        state = _sample_state()
        set_stock_state(state, "t3_b", "out")  # Out Tier-3 should NEVER appear in restock
        whitelist = {
            "snapshots": [
                {
                    "month": "2026-12",
                    "skus": [
                        {
                            "id": "gyoza",
                            "best_buy_store": "Trader Joe's (Ballard)",
                            "unit": "$/袋",
                            "household_actual": {"store": "Trader Joe's (Ballard)", "price": 3.49, "date": "2026-12-01"},
                            "market_prices": [],
                        },
                        {
                            "id": "eggs",
                            "best_buy_store": "Costco (Seattle)",
                            "unit": "$/盒",
                            "household_actual": {"store": "Costco (Seattle)", "price": 8.99, "date": "2026-12-01"},
                            "market_prices": [],
                        },
                    ],
                }
            ]
        }
        checklist = compute_restock_checklist(state, [], whitelist)
        ids = [i["item_id"] for i in checklist["items"]]
        self.assertEqual(ids[0], "gyoza_t1")
        self.assertIn("eggs_24", ids)
        self.assertNotIn("t3_b", ids)
        stores = {g["store"]: g for g in checklist["by_store"]}
        self.assertIn("Costco (Seattle)", stores)
        self.assertEqual(stores["Costco (Seattle)"]["items"][0]["baseline_price_usd"], 8.99)


if __name__ == "__main__":
    unittest.main()
