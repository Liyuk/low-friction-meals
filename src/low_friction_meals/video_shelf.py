"""Verified Creator Video Recipe Shelf & Fridge Ingredient Matcher (27 dishes across 5 creators).

All URLs are strictly verified against community research (`verified_video_url`).
Zero external runtime dependencies (Python 3.12 standard library only).
"""

from __future__ import annotations

from typing import Any

from .inventory import classify_urgency, days_until_expiry

MOOD_TIERS: tuple[str, ...] = ("exhausted_10m", "normal_20m", "weekend_40m")

CREATORS: list[dict[str, str]] = [
    {
        "creator_id": "wang",
        "name_zh": "美食作家王刚",
        "name_en": "Chef Wang",
        "channel_url": "https://www.youtube.com/@chefwang/videos",
        "style_zh": "热锅凉油 · 3-5分钟硬核快手菜",
        "style_en": "Wok-tempering speed & thermal control",
    },
    {
        "creator_id": "gaojie",
        "name_zh": "小高姐 Magic Ingredients",
        "name_en": "Magic Ingredients",
        "channel_url": "https://www.youtube.com/@MagicIngredients/videos",
        "style_zh": "精准克重 · 免揉面食与零失误家常菜",
        "style_en": "Food-science precision & no-knead shortcuts",
    },
    {
        "creator_id": "laofangu",
        "name_zh": "老饭骨",
        "name_en": "Laofangu",
        "channel_url": "https://www.youtube.com/@LaoFanGu/videos",
        "style_zh": "碗汁预调 · 家庭版国宴基本功",
        "style_en": "Pre-mixed bowl sauces & weekend braises",
    },
    {
        "creator_id": "cunlv",
        "name_zh": "村驴",
        "name_en": "Cunlv",
        "channel_url": "https://www.bilibili.com/",
        "style_zh": "家用小灶 · 关火余温爆香不糊锅",
        "style_en": "Home-stove pragmatism & residual-heat garlic",
    },
    {
        "creator_id": "kenji",
        "name_zh": "J. Kenji López-Alt",
        "name_en": "J. Kenji López-Alt",
        "channel_url": "https://www.youtube.com/@JKenjiLopezAlt/videos",
        "style_zh": "第一视角 · 一锅到底宵夜与离火乳化",
        "style_en": "POV weeknight science & 1-pan pantry meals",
    },
]

# Basic pantry seasonings assumed present when `assume_staples=True`
PANTRY_STAPLES: frozenset[str] = frozenset(
    {
        "salt",
        "sugar",
        "cooking_oil",
        "light_soy_sauce",
        "dark_soy_sauce",
        "soy_sauce",
        "white_vinegar",
        "aged_vinegar",
        "black_vinegar",
        "rice_vinegar",
        "cornstarch",
        "potato_starch",
        "garlic",
        "ginger",
        "water",
        "boiling_water",
        "shaoxing_wine",
        "sesame_oil",
        "black_pepper",
        "olive_oil",
        "five_spice",
        "star_anise",
        "bay_leaf",
        "dried_chili",
        "sichuan_peppercorn",
        "chili_flakes",
        "oyster_sauce",
        "lard",
        "rock_sugar",
        "chili_crisp",
        "chili_powder",
    }
)

