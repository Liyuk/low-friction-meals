---
title: "low-friction-meals：把私藏做菜视频接上自家冰箱的调度系统"
seoTitle: "low-friction-meals：私藏做菜视频与冰箱配菜系统"
description: "不再让 B站/YouTube 收藏夹吃灰：把王刚、小高姐、老饭骨、村驴和 Kenji 的 27 道高频家常视频对齐自家冰箱余量，顺手记下咸淡手感、列按超市分组的买菜清单，并直连 home-ledger-harness 小票。"
primaryQuery: "私藏做菜视频收藏夹 冰箱现有食材自动配菜"
searchIntent: project
relatedQueries: ["独居怎样建立低摩擦做饭系统", "B站做菜视频收藏夹吃灰怎么办", "家庭冰箱库存与超市买菜清单", "home-ledger-harness 小票同步厨房"]
createdAt: 2026-12-14
locale: zh-CN
translationStatus: original
status: active
repositoryUrl: https://github.com/Liyuk/low-friction-meals
draft: true
tags: [open-source, coding-agent, python, typescript, cooking, everyday-life, systems]
translationKey: 2026/12/low-friction-meals
---

[GitHub 仓库](https://github.com/Liyuk/low-friction-meals) · [在线体验双语厨房看板](https://liyuk.github.io/low-friction-meals/) · [社区与博主拆解](./COMMUNITY_DISTILLATION.md) · [同类工具对比](./COMPETITIVE_LANDSCAPE.md) · [v2.0.0 发布说明](https://github.com/Liyuk/low-friction-meals/releases/tag/v2.0.0)

下班回家决定晚饭吃什么，最怕的从来不是不会做，而是开火前那一串细碎决策：打开视频收藏夹里面躺着几十个 8 分钟教学，标题里写着“神级下饭”，根本看不出到底缺哪样菜；真站在灶台边，还要拿着湿手拖进度条找“生抽放几勺”；好不容易做顺手一次，下次再做又忘了上次是不是嫌咸。

四年前写《一个人吃饭的低摩擦系统》时，我先用文字把日常减负的原则理顺：家里永远留几顿不用动脑的冷冻底牌，买菜先看缺口不靠想象，吃完了不拿“不够自律”怪自己。v1.0.0 先搭起了 `home-ledger-harness` 超市小票到冰箱库存的单向管道；而在 **v2.0.0** 里，我把大家真正每天在用的**私藏做菜视频收藏夹**接进了这套系统。

## 从“收藏夹吃灰”到“看冰箱直接开工”

整理 GitHub 上受欢迎的做饭工具（`HowToCook`、`CookCLI`、`cunlv-menu`）和大家日常下厨的吐槽后，我挑出五件最影响“今晚能不能顺利开火”的细节，全部做进了 v2.0.0：

1. **三档冰箱配菜状态（借鉴 `cunlv-menu`）**：
   把冰箱里的现有食材映射成规范菜名，默认打开「**常备调料默认都有**（油盐糖酱醋淀粉葱姜蒜）」，每道收藏视频实时标出 **`✅ 家里全齐`**、**`🟡 仅缺 1 样（含替代建议）`** 或 **`🔵 缺 2 样+`**，不用为了缺半勺蚝油被挡在门外。
2. **先看精力、洗锅数和快放坏的菜，最多只推 2–3 道**：
   在「**今晚吃啥**」里只选两件事——今晚有多累（`累瘫 10 分钟 / 正常 20 分钟 / 周末认真做`）和最多愿意洗几口锅（`0 锅 / 1 口锅 / 2 口锅+`），再点一下冰箱里快放坏的上海青或嫩豆腐，画面只留最顺手的 2–3 个视频做法，旁边放着冷冻煎饺和拉面的 10 分钟兜底按钮。
3. **3 步短做法 + 一句防翻车提醒 + 可编辑的「我的手感笔记」**：
   把 **美食作家王刚**、**小高姐 Magic Ingredients**、**老饭骨**、**村驴** 和 **J. Kenji López-Alt** 的 27 道高频菜浓缩成 3 句话步骤和各自最值钱的防翻车细节（比如小高姐盐全放番茄不放生蛋液、村驴关火余温爆香蒜末、Kenji 意面离火加芝士乳化）。每张卡片都能直接记下你自己的咸淡微调，保存在浏览器 `localStorage` 里，也能随时导出 JSON 备份或自己粘贴 B 站 / YouTube 链接添菜。
4. **把小票、买菜和试做复盘串成一条线**：
   在「**冰箱与买菜**」里，买菜清单依然直接读取 `home-ledger-harness` 的 `whitelist_prices.json` 常买低价店（Trader Joe's / Uwajimaya / Costco / QFC）；在「**试做复盘本**」里，不再摆冰冷的指标表，而是记“12-14 照着王刚做了蛋炒饭 · 隔夜米饭提前捏散 10 分钟搞定”这样能直接拿来复用的流水账。

## 4 周西雅图演示实测（`v2.0.0`）

### 1. 今晚吃啥：按精力和洗锅数自动配视频

![今晚吃啥中文界面截图，展示冷冻救急剩余顿数、快放坏食材提示以及按精力与洗锅数筛出的 3 道家里全齐视频菜谱](./screenshots/hero-zh.webp)

### 2. 私藏做菜视频收藏夹：27 道博主菜谱 + 实时配菜 + 手感笔记

![私藏做菜视频收藏夹截图，展示按博主筛选、家里全齐状态标签、3步做法、防翻车关键与可编辑的我的手感笔记](./screenshots/video-shelf.webp)

### 3. 冰箱、买菜清单与 `home-ledger-harness` 小票一键同步

![冰箱与买菜标签页截图，展示导入 home-ledger-harness 超市小票后冷冻救急从 3 顿恢复到 9 顿并自动跳过重复小票行](./screenshots/fridge-ledger.webp)

---

代码上依旧保持极薄的零依赖边界：后端全部是 **Python 3.12 标准库**，前端是**严格模式、无框架 TypeScript** 编译出的单个零 CDN 离线文件 `docs/index.html`，所有 built-in 视频链接均来自可验证的真实公开地址。
