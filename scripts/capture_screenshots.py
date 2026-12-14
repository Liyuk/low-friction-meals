#!/usr/bin/env python3
"""Serve docs/ locally, run Playwright interactive smoke checks across all v2.1.0 flows, capture PNGs, and convert to WebP."""

from __future__ import annotations

import functools
import http.server
import shutil
import socketserver
import subprocess
import threading
from pathlib import Path

from PIL import Image
from playwright.sync_api import Page, sync_playwright

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DOCS_DIR = PROJECT_ROOT / "docs"
SCREENSHOTS_DIR = DOCS_DIR / "screenshots"
REVIEW_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/438479a4-0233-4d05-87be-e81461e63113/scratch/meals_review"
)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        pass


def assert_above_fold_cards(page: Page, label: str, max_y: int = 900) -> None:
    """Ensure all 1..3 .pick-card elements and their action buttons fit cleanly within y <= max_y."""
    metrics = page.evaluate(
        """() => {
          const cards = Array.from(document.querySelectorAll('.pick-card'));
          return cards.map((card, idx) => {
            const cardRect = card.getBoundingClientRect();
            const cta = card.querySelector('.card-cta-row');
            const ctaRect = cta ? cta.getBoundingClientRect() : cardRect;
            return {
              idx,
              cardTop: Math.round(cardRect.top),
              cardBottom: Math.round(cardRect.bottom),
              ctaBottom: Math.round(ctaRect.bottom),
            };
          });
        }"""
    )
    assert 1 <= len(metrics) <= 3, f"[{label}] Expected 1..3 pick cards, got {len(metrics)}"
    for m in metrics:
        assert m["ctaBottom"] <= max_y and m["cardBottom"] <= max_y, (
            f"[{label}] Card #{m['idx']} clipped below y={max_y}: "
            f"cardBottom={m['cardBottom']}, ctaBottom={m['ctaBottom']}"
        )
    print(f"  [above-fold OK] {label}: {len(metrics)} cards, max bottom = {max(m['cardBottom'] for m in metrics)}px <= {max_y}px")


def convert_png_to_webp(png: Path, webp: Path) -> None:
    cwebp_bin = shutil.which("cwebp")
    if cwebp_bin:
        subprocess.run([cwebp_bin, "-q", "88", str(png), "-o", str(webp)], check=True)
    else:
        with Image.open(png) as img:
            img.save(webp, "WEBP", quality=88)