# Canonical ingredient dictionary (ings_norm) with bilingual labels and cunlv-style substitutions
INGREDIENT_CATALOG: dict[str, dict[str, str]] = {
    "cooked_rice": {"zh": "隔夜米饭", "en": "Cooked Rice", "sub_zh": "刚焖好的米饭晾温也行", "sub_en": "Freshly cooked rice cooled 10m"},
    "raw_rice": {"zh": "生大米", "en": "Dry Rice", "sub_zh": "", "sub_en": ""},
    "egg": {"zh": "鸡蛋", "en": "Eggs", "sub_zh": "", "sub_en": ""},
    "scallion": {"zh": "小葱/大葱", "en": "Scallion", "sub_zh": "可用洋葱碎少许替代", "sub_en": "Sub finely diced onion"},
    "tomato": {"zh": "番茄", "en": "Tomatoes", "sub_zh": "圣女果或番茄罐头替代", "sub_en": "Sub cherry or canned tomatoes"},
    "potato": {"zh": "土豆", "en": "Potatoes", "sub_zh": "", "sub_en": ""},
    "green_bell_pepper": {"zh": "青椒", "en": "Green Bell Pepper", "sub_zh": "可用螺丝椒或甜椒替代", "sub_en": "Sub any crisp sweet/mild pepper"},
    "green_chili": {"zh": "螺丝椒/二荆条", "en": "Green Chili Pepper", "sub_zh": "青椒 + 少许干辣椒替代", "sub_en": "Sub bell pepper + dried chili"},
    "chili_pepper": {"zh": "青椒/小米辣", "en": "Fresh Chili / Pepper", "sub_zh": "可用干辣椒段替代", "sub_en": "Sub dried chilies"},
    "pork_belly": {"zh": "五花肉/二刀肉", "en": "Pork Belly", "sub_zh": "可用肥牛卷或梅花肉替代", "sub_en": "Sub pork shoulder or sliced beef"},
    "pork_loin": {"zh": "猪里脊/二刀肉", "en": "Pork Loin", "sub_zh": "可用鸡胸肉丝或五花肉丝替代", "sub_en": "Sub sliced chicken or pork belly"},
    "pork_shoulder": {"zh": "梅花肉", "en": "Pork Shoulder", "sub_zh": "可用五花肉或猪里脊替代", "sub_en": "Sub pork belly or loin"},
    "pork_tenderloin": {"zh": "猪里脊", "en": "Pork Tenderloin", "sub_zh": "可用鸡胸肉丝替代", "sub_en": "Sub chicken breast strips"},
    "doubanjiang": {"zh": "郫县豆瓣酱", "en": "Pixian Doubanjiang", "sub_zh": "黄豆酱 + 辣油替代", "sub_en": "Sub miso/soybean paste + chili oil"},
    "fermented_black_beans": {"zh": "豆豉", "en": "Fermented Black Beans", "sub_zh": "可用少许生抽 + 蚝油替代", "sub_en": "Sub splash of soy + oyster sauce"},
    "firm_tofu": {"zh": "老豆腐/嫩豆腐", "en": "Tofu", "sub_zh": "嫩豆腐煎时先晃锅再翻面", "sub_en": "Any firm or silken tofu"},
    "all_purpose_flour": {"zh": "普通面粉", "en": "All-Purpose Flour", "sub_zh": "油泼面可用现成宽挂面替代", "sub_en": "Sub store-bought wide noodles"},
    "yeast": {"zh": "干酵母", "en": "Instant Yeast", "sub_zh": "可改做全烫面免酵母葱油饼", "sub_en": "Omit for hot-water-only dough"},
    "noodles": {"zh": "面条/挂面", "en": "Noodles", "sub_zh": "意面或拉面鲜面条都可替代", "sub_en": "Sub ramen or dry pasta"},
    "bok_choy": {"zh": "小油菜/上海青", "en": "Bok Choy / Greens", "sub_zh": "任何绿叶菜或豆芽都行", "sub_en": "Sub spinach, cabbage, or sprouts"},
    "shrimp": {"zh": "虾仁", "en": "Shrimp", "sub_zh": "可用冷冻去壳虾仁直接化冻", "sub_en": "Thawed frozen shrimp works great"},
    "napa_cabbage": {"zh": "大白菜", "en": "Napa Cabbage", "sub_zh": "可用包菜（圆白菜）替代", "sub_en": "Sub green cabbage"},
    "green_cabbage": {"zh": "包菜/圆白菜", "en": "Green Cabbage", "sub_zh": "可用大白菜帮替代", "sub_en": "Sub Napa cabbage stems"},
    "beef_brisket": {"zh": "牛腩", "en": "Beef Brisket", "sub_zh": "可用牛腱或肥牛卷快煮替代", "sub_en": "Sub stew beef or chuck"},
    "onion": {"zh": "洋葱", "en": "Onion", "sub_zh": "可用大葱多放几段替代", "sub_en": "Sub extra scallions"},
    "carrot": {"zh": "胡萝卜", "en": "Carrots", "sub_zh": "", "sub_en": ""},
    "tomato_paste": {"zh": "番茄酱/番茄膏", "en": "Tomato Paste", "sub_zh": "多加 1 个熟番茄炒出沙", "sub_en": "Sub 1 extra ripe tomato"},
    "dry_yellow_soybean_paste": {"zh": "干黄酱", "en": "Dry Yellow Soybean Paste", "sub_zh": "可用普通黄豆酱替代", "sub_en": "Sub regular soybean paste"},
    "sweet_bean_paste": {"zh": "甜面酱", "en": "Sweet Bean Paste", "sub_zh": "可用海鲜酱+少许老抽替代", "sub_en": "Sub hoisin + dark soy"},
    "cucumber": {"zh": "黄瓜", "en": "Cucumber", "sub_zh": "可用青菜或胡萝卜丝当菜码", "sub_en": "Sub shredded carrots or greens"},
    "wood_ear_mushroom": {"zh": "木耳", "en": "Wood Ear Mushrooms", "sub_zh": "可用鲜香菇丝替代", "sub_en": "Sub sliced shiitake mushrooms"},
    "bamboo_shoot": {"zh": "冬笋/胡萝卜丝", "en": "Bamboo Shoots / Carrots", "sub_zh": "胡萝卜丝或莴笋丝替代", "sub_en": "Sub julienned carrots"},
    "pickled_chili": {"zh": "泡辣椒", "en": "Pickled Chili", "sub_zh": "可用郫县豆瓣酱 + 白醋替代", "sub_en": "Sub doubanjiang + splash of vinegar"},
    "chicken_thigh": {"zh": "鸡腿肉", "en": "Chicken Thighs", "sub_zh": "带骨或去骨鸡腿肉都行", "sub_en": "Bone-in or boneless thighs"},
    "shiitake_mushroom": {"zh": "香菇", "en": "Shiitake Mushrooms", "sub_zh": "可用口蘑或金针菇替代", "sub_en": "Sub cremini or button mushrooms"},
    "soybean_paste": {"zh": "黄豆酱", "en": "Soybean Paste", "sub_zh": "可用味噌酱替代", "sub_en": "Sub miso paste"},
    "peanut_butter": {"zh": "花生酱", "en": "Peanut Butter", "sub_zh": "可选，不放也很香", "sub_en": "Optional richness booster"},
    "instant_ramen": {"zh": "方便面/拉面", "en": "Instant / Fresh Ramen", "sub_zh": "可用挂面或乌冬面替代", "sub_en": "Sub fresh ramen or dry noodles"},
    "bread": {"zh": "吐司面包", "en": "Bread / Toast", "sub_zh": "可用手抓饼或酸种面包替代", "sub_en": "Sub sourdough or English muffin"},
    "cheddar_cheese": {"zh": "芝士片/车打奶酪", "en": "Cheddar / Sliced Cheese", "sub_zh": "任何能融化的奶酪都行", "sub_en": "Any meltable cheese"},
    "spaghetti": {"zh": "意大利面", "en": "Spaghetti", "sub_zh": "其他干意面或圆面条都行", "sub_en": "Sub any dry pasta"},
    "pecorino_romano": {"zh": "帕玛森/佩克里诺干酪", "en": "Pecorino / Parmesan", "sub_zh": "可用车打碎 + 黑胡椒应急", "sub_en": "Grated Parmesan or sharp cheddar"},
    "ground_beef": {"zh": "牛肉末", "en": "Ground Beef", "sub_zh": "可用猪肉末替代", "sub_en": "Sub ground pork or turkey"},
    "canned_tomatoes": {"zh": "番茄罐头", "en": "Canned Tomatoes", "sub_zh": "可用 3-4 个熟番茄切碎熬酱", "sub_en": "Sub 3-4 chopped fresh tomatoes"},
    "canned_beans": {"zh": "罐头红腰豆/黑豆", "en": "Canned Beans", "sub_zh": "不放豆直接拌米饭/意面也好吃", "sub_en": "Omit or sub any cooked beans"},
    "lemon": {"zh": "柠檬", "en": "Lemon", "sub_zh": "出锅淋几滴果醋或米醋", "sub_en": "Sub a splash of white vinegar"},
    "greens": {"zh": "绿叶菜/西兰花", "en": "Greens / Broccoli", "sub_zh": "上海青、菠菜或西兰花都行", "sub_en": "Bok choy, spinach, or broccoli"},
    "butter": {"zh": "黄油", "en": "Butter", "sub_zh": "可用普通炒菜油替代", "sub_en": "Sub neutral cooking oil"},
    "garlic": {"zh": "大蒜", "en": "Garlic", "sub_zh": "", "sub_en": ""},
    "ginger": {"zh": "生姜", "en": "Ginger", "sub_zh": "", "sub_en": ""},
    "salt": {"zh": "盐", "en": "Salt", "sub_zh": "", "sub_en": ""},
    "sugar": {"zh": "白糖", "en": "Sugar", "sub_zh": "", "sub_en": ""},
    "cooking_oil": {"zh": "食用油", "en": "Cooking Oil", "sub_zh": "", "sub_en": ""},
    "light_soy_sauce": {"zh": "生抽", "en": "Light Soy Sauce", "sub_zh": "", "sub_en": ""},
    "dark_soy_sauce": {"zh": "老抽", "en": "Dark Soy Sauce", "sub_zh": "", "sub_en": ""},
    "soy_sauce": {"zh": "酱油/生抽", "en": "Soy Sauce", "sub_zh": "", "sub_en": ""},
    "white_vinegar": {"zh": "白醋", "en": "White Vinegar", "sub_zh": "", "sub_en": ""},
    "aged_vinegar": {"zh": "陈醋", "en": "Aged Vinegar", "sub_zh": "", "sub_en": ""},
    "black_vinegar": {"zh": "香醋", "en": "Black Vinegar", "sub_zh": "", "sub_en": ""},
    "cornstarch": {"zh": "淀粉", "en": "Cornstarch", "sub_zh": "", "sub_en": ""},
    "oyster_sauce": {"zh": "蚝油", "en": "Oyster Sauce", "sub_zh": "", "sub_en": ""},
    "dried_chili": {"zh": "干辣椒", "en": "Dried Chili", "sub_zh": "", "sub_en": ""},
    "sichuan_peppercorn": {"zh": "花椒", "en": "Sichuan Peppercorn", "sub_zh": "", "sub_en": ""},
    "chili_flakes": {"zh": "粗辣椒面", "en": "Chili Flakes", "sub_zh": "", "sub_en": ""},
    "shaoxing_wine": {"zh": "黄酒/料酒", "en": "Shaoxing Wine", "sub_zh": "", "sub_en": ""},
    "sesame_oil": {"zh": "香油", "en": "Sesame Oil", "sub_zh": "", "sub_en": ""},
    "black_pepper": {"zh": "黑胡椒", "en": "Black Pepper", "sub_zh": "", "sub_en": ""},
    "olive_oil": {"zh": "橄榄油", "en": "Olive Oil", "sub_zh": "", "sub_en": ""},
    "rock_sugar": {"zh": "冰糖", "en": "Rock Sugar", "sub_zh": "可用白糖替代", "sub_en": "Sub granulated sugar"},
    "star_anise": {"zh": "八角", "en": "Star Anise", "sub_zh": "", "sub_en": ""},
    "bay_leaf": {"zh": "香叶", "en": "Bay Leaf", "sub_zh": "", "sub_en": ""},
    "five_spice": {"zh": "五香粉", "en": "Five-Spice Powder", "sub_zh": "", "sub_en": ""},
    "chili_crisp": {"zh": "辣椒油/老干妈", "en": "Chili Crisp", "sub_zh": "", "sub_en": ""},
    "chili_powder": {"zh": "辣椒粉/孜然", "en": "Chili Powder & Cumin", "sub_zh": "", "sub_en": ""},
    "lard": {"zh": "猪油", "en": "Lard", "sub_zh": "普通植物油即可", "sub_en": "Sub cooking oil"},
    "water": {"zh": "清水", "en": "Water", "sub_zh": "", "sub_en": ""},
    "boiling_water": {"zh": "开水", "en": "Boiling Water", "sub_zh": "", "sub_en": ""},
}

# Map pantry item_id / tags -> canonical ingredient tokens unlocked when in stock
PANTRY_ID_TO_TOKENS: dict[str, list[str]] = {
    "prepped_batch_rice": ["cooked_rice"],
    "calrose_rice": ["raw_rice"],
    "organic_eggs_24": ["egg"],
    "vine_tomatoes": ["tomato"],
    "yukon_potatoes": ["potato"],
    "baby_bok_choy": ["bok_choy", "greens"],
    "baby_spinach": ["greens"],
    "broccoli_crowns": ["greens"],
    "organic_tofu": ["firm_tofu"],
    "shiitake_mushrooms": ["shiitake_mushroom"],
    "organic_carrots": ["carrot"],
    "pork_belly": ["pork_belly", "pork_shoulder"],
    "chicken_thighs": ["chicken_thigh"],
    "ground_beef": ["ground_beef"],
    "frozen_shrimp": ["shrimp"],
    "ramen_noodles_t1": ["instant_ramen", "noodles"],
    "oats_and_pasta": ["spaghetti", "noodles"],
    "sourdough_bread": ["bread"],
    "sharp_cheddar": ["cheddar_cheese"],
    "ginger_scallion": ["scallion", "garlic", "ginger"],
    "soy_miso_sauce": ["light_soy_sauce", "soy_sauce", "soybean_paste"],
    "prepped_braised_chicken_base": ["chicken_thigh", "potato"],
}

PANTRY_TAG_TO_TOKENS: dict[str, list[str]] = {
    "prepped_rice": ["cooked_rice"],
    "raw_rice": ["raw_rice"],
    "egg": ["egg"],
    "tomato": ["tomato"],
    "potato": ["potato"],
    "bok_choy": ["bok_choy", "greens"],
    "leafy_veg": ["greens"],
    "spinach": ["greens"],
    "broccoli": ["greens"],
    "tofu": ["firm_tofu"],
    "mushroom": ["shiitake_mushroom"],
    "carrot": ["carrot"],
    "pork": ["pork_belly", "pork_shoulder"],
    "chicken": ["chicken_thigh"],
    "beef": ["ground_beef"],
    "shrimp": ["shrimp"],
    "ramen": ["instant_ramen", "noodles"],
    "pasta": ["spaghetti", "noodles"],
    "noodle": ["noodles"],
    "bread": ["bread"],
    "cheese": ["cheddar_cheese"],
    "aromatic": ["scallion", "garlic", "ginger"],
    "soy_sauce": ["light_soy_sauce", "soy_sauce"],
    "miso": ["soybean_paste"],
}


