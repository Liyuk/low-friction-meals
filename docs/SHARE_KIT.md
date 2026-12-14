# 📣 转发与种草文案包 (`SHARE_KIT.md`)

可直接复制使用的多平台发布素材（小红书 / 即刻 / 微信群与朋友圈 / Show HN / Reddit / X）。

在线体验地址：`https://liyuk.github.io/low-friction-meals/`

---

## 一、小红书 / 即刻图文脚本

### 高点击标题备选（3 选 1）
1. **下班实在不知道吃啥！我把王刚和小高姐的视频接进了冰箱，3 秒出菜单😭**
2. **终于不吃外卖了！一个打开就能用的「不动脑厨房」，还能甩给对象翻牌**
3. **B站收藏夹吃灰救星：选一下有多累+洗几口锅，直接告诉你冰箱能做哪 3 道菜**

### 正文脚本（可直接复制）
```text
每天下班最崩溃的不是做菜，是站在冰箱前面灵魂拷问：
「今晚到底吃啥？？」
打开 B 站收藏夹全是“学会这道菜全家夸爆”，结果要么缺半样菜，要么要洗三口锅，最后还是点开外卖软件…

所以我干脆做了一个打开就能用的网页小工具 👉 今晚吃啥（手机电脑免安装，完全免费开源）

它只帮你做 3 件最省脑子的事：
1️⃣ 选今晚有多累（累瘫 10 分钟 / 正常 20 分钟 / 周末慢慢做）+ 最多洗几口锅（0 / 1 / 2+）
2️⃣ 点「10 秒配我的冰箱」勾一下家里现有的菜（比如剩米饭、鸡蛋、快蔫的青菜）
3️⃣ 画面永远只给你 ≤3 道「家里全齐」的真博主视频（收录了王刚、小高姐、老饭骨、村驴、Kenji 的 27 道家常菜），附 3 步极简做法 + 防翻车提醒！

最爽的两个功能👇
✅ 「甩给 TA 选」：直接生成一条微信链接发给对象或室友，TA 点开不用登录直接翻牌，一秒结束“随便吃点啥”的拉扯！
✅ 「生成菜单卡」：本地直接生成 3:4 暖纸风海报图，可以把自己的“下班保命菜谱 TOP 榜”保存发朋友圈。

不用下载 App、不用注册登录、数据全存在自己浏览器里。
链接放评论区 / 主页，欢迎试试看你家冰箱今晚能配出哪几道菜！🍳
```

### 晒图顺序建议（4 张刚好）
1. **首图（3:4 封面）**：点击网页里的「生成菜单卡」保存 3:4 竖版 PNG 图，暖纸食谱风很出片。
2. **图 2（手机实战）**：手机端打开「今晚吃啥」首屏截图，展示「累瘫 10 分钟 + 1 口锅 + 3 道菜」。
3. **图 3（两人点菜）**：点击「甩给 TA 选 → 预览」截取两人点菜页，展示「甩给 TA 选 → ✓ 就吃这道！」。
4. **图 4（视频收藏夹）**：视频收藏夹页截图（`docs/screenshots/video-shelf.png`），展示「✅ 家里全齐 / 防翻车 / 我的手感笔记」。

### 推荐标签
`#下班吃什么` `#打工人晚饭` `#独居做饭` `#快手菜` `#低摩擦生活` `#王刚` `#小高姐` `#效率工具` `#开源项目`

---

## 二、微信朋友圈 / 情侣群 / 合租群短文案

### 版本 A：情侣 / 室友甩链接互动（日常直接用）
```text
今晚谁也别说“随便”了😤
我用「今晚吃啥」按冰箱剩菜配好了 3 道不用怎么洗锅的菜，你点开直接翻牌选一道👇
（链接里点「甩给 TA 选」复制即可：https://liyuk.github.io/low-friction-meals/）
```

