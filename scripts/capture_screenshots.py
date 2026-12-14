#!/usr/bin/env python3
"""Serve docs/ locally, run Playwright interactive smoke checks, capture 1440x900 PNGs, and convert to WebP."""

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

            # 1. Hero screenshot: ?tab=tonight (Exhausted 5-min, 1 pan)
            page.goto(f"{base_url}?tab=tonight", wait_until="networkidle")
            page.wait_for_selector(".pick-card")
            picks_count = page.locator(".pick-card").count()
            assert 1 <= picks_count <= 3, f"Expected 1..3 picks, got {picks_count}"
            page.screenshot(path=str(SCREENSHOTS_DIR / "hero.png"), full_page=False)

            # Exercise Energy toggle -> Normal 15-min & Weekend 40-min
            page.click('button[data-energy="normal_15m"]')
            page.wait_for_timeout(120)
            assert 1 <= page.locator(".pick-card").count() <= 3

            page.click('button[data-energy="weekend_40m"]')
            page.click('button[data-pans="2"]')
            page.wait_for_timeout(120)
            assert 1 <= page.locator(".pick-card").count() <= 3

            # Test 'Cooked This' mutation & reset
            page.click('button[data-cook-block]')
            page.wait_for_timeout(120)
            page.click("#headerResetBtn")
            page.wait_for_timeout(120)

            # 2. Inventory tab smoke check (3-tier columns + coarse toggle)
            page.click('button[data-tab="inventory"]')
            page.wait_for_selector(".tier-col")
            assert page.locator(".tier-col").count() == 3

            # 3. Secondary screenshot 1: ?tab=restock (waterline-restock.png)
            page.evaluate("document.getElementById('toastEl')?.classList.remove('show')")
            page.click('button[data-tab="restock"]')
            page.wait_for_selector(".store-card")
            page.wait_for_timeout(120)
            page.screenshot(path=str(SCREENSHOTS_DIR / "waterline-restock.png"), full_page=False)

            # Test localStorage checkoff persistence
            first_cb = page.locator('input[data-check-item]').first
            first_cb.check()
            page.wait_for_timeout(100)
            page.click("#clearChecksBtn")
            page.wait_for_timeout(100)

            # 4. Secondary screenshot 2: ?tab=ledger-bridge (ledger-bridge.png after live import)
            page.click('button[data-tab="ledger-bridge"]')
            page.wait_for_selector("#runBridgeImportBtn")
            page.click("#runBridgeImportBtn")
            page.wait_for_timeout(120)

            wl_after = page.inner_text("#headerWaterlinePill")
            assert "9/4" in wl_after, f"Expected Tier-1 waterline 9/4 after live import, got: {wl_after}"
            page.evaluate("document.getElementById('toastEl')?.classList.remove('show')")
            page.screenshot(path=str(SCREENSHOTS_DIR / "ledger-bridge.png"), full_page=False)

            # Verify idempotent re-import produces 0 new additions
            page.click("#runBridgeImportBtn")
            page.wait_for_timeout(120)
            assert "Idempotent Replay Confirmed" in page.inner_text("#tabContent")

            browser.close()

        httpd.shutdown()

    if errors:
        raise RuntimeError(f"Browser console/page errors detected: {errors}")

    for name in ["hero", "waterline-restock", "ledger-bridge"]:
        png = SCREENSHOTS_DIR / f"{name}.png"
        webp = SCREENSHOTS_DIR / f"{name}.webp"
        subprocess.run(["cwebp", "-q", "88", str(png), "-o", str(webp)], check=True)
        print(f"Captured {png.name} ({png.stat().st_size:,} B) -> {webp.name} ({webp.stat().st_size:,} B)")


if __name__ == "__main__":
    main()
