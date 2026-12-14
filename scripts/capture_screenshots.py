#!/usr/bin/env python3
"""Serve docs/ locally, run Playwright interactive smoke checks across all 4 v2.0.0 tabs, capture 1440x900 PNGs, and convert to WebP."""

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
            page.screenshot(path=str(SCREENSHOTS_DIR / "hero.png"), full_page=False)

            # 2. Hero ZH: ?tab=tonight&lang=zh
            page.goto(f"{base_url}?tab=tonight&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".pick-card")
            assert 1 <= page.locator(".pick-card").count() <= 3
            page.screenshot(path=str(SCREENSHOTS_DIR / "hero-zh.png"), full_page=False)

            # Exercise Mood toggle, pan toggle, ingredient chip, and Cooked It inline flow
            page.click('button[data-mood="normal_20m"]')
            page.wait_for_timeout(100)
            assert 1 <= page.locator(".pick-card").count() <= 3

            page.click('button[data-mood="weekend_40m"]')
            page.click('button[data-pans="2"]')
            page.wait_for_timeout(100)
            assert 1 <= page.locator(".pick-card").count() <= 3

            page.click('button[data-start-cook]')
            page.wait_for_selector('button[data-confirm-cook]')
            page.click('button[data-confirm-cook]')
            page.wait_for_timeout(100)
            page.click("#headerResetBtn")
            page.wait_for_timeout(100)

            # 3. Video Recipe Shelf: ?tab=videos&lang=zh
            page.goto(f"{base_url}?tab=videos&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".videos-grid .pick-card")
            total_cards = page.locator(".videos-grid .pick-card").count()
            assert total_cards >= 27, f"Expected >= 27 video cards, got {total_cards}"
            page.evaluate("document.getElementById('toastEl')?.classList.remove('show')")
            page.screenshot(path=str(SCREENSHOTS_DIR / "video-shelf.png"), full_page=False)

            # Test creator filter, search, and custom video form
            page.click('button[data-creator-filter="wang"]')
            page.wait_for_timeout(100)
            assert page.locator(".videos-grid .pick-card").count() == 6
            page.click('button[data-creator-filter="all"]')
            page.wait_for_timeout(100)

            page.click("#toggleAddVideoBtn")
            page.fill("#newVideoTitleZh", "蒜香黄油口蘑")
            page.fill("#newVideoUrl", "https://www.youtube.com/watch?v=EvE5cYNXufY")
            page.fill("#newVideoCreator", "测试私藏")
            page.fill("#newVideoIngs", "香菇")
            page.click('#addCustomVideoForm button[type="submit"]')
            page.wait_for_timeout(100)
            assert page.locator(".videos-grid .pick-card").count() == total_cards + 1

            # 4. Fridge & Grocery + Receipt Bridge: ?tab=fridge&lang=zh
            page.goto(f"{base_url}?tab=fridge&lang=zh", wait_until="networkidle")
            page.wait_for_selector("#runBridgeImportBtn")

            # Test grocery checkoff persistence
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

            # Scroll cleanly to show the home-ledger-harness receipt import & execution result without sticky header overlap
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

            browser.close()

        httpd.shutdown()

    if errors:
        raise RuntimeError(f"Browser console/page errors detected: {errors}")

    for name in ["hero", "hero-zh", "video-shelf", "fridge-ledger"]:
        png = SCREENSHOTS_DIR / f"{name}.png"
        webp = SCREENSHOTS_DIR / f"{name}.webp"
        subprocess.run(["cwebp", "-q", "88", str(png), "-o", str(webp)], check=True)
        print(f"Captured {png.name} ({png.stat().st_size:,} B) -> {webp.name} ({webp.stat().st_size:,} B)")


if __name__ == "__main__":
    main()
