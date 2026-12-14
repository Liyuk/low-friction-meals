# 🥘 Low-Friction Meals（低摩擦三层厨房调度系统）

**本地优先、AI-Harness 原生的单人与双人日常备餐调度器：三层粗粒度库存、按精力与洗锅数量路由的模块化选餐（硬性上限 ≤ 3 项）、第 1 层零思考水位线，以及与 `home-ledger-harness` 100% Schema 兼容的幂等小票桥接。**

[![在线体验 Demo](https://img.shields.io/badge/Live_Demo-4周合成演示看板-1d4ed8?style=for-the-badge)](https://liyuk.github.io/low-friction-meals/)
[![版本 v1.0.0](https://img.shields.io/badge/Release-v1.0.0-111827?style=for-the-badge)](https://github.com/Liyuk/low-friction-meals/releases/tag/v1.0.0)
[![Python 3.12 零依赖](https://img.shields.io/badge/Python_3.12-Stdlib_Only-047857?style=for-the-badge)](#快速开始)
[![严格模式 TS](https://img.shields.io/badge/TypeScript-Strict_Zero--CDN-3178c6?style=for-the-badge)](#快速开始)
[![MIT 协议](https://img.shields.io/badge/License-MIT-6d28d9?style=for-the-badge)](./LICENSE)

[English](./README.md) · [简体中文](./README.zh-CN.md)

👉 **[在线打开 4 周西雅图合成演示看板（单文件零 CDN）](https://liyuk.github.io/low-friction-meals/)**  
📖 **[项目深度叙事与架构取舍（`PROJECT_STORY.md`）](./docs/PROJECT_STORY.md)** · 🔍 **[2026-12 竞品分析矩阵](./docs/COMPETITIVE_LANDSCAPE.md)**

---

## 界面预览（4 周西雅图合成数据 · `Seed = 20261214`）

### 1. 今晚吃什么（`?tab=tonight`）
选择当前精力（`Exhausted 5-min / Normal 15-min / Weekend 40-min`）与洗锅上限（`0 / 1 / 2+ pans`），最多只展示 **3 个模块化方案**，优先抢救快过期的第 2 层蔬菜、展示“顺便备明晚底料”的 Prep Chain 与真实单餐成本，支持一键 `Cooked This` 扣减库存并写入每周五分钟反自责复盘。

![Tonight's Picker 截图](docs/screenshots/hero.webp)

### 2. 水位线补货清单（`?tab=restock`）
当第 1 层零思考兜底餐低于水位线（`< 4` 顿）时优先触发 `P1` 补货，再补充见底的第 2 层基础件；直接对齐 `home-ledger-harness` 的 `whitelist_prices.json` 按最佳门店（Costco / Trader Joe's / Uwajimaya / QFC）分组标出常态基准价，支持 `localStorage` 本地勾选与一键复制。

![Waterline Restock Checklist 截图](docs/screenshots/waterline-restock.webp)

### 3. `home-ledger-harness` 实时小票桥接（`?tab=ledger-bridge`）
在浏览器或命令行里直接导入经 `$0.00` 对账的 `home-ledger-harness` 小票 JSON，按 `(receipt_id, line_idx)` 幂等去重，自动把 8 类生鲜映射进三层库存与保鲜窗口。

![home-ledger-harness Bridge 截图](docs/screenshots/ledger-bridge.webp)

---

## 核心设计

1. **三层粗粒度库存引擎（[`src/low_friction_meals/inventory.py`](./src/low_friction_meals/inventory.py)）**：
   - **第 1 层（零思考兜底）**：冷冻水饺、速食拉面等，实时统计 `zero_thought_meals_remaining` 对齐安全水位线（默认 `>= 4` 顿）。
   - **第 2 层（模块化基础件）**：主食、快手蛋白、易处理蔬菜与常用调味，用 `plenty | low | out` 粗状态 + 轻量 `prep_window_days` 提醒替代克数 ERP。
   - **第 3 层（周末兴致上限）**：硬性限制 `tier3_max_items`（超限抛出 `Tier3CapError`），杜绝冲动采购在冰箱角落腐烂。
2. **精力与洗锅驱动的模块化选餐（[`src/low_friction_meals/planner.py`](./src/low_friction_meals/planner.py)）**：
   - **不存僵化菜谱**：只建模 4 类结构化模块（`One-Pot` 一锅完成、`Base + Topping` 主食加配料、`Freezer Rescue` 冷冻兜底、`Fridge Sweep` 剩余清理）。
   - **硬性防瘫痪上限**：每次最多返回 `3` 个选项（`MAX_PICK_CHOICES = 3`），带 `Prep Chain` 备餐连锁、合法的低配外卖兜底与每周 5 分钟三问复盘。
3. **100% 兼容 `home-ledger-harness` 小票桥接（[`src/low_friction_meals/ledger_bridge.py`](./src/low_friction_meals/ledger_bridge.py)）**：
   - 严格校验 `schemas/receipt.schema.json` `$0.00` 对账与 `status == "active"`、剔除 `cancelled_pair` 与 `daily_dining`、幂等去重并对接 `whitelist_prices.json`。

---

## 快速开始

环境要求：**Python 3.12+**（零 pip 第三方依赖）与 **Node.js 24+**（仅开发期依赖 `typescript`）。

```bash
git clone https://github.com/Liyuk/low-friction-meals.git
cd low-friction-meals

# 1. 安装 TypeScript 并执行严格类型检查
npm ci
npm run typecheck

# 2. 生成 4 周西雅图演示数据、编译单文件 docs/index.html 并运行全部测试
python3 scripts/build_demo.py
python3 -m unittest discover -s tests -v

# 3. 使用零依赖 CLI（个人真实厨房请加 --data-dir local_data）
PYTHONPATH=src python3 -m low_friction_meals status
PYTHONPATH=src python3 -m low_friction_meals pick --energy exhausted_5m --max-pans 1
PYTHONPATH=src python3 -m low_friction_meals restock
PYTHONPATH=src python3 -m low_friction_meals retro
PYTHONPATH=src python3 -m low_friction_meals verify
```

### 对接你自己的 `home-ledger-harness` 账本目录

```bash
PYTHONPATH=src python3 -m low_friction_meals import-ledger \
  --data-dir local_data \
  --ledger-dir /path/to/home-ledger-harness/data

PYTHONPATH=src python3 -m low_friction_meals restock \
  --data-dir local_data \
  --whitelist /path/to/home-ledger-harness/data/whitelist_prices.json
```

---

## 谁不适合使用本项目

- **想收藏 500+ 网页/短视频菜谱并排家庭日历** -> 请用 **Mealie**、**Tandoor Recipes**、**RecipeSage** 或 **Paprika 4**。
- **需要不碰终端和 Agent 就在超市手机端实时多人勾选同步** -> 请用 **AnyList** 或 **KitchenOwl**。
- **健身/减脂需要每日精确卡路里与宏量营养素配比** -> 请用 **Eat This Much**。
- **习惯扫码枪与克/毫升精确 FIFO 家庭库存管理** -> 请用 **Grocy** 或 **NoWaste**。

完整对比表与 2026 年底商业闭源服务停服背景见 [docs/COMPETITIVE_LANDSCAPE.md](./docs/COMPETITIVE_LANDSCAPE.md)。

## 开源协议

MIT — 详见 [`LICENSE`](./LICENSE)。
