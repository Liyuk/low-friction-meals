#!/usr/bin/env python3
"""Build deterministic 4-week Seattle demo dataset and compile standalone zero-CDN docs/index.html."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = PROJECT_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from low_friction_meals.demo_gen import DEMO_SEED, generate_demo_dataset  # noqa: E402
from low_friction_meals.inventory import save_json  # noqa: E402

WEB_DIR = PROJECT_ROOT / "web"
COMPILED_DIR = WEB_DIR / "compiled"
DEMO_DIR = PROJECT_ROOT / "demo_data"
DOCS_DIR = PROJECT_ROOT / "docs"

JS_ORDER = [
    "components.js",
    "engine.js",
    "tabs/tonight.js",
    "tabs/inventory.js",
    "tabs/restock.js",
    "tabs/ledger_bridge.js",
    "app.js",
]


def _ensure_compiled_ts() -> None:
    expected = [COMPILED_DIR / rel for rel in JS_ORDER]
    src_files = list((WEB_DIR / "src").rglob("*.ts"))
    tsconfig = PROJECT_ROOT / "tsconfig.json"
    if tsconfig.exists():
        src_files.append(tsconfig)

    needs_compile = any(not p.exists() for p in expected)
    if not needs_compile and src_files:
        newest_src = max(p.stat().st_mtime for p in src_files)
        oldest_out = min(p.stat().st_mtime for p in expected)
        if newest_src > oldest_out:
            needs_compile = True

    if needs_compile:
        subprocess.run(["npx", "--no-install", "tsc"], cwd=PROJECT_ROOT, check=True)


def _safe_json_for_script(obj: object) -> str:
    return json.dumps(obj, ensure_ascii=False).replace("</", "<\\/")


def build_demo(seed: int = DEMO_SEED) -> tuple[Path, Path]:
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    bundle = generate_demo_dataset(out_dir=DEMO_DIR, seed=seed)
    bundle_path = DOCS_DIR / "demo_bundle.json"
    save_json(bundle_path, bundle)

    _ensure_compiled_ts()

    styles_css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")
    themes_css = (WEB_DIR / "themes.css").read_text(encoding="utf-8")
    js_bundle = "\n\n".join((COMPILED_DIR / rel).read_text(encoding="utf-8") for rel in JS_ORDER)

    wl = bundle["waterline"]
    t3 = bundle["tier3"]
    alerts_count = len(bundle["expiring_alerts"])
    receipt_count = len(bundle["pantry_state"]["ingested_receipts"])
    meal_count = len(bundle["meal_logs"])

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>Low-Friction Meals · 3-Tier Kitchen &amp; home-ledger-harness Bridge</title>
<style>
{styles_css}
{themes_css}
</style>
</head>
<body>
<header>
  <div class="header-inner">
    <div class="header-top">
      <div class="header-title">
        <h1>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11h18"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M8 7V4"/><path d="M12 7V3"/><path d="M16 7V4"/></svg>
          Low-Friction Meals
        </h1>
        <p>4-Week Seattle Synthetic Demo (2026.11.17–12.14 · {meal_count} Meals · {receipt_count} Receipts · Seed {seed})</p>
      </div>
      <div class="header-controls">
        <span id="headerWaterlinePill" class="status-pill warn mono">LOW · Tier-1: {wl["zero_thought_meals_remaining"]}/{wl["zero_thought_waterline"]} meals</span>
        <span id="headerExpiringPill" class="status-pill warn mono">{alerts_count} Expiring &lt;=3d</span>
        <span id="headerTier3Pill" class="status-pill neutral mono">Tier-3 Cap: {t3["active_count"]}/{t3["max_items"]}</span>
        <button type="button" id="headerResetBtn" class="header-btn" title="Reset sandbox mutations">&circlearrowleft; Reset</button>
        <select id="themeSelect" class="theme-select" aria-label="Appearance theme">
          <option value="classic">Swiss Light</option>
          <option value="warm-paper">Warm Paper</option>
          <option value="dark-slate">Dark Slate</option>
        </select>
      </div>
    </div>
    <nav class="tabs" role="tablist" aria-label="Low-Friction Meals Views">
      <button type="button" class="tab-btn active" role="tab" data-tab="tonight" aria-selected="true">1. Tonight&apos;s Picker</button>
      <button type="button" class="tab-btn" role="tab" data-tab="inventory" aria-selected="false">2. 3-Tier Kitchen &amp; Waterline</button>
      <button type="button" class="tab-btn" role="tab" data-tab="restock" aria-selected="false">3. Restock Checklist</button>
      <button type="button" class="tab-btn" role="tab" data-tab="ledger-bridge" aria-selected="false">4. home-ledger-harness Bridge</button>
    </nav>
  </div>
</header>
<main>
  <div class="demo-banner">
    <span><strong>Local-First Modular Kitchen:</strong> Zero external CDN · Pure Python 3.12 stdlib + Strict TypeScript · Native <code>home-ledger-harness</code> receipt &amp; whitelist bridge</span>
    <span class="mono" style="color:var(--primary);font-weight:700;">Seed {seed} · 0% Personal Data</span>
  </div>
  <div id="tabContent"></div>
</main>
<div id="toastEl" class="toast" role="status" aria-live="polite"></div>
<script>
window.__LOW_FRICTION_MEALS_BUNDLE__ = {_safe_json_for_script(bundle)};
{js_bundle}
</script>
</body>
</html>
"""

    index_path = DOCS_DIR / "index.html"
    index_path.write_text(html, encoding="utf-8")
    (DOCS_DIR / ".nojekyll").write_text("", encoding="utf-8")
    return index_path, bundle_path


if __name__ == "__main__":
    idx_path, json_path = build_demo()
    print(f"Built standalone dashboard: {idx_path} ({idx_path.stat().st_size:,} bytes)")
    print(f"Exported demo bundle:     {json_path} ({json_path.stat().st_size:,} bytes)")
