from __future__ import annotations

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from low_friction_meals.demo_gen import DEMO_AS_OF_DATE, build_demo_meal_blocks, generate_demo_dataset  # noqa: E402
from low_friction_meals.planner import MAX_PICK_CHOICES, compute_weekly_retro, cook_meal, log_low_spec_night, pick_meals  # noqa: E402


class TestPlanner(unittest.TestCase):
    def test_hard_anti_paralysis_cap_enforced_across_modes(self) -> None:
        bundle = generate_demo_dataset(out_dir=None)
        state = bundle["pantry_state"]
        blocks = build_demo_meal_blocks()
        logs = bundle["meal_logs"]

        for mode in ("exhausted_5m", "normal_15m", "weekend_40m"):
            res = pick_meals(
                state,
                blocks,
                energy_level=mode,
                max_pans=2,
                as_of_date=DEMO_AS_OF_DATE,
                meal_logs=logs,
                max_results=10,  # request 10, must clamp to <= 3!
            )
            self.assertLessEqual(len(res["picks"]), MAX_PICK_CHOICES)
            self.assertGreaterEqual(len(res["picks"]), 1)

    def test_pan_cleanup_constraint_strictly_respected(self) -> None:
        bundle = generate_demo_dataset(out_dir=None)
        state = bundle["pantry_state"]
        # Turn on greek yogurt so 0-pan bowl matches cleanly
        for item in state["items"]:
            if item["item_id"] == "greek_yogurt":
                item["stock_state"] = "plenty"
                item["servings_remaining"] = 4.0

        res_zero = pick_meals(
            state,
            bundle["meal_blocks"],
            energy_level="exhausted_5m",
            max_pans=0,
            as_of_date=DEMO_AS_OF_DATE,
        )
        self.assertEqual(len(res_zero["picks"]), 1)
        self.assertEqual(res_zero["picks"][0]["pans_required"], 0)
        self.assertEqual(res_zero["picks"][0]["block_id"], "yogurt_berry_bowl")

    def test_cook_meal_deducts_stock_and_creates_prep_chain(self) -> None:
        bundle = generate_demo_dataset(out_dir=None)
        state = bundle["pantry_state"]
        logs = list(bundle["meal_logs"])

        rice_before = next(i for i in state["items"] if i["item_id"] == "calrose_rice")["servings_remaining"]
        res = cook_meal(
            state,
            bundle["meal_blocks"],
            "one_pot_salmon_rice",
            as_of_date=DEMO_AS_OF_DATE,
            meal_logs=logs,
        )
        rice_after = next(i for i in state["items"] if i["item_id"] == "calrose_rice")["servings_remaining"]
        self.assertLess(rice_after, rice_before)
        self.assertEqual(res["prep_chain_created"], "prepped_batch_rice")
        self.assertEqual(len(logs), len(bundle["meal_logs"]) + 1)

    def test_anti_guilt_low_spec_and_retro_summary(self) -> None:
        bundle = generate_demo_dataset(out_dir=None)
        state = bundle["pantry_state"]
        logs = list(bundle["meal_logs"])
        entry = log_low_spec_night(logs, as_of_date=DEMO_AS_OF_DATE)
        self.assertTrue(entry["is_low_spec_mode"])

        retro = compute_weekly_retro(state, logs, as_of_date=DEMO_AS_OF_DATE, takeout_baseline_usd=22.50)
        self.assertGreater(retro["home_cooked_meals"], 15)
        self.assertGreaterEqual(retro["low_spec_nights"], 2)
        self.assertGreater(retro["cost_comparison"]["savings_per_home_meal_usd"], 15.0)
        self.assertTrue(len(retro["q1_most_repeated"]) >= 1)
        self.assertTrue(len(retro["q2_unused_or_wasted"]["logged_waste"]) >= 1)


if __name__ == "__main__":
    unittest.main()
