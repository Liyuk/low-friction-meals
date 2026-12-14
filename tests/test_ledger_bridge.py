from __future__ import annotations

import copy
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from low_friction_meals.demo_gen import build_demo_receipts, build_demo_whitelist_prices  # noqa: E402
from low_friction_meals.inventory import compute_zero_thought_meals_remaining  # noqa: E402
from low_friction_meals.ledger_bridge import (  # noqa: E402
    ingest_ledger_dir,
    ingest_receipts_payload,
    validate_receipt_record,
)


class TestLedgerBridge(unittest.TestCase):
    def _empty_state(self) -> dict:
        return {
            "as_of_date": "2026-12-10",
            "zero_thought_waterline": 4,
            "tier3_max_items": 3,
            "items": [],
            "ingested_receipts": [],
            "unmapped_skus": [],
        }

    def test_reconciliation_gate_rejects_bad_receipt(self) -> None:
        receipts = build_demo_receipts()["sample_live"]
        bad = copy.deepcopy(receipts)
        bad["receipts"][0]["total"] = 999.99  # violates $0.00 reconciliation
        errs = validate_receipt_record(bad["receipts"][0])
        self.assertTrue(errs)
        with self.assertRaises(ValueError):
            ingest_receipts_payload(self._empty_state(), bad)

    def test_idempotent_ingestion_and_category_mapping(self) -> None:
        state = self._empty_state()
        whitelist = build_demo_whitelist_prices()
        sample = build_demo_receipts()["sample_live"]

        first = ingest_receipts_payload(state, sample, whitelist_data=whitelist)
        self.assertGreaterEqual(first["added_items"], 5)
        self.assertEqual(first["skipped_duplicates"], 0)
        t1_after_first = compute_zero_thought_meals_remaining(state)
        self.assertEqual(t1_after_first, 6)  # 4 gyoza + 2 ramen

        # Re-ingesting exact same payload must be a complete no-op
        second = ingest_receipts_payload(state, sample, whitelist_data=whitelist)
        self.assertEqual(second["added_items"], 0)
        self.assertEqual(second["skipped_duplicates"], 5)
        self.assertEqual(compute_zero_thought_meals_remaining(state), t1_after_first)

    def test_cancelled_pair_and_dining_receipts_never_pollute_stock(self) -> None:
        state = self._empty_state()
        dec = build_demo_receipts()["2026-12"]
        whitelist = build_demo_whitelist_prices()

        res = ingest_receipts_payload(state, dec, whitelist_data=whitelist)
        self.assertGreaterEqual(res["skipped_non_grocery"], 2)  # cancelled_pair + daily_dining
        item_ids = {i["item_id"] for i in state["items"]}
        self.assertNotIn("cancelled_gyoza", item_ids)
        self.assertEqual(len(res["dining_receipt_totals"]), 1)

    def test_ingest_demo_ledger_dir_idempotent(self) -> None:
        state = self._empty_state()
        sample_dir = ROOT / "demo_data" / "home_ledger_sample"
        if not sample_dir.exists():
            self.skipTest("demo_data not yet generated")
        res1 = ingest_ledger_dir(state, sample_dir)
        self.assertGreater(res1["added_items"], 10)
        res2 = ingest_ledger_dir(state, sample_dir)
        self.assertEqual(res2["added_items"], 0)
        self.assertGreater(res2["skipped_duplicates"], 10)

    def test_unmapped_sku_queued_and_resolved_by_custom_rule(self) -> None:
        state = self._empty_state()
        payload = {
            "month": "2026-12",
            "receipts": [
                {
                    "image_file": "CUSTOM_202612_01.jpg",
                    "status": "active",
                    "scope": "daily_grocery",
                    "receipt_type": "grocery",
                    "date": "2026-12-14",
                    "time": "17:00",
                    "store_std": "Uwajimaya (Seattle)",
                    "store_name": "UWAJIMAYA SEATTLE",
                    "store_address_or_city": "Seattle, WA",
                    "subtotal": 4.50,
                    "tax": 0.0,
                    "tip": 0.0,
                    "total": 4.50,
                    "total_savings": 0.0,
                    "payment_method": "Visa",
                    "notes": "",
                    "items": [
                        {
                            "category": "蔬菜",
                            "product_name_zh": "新鲜莲藕",
                            "product_name_en": "Fresh Lotus Root",
                            "raw_name": "LOTUS ROOT",
                            "quantity": 1,
                            "weight_lb": 1.0,
                            "unit_price": 4.50,
                            "unit_type": "lb",
                            "line_total": 4.50,
                            "discount": 0.0,
                        }
                    ],
                }
            ],
        }
        ingest_receipts_payload(state, payload)
        self.assertEqual(len(state["unmapped_skus"]), 1)
        self.assertEqual(state["unmapped_skus"][0]["raw_name"], "LOTUS ROOT")

        # Now ingest a different receipt with custom sku_mapping_rules
        payload2 = copy.deepcopy(payload)
        payload2["receipts"][0]["image_file"] = "CUSTOM_202612_02.jpg"
        rules = [
            {
                "match_tokens": ["lotus root"],
                "item_id": "lotus_root",
                "tier": 2,
                "slot_role": "produce_prep",
                "prep_friction": "chop_required",
                "prep_window_days": 10,
                "servings_per_unit": 3.0,
                "tags": ["veg", "lotus"],
            }
        ]
        res = ingest_receipts_payload(state, payload2, custom_rules=rules)
        self.assertEqual(res["added_items"], 1)
        self.assertTrue(any(i["item_id"] == "lotus_root" for i in state["items"]))


if __name__ == "__main__":
    unittest.main()
