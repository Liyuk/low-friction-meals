# 🍳 Low-Friction Home Kitchen（低摩擦家常厨房）

**本地优先的日常做饭与私藏视频收藏夹助手：提供 **207 道实操视频起步库（Starter Pack）**，按 **10 大纯主食材分类 × 5 种做法形态正交分类** 并搭配 **批量 B站/YouTube 链接导入器**，直接对齐你家冰箱余量，支持 **多分组个人收藏夹**、一键清空演示自建空白厨房、手机灶台防息屏模式、手感笔记、按超市分组买菜清单，以及直连 `home-ledger-harness` 超市小票自动入库。**

[![在线体验 Demo](https://img.shields.io/badge/Live_Demo-双语离线厨房看板-C94A32?style=for-the-badge)](https://liyuk.github.io/low-friction-meals/)
[![版本 v2.3.0](https://img.shields.io/badge/Release-v2.3.0-292524?style=for-the-badge)](https://github.com/Liyuk/low-friction-meals/releases/tag/v2.3.0)
[![Python 3.12 零依赖](https://img.shields.io/badge/Python_3.12-Stdlib_Only-486B43?style=for-the-badge)](#快速开始)
[![严格模式 TS](https://img.shields.io/badge/TypeScript-Strict_Zero--CDN-B46914?style=for-the-badge)](#快速开始)
[![MIT 协议](https://img.shields.io/badge/License-MIT-7B4B6A?style=for-the-badge)](./LICENSE)

[English](./README.md) · [简体中文](./README.zh-CN.md)

👉 **[在线打开中英双语厨房看板（单文件零 CDN）](https://liyuk.github.io/low-friction-meals/)**  
📖 **[项目故事与设计取舍（`PROJECT_STORY.md`）](./docs/PROJECT_STORY.md)** · 🥢 **[社区与博主方法拆解](./docs/COMMUNITY_DISTILLATION.md)** · 🔍 **[同类工具对比](./docs/COMPETITIVE_LANDSCAPE.md)** · 🤝 **[参与贡献](./CONTRIBUTING.md)**

---

## 界面预览（暖陶亚麻食谱质感 · `中文 / EN` 双语切换 · `v2.3.0`）

### 1. 今晚吃啥 & 空白厨房切换（`?tab=tonight&lang=zh`）
随时点击顶部的 **「开始我自己的厨房（清空演示）」** 清空西雅图示例冰箱并保留全部 207 道起步库视频；选好今晚精力（`累瘫 10 分钟 / 正常 20 分钟 / 周末认真做`）与洗锅上限（`不用开火 0 锅 / 最多洗 1 口锅 / 2 口锅以上`），立刻挑出最顺手的 2–3 道菜谱并直达手机灶台模式。

![今晚吃啥中文界面](docs/screenshots/hero-zh.webp)

### 2. 手机灶台模式 + 浏览器防息屏（`390×844`）
「今晚吃啥」和「视频收藏夹」的**每张菜谱卡片**都能一键进入手机灶台模式：24px 衬线菜名与高对比大字体、湿手单手就能点的大热区备菜/步骤勾选、`1m / 3m / 5m / 10m` 灶台计时器，以及 **`navigator.wakeLock` 屏幕防息屏** 开关（不支持时自动优雅降级提示）。

<img src="docs/screenshots/mobile-stove.webp" alt="手机灶台模式 390x844 截图" width="390" />

### 3. 精选起步库（10×5 正交分类）+ 批量 B站/YouTube 导入器（`?tab=videos&lang=zh`）
严格区分 **第 1 维 · 10 大纯主食材分类**（`🐷 猪肉`、`🥩 牛羊肉`、`🐔 鸡鸭禽肉`、`🦐 鱼虾贝海鲜`、`🥚 蛋奶`、`🧈 豆腐豆制品`、`🥬 叶菜瓜果根茎`、`🍄 菌菇类`、`🥫 腌腊冻品半成品`、`🍜 纯米面杂粮`，零主食/汤羹混杂），并与 **第 2 维 · 5 种菜品形态**（`🔥 下饭炒菜`、`🍲 蒸煮炖焖`、`🥣 汤羹暖锅`、`🍚 一锅主食`、`🥗 凉拌免开火`）正交交叉筛选。点击 **「＋ 批量导入 B站/YouTube 收藏」** 可一次粘贴多行分享文案或视频链接，自动识别平台并推荐食材分类与形态。

![私藏做菜视频收藏夹截图](docs/screenshots/video-shelf.webp)

### 4. 冰箱与买菜 · `home-ledger-harness` 超市小票同步（`?tab=fridge&lang=zh`）
空白模式下可一键点选常用食材或自定义加菜进冰箱；一眼看清「冷冻救急还能顶几顿」「这几样菜快放坏了」，按 `Trader Joe's` / `Uwajimaya` / `Costco` / `QFC` 分好买菜清单和常态基准价，并在浏览器里直接粘贴 `home-ledger-harness` 小票 JSON 幂等同步进冰箱。

![冰箱买菜与小票导入截图](docs/screenshots/fridge-ledger.webp)

---

## 快速开始

环境要求：**Python 3.12+**（零 pip 第三方依赖）与 **Node.js 24+**（仅开发期依赖 `typescript`）。

```bash
git clone https://github.com/Liyuk/low-friction-meals.git
cd low-friction-meals

# 1. 安装 TypeScript 并执行严格类型检查
npm ci
npm run typecheck

# 2. 生成演示数据、编译单文件 docs/index.html 并运行全部测试
python3 scripts/build_demo.py
PYTHONPATH=src python3 -m unittest discover -s tests -v

# 3. 命令行直接按主食材分类、形态与冰箱库存匹配起步库视频
PYTHONPATH=src python3 -m low_friction_meals videos --pick --mood exhausted_10m --max-pans 1
PYTHONPATH=src python3 -m low_friction_meals videos --group eggs_dairy --format stir_fry
PYTHONPATH=src python3 -m low_friction_meals status
PYTHONPATH=src python3 -m low_friction_meals restock
PYTHONPATH=src python3 -m low_friction_meals verify
```

---

## 开源协议

MIT — 详见 [`LICENSE`](./LICENSE)。
