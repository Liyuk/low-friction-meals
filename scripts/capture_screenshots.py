#!/usr/bin/env python3
"""Serve docs/ locally, run Playwright interactive smoke checks across all 4 v2.1.0 tabs, Blank Mode & Mobile Stove Mode, capture PNGs, and convert to WebP."""

from __future__ import annotations

import functools
import http.server
import socketserver
import subprocess
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DOCS_DIR = PROJECT_ROOT / "docs"
SCREENSHOTS_DIR = DOCS_DIR / "screenshots"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        pass


def main() -> None:
    SCREENSHOTS_DIR.mkdir(parents=True, exist_ok=True)
    handler = functools.partial(QuietHandler, directory=str(DOCS_DIR))

    with socketserver.TCPServer(("127.0.0.1", 0), handler) as httpd:
        port = httpd.server_address[1]
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        base_url = f"http://127.0.0.1:{port}/index.html"

        errors: list[str] = []
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
            page = context.new_page()
            page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
            page.on("console", lambda msg: errors.append(f"console.error: {msg.text}") if msg.type == "error" else None)

            # 1. Hero EN: ?tab=tonight&lang=en
            page.goto(f"{base_url}?tab=tonight&lang=en", wait_until="networkidle")
            page.wait_for_selector(".pick-card")
            picks_count = page.locator(".pick-card").count()
            assert 1 <= picks_count <= 3, f"Expected 1..3 picks, got {picks_count}"
            page.evaluate("document.getElementById('toastEl')?.classList.remove('show')")
            page.screenshot(path=str(SCREENSHOTS_DIR / "hero.png"), full_page=False)

            # 2. Hero ZH: ?tab=tonight&lang=zh
            page.goto(f"{base_url}?tab=tonight&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".pick-card")
            assert 1 <= page.locator(".pick-card").count() <= 3
            page.evaluate("document.getElementById('toastEl')?.classList.remove('show')")
            page.screenshot(path=str(SCREENSHOTS_DIR / "hero-zh.png"), full_page=False)

            # Exercise Mood toggle, pan toggle, Blank Kitchen Mode & Load Sample Kitchen
            page.click('button[data-mood="normal_20m"]')
            page.wait_for_timeout(100)
            assert 1 <= page.locator(".pick-card").count() <= 3

            page.click('button[data-mood="weekend_40m"]')
            page.click('button[data-pans="2"]')
            page.wait_for_timeout(100)
            assert 1 <= page.locator(".pick-card").count() <= 3

            # Exercise Blank Kitchen Mode
            page.click("#startBlankKitchenBtn")
            page.wait_for_selector("#blankKitchenStarter")
            page.click('button[data-quick-add-preset="organic_eggs_24"]')
            page.wait_for_timeout(100)
            assert "鸡蛋" in page.inner_text("#tabContent")

            # Restore Sample Kitchen and exercise Cooked It flow
            page.click("#loadSampleKitchenBtn")
            page.wait_for_selector(".pick-card")
            page.click('button[data-start-cook]')
            page.wait_for_selector('button[data-confirm-cook]')
            page.click('button[data-confirm-cook]')
            page.wait_for_timeout(100)
            page.click("#loadSampleKitchenBtn")
            page.wait_for_timeout(100)

            # 3. Video Recipe Shelf: ?tab=videos&lang=zh
            page.goto(f"{base_url}?tab=videos&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".videos-grid .pick-card")
            total_cards = page.locator(".videos-grid .pick-card").count()
            assert total_cards >= 180, f"Expected >= 180 starter-pack video cards, got {total_cards}"
            page.evaluate("document.getElementById('toastEl')?.classList.remove('show')")
            page.screenshot(path=str(SCREENSHOTS_DIR / "video-shelf.png"), full_page=False)

            # Test all 10 MECE raw-ingredient groups
            for gid in (
                "pork",
                "beef_lamb",
                "poultry",
                "seafood",
                "eggs_dairy",
                "tofu_soy",
                "vegetables",
                "mushrooms",
                "cured_frozen_pantry",
                "grains_noodles",
            ):
                page.click(f'button[data-group-filter="{gid}"]')
                page.wait_for_timeout(50)
                cnt = page.locator(".videos-grid .pick-card").count()
                assert cnt >= 12, f"Expected >= 12 cards in MECE group {gid}, got {cnt}"
            page.click('button[data-group-filter="all"]')
            page.wait_for_timeout(50)

            # Test all 5 orthogonal dish format pills
            for fid in ("stir_fry", "braise_steam", "soup_hotpot", "one_pot_staple", "cold_no_cook"):
                page.click(f'button[data-format-filter="{fid}"]')
                page.wait_for_timeout(50)
                cnt = page.locator(".videos-grid .pick-card").count()
                assert cnt >= 8, f"Expected >= 8 cards in dish format {fid}, got {cnt}"
            # Orthogonal intersection: pork x soup_hotpot >= 3
            page.click('button[data-group-filter="pork"]')
            page.click('button[data-format-filter="soup_hotpot"]')
            page.wait_for_timeout(50)
            assert page.locator(".videos-grid .pick-card").count() >= 3
            page.click('button[data-group-filter="all"]')
            page.click('button[data-format-filter="all"]')
            page.wait_for_timeout(50)

            # Test bookmark folders + 1-click folder tagging inside card
            page.locator('button[data-folder-toggle="signature"]').first.click()
            page.wait_for_timeout(50)
            for fid in ("favorites", "signature", "weekend_try", "emergency_10m"):
                page.click(f'button[data-folder-filter="{fid}"]')
                page.wait_for_timeout(50)
                assert page.locator(".videos-grid .pick-card").count() >= 1, f"Folder {fid} should have >= 1 card"
            page.click('button[data-folder-filter="all"]')
            page.wait_for_timeout(50)

            # Test creator filter
            page.click('button[data-creator-filter="wang"]')
            page.wait_for_timeout(50)
            assert page.locator(".videos-grid .pick-card").count() >= 20
            page.click('button[data-creator-filter="all"]')
            page.wait_for_timeout(50)

            # Test Batch Bilibili / YouTube URL Importer modal
            page.click("#openBatchImportBtn")
            page.wait_for_selector("#batchImportBackdrop")
            page.fill(
                "#batchImportTextarea",
                "【酸辣土豆丝 · 关火余温版】 https://www.bilibili.com/video/BV1AHk1YyEH5\n"
                "https://www.youtube.com/watch?v=S98binHKaTk | 5分钟脆皮香煎三文鱼\n"
                "https://www.youtube.com/shorts/CeJM8jMJo3Y | 蒜蓉粉丝蒸金针菇",
            )
            page.click("#parseBatchUrlsBtn")
            page.wait_for_selector(".batch-preview-row")
            assert page.locator(".batch-preview-row").count() == 3
            page.click("#confirmBatchImportBtn")
            page.wait_for_timeout(100)
            assert page.locator(".videos-grid .pick-card").count() == 3

            # Return to all recipes and add 1 single custom video
            page.click('button[data-folder-filter="all"]')
            page.wait_for_timeout(60)
            page.click("#toggleAddVideoBtn")
            page.fill("#newVideoTitleZh", "蒜香黄油口蘑")
            page.fill("#newVideoUrl", "https://www.youtube.com/watch?v=EvE5cYNXufY")
            page.fill("#newVideoCreator", "测试私藏")
            page.fill("#newVideoIngs", "口蘑")
            page.click('#addCustomVideoForm button[type="submit"]')
            page.wait_for_timeout(100)
            assert page.locator(".videos-grid .pick-card").count() == total_cards + 4

            # 4. Fridge & Grocery + Receipt Bridge: ?tab=fridge&lang=zh
            page.goto(f"{base_url}?tab=fridge&lang=zh", wait_until="networkidle")
            page.wait_for_selector("#runBridgeImportBtn")

            first_cb = page.locator('input[data-check-item]').first
            first_cb.check()
            page.wait_for_timeout(80)
            page.click("#clearChecksBtn")
            page.wait_for_timeout(80)

            # Run live TJ's receipt import (3 -> 9 meals) & verify idempotency
            page.click("#runBridgeImportBtn")
            page.wait_for_timeout(120)
            wl_after = page.inner_text("#headerWaterlinePill")
            assert "9" in wl_after, f"Expected 9 meals after live import, got: {wl_after}"

            page.click("#runBridgeImportBtn")
            page.wait_for_timeout(120)
            assert "重复小票" in page.inner_text("#tabContent")

            page.evaluate("document.getElementById('toastEl')?.classList.remove('show')")
            page.evaluate("document.getElementById('fridge-receipt')?.scrollIntoView({behavior: 'instant', block: 'start'})")
            page.wait_for_timeout(100)
            page.screenshot(path=str(SCREENSHOTS_DIR / "fridge-ledger.png"), full_page=False)

            # 5. Cooking Log: ?tab=log&lang=zh
            page.click('button[data-tab="log"]')
            page.wait_for_selector("#quickJournalForm")
            page.fill("#journalDishInput", "王刚番茄炒蛋")
            page.fill("#journalNoteInput", "少放半勺盐刚好")
            page.click('#quickJournalForm button[type="submit"]')
            page.wait_for_timeout(100)
            assert "王刚番茄炒蛋" in page.inner_text("#tabContent")

            # 6. Mobile Stove Mode at 390x844 viewport
            mobile_ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            mobile_page = mobile_ctx.new_page()
            mobile_page.on("pageerror", lambda err: errors.append(f"mobile pageerror: {err}"))
            mobile_page.on("console", lambda msg: errors.append(f"mobile console.error: {msg.text}") if msg.type == "error" else None)

            mobile_page.goto(f"{base_url}?tab=tonight&lang=zh", wait_until="networkidle")
            mobile_page.wait_for_selector('button[data-stove-mode]')
            mobile_page.locator('button[data-stove-mode]').first.click()
            mobile_page.wait_for_selector("#stoveModeOverlay")
            # Check off one ingredient and first step, set 3m timer for clear visual demonstration
            mobile_page.locator('button[data-stove-ing]').first.click()
            mobile_page.locator('button[data-stove-step]').first.click()
            mobile_page.click('button[data-timer-set="180"]')
            mobile_page.wait_for_timeout(120)
            mobile_page.evaluate("document.getElementById('toastEl')?.classList.remove('show')")
            mobile_page.screenshot(path=str(SCREENSHOTS_DIR / "mobile-stove.png"), full_page=False)

            mobile_ctx.close()
            browser.close()

        httpd.shutdown()

    if errors:
        raise RuntimeError(f"Browser console/page errors detected: {errors}")

    for name in ["hero", "hero-zh", "video-shelf", "fridge-ledger", "mobile-stove"]:
        png = SCREENSHOTS_DIR / f"{name}.png"
        webp = SCREENSHOTS_DIR / f"{name}.webp"
        subprocess.run(["cwebp", "-q", "85", str(png), "-o", str(webp)], check=True)
        print(f"Captured {png.name} ({png.stat().st_size:,} B) -> {webp.name} ({webp.stat().st_size:,} B)")


if __name__ == "__main__":
    main()