### 版本 B：微信朋友圈安利
```text
治好了我下班后的“晚饭选择困难症”🍳
选一下今晚有多累 + 最多愿意洗几口锅，10 秒勾一下冰箱现有的菜，直接从王刚/小高姐/老饭骨/村驴/Kenji 的 27 道视频里挑出 ≤3 道「家里全齐」的菜，还能一键甩给对象点菜、导出 3:4 菜单海报。
纯单文件离线网页，零广告零登录，开源免费：
https://liyuk.github.io/low-friction-meals/
```

---

## 三、Show HN / Reddit / X 英文发帖稿

### 1. Show HN (`news.ycombinator.com`)
- **Title**:
  `Show HN: Tonight's Dinner – A zero-backend, single-file HTML fridge matcher for 27 creator videos`
- **Body**:
```text
Hi HN! I built low-friction-meals (Tonight's Dinner), a local-first, zero-backend kitchen helper compiled into a single standalone HTML file with zero CDNs.

Instead of a 20-step recipe ERP or infinite scrolling through saved bookmarks, it focuses on removing weeknight decision paralysis:

1. Hard <=3 Anti-Paralysis Cap: Pick your energy level (Exhausted 10m / Normal 20m / Weekend 40m) + pan limit (0 / 1 / 2+) + tap what's in your fridge (10s quick setup). It shows at most 3 matched dishes, prioritizing items about to spoil.
2. Verified Creator Video Shelf: 27 curated weeknight dishes from J. Kenji López-Alt, Chef Wang, Magic Ingredients, Laofangu, and Cunlv — all using verified YouTube/Bilibili URLs, 3 concise steps, a real pitfall tip, and editable personal tweak notes saved in localStorage.
3. Zero-Backend Partner Voting (`#menu=`): Pack your top 2-3 candidates into a URL hash (`#menu=...`) and send it to your partner or roommate. They open it with zero login and copy a 1-tap reply back.
4. Client-Side 3:4 PNG Menu Card: Renders a 1080x1440 cookbook-style PNG directly on <canvas>.

Tech stack: Python 3.12 stdlib-only backend/CLI + strict framework-free TypeScript compiled into docs/index.html.

Live app: https://liyuk.github.io/low-friction-meals/?lang=en
Repo: https://github.com/Liyuk/low-friction-meals
```

### 2. Reddit (`r/Cooking`, `r/EatCheapAndHealthy`, `r/selfhosted`)
- **Title**:
  `I built a free, zero-login web tool that matches 27 Kenji / Chef Wang / Magic Ingredients videos to what's already in your fridge (and caps choices at 3)`
- **Body**:
```text
When I'm exhausted after work, scrolling through 50 saved cooking videos usually ends in ordering takeout because every recipe seems to miss one ingredient or dirty three pans.

So I built a small open-source, single-file HTML app that runs 100% locally in your browser (zero accounts, zero tracking, zero ads):
👉 https://liyuk.github.io/low-friction-meals/?lang=en

What it does:
- Pick your energy (Exhausted 10m / Normal 20m / Weekend 40m) + max pans (0 / 1 / 2+).
- Tap "10s Fridge Setup" to check off what you already have (assumes basic pantry staples like oil/salt/soy sauce/garlic).
- Shows at most 3 dishes from 27 curated creator videos (Kenji, Chef Wang, Magic Ingredients, Laofangu, Cunlv) with "All Ready" vs "Missing 1 (with swap)" badges and a 1-line pitfall tip.
- "Share Menu" packs your 3 picks into a `#menu=` URL so your partner/roommate can vote in 1 tap without any server.

GitHub (MIT): https://github.com/Liyuk/low-friction-meals
```

### 3. X / Twitter Short Thread
```text
Built a tiny zero-backend web app for tired weeknights: "Tonight's Dinner" 🍳

Pick how tired you are + max pans you'll wash → get ≤3 fridge-matched dishes from 27 verified creator videos (Kenji, Chef Wang, Magic Ingredients, etc.).

Bonus: send a `#menu=` URL to your partner to vote in 1 tap, or export a 3:4 PNG menu card.

100% local single-file HTML, no login, MIT open source:
https://liyuk.github.io/low-friction-meals/?lang=en
```