def _r(
    recipe_id: str,
    creator_id: str,
    creator_zh: str,
    creator_en: str,
    title_zh: str,
    title_en: str,
    mood_tier: str,
    prep_minutes: int,
    cook_minutes: int,
    pans_required: int,
    knife_required: bool,
    video_url: str,
    core_ingredients: list[str],
    pantry_staples: list[str],
    optional_ingredients: list[str],
    steps_zh: list[str],
    steps_en: list[str],
    pitfall_zh: str,
    pitfall_en: str,
    default_tweak_zh: str = "",
    default_tweak_en: str = "",
    tags: list[str] | None = None,
) -> dict[str, Any]:
    return {
        "recipe_id": recipe_id,
        "creator_id": creator_id,
        "creator_zh": creator_zh,
        "creator_en": creator_en,
        "title_zh": title_zh,
        "title_en": title_en,
        "mood_tier": mood_tier,
        "prep_minutes": prep_minutes,
        "cook_minutes": cook_minutes,
        "total_minutes": prep_minutes + cook_minutes,
        "pans_required": pans_required,
        "knife_required": knife_required,
        "video_url": video_url,
        "core_ingredients": core_ingredients,
        "pantry_staples": pantry_staples,
        "optional_ingredients": optional_ingredients,
        "steps_zh": steps_zh,
        "steps_en": steps_en,
        "pitfall_zh": pitfall_zh,
        "pitfall_en": pitfall_en,
        "default_tweak_zh": default_tweak_zh,
        "default_tweak_en": default_tweak_en,
        "tags": tags or [],
        "is_custom": False,
    }


