---
title: "low-friction-meals：把私藏做菜视频接上自家冰箱的调度系统"
seoTitle: "low-friction-meals：私藏做菜视频与冰箱配菜系统"
description: "不再让 B站/YouTube 收藏夹吃灰：精选 207 道实操视频起步库（10 大纯食材 × 5 种做法形态正交 MECE）搭配批量 B站/YouTube 链接导入器，实时对齐自家冰箱余量，支持多分组个人收藏夹、空白自建厨房、手机灶台防息屏与 home-ledger-harness 小票同步。"
primaryQuery: "私藏做菜视频收藏夹 冰箱现有食材自动配菜"
searchIntent: project
relatedQueries: ["独居怎样建立低摩擦做饭系统", "B站做菜视频收藏夹吃灰怎么办", "手机灶台防息屏做菜笔记", "家庭冰箱库存与超市买菜清单", "home-ledger-harness 小票同步厨房"]
createdAt: 2026-12-14
updatedAt: 2026-12-17
locale: zh-CN
translationStatus: original
status: active
repositoryUrl: https://github.com/Liyuk/low-friction-meals
draft: true
tags: [open-source, coding-agent, python, typescript, cooking, everyday-life, systems, privacy]
translationKey: 2026/12/low-friction-meals
---

[GitHub 仓库](https://github.com/Liyuk/low-friction-meals) · [在线体验双语厨房看板](https://liyuk.github.io/low-friction-meals/) · [社区与博主拆解](./COMMUNITY_DISTILLATION.md) · [同类工具对比](./COMPETITIVE_LANDSCAPE.md) · [v2.3.0 发布说明](https://github.com/Liyuk/low-friction-meals/releases/tag/v2.3.0)

下班回家决定晚饭吃什么，卡住人的从来不是厨艺，而是开火前那一连串琐碎判断：打开视频收藏夹，里面躺着几十个 8 分钟教学，封面写着“神级下饭”，点开前根本不知道缺不缺那一勺豆瓣酱；真的系上围裙站在灶台边，手机隔半分钟自动息屏，湿着手还要划屏幕解锁、拖进度条找“生抽放几勺”；好不容易做顺手一次，隔两周再做又忘了上次到底是盐多还是糖少。拖过十分钟决定窗口，手就顺势点开了 \$22.50 一份的外卖。

四年前写《一个人吃饭的低摩擦系统》时，我先用文字把日常做饭减负的底线理顺：家里永远留几顿不用动脑的冷冻底牌，买菜只补真实缺口不靠想象，实在累了点外卖也不拿“不够自律”怪自己。后来写完家庭账本 [home-ledger-harness](https://github.com/Liyuk/home-ledger-harness)，超市小票已经有了 `$0.00` 对账后的结构化 JSON 明细，于是我在 `v1.0.0` 先搭起小票到冰箱库存的单向管道；在 `v2.0.0` 把大家真正每天打开的视频收藏夹接了进来；在 `v2.1.0` 补上**空白自建厨房**、**手机灶台防息屏模式**与**暖陶亚麻食谱质感重绘**；在 `v2.2.0` 上线多分组收藏夹后，我又在 **`v2.3.0`** 彻底重构了被指出“食材与菜品形态混杂、同菜重复较多”的分类法：把 `INGREDIENT_GROUPS` 收敛为严格正交的 **10 大纯主食材 × 5 种菜品形态**（彻底消除红烧牛肉面、玉米排骨汤归属冲突），去重并扩充出 **207 道实操视频起步库（Starter Pack）**，再把 **批量 B站/YouTube 链接导入器** 摆到首屏，让用户能把自己的收藏夹一键迁入这套冰箱配菜工作流。

## 从开源社区和五位博主里留三样、舍三样

动手扩写这套系统前，我拆了一轮 GitHub 上星标最高的做饭与菜谱仓库（`Anduin2017/HowToCook`、`cooklang/cookcli`、`eleven71/cunlv-menu`），以及下厨群里反复出现的五类抱怨。开源工具各自解决了一部分问题，但很多家庭厨房方案用两周就弃坑，原因往往不是功能太少，而是把日常做饭变成了精密 ERP 记账。

| 开源项目 | 最核心的长处 | `low-friction-meals` 直接吸收的设计 | 刻意不做的部分 |
|---|---|---|---|
| [`Anduin2017/HowToCook`](https://github.com/Anduin2017/HowToCook)（104.8k ★） | 用工程说明书写菜谱：固定拆成`原料`、`操作`、`附加内容`（防翻车提醒），还专门写《如何洗碗》《如何选择现在吃什么》 | 每道菜强制保留 **3 步短做法 + 1 句防翻车关键（`pitfall`）**，并把真实总耗时和洗锅数摆在最前面 | 不放需要逐篇翻阅的长篇 Markdown 正文；晚饭前不让人手动遍历目录 |
| [`cooklang/cookcli`](https://github.com/cooklang/cookcli)（1.5k ★） | 纯文本 `.cook` 语法标注 `@食材`、`#厨具` 与用量，配合 TOML 库存扣减 | 明确区分**主食材（`core_ingredients`）**和**厨房常备调料（`pantry_staples`）**，并单独追踪锅具数量（`0 / 1 / 2+`） | 不要求每次倒一勺生抽或 15 克盐都做精确克重/毫升扣减 |
| [`eleven71/cunlv-menu`](https://github.com/eleven71/cunlv-menu) | 把零散菜名归一化成标准食材词表（`ings_norm`），按冰箱存量给出三档配菜状态与默认打开的“常备调料我都有”开关 | 完整沿用 **`✅ 家里全齐` / `🟡 仅缺 1 样（附替代方案）` / `🔵 缺 2 样+`** 三档匹配，以及默认开启的常备调料假设（`assumeStaples`） | 不局限于单一博主语料，而是横向整合 5 位中外博主并支持用户自添 B 站 / YouTube 链接 |

具体落到下厨时的五个高摩擦点，系统只围绕这五件事做减法：

1. **收藏夹吃灰 → 三档实时配菜 + 3 步短做法**：每条私藏视频在入库时拆出主食材、常备调料、3 句话步骤和 1 句防翻车提醒。日常默认打开「常备调料默认都有（油盐糖酱醋淀粉葱姜蒜）」，不让你因为少半勺蚝油被卡在门口；真缺 1 样时直接给出替代建议（比如无郫县豆瓣酱可用黄豆酱加辣油，嫩豆腐先吸干水再下锅）。
2. **下班决策瘫痪 → 精力 × 洗锅上限硬限 3 道**：在「今晚吃啥」里只选两件事——今晚有多累（`累瘫 10 分钟 / 正常 20 分钟 / 周末认真做`）和最多愿意洗几口锅（`不用开火 0 锅 / 最多洗 1 口锅 / 2 口锅以上`）。后端 [`video_shelf.py`](https://github.com/Liyuk/low-friction-meals/blob/main/src/low_friction_meals/video_shelf.py) 和前端 [`engine.ts`](https://github.com/Liyuk/low-friction-meals/blob/main/web/src/engine.ts) 把推荐结果硬性截断在最多 3 道（`MAX_PICK_CHOICES = 3`），并把**快放坏的食材**与**家里全齐**的菜顶到最前面。
3. **洗锅焦虑 → 优先推 1 口锅与免开火底牌**：内置的 27 道精选视频里，有 24 道只需要 **1 口锅或 1 个平底锅**。选择 `0 锅` 时，界面直接给出不开火的酸奶水果或提示 1 口锅 8 分钟煮冷冻饺子、拉面的兜底入口。
4. **二次调味健忘 → 卡片级「我的手感笔记」**：每道菜都能随时写一句“少放半勺盐刚好”“番茄多炒出沙一分钟”，点击「做了这道菜」时也会顺手弹出一行输入框记录这次微调，直接写进浏览器 `localStorage`，并随收藏夹 JSON 一起导出备份。
5. **单身或两人食边角料腐烂 → 共享生鲜锚点与 3 天临期预警**：27 道菜刻意围绕葱、鸡蛋、番茄、土豆、上海青、豆腐等少数高频生鲜展开。冰箱里上海青剩 1 天或嫩豆腐剩 2 天时，不仅红标提示，还会把消耗它的菜自动加权排到第一名。

## 整体架构：从超市小票到灶台防息屏的一条本地流水线

整个项目分成 Python 3.12 确定性命令行核心（`src/low_friction_meals/`）和严格模式无框架 TypeScript 单文件前端（`web/src/` 编译进 `docs/index.html`）两层，两边共用同一套食材词表、三层库存规则和 `$0.00` 小票对账不变量。

```mermaid
flowchart LR
    A["home-ledger-harness Receipts & Whitelist JSON"] --> B["ledger_bridge.py / engine.ts ($0.00 Reconciliation & Line Dedup)"]
    B --> C["Local Kitchen State (Sample Demo or Blank Mode in localStorage)"]
    D["27 Curated Creator Videos (VERIFIED_VIDEO_URLS)"] --> E["ings_norm Fridge Matcher (assumeStaples + Substitutions)"]
    F["User Custom Bilibili / YouTube Videos"] --> E
    C --> E
    E --> G["Tonight Picker (Energy x Max Pans <= 3 Picks)"]
    E --> H["Video Recipe Shelf (Search, Creator Filter, JSON Export)"]
    C --> I["Store-Grouped Grocery Checklist (Costco / TJ's / Uwajimaya / QFC)"]
    G --> J["Mobile Stove Mode (390px Checklist, Step Timer & Screen Wake Lock)"]
    H --> J
    J --> K["Cooked It & Cooking Log (Stock Deduction + Personal Tweak Notes)"]
    K --> C
```

### 五位博主与三层库存：为什么这样组织菜谱与冰箱

很多人用传统菜谱工具失败，是因为把“周一吃咖喱牛腩、周二吃黑椒鸡胸”写死在周历里，周三加个班整周计划就崩盘，买回来的香菜和嫩豆腐跟着在角落烂掉。`low-friction-meals` 把库存按“心理阻力与腐烂速度”分成三层（[`inventory.py`](https://github.com/Liyuk/low-friction-meals/blob/main/src/low_friction_meals/inventory.py)）：

- **第 1 层 · 冷冻救急底牌（Tier 1 Zero-Thought Waterline）**：冷冻鸡肉煎饺、日式拉面鲜面条、即食饭碗。系统不只承认“实在累了吃速冻饺子很合理”，还给它设了一条家庭水位线（默认 `zero_thought_waterline = 4` 顿）。一旦跌破 4 顿，买菜清单会自动把它排到最高优先级。
- **第 2 层 · 日常模块化主菜（Tier 2 Modular Blocks）**：鸡蛋、豆腐、鸡腿肉、五花肉、米饭底、上海青、土豆等日常主力。库存不记克数，只用 **`够吃 (plenty) / 快没了 (low) / 没了 (out)`** 三档粗粒度开关，再配一个轻量保鲜窗口（`prep_window_days`）触发 3 天内优先消耗提示。
- **第 3 层 · 周末兴致菜（Tier 3 Weekend Cap）**：牛排、手工拉面礼盒、抹茶甜点这类占空间又容易忘在冰箱深处的冲动采购，由 `Tier3CapError` 硬性封顶在 **`tier3_max_items = 3`** 样以内——没吃完现有的一样，系统就不建议再往里囤。

在此之上，内置的 **27 道博主实操视频** 全部经过真实链接核验（在 `tests/test_video_shelf.py` 与 `tests/test_demo_and_web.py` 中用 `VERIFIED_VIDEO_URLS` 白名单强制校验，杜绝编造或失效视频 ID），分别代表五种互补的家庭灶台解法：

- **美食作家王刚（6 道）**：热锅凉油滑锅技巧与极快火候，包括生肉直接切薄片煸炒、省去 25 分钟煮肉锅的《生爆盐煎肉（免煮版）》，以及《蛋炒饭》《番茄炒蛋》《酸辣土豆丝》《青椒肉丝》《家常豆腐》。
- **小高姐 Magic Ingredients（5 道）**：把食品科学拆成家用可复制的细节，比如《番茄炒蛋（不出水嫩蛋版）》强调盐全撒在番茄上炒出汁、绝不放进生蛋液；《手残饼》《半烫面葱油饼》《油泼面》《蒜蓉香煎虾仁》把面食与海鲜的失败率压到最低。
- **老饭骨（5 道）**：《醋溜白菜》提前调好碗汁，下锅 60 秒快炒脆爽；周末可批量备菜的《西红柿炖牛腩》《老北京炸酱面》《炒红烧肉》《鱼香肉丝》适合周六炖一锅、周中直接配饭或拌面。
- **村驴（5 道）**：专门照顾火力偏小的家用小灶，核心绝活是**关火余温爆香蒜末**（防止热油秒糊发苦）和“一锅包菜不超过 400 克”，覆盖《手撕包菜》《酸辣土豆丝（余温爆香版）》《辣椒炒肉》《家常黄焖鸡》和一次熬一罐能吃一周的《葱油拌面》。
- **J. Kenji López-Alt（6 道）**：第一视角夜宵科学，《深夜升级版泡面》提前 30–45 秒离火靠余温泡弹面条；《12 分钟黑胡椒芝士意面》靠离火加奶酪和煮面水乳化不结块；外加《单锅翻折鸡蛋三明治》《冰箱清库存蛋炒饭》《一盘烤鸡腿土豆》《15 分钟快手辣肉酱》。

## 跳出虚拟演示：空白自建模式、暖陶亚麻重绘与手机灶台模式（`v2.1.0`）

`v2.0.0` 发布后，我在真实手机浏览器里试用了几天，立刻发现两个阻断日常使用的硬伤：第一，打开网页默认满屏都是西雅图的演示冰箱和 28 天账本记录，还有 `4 周演示账本 (2026-12-14)`、`Seed`、`Zero external CDN` 这类偏工程视角的顶栏标签，普通人打开时很难第一眼觉得“这是我自己的厨房”；第二，视觉上沿用了 `home-ledger-harness` 的蓝白金融风，看着像记账后台而不像灶台边的家常菜谱，且在 390px 宽的手机上做菜时文字偏小、勾选不方便、屏幕还会动不动息屏。

`v2.1.0` 重点把这三件事彻底改透：

### 1. 一键清空演示，切换「我自己的空白厨房」

在页面顶部的工作区栏中，任何时候都可以点击显眼的 **「开始我自己的厨房（清空演示） / Start My Own Kitchen (Blank Mode)」**，或随时点 **「恢复示例厨房 / Load Sample Kitchen」** 切回参考数据：

- 点进空白模式后，系统会立刻清空西雅图示例冰箱的 20 多样食材、小票记录与 28 天流水账，但**完整保留全部 27 道博主精选视频**，以及你自己星标的菜谱、手写的手感笔记和自添 B 站 / YouTube 视频。
- 在「1. 今晚吃啥」和「3. 冰箱与买菜」中，空白厨房会直接展开常用食材一键点选条（鸡蛋、番茄、隔夜熟米饭、豆腐、上海青、土豆、五花肉、鸡腿肉、面条、冷冻煎饺等）以及完整自定义食材表单（支持绑定对应视频配菜标签与保鲜天数），所有数据通过 `lfm_kitchen_workspace_v21` 实时保存在本地 `localStorage` 里，刷新浏览器也不会丢失。

### 2. 暖陶亚麻家庭食谱质感（Ceramic & Linen）

在 [`web/styles.css`](https://github.com/Liyuk/low-friction-meals/blob/main/web/styles.css) 与 [`web/themes.css`](https://github.com/Liyuk/low-friction-meals/blob/main/web/themes.css) 里，我彻底换掉了冷灰蓝的 SaaS 仪表盘外观：

- 默认外观定为 **Ceramic & Linen**：亚麻纸底色（`#FAF5EE`）、暖白陶瓷卡片（`#FFFDF9`）、铸铁炭黑正文（`#292524`）、番茄赤陶主色（`#C94A32`）与罗勒橄榄绿（`#486B43`）。
- 菜名标题和面板标题改用衬线体排版（`--font-serif`），卡片内部用虚线食谱分割线隔开主料、做法和底部操作区，第一顺位推荐卡顶部加了一条赤陶书签边，彻底去掉了工程风顶栏徽标。
- 外观切换保留三套纯厨房主题：`Ceramic & Linen`、`Sage Parchment`（鼠尾草羊皮纸）和 `Cast-Iron Dark`（铸铁暗夜灶台模式）。

### 3. 手机灶台模式（Mobile Stove Mode）+ 浏览器防息屏（Wake Lock）

在「今晚吃啥」和「视频收藏夹」的**每一张菜谱卡片**上，现在都有一个 **`🍳 灶台模式 / Stove Mode`** 按钮（[`web/src/stove.ts`](https://github.com/Liyuk/low-friction-meals/blob/main/web/src/stove.ts)）。点开后会弹出专门面向 **390px 手机屏幕、一臂距离站灶台** 优化的全屏操作层：

- **高对比大号字体与单手大热区勾选**：24px 衬线菜名、17px 备菜清单行、18px 做法步骤卡，每个勾选按钮最小高度 50–60px，湿手单手就能点。缺货食材会直接在行内提示替代做法；点掉第 1 步后，第 2 步会自动高亮成当前待做步骤。
- **内嵌灶台倒计时器**：顶部铸铁深色计时条预设 `1m / 3m / 5m / 10m` 一键定时与 `开始 / 暂停 / 归零`，倒计时归零时触发温和三音阶 Web Audio 提示音并弹出提醒（在无声音权限或无头浏览器环境安全降级）。
- **Screen Wake Lock 防息屏开关**：打开灶台模式时主动请求 `navigator.wakeLock?.request('screen')`，并在页面从后台切回前台时自动重新申请。顶部状态栏清晰显示当前状态——支持并锁定成功时显示 **`🔆 防息屏已开启 / Screen Kept Awake`**，手动关闭时显示 **`🌙 防息屏已关闭`**，遇到不支持该 API 的旧版浏览器或非 HTTPS 本地打开场景时优雅降级提示 **`📱 暂不支持防息屏（请手动常亮）`**，绝不抛出未捕获异常。

## 直连 `home-ledger-harness` 超市小票与按店买菜清单

平时逛完 Costco、Trader Joe's 或 Uwajimaya 回家，不需要再对着手机重录一遍买菜库存。[`ledger_bridge.py`](https://github.com/Liyuk/low-friction-meals/blob/main/src/low_friction_meals/ledger_bridge.py) 与浏览器端 [`engine.ts`](https://github.com/Liyuk/low-friction-meals/blob/main/web/src/engine.ts) 直接消费 `home-ledger-harness` 生成的月度小票 JSON 与 `whitelist_prices.json`：

- **`$0.00` 对账与脏单过滤**：导入前强制校验 `round(sum(items.line_total) + tax + tip, 2) == round(total, 2)`（容忍 `±$0.01` 多税率分摊误差）；遇到同日买退抵消的 `cancelled_pair`、跨月退款 `special_excluded` 或外食小票 `daily_dining`，自动跳过绝不污染冰箱存量。
- **幂等行级去重**：每一条入库商品都会按 `(receipt_id, line_idx)` 记录进 `ingested_receipts`。同一张小票在命令行或浏览器里重复点击导入多少次，第二次都会原样跳过全部已入库行，冷冻救急顿数绝不会翻倍。
- **按常买低价店分组列买菜清单**：当冷冻救急跌破水位线或主菜库存为 `low | out` 时，[`compute_restock_checklist`](https://github.com/Liyuk/low-friction-meals/blob/main/src/low_friction_meals/inventory.py) 会反查 `whitelist_prices.json`，按 `Trader Joe's (Ballard)`、`Uwajimaya (Seattle)`、`Costco (Seattle)`、`QFC / Kroger` 归组，附上平时实付参考价和跨店差价提醒，并支持勾选进度本地留存和一键复制 Markdown 清单出门。

## 4 周西雅图合成演示实测（`Seed = 20261214`）

为了在不暴露个人真实地址与小票的前提下把整套链路跑通并放进仓库 CI，[`demo_gen.py`](https://github.com/Liyuk/low-friction-meals/blob/main/src/low_friction_meals/demo_gen.py) 用固定随机种子 `20261214` 生成了虚拟两人家庭（Jordan & Taylor，西雅图 Ballard / Eastside）从 `2026-11-17` 到 `2026-12-14` 的 4 周数据（6 张已完成 `$0.00` 对账的小票、12 个模块化餐块模板与 28 天做饭流水账）：

- **初始状态快照（`2026-12-14`）**：第 1 层冷冻救急仅剩 **3 顿**（1 袋拉面剩 1 顿 + 1 袋鸡肉煎饺剩 2 顿），低于 4 顿水位线，系统自动把这两样排进买菜清单最前面；第 2 层有 **5 样食材处于 3 天内临期预警**（上海青苗剩 1 天、超嫩有机豆腐剩 2 天、预留熟米饭底剩 2 天、土豆与鸡腿肉剩 2 天）；第 3 层周末想吃保留 **2/3**（肋眼牛排与抹茶点心，未触发 `Tier3CapError`）。
- **四周做饭花费对照**：28 天流水账里共记下 26 顿在家自己做、2 顿实在太累点外卖休息（不计入破戒惩罚）；在家自己做平均每顿食材成本 **\$3.47**，对比西雅图外食外卖参考基准 **\$22.50/顿**，4 周合计约省下 **\$494.88**。
- **小票一键补库实测**：在「3. 冰箱与买菜」点击 **「载入 TJ’s 补货小票（冷冻救急 3→9 顿）」** 后再点导入，5 条生鲜与速食行立刻入库，顶栏冷冻救急状态瞬间从 `3 顿` 恢复到 `9 顿`；紧接着再次点击导入，界面确认 **「重复小票已自动跳过 5 行（不会重复入库）」**。

### 1. 今晚吃啥：暖陶亚麻看板、空白厨房入口与 Top 3 匹配（`?tab=tonight&lang=zh`）

![今晚吃啥中文界面截图，展示 Ceramic & Linen 暖陶亚麻配色、空白厨房切换按钮、冷冻救急与临期食材提示，以及按精力与洗锅数筛出的 3 道家里全齐视频菜谱](./screenshots/hero-zh.webp)

### 2. 私藏做菜视频收藏夹：27 道博主菜谱、手感笔记与灶台模式入口（`?tab=videos&lang=zh`）

![私藏做菜视频收藏夹截图，展示按博主筛选、家里全齐状态标签、3 步做法、防翻车关键、我的手感笔记与每张卡片上的灶台模式按钮](./screenshots/video-shelf.webp)

### 3. 手机灶台模式（`390×844` 实机视口）：防息屏状态、3 分钟计时器与单手大热区勾选

![手机灶台模式 390x844 截图，展示顶部防息屏状态指示、高对比深色倒计时器、湿手单手勾选的备菜清单与高亮待做步骤](./screenshots/mobile-stove.webp)

### 4. 冰箱、买菜清单与 `home-ledger-harness` 小票幂等同步（`?tab=fridge&lang=zh`）

![冰箱与买菜标签页截图，展示导入 home-ledger-harness 超市小票后冷冻救急从 3 顿恢复到 9 顿并自动跳过 5 行重复小票](./screenshots/fridge-ledger.webp)

## 和现有开源菜谱库、商业买菜 App 怎么选

动手写之前，我在 [`docs/COMPETITIVE_LANDSCAPE.md`](./COMPETITIVE_LANDSCAPE.md) 里核对了 2026 年 12 月主流开源项目与商业产品的仓库指标、协议与收费结构（包含 2026 年第四季度商业餐单 App 关停潮：**Mealime** 于 2026-10-21 停止独立运营、**Ollie** 于 2026-11-06 关停、**PlateJoy** 于 2025 年关停——这进一步说明把家庭厨房和菜谱数据锁在纯本地 JSON 与离线单文件 HTML 里的重要性）：

| 项目 / 产品 | 协议与价格（2026-12） | 核验规模 | 核心定位 | 部署与运维门槛 | 隐私边界 | 真实优势 | 主要局限 |
|---|---|---|---|---|---|---|---|
| **Mealie** | **AGPL-3.0** 开源自托管 | **14,161 ★**（`v3.33.0`） | 全家菜谱库、日历排餐与购物清单 | 中：Docker Compose + SQLite / Postgres | 100% 自托管数据库 | 网页菜谱抓取极强，35+ 语言，REST API 完整 | 无原生冰箱库存分层，不按精力与洗锅数做决策减负 |
| **Grocy** | **MIT** 开源自托管 | **9,756 ★**（`v4.7.1`） | “冰箱之外的家庭 ERP”（库存、家务、电池） | 中：PHP 8.5 + SQLite / Docker | 100% 自托管 SQLite | 最完整的最小库存、保质期与菜谱“到期优先分” | 强依赖扫码和克重精细记账，普通人第二周极易放弃 |
| **Tandoor Recipes** | **AGPL-3.0 + Commons Clause**；SaaS `€1.99–€4.99/mo` | **8,776 ★**（`2.7.9`） | 高阶菜谱数据库、分量缩放与排餐 | 中高：Django + Postgres + Vue 容器 | 自托管 Postgres 或官方云 | 分量动态缩放、采购合并、可接 LiteLLM | 含商用限制条款；运维较重；面向全量长菜谱管理 |
| **KitchenOwl** | **AGPL-3.0** 开源自托管 | **3,929 ★**（`v0.9.1`） | 家庭共享买菜清单、菜谱与简易记账 | 中：Flask + Flutter 全端 + Docker | 100% 自托管 + 移动离线缓存 | 开源阵营里最好的手机端多人实时买菜体验 | 无三层库存与小票 SKU 对账；总价账目缺少单价锚点 |
| **Paprika 4** | 闭源 SaaS；免费（≤50 菜谱）/ **`\$14.99/yr`** | App Store **4.9★**（54k+ 评分） | 跨平台原生菜谱盒、买菜清单与烹饪模式 | 零服务端（全平台原生 App） | 闭源 `Paprika Cloud Sync` | 原生手感极佳、按超市过道分区的清单、离线烹饪模式 | 手工维护储藏室，没有小票导入或按精力/锅数过滤 |
| **AnyList** | 闭源 SaaS；免费 / **`\$9.99–\$14.99/yr`** | 买菜清单品类头部 | 多人实时同步买菜清单 + 菜谱盒 | 零服务端（iOS/Android/Mac/Web） | 闭源云同步 | 夫妻/室友进超市实时划掉清单的行业标杆 | 没有冰箱存量与临期过期提醒 |
| **Eat This Much** | 闭源 SaaS；免费（1 天）/ **`\$5/mo`** | 600 万+ 规划用户 | 自动按热量与宏量营养素排餐 | 零服务端（托管 Web / App） | 闭源美国云端服务 | 健身减脂人群一键生成达标配餐极其省事 | 英文菜谱为主，热衷卡路里表格，不像真人下厨 |
| **Samsung Food** | 闭源 SaaS；免费 / **Food+ `\$6.99/mo`** | **4.8★**（双平台应用商店） | 社交菜谱社区、三星冰箱联动与 AI 排餐 | 零服务端 + 生态硬件 | 闭源三星账号生态 | 免费海量菜谱、浏览器插件抓取强 | 脱离三星硬件后库存全靠手填，无小票 SKU 同步 |
| **`low-friction-meals`** | **MIT** 开源免费 | **`v2.2.0`** | **三层冰箱库存 + 104 道 MECE 分类视频 + 多分组收藏夹 + 灶台模式 + 小票同步** | **零服务端**：Python 3.12 标准库 + 离线单文件 `docs/index.html` | **100% 本地**：`localStorage` + gitignored `local_data/` | 9 类 MECE 食材分类、多分组收藏夹、防息屏灶台模式、`$0.00` 小票零重录、硬限 ≤3 项 | 刻意不做 500 篇网页菜谱爬虫、卡路里计算和多人云端同步 |

如果你明确需要下面这几类能力，直接选上面更专业的工具会省事得多：

- 想收藏 **500+ 篇长图文网页菜谱**、管理家族食谱书并多人浏览 → 选 **Mealie**、**Tandoor Recipes** 或 **Paprika 4**。
- 需要家里几口人在不同手机上**实时同步同一张超市购物清单** → 选 **AnyList** 或 **KitchenOwl**。
- 健身备赛阶段需要精确到克的**热量缺口与宏量营养素计算** → 选 **Eat This Much**。
- 想做带条形码扫描、精确到克与毫升的**家庭仓储与耗材全量盘点** → 选 **Grocy**。

## 极薄技术栈与刻意划定的边界

和 `home-ledger-harness` 一样，这个项目故意把依赖压到极限，避免半年后自己回头改一行代码时被依赖升级和容器配置劝退：

1. **后端零第三方依赖**：[`src/low_friction_meals/`](https://github.com/Liyuk/low-friction-meals/tree/main/src/low_friction_meals) 下 `inventory.py`、`planner.py`、`video_shelf.py`、`ledger_bridge.py`、`demo_gen.py` 和 `cli.py` 全部只用 **Python 3.12 标准库**，克隆后无需 `pip install` 就能跑全部单元测试和命令行工具（`python3 -m low_friction_meals verify`）。
2. **前端严格模式、无框架、零 CDN**：[`package.json`](https://github.com/Liyuk/low-friction-meals/blob/main/package.json) 里只有 `typescript` 一个开发依赖，[`tsconfig.json`](https://github.com/Liyuk/low-friction-meals/blob/main/tsconfig.json) 开启 `strict: true`、`noImplicitAny: true`、`noUnusedLocals: true` 与 `noUnusedParameters: true`。[`scripts/build_demo.py`](https://github.com/Liyuk/low-friction-meals/blob/main/scripts/build_demo.py) 把编译后的 JS 与暖陶亚麻 CSS 内联打进单个 `docs/index.html`，双击本地打开或托管在 GitHub Pages 上都能在完全离线环境下运行。
3. **AI Coding Agent 友好（`AGENTS.md` + `SKILL.md`）**：真正的个人厨房 JSON 目录（`local_data/`、`data/`、`inbox/`）默认在 `.gitignore` 里与代码仓库隔离。你可以一边把浏览器当做灶台边随手用的食谱看板，一边在终端里让身边的 Coding Agent 读一遍 `AGENTS.md`，用一句自然语言把 `home-ledger-harness` 的新小票同步进 `--data-dir local_data`、处理新增的 `unmapped_skus` 或运行每周 5 分钟不内疚复盘。

仓库以 MIT 协议开源，现已更新至 **`v2.2.0`**（104 道经过真实链接核验的视频菜谱、9 大 MECE 主食材分类格与多分组个人收藏夹）。你可以直接打开 [在线双语厨房看板](https://liyuk.github.io/low-friction-meals/) 点击 **「开始我自己的厨房（清空演示）」** 试着点几样手边的食材、在手机上开一轮「灶台模式」，或者克隆仓库把你最常看的那几个 B 站 / YouTube 菜谱视频加进来；如果遇到好菜谱想分享，也可以直接用仓库里的 [Video Recipe Submission 模板](https://github.com/Liyuk/low-friction-meals/issues/new?template=submit-cooking-video.yml) 提一条 Issue。
