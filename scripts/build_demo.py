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
    "stove.js",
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

    wl = bundle["waterline"]
    t3 = bundle["tier3"]
    alerts_count = len(bundle["expiring_alerts"])
    recipe_count = len(bundle["video_recipes"])

    html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>低摩擦家常厨房 · 私藏视频菜谱 &amp; 冰箱买菜调度</title>
<meta name="description" content="精选起步库（Starter Pack · {recipe_count} 道实操视频）+ 批量导入 B站/YouTube 收藏，按 10 大纯食材分类 × 5 种做法形态正交配冰箱，支持收藏夹分组、空白自建厨房、手机灶台防息屏和超市小票同步。" />
<meta property="og:type" content="website" />
<meta property="og:title" content="低摩擦家常厨房 · 今晚吃啥" />
<meta property="og:description" content="不用下载 App：{recipe_count} 道 Starter Pack 视频 + 批量导入 B站/YouTube 收藏 · 10 大食材分类 × 5 种做法形态自动配冰箱 · 手机灶台防息屏与 3:4 菜单海报。" />
<meta property="og:url" content="https://liyuk.github.io/low-friction-meals/" />
<meta property="og:image" content="https://liyuk.github.io/low-friction-meals/screenshots/hero-zh.webp" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="Low-Friction Home Kitchen · Tonight's Pick" />
<meta name="twitter:description" content="{recipe_count}-video Starter Pack + Batch Bilibili/YouTube Importer across 10 MECE ingredient groups x 5 dish formats, matched to your fridge with Blank Kitchen Mode & Mobile Stove Mode." />
<meta name="twitter:image" content="https://liyuk.github.io/low-friction-meals/screenshots/hero.webp" />
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23C94A32' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 11h18'/%3E%3Cpath d='M5 11a7 7 0 0 0 14 0'/%3E%3Cpath d='M8 7V4'/%3E%3Cpath d='M12 7V3'/%3E%3Cpath d='M16 7V4'/%3E%3C/svg%3E" />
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
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11h18"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M8 7V4"/><path d="M12 7V3"/><path d="M16 7V4"/></svg>
          <span id="headerBrandText">低摩擦家常厨房</span>
        </h1>
        <p id="headerSubText">今晚少纠结 · {recipe_count} 道起步库视频（10 大食材 × 5 种形态）+ 批量导入 B站/YouTube · 自动配冰箱、灶台防息屏与小票同步</p>
      </div>
      <div class="header-controls">
        <span id="headerWaterlinePill" class="status-pill warn">冷冻救急还能顶 {wl["zero_thought_meals_remaining"]} 顿</span>
        <span id="headerExpiringPill" class="status-pill warn">{alerts_count} 样菜快放坏了</span>
        <span id="headerTier3Pill" class="status-pill neutral">周末想吃 {t3["active_count"]}/{t3["max_items"]}</span>
        <button type="button" id="langToggleBtn" class="header-btn lang-btn" title="Switch Chinese / English">中文 / EN</button>
        <button type="button" id="headerShareMenuBtn" class="header-btn share-header-btn" title="Share menu for partner vote"><span id="headerShareMenuLabel">甩给TA选</span></button>
        <select id="themeSelect" class="theme-select" aria-label="Appearance theme">
          <option value="ceramic-linen">Ceramic &amp; Linen</option>
          <option value="sage-parchment">Sage Parchment</option>
          <option value="cast-iron">Cast-Iron Dark</option>
        </select>
      </div>
    </div>
    <nav class="tabs" role="tablist" aria-label="Kitchen Views">
      <button type="button" class="tab-btn active" role="tab" data-tab="tonight" aria-selected="true">1. 今晚吃啥</button>
      <button type="button" class="tab-btn" role="tab" data-tab="videos" aria-selected="false">2. 视频收藏夹</button>
      <button type="button" class="tab-btn" role="tab" data-tab="fridge" aria-selected="false">3. 冰箱与买菜</button>
      <button type="button" class="tab-btn" role="tab" data-tab="log" aria-selected="false">4. 试做复盘本</button>
    </nav>
  </div>
</header>
<main>
  <div class="workspace-bar">
    <span id="demoBannerLeft"><strong>📖 示例厨房预览：</strong>当前展示西雅图参考冰箱与 {recipe_count} 道起步库视频（Starter Pack · 10 大食材 × 5 种形态）；可随时清空演示，批量导入你自己的 B站/YouTube 收藏。</span>
    <div class="workspace-actions">
      <button type="button" id="startBlankKitchenBtn" class="mode-btn mode-btn-primary">开始我自己的厨房（清空演示）</button>
      <button type="button" id="loadSampleKitchenBtn" class="mode-btn is-current-mode">恢复示例厨房</button>
    </div>
  </div>
  <div id="tabContent"></div>
</main>
<footer class="site-footer">
  <span>100% 本地离线存储 · 无追踪 · 无广告</span>
  <a href="https://github.com/Liyuk/low-friction-meals" target="_blank" rel="noopener noreferrer">GitHub · Liyuk/low-friction-meals</a>
</footer>
<div id="stoveModeRoot"></div>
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