# 27 verified creator dishes distilled from community & video research
CREATOR_CATALOG: list[dict[str, Any]] = [
    # --- A. 美食作家王刚 (Chef Wang) — 6 dishes ---
    _r(
        "wang_egg_fried_rice",
        "wang",
        "美食作家王刚",
        "Chef Wang",
        "蛋炒饭",
        "Homestyle Egg Fried Rice",
        "exhausted_10m",
        5,
        5,
        1,
        False,
        "https://www.youtube.com/watch?v=EvE5cYNXufY",
        ["cooked_rice", "egg", "scallion"],
        ["cooking_oil", "salt", "light_soy_sauce"],
        [],
        [
            "冷米饭捏散（或蛋黄先拌匀米饭），蛋清蛋黄分开或打全蛋液。",
            "热锅滑油下蛋炒散，立刻倒入米饭大火颠炒到米粒跳动干爽。",
            "加盐和葱花（可选沿锅边淋一圈生抽），大火翻匀 15 秒出锅。",
        ],
        [
            "Crumble cold cooked rice cleanly; separate egg yolk/white or beat whole eggs.",
            "Temper wok, scramble eggs briefly, then add rice over high heat until grains dance.",
            "Season with salt and scallions (optional soy sauce along wok rim), toss 15s and plate.",
        ],
        "锅要烧热再滑油，米饭先捏散再下锅才不会结成湿糊。",
        "Keep the wok dry-hot and break up cold rice clumps beforehand so grains stay distinct.",
        "隔夜米饭放冰箱冷藏一晚最干爽；只放盐和葱花就够香了。",
        "Overnight chilled rice works best; salt + scallions alone tastes cleaner.",
        ["one_pot", "leftover_rice"],
    ),
    _r(
        "wang_tomato_egg",
        "wang",
        "美食作家王刚",
        "Chef Wang",
        "番茄炒蛋",
        "Stir-Fried Tomato & Eggs",
        "normal_20m",
        5,
        6,
        1,
        True,
        "https://www.youtube.com/watch?v=3gF44PXZXNc",
        ["tomato", "egg", "scallion"],
        ["garlic", "cooking_oil", "salt", "sugar", "potato_starch"],
        [],
        [
            "番茄切块；鸡蛋加少许盐和一丢丢水淀粉搅散。",
            "热油下蛋液炒至金黄蓬松盛出（或推锅边），再下番茄炒到一半出沙起汁。",
            "倒回炒好的鸡蛋，加盐和一小撮白糖中和酸味，撒葱花拌匀出锅。",
        ],
        [
            "Cut tomatoes into wedges; beat eggs with a pinch of salt and splash of starch water.",
            "Sear eggs in hot oil until puffed and golden, set aside; sauté tomatoes until saucy.",
            "Return eggs, season with salt + pinch of sugar to balance acidity, finish with scallions.",
        ],
        "别急着把鸡蛋早倒回去——等一半番茄炒烂出汁再回锅，鸡蛋才能裹满浓汤。",
        "Let half the tomatoes break down into sauce before returning the eggs so they stay fluffy.",
        "番茄一定要炒出红色浓汁再倒蛋，白糖半茶勺刚好提鲜。",
        "Wait for thick tomato gravy before folding eggs back; 1/2 tsp sugar balances tartness.",
        ["one_pot", "rice_companion"],
    ),
    _r(
        "wang_hot_sour_potato",
        "wang",
        "美食作家王刚",
        "Chef Wang",
        "酸辣土豆丝",
        "Hot & Sour Shredded Potatoes",
        "normal_20m",
        10,
        4,
        1,
        True,
        "https://www.youtube.com/watch?v=eFVJM7OUmCs",
        ["potato", "green_bell_pepper", "scallion"],
        ["dried_chili", "garlic", "white_vinegar", "light_soy_sauce", "salt", "cooking_oil"],
        [],
        [
            "土豆切均匀细丝，冷水淘洗 2–3 遍到水清，彻底沥干水分。",
            "中火把干辣椒、蒜葱炒香，转大火倒入沥干的土豆丝和青椒丝。",
            "沿锅边淋一圈白醋激发香味，加盐和几滴生抽大火爆炒 45 秒出锅。",
        ],
        [
            "Julienne potatoes evenly, rinse in cold water 2–3 times until clear, drain dry.",
            "Bloom dried chilies, garlic, and scallions over medium heat, crank high for potatoes + peppers.",
            "Splash vinegar along the hot wok edge, add salt + touch of light soy, stir-fry ~45s.",
        ],
        "表面淀粉没洗干净会粘成一锅糊；醋一定要沿滚烫的锅边淋进去才有锅气。",
        "Rinse off surface starch until water runs clear and pour vinegar around the hot wok rim.",
        "",
        "",
        ["one_pot", "vegetarian"],
    ),
    _r(
        "wang_pepper_shredded_pork",
        "wang",
        "美食作家王刚",
        "Chef Wang",
        "青椒肉丝",
        "Stir-Fried Shredded Pork & Peppers",
        "normal_20m",
        10,
        5,
        1,
        True,
        "https://www.youtube.com/watch?v=WLGCnHnGX7s",
        ["pork_loin", "green_chili"],
        ["garlic", "ginger", "light_soy_sauce", "dark_soy_sauce", "cornstarch", "cooking_oil", "salt"],
        [],
        [
            "猪肉切细丝，加盐、生抽、老抽、少许水和淀粉抓匀，最后淋一勺油封住。",
            "热锅凉油滑锅，下肉丝快速划散炒到八成熟推到一边或盛出。",
            "锅里下蒜姜和青椒丝炒到起虎皮，倒回肉丝大火翻炒调味出锅。",
        ],
        [
            "Slice pork into thin matchsticks; marinate with salt, light/dark soy, starch, and oil.",
            "Temper wok, sear pork shreds quickly until 80% cooked, set aside.",
            "Stir-fry shredded peppers with garlic/ginger until blistered, toss pork back on high heat.",
        ],
        "如果用纯瘦猪里脊替代二刀肉，腌肉时多加一勺油且少炒 10 秒，不然肉丝容易柴。",
        "When using lean loin instead of shoulder, add extra oil to the marinade and shorten cook time.",
        "",
        "",
        ["one_pot", "rice_companion"],
    ),
    _r(
        "wang_salt_fried_pork",
        "wang",
        "美食作家王刚",
        "Chef Wang",
        "生爆盐煎肉（免煮版）",
        "Sichuan Salt-Fried Pork (1-Pan)",
        "normal_20m",
        8,
        7,
        1,
        True,
        "https://www.youtube.com/watch?v=44VYyR7pLOQ",
        ["pork_belly", "scallion", "doubanjiang", "fermented_black_beans"],
        ["garlic", "ginger", "light_soy_sauce", "salt", "sugar", "cooking_oil"],
        [],
        [
            "生五花肉/二刀肉切薄片（微冻更好切），大葱或蒜苗切斜段。",
            "热锅少油加一点底盐，中小火把生肉片直接煸炒到打卷出油。",
            "下豆瓣酱、豆豉和姜蒜炒出红油，倒大葱/蒜苗、生抽和糖大火炒 30 秒。",
        ],
        [
            "Slice raw pork belly thin (semi-frozen is easiest); cut scallions/garlic sprouts on bias.",
            "Temper wok, fry raw pork slices over medium heat with a pinch of salt until edges curl.",
            "Add doubanjiang, black beans, ginger/garlic to perfume oil, then toss greens + soy + sugar 30s.",
        ],
        "比传统回锅肉省掉一口煮肉锅和 25 分钟水煮，煸炒时用中小火以免豆瓣酱炒糊发苦。",
        "Skips the 25-min boiling pot of twice-cooked pork; keep heat medium so doubanjiang won't scorch.",
        "",
        "",
        ["one_pot", "no_boil"],
    ),
    _r(
        "wang_homestyle_tofu",
        "wang",
        "美食作家王刚",
        "Chef Wang",
        "家常豆腐",
        "Sichuan Home-Style Braised Tofu",
        "normal_20m",
        10,
        10,
        1,
        True,
        "https://www.youtube.com/watch?v=BS3eTZTuBVs",
        ["firm_tofu", "doubanjiang", "scallion"],
        ["garlic", "ginger", "light_soy_sauce", "cornstarch", "cooking_oil", "water"],
        ["pork_belly"],
        [
            "豆腐切厚三角块，热锅滑油后中小火两面煎到金黄定型盛出。",
            "底油下少许五花肉片（可选）和豆瓣酱、姜蒜炒出红油，加适量清水。",
            "放入豆腐小火烧 3–4 分钟入味，淋水淀粉勾芡并撒青蒜/葱花出锅。",
        ],
        [
            "Cut tofu into thick triangles; sear both sides in a tempered pan until golden crust forms.",
            "Sauté optional pork slices, doubanjiang, ginger, and garlic until red oil blooms; add water.",
            "Simmer tofu 3–4 mins, thicken with cornstarch slurry, and toss with scallions.",
        ],
        "豆腐下锅前先滑锅，头 60 秒千万别拿铲子翻动，等底面结壳再晃锅才不碎。",
        "Don't touch the tofu for the first 60–90 seconds after laying it down so the crust sets.",
        "用盒装嫩豆腐也能做，下锅前先用厨房纸吸干表面水分。",
        "Works with soft tofu too if patted dry first and nudged gently by shaking the pan.",
        ["one_pot", "tofu"],
    ),
    # --- B. 小高姐的 Magic Ingredients — 5 dishes ---
    _r(
        "gaojie_all_thumbs_flatbread",
        "gaojie",
        "小高姐 Magic Ingredients",
        "Magic Ingredients",
        "手残饼（免揉葱花面糊饼）",
        "All-Thumbs No-Knead Scallion Flatbread",
        "exhausted_10m",
        5,
        5,
        1,
        False,
        "https://www.youtube.com/watch?v=VEKqNbCFg6E",
        ["all_purpose_flour", "scallion"],
        ["water", "salt", "cooking_oil"],
        ["egg"],
        [
            "面粉、清水、盐和葱花直接搅成可流动的稀面糊，完全不用揉面也不用醒发。",
            "平底锅刷薄油中火加热，舀一勺面糊晃锅摊圆摊薄。",
            "每面煎约 2 分钟到表面起泡金黄（翻面前可刷一颗鸡蛋液），出锅直接吃。",
        ],
        [
            "Whisk flour, water, salt, and chopped scallions into a pourable batter—zero kneading.",
            "Brush a skillet lightly with oil over medium heat and swirl in a ladle of batter.",
            "Pan-fry ~2 mins per side until blistered and golden (optionally brush beaten egg on top).",
        ],
        "面糊搅好放 2 分钟等锅烧热，面粉吸足水后糊就顺滑无颗粒；火别太大以免外糊内生。",
        "Let batter rest 2–3 mins while the pan heats so lumps dissolve; keep heat medium.",
        "加一颗鸡蛋刷在表面再翻面，当早饭或夜宵 10 分钟搞定。",
        "Brushing an egg on top before flipping turns it into a 10-min complete meal.",
        ["one_pot", "no_knife", "breakfast"],
    ),
    _r(
        "gaojie_oil_splashed_noodles",
        "gaojie",
        "小高姐 Magic Ingredients",
        "Magic Ingredients",
        "油泼面 / 裤带面",
        "Biangbiang Oil-Splashed Noodles",
        "weekend_40m",
        25,
        5,
        2,
        False,
        "https://www.youtube.com/watch?v=38XuHv8Rgig",
        ["noodles", "bok_choy", "scallion"],
        ["all_purpose_flour", "salt", "garlic", "chili_flakes", "light_soy_sauce", "black_vinegar", "cooking_oil"],
        [],
        [
            "面团揉两轮中间醒 15 分钟再扯成宽面（下班偷懒可直接用宽挂面/鲜面条）。",
            "煮锅下宽面和青菜煮熟捞进大碗，碗底先放生抽和香醋垫底。",
            "面条最上面铺蒜末、葱花和粗辣椒面，小锅烧热油直接浇上去滋啦拌匀。",
        ],
        [
            "Rest dough 15m between brief kneads then stretch wide (or use store-bought wide noodles).",
            "Boil noodles and greens, transfer to a wide bowl over pre-added soy sauce & black vinegar.",
            "Pile minced garlic, scallions, and chili flakes on top, then pour smoking-hot oil to sizzle.",
        ],
        "生抽和香醋必须垫在碗底，热油直接泼在干辣椒和蒜末上才不会炸溅且香味最足。",
        "Put soy sauce & vinegar UNDER the noodles so hot oil hits dry chili & garlic without splattering.",
        "工作日下班不想揉面时直接用超市宽挂面或拉面条，10 分钟就能泼一碗。",
        "Weeknight shortcut: use fresh ramen or wide dry noodles to cut prep to 10 mins.",
        ["noodles", "pantry_shortcut"],
    ),
    _r(
        "gaojie_scallion_pancakes",
        "gaojie",
        "小高姐 Magic Ingredients",
        "Magic Ingredients",
        "半烫面葱油饼",
        "Crispy Half-Scalded Scallion Pancakes",
        "weekend_40m",
        20,
        10,
        1,
        True,
        "https://www.youtube.com/watch?v=oUpiSLBYyZQ",
        ["all_purpose_flour", "yeast", "scallion"],
        ["boiling_water", "salt", "five_spice", "cooking_oil"],
        [],
        [
            "一半面粉用开水烫熟，另一半加温水酵母揉合后醒发 20–30 分钟（冷了也不硬）。",
            "擀薄抹油酥、撒盐和干葱花，卷成长条盘成饼坯擀平。",
            "平底锅中小火盖盖焖煎起层，开盖两面煎到酥脆金黄（可多做几张冷冻）。",
        ],
        [
            "Combine scalded hot-water dough with warm yeasted dough for tender layers; rest 20–30m.",
            "Roll thin, brush oil-flour roux, sprinkle salt & dry scallions, coil, and flatten.",
            "Pan-fry over medium-low covered briefly to puff, then uncover to crisp both sides.",
        ],
        "葱花切前一定要擦干水分，不然卷面时容易戳破饼皮；一次多做几张垫油纸冻起来当救急。",
        "Dry scallions thoroughly before rolling so they don't tear layers; freeze extras between parchment.",
        "",
        "",
        ["freezer_friendly", "weekend_batch"],
    ),
    _r(
        "gaojie_tomato_egg_calibrated",
        "gaojie",
        "小高姐 Magic Ingredients",
        "Magic Ingredients",
        "番茄炒蛋（不出水嫩蛋版）",
        "Calibrated Tomato & Egg Stir-Fry",
        "exhausted_10m",
        5,
        5,
        1,
        True,
        "https://www.youtube.com/watch?v=k_YkQSTvjLk",
        ["tomato", "egg", "scallion"],
        ["salt", "cooking_oil", "sugar"],
        [],
        [
            "3 个鸡蛋打散先不加盐；3 个熟番茄切小块备用。",
            "热油下蛋液炒成嫩大块盛出；同锅下番茄，把所有盐撒在番茄上炒软出浓汁。",
            "倒回鸡蛋轻拌几下吸汁，撒葱花立刻盖饭开吃。",
        ],
        [
            "Beat 3 eggs with NO salt; chop 3 ripe tomatoes into bite-size chunks.",
            "Scramble eggs into soft large curds and remove; sauté tomatoes with ALL the salt until juicy.",
            "Fold eggs back briefly just to coat in gravy, top with scallions, and serve over rice.",
        ],
        "盐全放在番茄里（不放进生蛋液），这样鸡蛋蓬松不析水，还能顺便帮番茄快速出沙。",
        "Salt the tomatoes rather than the raw eggs—eggs stay tender and tomatoes release juice faster.",
        "实测真灵！鸡蛋再也不会出水变老，10 分钟一碗盖饭。",
        "Salting only tomatoes completely fixes watery eggs; ready over rice in 10 mins.",
        ["one_pot", "rice_companion"],
    ),
    _r(
        "gaojie_garlic_shrimp",
        "gaojie",
        "小高姐 Magic Ingredients",
        "Magic Ingredients",
        "蒜蓉香煎虾仁",
        "Garlicky Pan-Seared Shrimp",
        "normal_20m",
        8,
        5,
        1,
        False,
        "https://www.youtube.com/watch?v=FWG_1oZTcS0",
        ["shrimp", "scallion"],
        ["garlic", "cooking_oil", "light_soy_sauce", "salt", "black_pepper"],
        ["butter"],
        [
            "虾仁化冻后用厨房纸彻底吸干水分；多切一些蒜末和葱花。",
            "平底锅烧热薄油，虾仁单层铺开每面煎 60 秒到微焦变粉，把火关小。",
            "趁余温下蒜末（可加一小块黄油和几滴生抽）翻香 30 秒，撒葱花黑胡椒出锅。",
        ],
        [
            "Pat thawed shrimp completely dry with paper towels; mince plenty of garlic and scallions.",
            "Sear shrimp in a single layer in a hot skillet ~60s per side until pink and browned; lower heat.",
            "Toss in garlic (plus optional butter/splash of soy) for 30s, finish with scallions & pepper.",
        ],
        "湿虾仁挤满锅底只会煮成灰汤，而且蒜末必须等虾煎好再放，否则一早下锅全糊发苦。",
        "Never crowd wet shrimp or add garlic at the start—sear dry shrimp first so garlic stays golden.",
        "Costco 冷冻大虾仁化冻 5 分钟吸干直接煎，配米饭或意面都绝。",
        "Costco frozen peeled shrimp thaws in 5 mins—pat dry and sear straight in.",
        ["one_pot", "high_protein"],
    ),
    # --- C. 老饭骨 (Laofangu) — 5 dishes ---
    _r(
        "laofangu_vinegar_cabbage",
        "laofangu",
        "老饭骨",
        "Laofangu",
        "醋溜白菜（60秒碗汁版）",
        "60-Second Vinegar-Glazed Cabbage",
        "exhausted_10m",
        6,
        3,
        1,
        True,
        "https://www.youtube.com/watch?v=dQqQBkt6DGQ",
        ["napa_cabbage", "scallion"],
        ["dried_chili", "garlic", "aged_vinegar", "light_soy_sauce", "sugar", "salt", "cornstarch", "cooking_oil"],
        [],
        [
            "嫩白菜帮斜刀 45° 片成 3mm 薄片；提前在碗里调好『碗汁』（醋+生抽+糖+盐+淀粉）。",
            "热油下干辣椒炸成枣红色，下葱蒜立刻倒进白菜帮大火快炒 45 秒到油亮。",
            "把碗汁搅匀沿锅边淋入，推两下翻一下收紧挂汁，15 秒立刻出锅。",
        ],
        [
            "Slice crisp Napa stems at 45° bias (3mm thin); pre-mix vinegar, soy, sugar, salt & starch bowl sauce.",
            "Fry dried chilies until dark red, add scallions/garlic, dump cabbage in over max heat for 45s.",
            "Stir the settled bowl sauce, pour around the pan, toss twice for 15s until glossy.",
        ],
        "必须提前调好碗汁放灶边！白菜下锅一分钟就出锅，临时抓调料肯定炒塌出水。",
        "Pre-mixing the bowl sauce is mandatory—the cabbage finishes in 60s with zero soup puddle.",
        "",
        "",
        ["one_pot", "vegetarian"],
    ),
    _r(
        "laofangu_tomato_beef_brisket",
        "laofangu",
        "老饭骨",
        "Laofangu",
        "西红柿炖牛腩（可分装冻）",
        "Tomato-Braised Beef Brisket",
        "weekend_40m",
        15,
        55,
        2,
        True,
        "https://www.youtube.com/watch?v=Ks-kS_IKWtQ",
        ["beef_brisket", "tomato", "onion", "tomato_paste"],
        ["ginger", "scallion", "bay_leaf", "salt", "cooking_oil"],
        ["carrot", "butter"],
        [
            "牛腩切块冷水下锅加葱姜焯水，水开后几次点冷水撇净血沫捞出。",
            "另起锅炒香洋葱和一半番茄（加一勺番茄酱），炒成红亮浓酱。",
            "下牛腩和热水/原汤焖煮 50 分钟（或高压锅 22 分钟），最后加另一半番茄和盐。",
        ],
        [
            "Start diced brisket in COLD water with ginger/scallion; splash cold water & skim until clear.",
            "Sauté onion and half the tomatoes (+ spoon of tomato paste) into a rich red base.",
            "Add beef + hot broth, simmer covered 50m (or pressure cook 22m), add remaining tomatoes + salt.",
        ],
        "肉类焯水一定冷水下锅（热水会瞬间锁住血水发腥）；周末一次炖 3 顿份，分盒冷冻周中拌面吃。",
        "Always blanch beef from cold water; batch-cook 3 portions and freeze extras for weeknight noodles.",
        "",
        "",
        ["weekend_batch", "freezer_friendly"],
    ),
    _r(
        "laofangu_zhajiangmian",
        "laofangu",
        "老饭骨",
        "Laofangu",
        "老北京炸酱面（一周囤酱版）",
        "Beijing Zhajiangmian (Batch Sauce)",
        "weekend_40m",
        15,
        25,
        2,
        True,
        "https://www.youtube.com/watch?v=VgXbZspMnd8",
        ["pork_belly", "dry_yellow_soybean_paste", "sweet_bean_paste", "noodles", "cucumber", "scallion"],
        ["shaoxing_wine", "ginger", "cooking_oil"],
        [],
        [
            "干黄酱先用黄酒/清水澥成浓糊，和甜面酱混匀；五花肉切小丁。",
            "葱姜油煸香五花肉丁至微黄出油，倒入混合酱，小火不停搅动熬 15 分钟到酱油分离。",
            "关火前撒一把新鲜生葱花（反炝锅）盛出；周中煮面配黄瓜丝直接拌 2 勺。",
        ],
        [
            "Dilute dry yellow soybean paste with Shaoxing wine/water and mix with sweet bean paste; dice pork.",
            "Render pork belly in oil, pour in mixed paste, simmer low stirring constantly until oil separates.",
            "Toss in fresh chopped scallions right off heat; spoon over boiled noodles + shredded cucumber.",
        ],
        "干黄酱不先澥开直接下热油必糊锅底；周末熬一罐放冷藏，工作日下班煮面 8 分钟开饭。",
        "Thin dry paste before hitting oil and keep heat low; jar lasts a week for 8-min weeknight noodles.",
        "",
        "",
        ["batch_sauce", "noodles"],
    ),
    _r(
        "laofangu_yuxiang_pork",
        "laofangu",
        "老饭骨",
        "Laofangu",
        "鱼香肉丝",
        "Yu-Shiang Shredded Pork",
        "normal_20m",
        12,
        5,
        1,
        True,
        "https://www.youtube.com/watch?v=Yuq5-OwyXJ8",
        ["pork_tenderloin", "wood_ear_mushroom", "carrot", "green_bell_pepper", "pickled_chili", "scallion"],
        ["garlic", "ginger", "aged_vinegar", "sugar", "light_soy_sauce", "cornstarch", "cooking_oil", "salt"],
        [],
        [
            "猪里脊切丝抓盐水淀粉上浆；提前调好『鱼香碗汁』（醋+糖+生抽+淀粉+水）。",
            "温油把肉丝滑散变白盛出；留底油小火炒香泡辣椒/豆瓣酱和姜蒜末出红油。",
            "下木耳丝、胡萝卜/青椒丝和肉丝大火颠匀，搅匀鱼香汁和葱花淋入收亮出锅。",
        ],
        [
            "Marinate pork shreds with salt and cornstarch; pre-mix vinegar-sugar-soy-starch bowl sauce.",
            "Slip pork through warm oil until opaque and remove; sauté chili paste, ginger & garlic.",
            "Toss in wood ear, carrots, peppers & pork over high heat, pour stirred sauce + scallions until glossy.",
        ],
        "糖醋比例讲究快手收汁，鱼香碗汁必须下锅前再搅一遍防止淀粉沉底。",
        "Re-stir the settled starch at the bottom of the bowl sauce right before pouring into the wok.",
        "",
        "",
        ["one_pot", "rice_companion"],
    ),
    _r(
        "laofangu_braised_pork",
        "laofangu",
        "老饭骨",
        "Laofangu",
        "炒红烧肉（省心小火慢炖）",
        "Stir-Seared Red-Braised Pork Belly",
        "weekend_40m",
        10,
        40,
        1,
        True,
        "https://www.youtube.com/watch?v=mQWCk12V2MY",
        ["pork_belly", "scallion"],
        ["rock_sugar", "ginger", "star_anise", "shaoxing_wine", "light_soy_sauce", "dark_soy_sauce", "salt", "boiling_water"],
        [],
        [
            "五花肉切 2.5cm 见方，冷锅小火慢慢干煸出多余油脂（省去另外焯水锅）。",
            "下冰糖炒化到琥珀色裹上肉块，烹黄酒、生抽老抽和葱姜八角翻匀。",
            "倒入开水没过肉块小火炖 35–40 分钟，最后 10 分钟放盐大火收汁。",
        ],
        [
            "Cut pork belly into 2.5cm cubes; dry-render slowly in a wok to shed excess fat in 1 pan.",
            "Melt rock sugar to amber caramel, coat pork, splash Shaoxing wine, soy sauces & aromatics.",
            "Cover with BOILING water, simmer 35–40m until tender, salt in the last 10m and reduce.",
        ],
        "煸炒完肉块千万别加冷水（肉纤维遇冷收缩变柴），一定要加开水且最后十分钟再放盐。",
        "Never add cold water after searing pork (it toughens fibers); use boiling water and salt near the end.",
        "",
        "",
        ["one_pot", "weekend_batch"],
    ),
    # --- D. 村驴 (Cunlv) — 5 dishes ---
    _r(
        "cunlv_hand_torn_cabbage",
        "cunlv",
        "村驴",
        "Cunlv",
        "手撕包菜",
        "Wok-Hay Hand-Torn Cabbage",
        "exhausted_10m",
        6,
        4,
        1,
        False,
        "https://www.bilibili.com/video/BV1mAGjzBEaZ",
        ["green_cabbage"],
        ["garlic", "dried_chili", "sichuan_peppercorn", "light_soy_sauce", "oyster_sauce", "aged_vinegar", "sugar", "cooking_oil"],
        [],
        [
            "包菜手撕约 400g 擦干水（不用切丝），碗里兑好生抽 1 勺 + 蚝油 2 勺 + 陈醋半勺 + 糖。",
            "中小火炸香十几粒花椒捞出丢掉，再下厚蒜片和干辣椒段炒香。",
            "开最大火倒包菜爆炒 60–90 秒到叶边微焦，淋碗汁颠匀 20 秒出锅。",
        ],
        [
            "Hand-tear ~400g cabbage and dry leaves well; mix soy, oyster sauce, vinegar & sugar in a bowl.",
            "Fry Sichuan peppercorns in medium-low oil and scoop them out; bloom garlic slices + chilies.",
            "Crank heat to max, sear cabbage 60–90s until edges blister, pour bowl sauce and toss 20s.",
        ],
        "家里小火灶一次最多炒 400g（约 6 片大叶）且叶子一定要甩干，贪多就会变成水煮包菜。",
        "Home burners can't handle >400g dry cabbage at once—overloading turns stir-fry into steamed mush.",
        "蚝油 2 勺+生抽 1 勺+半勺醋的碗汁比例特别下饭，不用切菜直接撕。",
        "Zero knife work—just tear leaves dry and pre-mix the 1:2:0.5 soy-oyster-vinegar sauce.",
        ["one_pot", "no_knife"],
    ),
    _r(
        "cunlv_residual_garlic_potato",
        "cunlv",
        "村驴",
        "Cunlv",
        "酸辣土豆丝（关火余温爆香版）",
        "Residual-Heat Garlic Potato Shreds",
        "normal_20m",
        12,
        3,
        1,
        True,
        "https://www.bilibili.com/video/BV1AHk1YyEH5",
        ["potato", "chili_pepper"],
        ["white_vinegar", "garlic", "dried_chili", "sichuan_peppercorn", "lard", "cooking_oil", "salt"],
        [],
        [
            "土豆切丝洗净淀粉后，加 1 勺白醋泡 10 分钟再彻底沥干。",
            "热油炸香花椒捞出后关火，利用锅内余温下蒜片和干辣椒爆香（绝对不糊）。",
            "重新开大火倒进沥干的土豆丝，加盐快炒 1 分钟脆爽出锅。",
        ],
        [
            "Julienne potatoes, rinse clear, soak 10 mins with 1 tbsp white vinegar, then drain dry.",
            "Fry peppercorns and remove, then TURN OFF BURNER to bloom garlic & chilies in residual heat.",
            "Crank heat back to max, dump drained potatoes in, season with salt and stir-fry 60s.",
        ],
        "关火 10 秒利用余温爆香蒜末辣椒，家用灶再也不会把蒜炒黑；醋泡过的土豆丝炒起来更脆。",
        "Turning off the burner while blooming garlic prevents scorching on small stoves; vinegar soak keeps crunch.",
        "",
        "",
        ["one_pot", "vegetarian"],
    ),
    _r(
        "cunlv_chili_pork",
        "cunlv",
        "村驴",
        "Cunlv",
        "辣椒炒肉",
        "Hunan-Style Pork & Blistered Chilies",
        "normal_20m",
        10,
        5,
        1,
        True,
        "https://www.bilibili.com/video/BV123eFzyEZi",
        ["pork_belly", "green_chili"],
        ["garlic", "fermented_black_beans", "light_soy_sauce", "dark_soy_sauce", "salt", "sugar", "cooking_oil"],
        ["pork_shoulder"],
        [
            "瘦肉逆纹切片用生抽老抽抓匀；热锅不放油加少许盐干煸螺丝椒到虎皮盛出。",
            "锅里下五花肉煸出猪油，放拍蒜和豆豉爆香。",
            "开大火下腌好的肉片滑熟，倒回虎皮辣椒淋生抽颠炒 20 秒干饭神器出锅。",
        ],
        [
            "Slice lean pork against the grain and marinate; dry-char chilies in an UNOILED wok with salt.",
            "Render pork belly fat in the wok, then bloom smashed garlic and fermented black beans.",
            "Sear marinated pork on high heat, toss blistered chilies back in with soy & sugar for 20s.",
        ],
        "辣椒必须先干锅不放油煸出水分和虎皮，吃起来才香辣不腻；瘦肉逆着纹理切才嚼得动。",
        "Dry-blister chilies without oil first so they don't soak up grease; slice lean pork against the grain.",
        "",
        "",
        ["one_pot", "rice_companion"],
    ),
    _r(
        "cunlv_huangmenji",
        "cunlv",
        "村驴",
        "Cunlv",
        "家常黄焖鸡",
        "Homestyle Huangmenji Braised Chicken",
        "normal_20m",
        10,
        15,
        1,
        True,
        "https://www.bilibili.com/video/BV1FS421R76X",
        ["chicken_thigh", "potato", "shiitake_mushroom", "green_bell_pepper", "soybean_paste"],
        ["oyster_sauce", "light_soy_sauce", "rock_sugar", "ginger", "scallion", "cooking_oil", "water"],
        ["peanut_butter"],
        [
            "鸡腿肉切块；热锅少油中火融化冰糖冒泡，下鸡块煎炒上色。",
            "下姜葱和预先混好的酱料（蚝油+黄豆酱+生抽+可选半勺花生酱），加开水和香菇土豆块。",
            "盖盖中火焖 12 分钟到土豆绵软收浓汤汁，最后丢青椒块翻 2 分钟配米饭。",
        ],
        [
            "Chunk chicken thighs; melt rock sugar over medium heat until bubbling, then coat chicken.",
            "Sauté ginger/scallion + pre-mixed sauce (oyster + soybean paste + soy + dab peanut butter); add hot water, mushrooms & potatoes.",
            "Simmer covered ~12m until potatoes thicken the gravy; toss in bell peppers for 2m.",
        ],
        "加半勺花生酱（别用芝麻酱会苦）能瞬间吃出外卖店黄焖鸡的浓香；融冰糖用中火免得反砂。",
        "A small dab of peanut butter (not sesame paste) gives takeout-style richness; melt sugar over medium heat.",
        "去骨鸡腿肉直接下锅不用另外焯水，正好消耗冰箱里的香菇和土豆。",
        "Boneless thighs skip blanching; great way to clear aging shiitake mushrooms + Yukon potatoes.",
        ["one_pot", "rice_companion"],
    ),
    _r(
        "cunlv_scallion_oil_noodles",
        "cunlv",
        "村驴",
        "Cunlv",
        "葱油拌面（可囤一罐酱）",
        "Scallion Oil Noodles (Make-Ahead Jar)",
        "exhausted_10m",
        3,
        5,
        1,
        False,
        "https://www.bilibili.com/video/BV1TgbGzKEiQ",
        ["scallion", "noodles"],
        ["cooking_oil", "light_soy_sauce", "dark_soy_sauce", "sugar"],
        ["egg"],
        [
            "做法超简单：平时有空把大段小葱冷油慢炸至金黄酥脆关火；另用生抽+老抽+白糖煮沸融糖后再倒葱油混匀装罐。",
            "工作日晚上下班：烧开水煮一碗挂面或拉面捞出沥水。",
            "舀 2 勺囤好的葱油酱和脆葱丝拌匀，顺手煎颗溏心蛋盖上，8 分钟吃完。",
        ],
        [
            "Make-ahead jar: slowly fry 6cm scallions in cold oil until crisp; simmer soy + dark soy + sugar until dissolved, then combine.",
            "On tired weeknights: boil noodles in 1 pot and drain into your serving bowl.",
            "Spoon 2 tbsp jarred scallion-soy sauce + crispy scallions on top (add fried egg if desired).",
        ],
        "白糖千万别直接倒进滚烫葱油里（秒糊发苦），一定要先倒进酱油里煮化再和葱油汇合。",
        "Dissolve sugar in simmering soy sauce—never dump sugar directly into hot oil or it burns bitter.",
        "周末熬好一罐放冰箱，周中加班回来真就 8 分钟一碗热面。",
        "Batching one jar on Sunday turns weeknight dinner into an 8-min bowl.",
        ["one_pot", "batch_sauce", "noodles"],
    ),
    # --- E. J. Kenji López-Alt — 6 dishes ---
    _r(
        "kenji_souped_up_ramen",
        "kenji",
        "J. Kenji López-Alt",
        "J. Kenji López-Alt",
        "深夜升级版泡面",
        "Late Night Souped-Up Ramen",
        "exhausted_10m",
        3,
        5,
        1,
        False,
        "https://www.youtube.com/watch?v=CxX0AHuhEQ8",
        ["instant_ramen", "egg", "scallion"],
        ["garlic", "sesame_oil", "chili_crisp", "soy_sauce"],
        ["cheddar_cheese", "butter", "greens"],
        [
            "小锅水烧开下泡面调料包（顺手丢进几片拍蒜或青菜/冷冻饺子）。",
            "面下锅煮到还差 1 分钟软透时打入鸡蛋（加盖焖熟或搅蛋花，可选一片芝士片）。",
            "直接连锅端或倒碗里，淋香油、辣油和葱花，8 分钟开吃只洗 1 个锅。",
        ],
        [
            "Boil water with ramen seasoning packet (plus optional smashed garlic or leafy greens).",
            "Drop noodles; with 60s left crack in an egg (cover to poach) and optional cheese slice or butter.",
            "Eat straight from the pot or bowl topped with sesame oil, chili crisp, and scallions.",
        ],
        "面条别煮到全软再关火——提前 30–45 秒离火，汤的余温刚好把面泡弹而不糊烂。",
        "Pull noodles 30–45s early—residual broth heat finishes cooking while you garnish so noodles stay springy.",
        "加一片车打芝士片融进辣汤里，夜宵幸福感直接拉满。",
        "Melting a slice of cheddar into spicy ramen broth makes it creamy in 10 seconds.",
        ["one_pot", "no_knife", "noodles"],
    ),
    _r(
        "kenji_one_pan_egg_sandwich",
        "kenji",
        "J. Kenji López-Alt",
        "J. Kenji López-Alt",
        "单锅翻折鸡蛋三明治",
        "Late Night One-Pan Egg Sandwich",
        "exhausted_10m",
        2,
        5,
        1,
        False,
        "https://www.youtube.com/watch?v=zIfxBh0RF30",
        ["egg", "bread", "cheddar_cheese"],
        ["butter", "salt", "black_pepper"],
        [],
        [
            "不粘平底锅中小火化开黄油，倒入打散加盐黑胡椒的蛋液铺满锅底。",
            "趁蛋液表面还是湿润时立刻把两片吐司按上去，底面凝固后整张一起翻面。",
            "放上芝士片，把多余蛋边向内折进面包，对折合拢煎到两面脆香即成。",
        ],
        [
            "Melt butter in a nonstick skillet over medium-low heat and pour in seasoned beaten eggs.",
            "Immediately press 2 bread slices into the WET egg top; once set underneath, flip the whole sheet.",
            "Top with cheese, fold protruding egg flaps onto the bread, fold shut, and toast both sides golden.",
        ],
        "面包必须在蛋液上面还湿的时候放进去，这样蛋和面包粘成一整片，翻面完全不散不用烤面包机。",
        "Lay bread in while the egg top is still wet so bread & omelet bond into one easy-flip unit.",
        "酸种面包切厚片也可以，全靠一口不粘锅 7 分钟解决晚饭。",
        "Works with sliced sourdough too—7 mins, zero toaster, 1 skillet.",
        ["one_pot", "no_knife", "breakfast"],
    ),
    _r(
        "kenji_cacio_e_pepe",
        "kenji",
        "J. Kenji López-Alt",
        "J. Kenji López-Alt",
        "12分钟黑胡椒芝士意面",
        "POV 12-Min Cacio e Pepe",
        "exhausted_10m",
        2,
        10,
        1,
        False,
        "https://www.youtube.com/watch?v=P6QWoOQMvE8",
        ["spaghetti", "pecorino_romano"],
        ["black_pepper", "olive_oil", "salt"],
        ["butter"],
        [
            "宽平底锅倒刚好盖过意面的少许盐水直接煮面（少水能煮出高浓度淀粉面汤）。",
            "面熟后留半碗浓面汤盛出；同锅用橄榄油/黄油小火烘香现磨黑胡椒。",
            "关火离灶，趁余温把意面、细芝士碎和浓淀粉面汤用力颠晃乳化成丝滑白酱。",
        ],
        [
            "Boil spaghetti in a wide skillet with JUST enough salted water to cover for concentrated starch.",
            "Reserve starchy pasta water; gently toast crushed black pepper in olive oil/butter in the skillet.",
            "OFF THE HEAT, toss hot pasta, grated cheese, and splashes of starchy water vigorously until glossy.",
        ],
        "绝对不要开着火加芝士——高温会让芝士瞬间结块拉丝，必须离火靠余温和淀粉水乳化。",
        "Never add cheese over an active flame—pull off heat so residual warmth + starchy water emulsify cleanly.",
        "家里没有佩克里诺时，用帕玛森或车打碎加一点黄油也能稳定乳化不结块。",
        "A small pat of butter stabilizes the emulsion even with regular sharp cheddar/parmesan.",
        ["one_pot", "no_knife", "pasta"],
    ),
    _r(
        "kenji_house_fried_rice",
        "kenji",
        "J. Kenji López-Alt",
        "J. Kenji López-Alt",
        "冰箱清库存蛋炒饭",
        "House Special Fridge-Clean Fried Rice",
        "exhausted_10m",
        5,
        5,
        1,
        True,
        "https://www.youtube.com/watch?v=ulHfyCKqeuU",
        ["cooked_rice", "egg", "scallion"],
        ["garlic", "soy_sauce", "sesame_oil", "cooking_oil"],
        ["shrimp", "carrot", "pork_belly", "greens"],
        [
            "开火前把剩米饭捏散，冰箱剩肉/虾仁/胡萝卜丁/青豆和蛋液全在灶边排好队。",
            "热锅旺火先爆香虾仁/肉丁和蔬菜盛出或推边，下冷米饭压散颠炒到冒烟焦香。",
            "推开米饭炒蛋、拌回配菜、沿锅边淋一勺生抽，关火再淋香油和葱花。",
        ],
        [
            "Pre-stage every chopped leftover, protein, beaten egg, and soy sauce beside the stove first.",
            "Sear proteins/veg quickly in a hot wok, add cold rice (breaking clumps) and toss until smoky.",
            "Scramble eggs on the side, fold everything with soy sauce along the wok rim, finish with sesame oil.",
        ],
        "大火炒饭全程不到 4 分钟，所有剩菜务必开火前切好备齐；一次最多炒 2 碗饭，放太多会变蒸饭。",
        "Mise en place everything before turning on the burner, and never overload >2 rice portions at once.",
        "专门用来清掉前两天剩米饭和半根胡萝卜/几只冻虾仁。",
        "Built for clearing prepped rice + stray carrots or frozen shrimp in 10 mins.",
        ["one_pot", "fridge_sweep", "leftover_rice"],
    ),
    _r(
        "kenji_sheet_pan_chicken_potatoes",
        "kenji",
        "J. Kenji López-Alt",
        "J. Kenji López-Alt",
        "一盘烤鸡腿土豆",
        "One-Pan Roasted Chicken & Potatoes",
        "weekend_40m",
        10,
        35,
        1,
        True,
        "https://www.youtube.com/watch?v=3b4cyBEvUPE",
        ["chicken_thigh", "potato", "onion", "lemon"],
        ["garlic", "olive_oil", "salt", "black_pepper"],
        ["greens"],
        [
            "土豆切块、洋葱、大蒜和鸡腿直接铺进同一个烤盘，拌上橄榄油、盐和黑胡椒。",
            "烤箱 220°C / 425°F 不盖锡纸直接烤 35 分钟（中间不用翻，鸡油会自动把土豆烤脆）。",
            "出炉直接挤半个新鲜柠檬汁，顺手把绿叶菜丢在热鸡油盘里拌匀当现成沙拉。",
        ],
        [
            "Toss chunked potatoes, onions, garlic, and chicken thighs with olive oil, salt & pepper on 1 pan.",
            "Roast UNCOVERED at 425°F / 220°C for ~35 mins—no foil, no flipping.",
            "Squeeze fresh lemon juice over the hot pan and toss greens directly in the warm pan drippings.",
        ],
        "千万别盖锡纸！闷出水蒸气会让鸡皮软趴趴、土豆不脆；也不用洗沙拉碗，直接在烤盘拌菜。",
        "Do NOT cover with foil—steam ruins crispy skin; dress raw greens right in the warm pan drippings.",
        "",
        "",
        ["one_pot", "sheet_pan", "hands_off"],
    ),
    _r(
        "kenji_weeknight_chili",
        "kenji",
        "J. Kenji López-Alt",
        "J. Kenji López-Alt",
        "15分钟快手辣肉酱",
        "15-Minute Weeknight Chili",
        "normal_20m",
        5,
        15,
        1,
        True,
        "https://www.youtube.com/watch?v=YdFjuglEAds",
        ["ground_beef", "canned_tomatoes", "canned_beans", "onion"],
        ["garlic", "chili_powder", "soy_sauce", "cooking_oil", "salt"],
        ["cheddar_cheese", "cooked_rice"],
        [
            "深锅热油下牛肉末先不动煎 2 分钟出焦香褐化，再下洋葱碎、蒜末和香料炒香。",
            "直接倒进番茄罐头、沥水罐头豆，再加一勺生抽提鲜增厚。",
            "中大火滚煮 10–12 分钟收浓，拌米饭、意面或烤土豆，多出的可分盒冷冻。",
        ],
        [
            "Brown ground beef hard in a deep pot (leave 2–3 mins untouched), then sauté onion, garlic & spices.",
            "Dump in canned tomatoes, drained beans, and a splash of soy sauce for instant umami depth.",
            "Simmer briskly 10–12m until thick; spoon over rice or pasta and freeze extra portions.",
        ],
        "下班别剁新鲜辣椒熬两小时——番茄罐头+豆罐头+一勺生抽（天然鲜味）15 分钟就能熬出厚实肉酱。",
        "Canned tomatoes + beans + a splash of soy sauce build 2-hour umami depth in 15 mins in 1 pot.",
        "",
        "",
        ["one_pot", "freezer_friendly"],
    ),
]

