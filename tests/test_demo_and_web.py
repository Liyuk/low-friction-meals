from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from low_friction_meals.cli import main as cli_main  # noqa: E402
from low_friction_meals.demo_gen import DEMO_SEED, generate_demo_dataset  # noqa: E402
from low_friction_meals.video_shelf import VERIFIED_VIDEO_URLS  # noqa: E402

BANNED_UI_JARGON = (
    "Anti-Paralysis Cap",
    "Modular Archetype",
    "Tier-2 Expiring Rescue",
    "Zero-Thought Buffer",
    "Burn-Rate",
    "Waterline Alert",
)


class TestDemoAndWebBundle(unittest.TestCase):
    def test_deterministic_demo_generation(self) -> None:
        a = generate_demo_dataset(out_dir=None, seed=DEMO_SEED)
        b = generate_demo_dataset(out_dir=None, seed=DEMO_SEED)
        self.assertEqual(json.dumps(a, sort_keys=True), json.dumps(b, sort_keys=True))
        self.assertEqual(a["waterline"]["zero_thought_meals_remaining"], 3)
        self.assertEqual(a["tier3"]["active_count"], 2)
        self.assertEqual(a["tier3"]["max_items"], 3)
        self.assertGreaterEqual(len(a["video_recipes"]), 180)
        self.assertEqual(len(a["ingredient_groups"]), 10)
        self.assertEqual(len(a["dish_formats"]), 5)

    def test_cli_end_to_end_isolated_dir(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            self.assertEqual(cli_main(["demo", "--out-dir", str(tmp_dir)]), 0)
            self.assertEqual(cli_main(["verify", "--data-dir", str(tmp_dir)]), 0)
            self.assertEqual(cli_main(["status", "--data-dir", str(tmp_dir)]), 0)
            self.assertEqual(cli_main(["pick", "--data-dir", str(tmp_dir), "--energy", "exhausted_5m"]), 0)
            self.assertEqual(cli_main(["videos", "--data-dir", str(tmp_dir), "--pick"]), 0)
            self.assertEqual(cli_main(["restock", "--data-dir", str(tmp_dir)]), 0)
            self.assertEqual(cli_main(["retro", "--data-dir", str(tmp_dir)]), 0)

            sample_live = tmp_dir / "home_ledger_sample" / "sample_live_receipt.json"
            self.assertEqual(
                cli_main(["import-ledger", "--data-dir", str(tmp_dir), "--receipt-file", str(sample_live)]),
                0,
            )
            self.assertEqual(cli_main(["cook", "freezer_gyoza_rescue", "--data-dir", str(tmp_dir)]), 0)

    def test_docs_bundle_and_standalone_html_valid(self) -> None:
        html_path = ROOT / "docs" / "index.html"
        json_path = ROOT / "docs" / "demo_bundle.json"
        nojekyll_path = ROOT / "docs" / ".nojekyll"

        self.assertTrue(html_path.exists(), "docs/index.html missing; run python3 scripts/build_demo.py")
        self.assertTrue(json_path.exists(), "docs/demo_bundle.json missing")
        self.assertTrue(nojekyll_path.exists(), "docs/.nojekyll missing")

        html = html_path.read_text(encoding="utf-8")
        # Zero external CDN dependencies
        self.assertNotIn("https://cdn.", html)
        self.assertNotIn("http://cdn.", html)
        self.assertNotIn("fonts.googleapis.com", html)

        # Verify zero AI-PM jargon in user-facing UI bundle
        for banned in BANNED_UI_JARGON:
            self.assertNotIn(banned, html, f"Found banned AI-PM jargon in docs/index.html: {banned}")

        # Verify all 4 tab hooks exist
        for tab_id in ("tonight", "videos", "fridge", "log"):
            self.assertIn(f'data-tab="{tab_id}"', html)

        # Verify v2.1.0 - v2.3.0 hooks (Blank Kitchen, Stove Mode, 10x5 Orthogonal Filters, Bookmark Folders, Batch Importer)
        for hook in (
            "startBlankKitchenBtn",
            "loadSampleKitchenBtn",
            "stoveModeRoot",
            "data-stove-mode",
            "stoveModeOverlay",
            "wakeLock",
            "data-group-filter",
            "data-format-filter",
            "data-folder-filter",
            "data-folder-toggle",
            "openBatchImportBtn",
            "batchImportBackdrop",
            "parseBatchUrlsBtn",
            "confirmBatchImportBtn",
        ):
            self.assertIn(hook, html)

        # Verify Warm Ceramic & Linen aesthetic palette and removal of developer hero badges
        for token in ("#FAF5EE", "#FFFDF9", "#292524", "#C94A32", "#486B43"):
            self.assertIn(token, html)
        for dev_chrome in ("4 周演示账本 (2026-12-14)", "Zero external CDN", "Seed ${working.meta.seed}"):
            self.assertNotIn(dev_chrome, html)

        # Verify OpenGraph & Twitter Card meta tags in <head> and share.ts symbols
        head_match = re.search(r"<head>([\s\S]*?)</head>", html)
        self.assertIsNotNone(head_match, "Expected <head> section in docs/index.html")
        head_html = head_match.group(1) if head_match else ""
        for meta_tag in ('property="og:title"', 'property="og:description"', 'property="og:image"', 'name="twitter:card"'):
            self.assertIn(meta_tag, head_html, f"Missing {meta_tag} in <head>")
        for share_symbol in ("encodePartnerMenuHash", "decodePartnerMenuFromHash", "generateShareCardDataUrl"):
            self.assertIn(share_symbol, html, f"Missing share.ts symbol in docs/index.html: {share_symbol}")

        # Verify bundle video URLs strictly match verified allowlist
        bundle = json.loads(json_path.read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(bundle["video_recipes"]), 180)
        self.assertEqual(len(bundle["ingredient_groups"]), 10)
        self.assertEqual(len(bundle["dish_formats"]), 5)
        for vr in bundle["video_recipes"]:
            self.assertIn(vr["video_url"], VERIFIED_VIDEO_URLS)

        # Verify inline <script> parses cleanly under node --check
        match = re.search(r"<script>([\s\S]*?)</script>", html)
        self.assertIsNotNone(match)
        node_bin = shutil.which("node")
        if node_bin and match:
            with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8") as tmp:
                tmp.write(match.group(1))
                tmp.flush()
                proc = subprocess.run([node_bin, "--check", tmp.name], capture_output=True, text=True)
                self.assertEqual(proc.returncode, 0, proc.stderr)

    def test_project_story_and_oss_files_v21(self) -> None:
        story = (ROOT / "docs" / "PROJECT_STORY.md").read_text(encoding="utf-8")
        self.assertGreaterEqual(len(story), 8000)
        self.assertIn("draft: true", story)
        self.assertIn("```mermaid", story)

        seo_match = re.search(r'^seoTitle:\s*"(.+?)"', story, flags=re.MULTILINE)
        self.assertIsNotNone(seo_match)
        if seo_match:
            cols = sum(2 if ord(ch) > 127 else 1 for ch in seo_match.group(1))
            self.assertLessEqual(cols, 60, f"seoTitle exceeds 60 cols: {cols}")

        for rel in (
            "CONTRIBUTING.md",
            "SECURITY.md",
            ".github/ISSUE_TEMPLATE/config.yml",
            ".github/ISSUE_TEMPLATE/submit-cooking-video.yml",
            ".github/ISSUE_TEMPLATE/bug-report.yml",
            "docs/screenshots/mobile-stove.webp",
        ):
            self.assertTrue((ROOT / rel).exists(), f"Missing expected v2.1.0 artifact: {rel}")


if __name__ == "__main__":
    unittest.main()
