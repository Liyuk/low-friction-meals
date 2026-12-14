from __future__ import annotations

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from low_friction_meals.cli import main as cli_main  # noqa: E402
from low_friction_meals.demo_gen import DEMO_AS_OF_DATE, generate_demo_dataset  # noqa: E402
from low_friction_meals.video_shelf import (  # noqa: E402
    CREATORS,
    CREATOR_CATALOG,
    VERIFIED_VIDEO_URLS,
    match_recipe_to_fridge,
    pick_tonight_videos,
)


class TestVideoShelf(unittest.TestCase):
    def test_catalog_has_27_verified_dishes_across_5_creators(self) -> None:
        self.assertEqual(len(CREATOR_CATALOG), 27)
        creator_ids = {r["creator_id"] for r in CREATOR_CATALOG}
        self.assertEqual(creator_ids, {c["creator_id"] for c in CREATORS})
        for recipe in CREATOR_CATALOG:
            self.assertIn(recipe["video_url"], VERIFIED_VIDEO_URLS)
            self.assertTrue(
                recipe["video_url"].startswith("https://www.youtube.com/watch?v=")
                or recipe["video_url"].startswith("https://www.bilibili.com/video/BV"),
                f"Unexpected video URL format: {recipe['video_url']}",
            )
            self.assertEqual(len(recipe["steps_zh"]), 3)
            self.assertEqual(len(recipe["steps_en"]), 3)
            self.assertTrue(recipe["pitfall_zh"])
            self.assertTrue(recipe["pitfall_en"])

    def test_cunlv_style_three_tier_fridge_matching(self) -> None:
        bundle = generate_demo_dataset(out_dir=None)
        state = bundle["pantry_state"]

        tiers_seen: set[str] = set()
        for recipe in CREATOR_CATALOG:
            m = match_recipe_to_fridge(recipe, state, assume_staples=True, as_of_date=DEMO_AS_OF_DATE)
            tiers_seen.add(m["tier"])
            if m["tier"] == "ready":
                self.assertEqual(m["missing_count"], 0)
                self.assertIn("家里全齐", m["badge_zh"])
            elif m["tier"] == "missing_one":
                self.assertEqual(m["missing_count"], 1)
                self.assertIn("仅缺 1 样", m["badge_zh"])
            else:
                self.assertGreaterEqual(m["missing_count"], 2)

        self.assertEqual(tiers_seen, {"ready", "missing_one", "missing_many"})

    def test_assume_staples_toggle_changes_matching_strictness(self) -> None:
        bundle = generate_demo_dataset(out_dir=None)
        state = bundle["pantry_state"]
        tomato_egg = next(r for r in CREATOR_CATALOG if r["recipe_id"] == "wang_tomato_egg")

        loose = match_recipe_to_fridge(tomato_egg, state, assume_staples=True, as_of_date=DEMO_AS_OF_DATE)
        strict = match_recipe_to_fridge(tomato_egg, state, assume_staples=False, as_of_date=DEMO_AS_OF_DATE)
        self.assertEqual(loose["missing_count"], 0)
        self.assertGreater(strict["missing_count"], 0)

    def test_pick_tonight_videos_respects_pans_cap_and_ingredient_filter(self) -> None:
        bundle = generate_demo_dataset(out_dir=None)
        state = bundle["pantry_state"]

        res = pick_tonight_videos(
            state,
            mood="exhausted_10m",
            max_pans=1,
            as_of_date=DEMO_AS_OF_DATE,
        )
        self.assertLessEqual(len(res["picks"]), 3)
        self.assertGreaterEqual(len(res["picks"]), 1)
        for row in res["picks"]:
            self.assertLessEqual(row["recipe"]["pans_required"], 1)
            self.assertEqual(row["match"]["missing_count"], 0)

        filtered = pick_tonight_videos(
            state,
            mood="normal_20m",
            max_pans=1,
            filter_ingredients=["tomato"],
            as_of_date=DEMO_AS_OF_DATE,
        )
        self.assertGreaterEqual(len(filtered["picks"]), 1)
        for row in filtered["picks"]:
            toks = set(row["recipe"]["core_ingredients"]) | set(row["recipe"].get("optional_ingredients", []))
            self.assertIn("tomato", toks)

    def test_cli_videos_command(self) -> None:
        self.assertEqual(cli_main(["videos", "--pick", "--mood", "exhausted_10m", "--max-pans", "1"]), 0)
        self.assertEqual(cli_main(["videos", "--creator", "wang", "--json"]), 0)


if __name__ == "__main__":
    unittest.main()