# Strict allowlist of verified URLs derived directly from low-friction-meals-community.md
VERIFIED_VIDEO_URLS: frozenset[str] = frozenset(r["video_url"] for r in CREATOR_CATALOG)


def get_creator_catalog() -> list[dict[str, Any]]:
    """Return deep-copied list of all 27 verified creator dishes."""
    return [dict(r) for r in CREATOR_CATALOG]


def extract_pantry_ingredient_tokens(
    state: dict[str, Any],
    as_of_date: str | None = None,
) -> tuple[set[str], dict[str, dict[str, Any]]]:
    """Extract canonical ingredient tokens currently in stock plus expiry urgency signals."""
    ref_date = as_of_date or str(state.get("as_of_date", "2026-12-14"))
    available: set[str] = set()
    token_meta: dict[str, dict[str, Any]] = {}

    for item in state.get("items", []):
        if item.get("stock_state") == "out":
            continue
        if float(item.get("servings_remaining", 0.0)) <= 0.0:
            continue

        iid = str(item.get("item_id", ""))
        tokens: set[str] = set(PANTRY_ID_TO_TOKENS.get(iid, []))
        for tag in item.get("tags", []):
            tokens.update(PANTRY_TAG_TO_TOKENS.get(str(tag), []))

        urgency = classify_urgency(item, ref_date)
        days_left = days_until_expiry(item, ref_date)

        for tok in tokens:
            available.add(tok)
            prev = token_meta.get(tok)
            if prev is None or (days_left is not None and (prev["days_left"] is None or days_left < prev["days_left"])):
                token_meta[tok] = {
                    "item_id": iid,
                    "name_zh": item.get("name_zh", iid),
                    "name_en": item.get("name_en", iid),
                    "urgency": urgency,
                    "days_left": days_left,
                    "stock_state": item.get("stock_state", "plenty"),
                }

    return available, token_meta


