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
    "share.js",
    "tabs/tonight.js",
    "tabs/videos.js",
    "tabs/fridge.js",
    "tabs/log.js",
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

    favicon_svg = (
        "data:image/svg+xml,"
        "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E"
        "%3Crect width='64' height='64' rx='16' fill='%23c85a28'/%3E"
        "%3Cpath d='M14 34h36M18 34a14 14 0 0 0 28 0M24 22v-6M32 22v-9M40 22v-6' "
        "stroke='%23fffdf9' stroke-width='4.5' stroke-linecap='round' fill='none'/%3E"
        "%3C/svg%3E"
    )

    html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>今晚吃啥 · 不动脑厨房 &amp; 27 道博主视频自动配菜</title>
<meta name="description" content="不动脑厨房 · 少洗锅 · 27 道博主做菜视频自动匹配你家冰箱现有食材，选精力与锅数直接给你 ≤3 道零纠结菜单。" />
<meta property="og:title" content="今晚吃啥 · Tonight's Dinner" />
<meta property="og:description" content="不动脑厨房 · 少洗锅 · 27 道博主视频自动配你家冰箱，支持两人点菜投票与菜单海报导出。" />
<meta property="og:type" content="website" />
<meta property="og:url" content="https://liyuk.github.io/low-friction-meals/" />
<meta property="og:image" content="https://liyuk.github.io/low-friction-meals/screenshots/hero-zh.webp" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" type="image/svg+xml" href="{favicon_svg}" />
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
          <span id="headerBrandText">今晚吃啥</span>
        </h1>
        <p id="headerSubText">不动脑厨房 · 少洗锅 · 27 道博主视频自动配你家冰箱</p>
      </div>
      <div class="header-controls">
        <button type="button" id="langToggleBtn" class="header-btn lang-btn" title="Switch Chinese / English">中/EN</button>
        <button type="button" id="themeCycleBtn" class="header-btn" title="Cycle appearance theme">🌅 暖纸食谱</button>
        <button type="button" id="headerShareMenuBtn" class="header-btn share-header-btn"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg><span id="headerShareMenuLabel">甩给TA选</span></button>
      </div>
    </div>
    <nav class="tabs" role="tablist" aria-label="Kitchen Views">
      <button type="button" class="tab-btn active" role="tab" data-tab="tonight" aria-selected="true">🍳 今晚吃啥</button>
      <button type="button" class="tab-btn" role="tab" data-tab="videos" aria-selected="false">📺 视频收藏</button>
      <button type="button" class="tab-btn" role="tab" data-tab="fridge" aria-selected="false">🧊 我家冰箱</button>
    </nav>
  </div>
</header>
<main>
  <div id="tabContent"></div>
</main>
<footer class="site-footer">
  <span id="footerPrivacyNote">100% 本地离线 · 零追踪 · 零广告 · 开源单文件</span>
  <a href="https://github.com/Liyuk/low-friction-meals" target="_blank" rel="noopener noreferrer">GitHub · Liyuk/low-friction-meals</a>
</footer>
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
