# Community Distillation & Creator Video Workflow Patterns (`v2.0.0`)

> **Source Research:** Distilled from open-source cooking repositories (`Anduin2017/HowToCook`, `cooklang/cookcli`, `eleven71/cunlv-menu`) and 27 verified home-cooking dishes across 5 creators (**美食作家王刚**, **小高姐的 Magic Ingredients**, **老饭骨**, **村驴**, **J. Kenji López-Alt**).

---

## 1. Open-Source Kitchen & Recipe Ecosystem Takeaways

| Project | Core Strength | What `low-friction-meals v2.0.0` Adopted | What We Intentionally Left Out |
| --- | --- | --- | --- |
| [`Anduin2017/HowToCook`](https://github.com/Anduin2017/HowToCook) (104.8k ★) | Deterministic steps (`原料` → `操作` → `附加内容`防翻车), realistic prep time, and cleanup friction tips (`tips/如何洗碗.md`, `tips/如何选择现在吃什么.md`). | 3-line concise steps + 1 dedicated **Pitfall Tip (`防翻车关键`)** per dish, plus honest total minutes and pan counts. | Long prose files requiring manual browsing instead of instant fridge matching. |
| [`cooklang/cookcli`](https://github.com/cooklang/cookcli) (1.5k ★) | Plaintext `.cook` DSL (`@ingredient`, `#cookware`) + TOML pantry stock subtraction. | Separating **core ingredients** from **basic pantry seasonings** (`油盐糖酱醋淀粉葱姜蒜`), plus tracking pan count (`0 / 1 / 2+`). | Strict gram/ml arithmetic on every splash of soy sauce or oil. |
| [`eleven71/cunlv-menu`](https://github.com/eleven71/cunlv-menu) | Canonical ingredient normalization (`ings_norm`), 3-tier fridge readiness (`✅ 齐全 / 🟡 缺 1 样 / 🔵 缺 2 样`), inline substitutions, and default-ON `"常备调料我都有"` toggle. | Exact 3-tier fridge match (`✅ 家里全齐 / 🟡 仅缺 1 样 / 🔵 缺 2 样+`), inline swap tips, and `assumeStaples` toggle in `video_shelf.py` & `videos.ts`. | Single-creator corpus limitation (we expand across 5 creators + user-added custom videos). |

---

## 2. Five Real Home-Cook Friction Points Solved in `v2.0.0`

1. **Bookmark Graveyard (`收藏夹吃灰`)** → Every saved video is searchable by ingredient, mood, and pan count, with 3-line steps + pitfall tip visible immediately so you don't scrub an 8-minute video with wet hands.
2. **Post-Work Decision Fatigue (`下班备菜疲惫`)** → `Tonight's Pick` ranks at most **3 best-matched videos** by current energy (`累瘫 10 分钟 / 正常 20 分钟 / 周末认真做`), pan limit, and spoiling fridge items.
3. **Sink & Pan Anxiety (`吃饭五分钟，洗锅两小时`)** → `0 / 1 / 2+` pan filters sit alongside energy mood; 24 of the 27 curated dishes require only **1 pan or skillet**.
4. **Lost Personal Tweaks (`二次调味遗忘`)** → Every recipe card carries an editable **`我的手感笔记 / My Tweak Note`** persisted in `localStorage` and exportable as JSON, plus a 1-line tweak prompt whenever you tap **`做了这道菜 / Cooked It`**.
5. **Solo/Small-Household Leftovers (`边角料放坏`)** → Shared perishable anchors (`scallion`, `egg`, `tomato`, `potato`, `bok_choy`, `firm_tofu`) unlock multiple creator dishes in one week, and expiring fridge items automatically float matching videos to the top.

---

## 3. Five Verified Creators & Signature Kitchen Mechanics

| Creator | Channel | Signature Low-Friction Mechanics | Curated Dishes in `v2.0.0` |
| --- | --- | --- | --- |
| **美食作家王刚 (Chef Wang)** | [`@chefwang`](https://www.youtube.com/@chefwang/videos) | `热锅凉油滑锅` nonstick tempering, fast 3–5 min high-heat execution, raw-sliced `生爆盐煎肉` skipping the 25-min boiling pot. | 蛋炒饭、番茄炒蛋、酸辣土豆丝、青椒肉丝、生爆盐煎肉、家常豆腐 (6) |
| **小高姐 Magic Ingredients** | [`@MagicIngredients`](https://www.youtube.com/@MagicIngredients/videos) | Salting tomatoes (not raw eggs) to prevent watery eggs, no-knead `手残饼`, dry-seared garlicky shrimp, half-scalded `烫面` dough. | 手残饼、油泼面/裤带面、半烫面葱油饼、番茄炒蛋（嫩蛋版）、蒜蓉香煎虾仁 (5) |
| **老饭骨 (Laofangu)** | [`@LaoFanGu`](https://www.youtube.com/@LaoFanGu/videos) | Pre-mixed `碗汁` (sauce + starch) for 60s `醋溜白菜`, cold-water meat blanching (`冷水下锅`), weekend batchable `炸酱` & `番茄牛腩`. | 醋溜白菜、西红柿炖牛腩、老北京炸酱面、鱼香肉丝、炒红烧肉 (5) |
| **村驴 (Cunlv)** | Bilibili corpus (`cunlv-menu`) | Turning burner **OFF** to bloom minced garlic in residual heat (`关火余温爆香`), dry-blistering chilies without oil, 400g home-burner cabbage limit, make-ahead scallion oil jar. | 手撕包菜、酸辣土豆丝（余温爆香版）、辣椒炒肉、家常黄焖鸡、葱油拌面 (5) |
| **J. Kenji López-Alt** | [`@JKenjiLopezAlt`](https://www.youtube.com/@JKenjiLopezAlt/videos) | Off-heat residual-heat cheese emulsification (`Cacio e Pepe`), 1-pan wet-egg bonded toast sandwich, shallow-water pasta starch, 1-pan sheet roast, soy-sauce umami weeknight chili. | 深夜升级版泡面、单锅翻折鸡蛋三明治、12分钟黑胡椒芝士意面、冰箱清库存蛋炒饭、一盘烤鸡腿土豆、15分钟快手辣肉酱 (6) |

---

## 4. Link Integrity Guarantee

Every built-in video URL in `src/low_friction_meals/video_shelf.py` (enforced by `VERIFIED_VIDEO_URLS` in `tests/test_video_shelf.py` and `tests/test_demo_and_web.py`) is taken verbatim from verified research outputs. No synthetic video IDs exist anywhere in the codebase.