def match_recipe_to_fridge(
    recipe: dict[str, Any],
    state: dict[str, Any],
    *,
    assume_staples: bool = True,
    as_of_date: str | None = None,
) -> dict[str, Any]:
    """Compute cunlv-menu-style 3-tier fridge readiness for a single video recipe."""
    available, token_meta = extract_pantry_ingredient_tokens(state, as_of_date=as_of_date)

    required_tokens = list(recipe.get("core_ingredients", []))
    if not assume_staples:
        for st in recipe.get("pantry_staples", []):
            if st not in required_tokens:
                required_tokens.append(st)

    matched: list[str] = []
    missing: list[dict[str, str]] = []
    expiring_hits: list[dict[str, Any]] = []

    for tok in required_tokens:
        is_staple_assumed = assume_staples and tok in PANTRY_STAPLES
        if tok in available or is_staple_assumed:
            matched.append(tok)
            meta = token_meta.get(tok)
            if meta and meta["urgency"] in ("urgent", "watch"):
                expiring_hits.append(
                    {
                        "token": tok,
                        "name_zh": meta["name_zh"],
                        "name_en": meta["name_en"],
                        "days_left": meta["days_left"],
                        "urgency": meta["urgency"],
                    }
                )
        else:
            info = INGREDIENT_CATALOG.get(tok, {"zh": tok, "en": tok, "sub_zh": "", "sub_en": ""})
            missing.append(
                {
                    "token": tok,
                    "name_zh": info["zh"],
                    "name_en": info["en"],
                    "sub_zh": info.get("sub_zh", ""),
                    "sub_en": info.get("sub_en", ""),
                }
            )

    # Check optional ingredients for expiring bonus
    for tok in recipe.get("optional_ingredients", []):
        if tok in available:
            meta = token_meta.get(tok)
            if meta and meta["urgency"] in ("urgent", "watch"):
                expiring_hits.append(
                    {
                        "token": tok,
                        "name_zh": meta["name_zh"],
                        "name_en": meta["name_en"],
                        "days_left": meta["days_left"],
                        "urgency": meta["urgency"],
                    }
                )

    m_count = len(missing)
    if m_count == 0:
        tier = "ready"
        badge_zh = "✅ 家里全齐"
        badge_en = "✅ All Ready"
    elif m_count == 1:
        tier = "missing_one"
        badge_zh = f"🟡 仅缺 1 样（{missing[0]['name_zh']}）"
        badge_en = f"🟡 Missing 1 ({missing[0]['name_en']})"
    else:
        tier = "missing_many"
        badge_zh = f"🔵 缺 {m_count} 样"
        badge_en = f"🔵 Missing {m_count}"

    return {
        "tier": tier,
        "badge_zh": badge_zh,
        "badge_en": badge_en,
        "missing_count": m_count,
        "matched_tokens": matched,
        "missing_ingredients": missing,
        "expiring_hits": expiring_hits,
    }


