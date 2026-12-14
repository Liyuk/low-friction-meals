---
title: "low-friction-meals：不用菜谱的低摩擦三层厨房调度系统"
seoTitle: "low-friction-meals：三层库存与小票同步做饭系统"
description: "本地优先的三层厨房库存与模块化备餐系统：按精力与洗锅数量选出 2–3 个不靠意志力的晚餐选项，直连 home-ledger-harness 超市小票并输出门店补货清单。"
primaryQuery: "低摩擦日常做饭 厨房三层库存与小票同步"
searchIntent: project
relatedQueries: ["不用菜谱的日常做饭系统", "家庭厨房库存与补货清单", "AI Agent 本地饮食管理", "开源食谱与库存管理工具对比"]
createdAt: 2026-12-14
locale: zh-CN
translationStatus: original
status: active
repositoryUrl: https://github.com/Liyuk/low-friction-meals
draft: true
tags: [open-source, coding-agent, python, typescript, cooking, everyday-life, systems]
translationKey: 2026/12/low-friction-meals
---

[GitHub 仓库](https://github.com/Liyuk/low-friction-meals) · [在线体验 4 周西雅图合成 Demo](https://liyuk.github.io/low-friction-meals/) · [竞品对比矩阵](./COMPETITIVE_LANDSCAPE.md) · [v1.0.0 发布说明](https://github.com/Liyuk/low-friction-meals/releases/tag/v1.0.0)

下班回家决定晚饭吃什么，往往在开火前就失败了。你得同时回忆冰箱里剩什么菜、估算切配时间、判断今晚愿不愿意洗两口锅，还得在几十道收藏菜谱里挑出刚好不缺配料的那一道。剩余注意力不够用的时候，大脑只会顺理成章地滑向“算了，点外卖”。

四年前写《一个人吃饭的低摩擦系统》时，我只是把做法整理成了文字：库存分三层、日常靠四个固定模块而不是食谱、补货先看家里还有几顿不动脑的饭。前段时间做了本地账本 [home-ledger-harness](https://github.com/Liyuk/home-ledger-harness)，超市小票里的每一行 SKU 和常买白名单价格都已经结构化落盘。既然小票早就扫过一遍了，厨房库存就不该再靠手敲或条形码重录一遍——于是有了 [low-friction-meals](https://github.com/Liyuk/low-friction-meals)。

## 为什么食谱网站和冰箱 ERP 都撑不过第二周

准备动手写代码前，我先对照 2026 年 12 月的开源项目和商业产品看了一圈，发现现成方案基本卡在两个极端：

1. **重流程的冰箱 ERP 管得太细，疲惫时根本不想维护。** 像 **Grocy**（MIT，约 9.8k Stars）这类家庭库存 ERP，连调味品克数、条形码批次和保质期都要逐笔入库和扣减。工业级账目在超市大采购当天还能坚持，到了加班的周三晚上，少记两颗鸡蛋整个账就歪了，过两周人们自然放弃。
2. **食谱管理器默认“按完整菜谱做饭”，不考虑今晚剩多少精力。** **Mealie**（AGPL-3.0，约 14.2k Stars，FastAPI + Vue + Docker）没有原生的厨房实物库存模块；**Tandoor Recipes**（AGPL-3.0 + Commons Clause，约 8.8k Stars）依赖 Django 和 PostgreSQL，长处是菜谱倍率换算；**KitchenOwl**（AGPL-3.0，约 3.9k Stars）移动端体验很好，但只记录家庭共享账单总额，拿不到小票里的商品明细和单价。商业产品这边，连 **Mealime**（2026 年 10 月 21 日停服并入零售商 App）和 **Ollie**（2026 年 11 月 6 日关停）都在两个月内接连退出——把每日三餐的记录和清单托管在风险投资或商超云端，本身就是一条脆弱的依赖。

这两类工具对“一个人或两个人每天怎么顺手把饭做了”都缺少几条硬约束：库存不需要精确到克，但必须分出兜底和折腾；菜单不该列出几十个选项，而要按当下精力和洗锅容忍度收口到最多两三个；补货清单也应该直接复用意愿清单里的门店分工和常态基准价，而不是出门前重新手抄。

## 架构设计：三层库存、四个模块与小票单向桥接

整套系统故意压得很薄：后端全量使用 **Python 3.12 标准库**（零外部 pip 依赖），前端用**严格模式、无框架的 TypeScript** 打包成单个零 CDN 的离线 `docs/index.html`，平时配合 `AGENTS.md` 和 `SKILL.md` 让手头的 AI Coding Agent 当厨房管理员。

```mermaid
flowchart LR
    A["home-ledger-harness Receipts & Whitelist JSON"] --> B["ledger_bridge.py ($0.00 Gate & Idempotent Dedup)"]
    B --> C["3-Tier Pantry State (Tier 1 Waterline / Tier 2 Blocks / Tier 3 Cap)"]
    C --> D["planner.py (Energy x Max Pans Router, Cap <= 3 Picks)"]
    D --> E["Cooked This Deduction & Prep-Chain Base"]
    E --> C
    C --> F["Waterline Restock Checklist (Store-Grouped Whitelist Anchors)"]
    E --> G["5-Min Anti-Guilt Retro & Home vs Takeout Delta"]
    C & D & F & G --> H["Single-File Static TS Dashboard (docs/index.html)"]
```

这个架构里有四处明确往简单处取舍的边界：

1. **三层粗粒度库存（[`inventory.py`](https://github.com/Liyuk/low-friction-meals/blob/main/src/low_friction_meals/inventory.py)）**：
   - **第 1 层（零思考兜底）**：冷冻煎饺、日式拉面、速食汤碗。不记克数，只算总计 **`zero_thought_meals_remaining`**，盯住家庭设定的安全水位线（默认 `>= 4` 顿）。低于水位线时，补货清单会把它排在所有买菜项最前面。
   - **第 2 层（可组合基础件）**：大米、面食、鸡蛋、豆腐、快手叶菜、酱油味噌。只用 `plenty | low | out` 三档粗状态加轻量 `prep_window_days` 提醒（例如上海青 `4` 天、嫩豆腐 `7` 天），快过期时自动标出抢救信号。
   - **第 3 层（周末兴致上限）**：牛排、烘焙点心这类周末菜强制加上 **`tier3_max_items` 硬上限**（默认最多 `3` 样）。超过上限直接由 `Tier3CapError` 拦住，省得一时兴起买回来在冰箱角落放到发霉。
2. **用 4 类模块替代 500 份食谱（[`planner.py`](https://github.com/Liyuk/low-friction-meals/blob/main/src/low_friction_meals/planner.py)）**：
   系统不存步骤繁琐的传统菜谱，只建四类日常模块：`One-Pot`（一锅完成）、`Base + Topping`（主食加配料）、`Freezer Rescue`（冷冻兜底）和 `Fridge Sweep`（清冰箱扫荡）。选餐时只看两个真实约束——**当前精力**（`Exhausted 5-min` / `Normal 15-min` / `Weekend 40-min`）和**洗锅容忍度**（`0` / `1` / `2+` 口锅），并把快过期的第 2 层蔬菜和前一天多备的米饭底（`Prep Chain`）往上推。**结果硬性截断在最多 3 个选项**，防止“选择多到懒得做”。
3. **100% 兼容 `home-ledger-harness` 的幂等小票桥接（[`ledger_bridge.py`](https://github.com/Liyuk/low-friction-meals/blob/main/src/low_friction_meals/ledger_bridge.py)）**：
   直接读取 `home-ledger-harness` 已经过 `$0.00` 对平的月度小票 JSON（校验 `status == "active"` 与 `scope == "daily_grocery"`，自动剔除退货抵消单 `cancelled_pair` 和外食小票 `daily_dining`）。每条商品按 `(receipt_id, line_idx)` 去重，反复重跑不会重复加库存；8 类生鲜食品和关键词映射进第 1/2/3 层并折算真实每顿单价，未识别的新品进 `unmapped_skus` 队列等 Agent 补充一条规则即可。补货清单则直接关联 `whitelist_prices.json` 的 `best_buy_store` 和常态基准价。
4. **反自责的低配兜底与 5 分钟复盘**：
   连续两天吃第 1 层冷冻饺子或直接点外卖，在日志里被记为合法的 `is_low_spec_mode: true`，不会扣分也不打断连续性。每周复盘只回答三件事：最常吃哪几个模块、哪些食材浪费了（建议改买小包装，比如把 Costco 1lb 菠菜盒换成 Trader Joe's 6oz 小袋，而不是责怪自律不够）、哪一步让人最不想动手。

## 4 周西雅图合成数据实测（`Seed = 20261214`）

为了把这套调度从下单、吃掉、快过期抢救到小票补回水位线的闭环跑完整，仓库内置了可复现的 4 周西雅图演示数据集（`2026-11-17` 至 `2026-12-14`，固定种子 `Seed = 20261214`，0% 个人真实数据）。

### 1. 今晚吃什么（精力 × 洗锅路由 + 5 分钟复盘）

![Low-Friction Meals 今晚选择器截图，展示第 1 层 3/4 水位线警告、Exhausted 5-min 精简后的 3 个低摩擦选项以及快过期抢救标签](./screenshots/hero.webp)

切到 `Exhausted 5-min` + `1 pan` 时，看板只给出 3 个马上能开工的组合：排前两位的是免切配的 `5-Min Ramen + Egg & Greens`（`$3.69/餐`）和 `Crispy Chicken Gyoza Rescue`（`$1.47/餐`），第三个是顺手救下 1 天后过期的上海青与嫩豆腐的 `Fridge-Sweep Tofu & Mushroom Miso Pot`（`$2.96/餐`）。点一下 `Cooked This` 就会扣减对应份数并写入复盘日志；4 周跑下来，26 顿居家模块餐均价 `$3.47/餐`，对比西雅图外卖基准 `$22.50/餐` 省下约 `$494.78`，中间夹杂的 8 次低配夜（冷冻兜底或外食）全部平稳接住。

### 2. 水位线触发的按门店补货清单

![Low-Friction Meals 水位线补货清单截图，展示按 Trader Joe's、Uwajimaya、Costco 与 QFC 分组的缺口商品及 whitelist_prices.json 基准价格](./screenshots/waterline-restock.webp)

截至 12 月 14 日第 1 层兜底餐只剩 `3/4` 顿，因此清单把 Trader Joe's 的冷冻鸡肉煎饺（`$3.49 / 袋`）和 Uwajimaya 的日式拉面（`$3.99 / 袋`）标为最高优先级 `P1 · Tier-1 Waterline Rescue`，随后才列出低库存或用完的第 2 层基础件（例如 TJ's `$0.99 / 袋` 有机胡萝卜、Uwajimaya `$1.69 / 盒` 有机嫩豆腐、Costco `$5.89 / 盒` 蓝莓），同时标出勾选该食材能解锁多少个做饭模块。浏览器端用 `localStorage` 保存勾选进度，出门前可一键复制未买清单。

### 3. 浏览器内直连 `home-ledger-harness` 幂等入库

![Low-Friction Meals 小票桥接标签页截图，展示直接导入 home-ledger-harness JSON 小票后第 1 层水位线从 3 跃升至 9 顿并附带逐行单价溯源](./screenshots/ledger-bridge.webp)

在 Tab 4 里贴入一张刚对好账的 `home-ledger-harness` 12 月 14 日小票（`SEA_202612_LIVE_BRIDGE.jpg`，包含煎饺、鲜拉面、希腊酸奶、酸种面包和胡萝卜，合计 `$17.75`），点击运行后，第 1 层水位线实时从 `3` 跳回 `9/4`（顶栏变为绿色 `OK`）；如果手抖再点一次导入，桥接层会识别 `(receipt_id, line_idx)` 并返回 `0` 新增、`5` 条重复跳过。

## 诚实的边界：谁不该用这个工具

这个项目的取舍同样清楚，以下场景请直接选更合适的现成工具：

- **需要收藏 500+ 网页/视频菜谱并排家庭日历**：用 **Mealie**、**Tandoor Recipes**、**RecipeSage** 或 **Paprika 4**。
- **同住多人需要不碰命令行、不装 Agent 就在超市手机端实时同步买菜勾选**：用 **AnyList** 或 **KitchenOwl**（自带原生移动端和离线缓存）。
- **健身/减脂人群需要每天按热量和三大营养素配比自动排菜单**：用 **Eat This Much**。
- **习惯扫码枪、精确克重 FIFO 和家务积分的硬核管家**：用 **Grocy** 或 **NoWaste**。
- **不想维护任何本地 JSON 文件，只想要现成云端账号**：用 **Pantry Persona** 或 **Cooklist**。

如果你本来就已经把本地小票交给 `home-ledger-harness` 或 AI Coding Agent 整理，不想为了记两把青菜再起一套 Postgres 容器，也不想在下班最累的时候面对一屏幕 20 个步骤的菜谱，这个单文件 + 标准库的轻量系统刚好够用。