def main() -> None:
    SCREENSHOTS_DIR.mkdir(parents=True, exist_ok=True)
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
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
            assert_above_fold_cards(page, "hero-en", 900)
            page.screenshot(path=str(SCREENSHOTS_DIR / "hero.png"), full_page=False)

            # 2. Hero ZH: ?tab=tonight&lang=zh
            page.goto(f"{base_url}?tab=tonight&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".pick-card")
            assert_above_fold_cards(page, "hero-zh", 900)
            page.screenshot(path=str(SCREENSHOTS_DIR / "hero-zh.png"), full_page=False)

            # 3. Interactive Tonight controls: mood, pans, lucky pick, 10s fridge setup + persistence, cooked flow + persistence
            page.click('button[data-mood="normal_20m"]')
            page.wait_for_timeout(80)
            assert 1 <= page.locator(".pick-card").count() <= 3

            page.click('button[data-mood="weekend_40m"]')
            page.click('button[data-pans="2"]')
            page.wait_for_timeout(80)
            assert 1 <= page.locator(".pick-card").count() <= 3

            page.click('button[data-mood="exhausted_10m"]')
            page.click('button[data-pans="1"]')
            page.wait_for_timeout(80)

            page.click("#luckyPickBtn")
            page.wait_for_selector(".lucky-ribbon")

            # 10-second fridge setup toggle & reload persistence
            page.click("#toggleQuickFridgeBtn")
            page.wait_for_selector("#quickFridgeDrawer")
            target_ing_btn = page.locator('button[data-quick-ing="ground_beef"]')
            was_active = "active" in (target_ing_btn.get_attribute("class") or "")
            target_ing_btn.click()
            page.wait_for_timeout(80)
            page.reload(wait_until="networkidle")
            page.click("#toggleQuickFridgeBtn")
            page.wait_for_selector("#quickFridgeDrawer")
            now_active = "active" in (page.locator('button[data-quick-ing="ground_beef"]').get_attribute("class") or "")
            assert now_active != was_active, "10s fridge ingredient toggle did not persist after reload"
            page.click("#toggleQuickFridgeBtn")

            # Cooked flow + persistence across reload
            page.click("button[data-start-cook]")
            page.wait_for_selector("button[data-confirm-cook]")
            page.click("button[data-confirm-cook]")
            page.wait_for_timeout(100)
            logs_before = page.evaluate("() => JSON.parse(localStorage.getItem('lfm_logs_v3') || '[]').length")
            page.reload(wait_until="networkidle")
            logs_after = page.evaluate("() => JSON.parse(localStorage.getItem('lfm_logs_v3') || '[]').length")
            assert logs_after == logs_before and logs_after > 0, "Cooked log did not persist after reload"

            # Reset cleanly via localStorage clear + reload
            page.evaluate("() => localStorage.clear()")
            page.goto(f"{base_url}?tab=tonight&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".pick-card")

            # 4. Two-player #menu= partner vote mode
            page.click("#headerShareMenuBtn")
            page.wait_for_selector("#previewPartnerMenuBtn")
            page.click("#previewPartnerMenuBtn")
            page.wait_for_selector("button[data-partner-vote]")
            partner_cards = page.locator(".pick-card").count()
            assert 1 <= partner_cards <= 3, f"Expected 1..3 partner cards, got {partner_cards}"
            assert "就吃这道" in page.inner_text("#tabContent")
            page.evaluate("document.getElementById('toastEl')?.classList.remove('show')")
            page.screenshot(path=str(REVIEW_DIR / "partner-menu-zh.png"), full_page=False)

            page.click("#exitPartnerModeBtn")
            page.wait_for_selector("#exportMenuCardBtn")

            # 5. Canvas 3:4 PNG card generation
            page.click("#exportMenuCardBtn")
            page.wait_for_selector("#shareCardPreviewImg")
            img_src = page.locator("#shareCardPreviewImg").get_attribute("src") or ""
            assert img_src.startswith("data:image/png;base64,"), "Share card src is not PNG data URL"
            assert len(img_src) > 15000, f"Share card data URL too short: {len(img_src)}"
            page.evaluate("document.getElementById('toastEl')?.classList.remove('show')")
            page.screenshot(path=str(REVIEW_DIR / "share-card-zh.png"), full_page=False)
            page.click("#closeShareCardModalBtn")
            page.wait_for_timeout(80)

            # 6. Mobile viewport check (390x844)
            page.set_viewport_size({"width": 390, "height": 844})
            page.goto(f"{base_url}?tab=tonight&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".pick-card")
            overflow = page.evaluate(
                "() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth })"
            )
            assert overflow["scrollW"] <= overflow["innerW"], (
                f"Mobile horizontal overflow detected: scrollWidth={overflow['scrollW']} > innerWidth={overflow['innerW']}"
            )
            page.evaluate("document.getElementById('toastEl')?.classList.remove('show')")
            page.screenshot(path=str(REVIEW_DIR / "mobile-tonight-zh.png"), full_page=False)

            # Restore desktop viewport
            page.set_viewport_size({"width": 1440, "height": 900})

            # 7. Video Recipe Shelf: ?tab=videos&lang=zh
            page.goto(f"{base_url}?tab=videos&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".videos-grid .pick-card")
            total_cards = page.locator(".videos-grid .pick-card").count()
            assert total_cards >= 27, f"Expected >= 27 video cards, got {total_cards}"
            page.evaluate("document.getElementById('toastEl')?.classList.remove('show')")
            page.screenshot(path=str(SCREENSHOTS_DIR / "video-shelf.png"), full_page=False)

            # Creator filter (wang == 6)
            page.click('button[data-creator-filter="wang"]')
            page.wait_for_timeout(80)
            assert page.locator(".videos-grid .pick-card").count() == 6
            page.click('button[data-creator-filter="all"]')
            page.wait_for_timeout(80)

            # Add custom video form
            page.click("#toggleAddVideoBtn")
            page.fill("#newVideoTitleZh", "蒜香黄油口蘑")
            page.fill("#newVideoUrl", "https://www.youtube.com/watch?v=EvE5cYNXufY")
            page.fill("#newVideoCreator", "测试私藏")
            page.fill("#newVideoIngs", "香菇")
            page.click('#addCustomVideoForm button[type="submit"]')
            page.wait_for_timeout(100)
            assert page.locator(".videos-grid .pick-card").count() == total_cards + 1

            # Test #exportTopCardBtn
            page.click("#exportTopCardBtn")
            page.wait_for_selector("#shareCardPreviewImg")
            top_src = page.locator("#shareCardPreviewImg").get_attribute("src") or ""
            assert top_src.startswith("data:image/png;base64,") and len(top_src) > 15000
            page.click("#closeShareCardModalBtn")
            page.wait_for_timeout(80)

            # 8. Fridge & Grocery + Receipt Bridge: ?tab=fridge&lang=zh
            page.goto(f"{base_url}?tab=fridge&lang=zh", wait_until="networkidle")
            page.wait_for_selector("#fridge-grocery")

            # Capture human-first top of Tab 3 (warm fridge inventory + grocery checklist + collapsed advanced drawer)
            page.evaluate("document.getElementById('toastEl')?.classList.remove('show')")
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(80)
            page.screenshot(path=str(SCREENSHOTS_DIR / "fridge-ledger.png"), full_page=False)

            # Grocery checkbox + WeChat copy
            first_cb = page.locator("input[data-check-item]").first
            first_cb.check()
            page.wait_for_timeout(80)
            page.click("#copyRestockBtn")
            page.wait_for_timeout(80)
            page.click("#clearChecksBtn")
            page.wait_for_timeout(80)

            # Switch to Advanced Tools sub-tab so #runBridgeImportBtn stays open across re-renders
            page.click('button[data-fridge-sub="advanced"]')
            page.wait_for_selector("#runBridgeImportBtn")

            # Run live TJ's receipt import (3 -> 9 meals) & verify idempotency
            page.click("#runBridgeImportBtn")
            page.wait_for_timeout(120)
            fridge_text = page.inner_text("#tabContent")
            assert "9 顿" in fridge_text or "3 → 9" in fridge_text, "Expected waterline increase 3 -> 9 after live import"

            page.click("#runBridgeImportBtn")
            page.wait_for_timeout(120)
            assert "重复小票" in page.inner_text("#tabContent")

            # Cooking Log sub-tab
            page.click('[data-tab="log"]')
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
        convert_png_to_webp(png, webp)
        print(f"Captured {png.name} ({png.stat().st_size:,} B) -> {webp.name} ({webp.stat().st_size:,} B)")


if __name__ == "__main__":
    main()