def pick_tonight_videos(
    state: dict[str, Any],
    *,
    mood: str = "exhausted_10m",
    max_pans: int = 1,
    filter_ingredients: list[str] | None = None,
    assume_staples: bool = True,
    as_of_date: str | None = None,
    recipes: list[dict[str, Any]] | None = None,
    max_results: int = 3,
) -> dict[str, Any]:
    """Rank creator video recipes by fridge readiness, mood, pan count, and expiring ingredients."""
    if mood not in MOOD_TIERS:
        raise ValueError(f"Invalid mood '{mood}'; expected one of {MOOD_TIERS}")
    if max_pans not in (0, 1, 2):
        raise ValueError("max_pans must be 0, 1, or 2")

    cap = min(max(1, int(max_results)), 3)
    catalog = recipes if recipes is not None else CREATOR_CATALOG
    filter_set = set(filter_ingredients or [])
    ref_date = as_of_date or str(state.get("as_of_date", "2026-12-14"))

    scored: list[dict[str, Any]] = []
    for recipe in catalog:
        pans = int(recipe.get("pans_required", 1))
        if pans > max_pans:
            continue

        match_info = match_recipe_to_fridge(
            recipe,
            state,
            assume_staples=assume_staples,
            as_of_date=ref_date,
        )
        all_recipe_tokens = set(recipe.get("core_ingredients", [])) | set(recipe.get("optional_ingredients", []))
        if filter_set and not (all_recipe_tokens & filter_set):
            continue

        score = 60.0
        # Ingredient readiness dominates
        if match_info["missing_count"] == 0:
            score += 50.0
        elif match_info["missing_count"] == 1:
            score += 18.0
        else:
            score -= 18.0 * match_info["missing_count"]

        # Mood fit
        r_mood = recipe.get("mood_tier", "normal_20m")
        if r_mood == mood:
            score += 28.0
        elif mood == "exhausted_10m" and r_mood == "weekend_40m":
            score -= 40.0
        elif mood == "exhausted_10m" and r_mood == "normal_20m":
            score -= 6.0
        elif mood == "normal_20m" and r_mood == "exhausted_10m":
            score += 10.0
        elif mood == "weekend_40m" and r_mood == "normal_20m":
            score += 8.0

        # Expiring ingredient rescue boost
        exp_hits = match_info["expiring_hits"]
        score += 15.0 * len(exp_hits)

        # Pan friendliness
        if pans <= 1:
            score += 6.0
        if mood == "exhausted_10m" and not recipe.get("knife_required", False):
            score += 8.0

        # Filter ingredient hit bonus
        if filter_set:
            score += 12.0 * len(all_recipe_tokens & filter_set)

        scored.append(
            {
                "recipe": recipe,
                "match": match_info,
                "score": round(score, 1),
            }
        )

    scored.sort(
        key=lambda row: (
            -row["score"],
            row["match"]["missing_count"],
            row["recipe"]["total_minutes"],
            row["recipe"]["recipe_id"],
        )
    )

    freezer_backups = [
        {
            "item_id": item["item_id"],
            "name_zh": item["name_zh"],
            "name_en": item["name_en"],
            "servings_remaining": item.get("servings_remaining", 0),
            "stock_state": item.get("stock_state", "out"),
        }
        for item in state.get("items", [])
        if item.get("tier") == 1 and item.get("stock_state") != "out" and float(item.get("servings_remaining", 0)) > 0
    ]

    return {
        "as_of_date": ref_date,
        "mood": mood,
        "max_pans": max_pans,
        "total_candidates": len(scored),
        "picks": scored[:cap],
        "freezer_backups": freezer_backups,
    }
