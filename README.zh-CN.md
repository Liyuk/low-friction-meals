# 🍳 今晚吃啥 · 不动脑厨房（`low-friction-meals`）

**下班累到不想动脑？选一下今晚有多累、最多愿意洗几口锅，立刻从你收藏的 27 道博主做菜视频里挑出「冰箱现有食材就能做」的 ≤3 道菜——不用纠结、不买一堆新菜，还能一键甩给对象/室友翻牌，或生成小红书/朋友圈 3:4 菜单海报图。**

> 👉 **[立即打开网页版（手机电脑零安装 · 打开即用 · 100% 本地离线）](https://liyuk.github.io/low-friction-meals/)**

[简体中文](./README.zh-CN.md) · [English](./README.md) · [转发与种草文案包](./docs/SHARE_KIT.md) · [项目故事](./docs/PROJECT_STORY.md)

---

## 为什么大家每天都在用它？

### 1. 3 秒搞定「今晚吃啥」：精力 × 洗锅数 × 10 秒配冰箱
下班回家最怕的不是不会做，而是面对几十个“收藏从未停止”的视频不知道先做哪个。
- 只选两件事：**今晚有多累**（`累瘫 10 分钟 / 正常 20 分钟 / 周末慢慢做`）+ **最多洗几口锅**（`0 锅 / 1 口锅 / 2 锅+`）。
- 点一下 **「⚡ 10秒配我的冰箱」** 勾选家里现有的几样菜，或者直接点**快放坏的食材**（例如还剩 1 天的上海青、老豆腐）。
- 界面永远**只给你 ≤3 个最顺手的选项**，选择困难症还可以点 **「🎲 盲抽 1 道」**；实在累到不想开火，底部直接备好冷冻煎饺/拉面和外卖休息夜兜底。

![今晚吃啥中文界面](docs/screenshots/hero-zh.webp)

### 2. 一键「📤 甩给 TA 选」+ 生成 3:4 高清菜单卡
解决情侣、夫妻、合租室友每天灵魂拷问 *“今晚吃什么？——随便”*：
- **两人点菜链接（`#menu=`）**：点一下 **「甩给 TA 选」**，把这 2–3 道候选菜打包成纯前端链接发进微信。对方点开不用登录、不用装 App，直接点 **「✓ 就吃这道！复制回执发给 TA」** 就能回传。
- **3:4 竖版 PNG 菜单卡**：浏览器本地直接渲染 1080×1440 暖纸风海报图（支持「今日翻牌菜单」和「我的下班保命菜谱 TOP 榜」），长按保存就能发小红书、即刻或朋友圈。

### 3. 27 道真博主视频收藏夹 + 手感笔记 + 微信买菜清单
收录 **美食作家王刚、小高姐 Magic Ingredients、老饭骨、村驴、J. Kenji López-Alt** 共 27 道高频家常菜（全部使用经过核验的真实视频链接）：
- 实时标出 **`✅ 家里全齐` / `🟡 仅缺 1 样（附手边替代）` / `🔵 缺 2 样+`**，默认油盐糖酱醋葱姜蒜常备调料都有，不被半勺蚝油挡在门外。
- 每张卡片自带 **3 步短做法 + 一句防翻车提醒 + 可编辑的「我的手感笔记」**（如 *“少放半勺盐刚好”*），也能自己粘贴 B 站 / YouTube 链接添菜。
- 在 **「🧊 我家冰箱」** 里一眼看清快放坏的菜、冷冻救急还剩几顿，以及按超市分好、可一键复制发微信的买菜清单。

![私藏做菜视频收藏夹截图](docs/screenshots/video-shelf.webp)

![冰箱买菜与小票导入截图](docs/screenshots/fridge-ledger.webp)

---

## 开发者与进阶用法（For Developers）

[![Release v2.1.0](https://img.shields.io/badge/Release-v2.1.0-111827?style=flat-square)](https://github.com/Liyuk/low-friction-meals/releases/tag/v2.1.0)
[![Python 3.12 Stdlib](https://img.shields.io/badge/Python_3.12-Stdlib_Only-047857?style=flat-square)](#开发者与进阶用法for-developers)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict_Zero--CDN-3178c6?style=flat-square)](#开发者与进阶用法for-developers)
[![MIT License](https://img.shields.io/badge/License-MIT-6d28d9?style=flat-square)](./LICENSE)

- **零外部运行时依赖**：后端全部基于 Python 3.12 标准库；前端采用严格模式无框架 TypeScript，编译为单个零 CDN 离线文件 `docs/index.html`。
- **直连 `home-ledger-harness` 超市小票**：在「我家冰箱 → ⚙️ 高级工具」或 CLI 中导入符合 `receipt.schema.json` 的小票 JSON，强制执行 `$0.00` 对账校验、自动跳过退货单与外食单，并按 `(receipt_id, line_idx)` 幂等去重入库。

```bash
git clone https://github.com/Liyuk/low-friction-meals.git
cd low-friction-meals

# 1. 前端类型检查与单文件打包
npm ci && npm run typecheck
python3 scripts/build_demo.py

# 2. 运行全部单元测试与验证门禁
python3 -m unittest discover -s tests -v
PYTHONPATH=src python3 -m low_friction_meals verify

# 3. 命令行直接按冰箱库存匹配今晚可做的博主视频
PYTHONPATH=src python3 -m low_friction_meals videos --pick --mood exhausted_10m --max-pans 1
PYTHONPATH=src python3 -m low_friction_meals restock
```

更多设计与竞品拆解：[`PROJECT_STORY.md`](./docs/PROJECT_STORY.md) · [`COMMUNITY_DISTILLATION.md`](./docs/COMMUNITY_DISTILLATION.md) · [`COMPETITIVE_LANDSCAPE.md`](./docs/COMPETITIVE_LANDSCAPE.md) · [`LICENSE`](./LICENSE)
