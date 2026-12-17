"""Deterministic 4-week Seattle synthetic demo generator (Seed = 20261214) with 100% home-ledger-harness schema compatibility."""

from __future__ import annotations

import random
from datetime import date, timedelta
from pathlib import Path
from typing import Any

from .inventory import (
    compute_restock_checklist,
    compute_zero_thought_meals_remaining,
    get_expiring_alerts,
    get_tier3_status,
    get_waterline_status,
    save_json,
    set_stock_state,
    summarize_inventory,
    validate_pantry_state,
)
from .ledger_bridge import ingest_receipts_payload, validate_receipt_record
from .planner import compute_weekly_retro, cook_meal, log_low_spec_night, pick_meals
from .video_shelf import (
    COOKING_METHODS,
    CREATORS,
    INGREDIENT_CATALOG,
    INGREDIENT_GROUPS,
    PANTRY_ID_TO_TOKENS,
    PANTRY_STAPLES,
    PANTRY_TAG_TO_TOKENS,
    get_creator_catalog,
    pick_tonight_videos,
)

DEMO_SEED: int = 20261214
DEMO_AS_OF_DATE: str = "2026-12-14"


def build_demo_kitchen_config() -> dict[str, Any]:
    return {
        "household_name": "Jordan & Taylor · Seattle 2-Person Kitchen (Synthetic Demo)",
        "region": "Seattle / Ballard & Eastside, WA",
        "currency": "USD",
        "zero_thought_waterline": 4,
        "tier3_max_items": 3,
        "equipment": ["rice_cooker", "skillet", "pot", "microwave", "freezer"],
        "preferred_stores": [
            "Costco (Seattle)",
            "Trader Joe's (Ballard)",
            "Uwajimaya (Seattle)",
            "QFC / Kroger",
        ],
        "takeout_baseline_usd": 22.50,
        "sku_mapping_rules": [],
    }


def build_demo_meal_blocks() -> list[dict[str, Any]]:
    return [
        {
            "block_id": "freezer_gyoza_rescue",
            "archetype": "freezer_rescue",
            "name_zh": "冷冻鸡肉煎饺（免切锅贴）",
            "name_en": "Crispy Chicken Gyoza Rescue",
            "energy_level": "exhausted_5m",
            "prep_minutes": 7,
            "pans_required": 1,
            "knife_required": False,
            "required_equipment": ["skillet", "freezer"],
            "required_slots": [
                {
                    "slot_label_zh": "第1层冷冻饺子",
                    "slot_label_en": "Tier-1 Frozen Gyoza",
                    "any_tags": ["gyoza", "dumpling"],
                    "consume_servings": 1.0,
                }
            ],
            "optional_slots": [
                {
                    "slot_label_zh": "顺手烫一把绿叶菜",
                    "slot_label_en": "Optional Greens",
                    "any_tags": ["leafy_veg"],
                    "consume_servings": 0.5,
                },
                {
                    "slot_label_zh": "酱油蘸料",
                    "slot_label_en": "Soy Drizzle",
                    "any_tags": ["soy_sauce"],
                    "consume_servings": 0.5,
                },
            ],
            "prep_chain": None,
            "steps_summary_zh": "冷冻饺子直接下平底锅加少量水焖煎 6 分钟；若手边有青菜最后 1 分钟丢锅边一起闷熟。",
            "steps_summary_en": "Pan-steam frozen gyoza directly with a splash of water for 6 mins; toss in leafy greens during the last minute if on hand.",
        },
        {
            "block_id": "ramen_egg_drop",
            "archetype": "freezer_rescue",
            "name_zh": "快手拉面 + 荷包蛋 + 青菜",
            "name_en": "5-Min Ramen + Egg & Greens",
            "energy_level": "exhausted_5m",
            "prep_minutes": 8,
            "pans_required": 1,
            "knife_required": False,
            "required_equipment": ["pot"],
            "required_slots": [
                {
                    "slot_label_zh": "第1层快手面",
                    "slot_label_en": "Tier-1 Ramen",
                    "any_tags": ["ramen", "instant"],
                    "consume_servings": 1.0,
                }
            ],
            "optional_slots": [
                {
                    "slot_label_zh": "加两颗鸡蛋",
                    "slot_label_en": "Eggs",
                    "any_tags": ["egg"],
                    "consume_servings": 1.0,
                },
                {
                    "slot_label_zh": "丢一把叶菜",
                    "slot_label_en": "Leafy Veg",
                    "any_tags": ["leafy_veg", "shrimp"],
                    "consume_servings": 1.0,
                },
            ],
            "prep_chain": None,
            "steps_summary_zh": "一口锅烧水煮面，关火前打入鸡蛋并丢进洗净的青菜或冷冻虾仁，只洗一只锅。",
            "steps_summary_en": "Simmer ramen in one pot, crack in an egg and drop rinsed greens or frozen shrimp in the final 2 minutes.",
        },
        {
            "block_id": "yogurt_berry_bowl",
            "archetype": "base_plus_topping",
            "name_zh": "希腊酸奶 + 蓝莓燕麦碗（0口锅）",
            "name_en": "Zero-Pan Greek Yogurt & Berry Bowl",
            "energy_level": "exhausted_5m",
            "prep_minutes": 3,
            "pans_required": 0,
            "knife_required": False,
            "required_equipment": [],
            "required_slots": [
                {
                    "slot_label_zh": "希腊酸奶底",
                    "slot_label_en": "Greek Yogurt Base",
                    "any_tags": ["yogurt"],
                    "consume_servings": 1.0,
                }
            ],
            "optional_slots": [
                {
                    "slot_label_zh": "浆果/香蕉配料",
                    "slot_label_en": "Berries or Banana",
                    "any_tags": ["berry", "fruit"],
                    "consume_servings": 1.0,
                },
                {
                    "slot_label_zh": "燕麦或坚果",
                    "slot_label_en": "Oats or Nuts",
                    "any_tags": ["oats", "nuts"],
                    "consume_servings": 0.5,
                },
            ],
            "prep_chain": None,
            "steps_summary_zh": "直接挖进大碗里，铺上蓝莓或切片香蕉和燕麦，完全不开火、只冲一个碗。",
            "steps_summary_en": "Scoop yogurt straight into a serving bowl, top with berries or banana and oats. Zero pans, one spoon.",
        },
        {
            "block_id": "sourdough_avocado_egg",
            "archetype": "base_plus_topping",
            "name_zh": "酸种吐司 + 牛油果煎蛋",
            "name_en": "Sourdough Toast + Avocado & Egg",
            "energy_level": "exhausted_5m",
            "prep_minutes": 7,
            "pans_required": 1,
            "knife_required": False,
            "required_equipment": ["skillet"],
            "required_slots": [
                {
                    "slot_label_zh": "酸种面包",
                    "slot_label_en": "Sourdough Bread",
                    "any_tags": ["bread"],
                    "consume_servings": 1.0,
                },
                {
                    "slot_label_zh": "鸡蛋",
                    "slot_label_en": "Egg",
                    "any_tags": ["egg"],
                    "consume_servings": 1.0,
                },
            ],
            "optional_slots": [
                {
                    "slot_label_zh": "牛油果",
                    "slot_label_en": "Avocado",
                    "any_tags": ["avocado"],
                    "consume_servings": 0.5,
                }
            ],
            "prep_chain": None,
            "steps_summary_zh": "同一口平底锅烘脆两片酸种面包，顺手煎一颗蛋，抹上半颗牛油果即成。",
            "steps_summary_en": "Crisp sourdough slices in a skillet, fry an egg in the same pan, mash avocado on top.",
        },
        {
            "block_id": "one_pot_tofu_bokchoy_noodles",
            "archetype": "one_pot",
            "name_zh": "一锅味噌豆腐青菜汤面",
            "name_en": "One-Pot Miso Tofu & Bok Choy Noodles",
            "energy_level": "normal_15m",
            "prep_minutes": 12,
            "pans_required": 1,
            "knife_required": False,
            "required_equipment": ["pot"],
            "required_slots": [
                {
                    "slot_label_zh": "面条主食底",
                    "slot_label_en": "Noodle or Pasta Base",
                    "any_tags": ["ramen", "pasta", "noodle"],
                    "consume_servings": 1.0,
                },
                {
                    "slot_label_zh": "豆腐蛋白",
                    "slot_label_en": "Soft Tofu",
                    "any_tags": ["tofu"],
                    "consume_servings": 1.0,
                },
            ],
            "optional_slots": [
                {
                    "slot_label_zh": "快过期绿叶菜",
                    "slot_label_en": "Leafy Greens",
                    "any_tags": ["leafy_veg"],
                    "consume_servings": 1.0,
                },
                {
                    "slot_label_zh": "味噌酱油底料",
                    "slot_label_en": "Miso / Soy",
                    "any_tags": ["miso", "soy_sauce"],
                    "consume_servings": 1.0,
                },
            ],
            "prep_chain": None,
            "steps_summary_zh": "水开下面，勺进嫩豆腐和味噌酱油，出锅前把青菜苗烫熟，12 分钟端锅上桌。",
            "steps_summary_en": "Boil noodles, spoon in soft tofu and miso-soy broth, wilt leafy greens in the last 90 seconds.",
        },
        {
            "block_id": "fridge_sweep_egg_fried_rice",
            "archetype": "fridge_sweep",
            "name_zh": "清冰箱杂蔬鸡蛋炒饭",
            "name_en": "Fridge-Sweep Egg & Veg Fried Rice",
            "energy_level": "normal_15m",
            "prep_minutes": 14,
            "pans_required": 1,
            "knife_required": False,
            "required_equipment": ["skillet"],
            "required_slots": [
                {
                    "slot_label_zh": "米饭（优先用前一天多煮的米饭）",
                    "slot_label_en": "Rice (Prepped Base Preferred)",
                    "any_tags": ["prepped_rice", "rice"],
                    "consume_servings": 1.0,
                },
                {
                    "slot_label_zh": "鸡蛋",
                    "slot_label_en": "Eggs",
                    "any_tags": ["egg"],
                    "consume_servings": 1.0,
                },
            ],
            "optional_slots": [
                {
                    "slot_label_zh": "待清理蔬菜/香菇",
                    "slot_label_en": "Expiring Veg or Mushrooms",
                    "any_tags": ["leafy_veg", "mushroom", "carrot", "broccoli"],
                    "consume_servings": 1.0,
                },
                {
                    "slot_label_zh": "酱油调味",
                    "slot_label_en": "Soy Sauce",
                    "any_tags": ["soy_sauce"],
                    "consume_servings": 1.0,
                },
            ],
            "prep_chain": None,
            "steps_summary_zh": "热锅炒蛋推到一边，把快过期的青菜/香菇碎和米饭一起炒热，淋一圈酱油搞定。",
            "steps_summary_en": "Scramble eggs in one skillet, toss in any aging greens or mushrooms with rice and a splash of soy sauce.",
        },
        {
            "block_id": "fridge_sweep_miso_tofu_soup",
            "archetype": "fridge_sweep",
            "name_zh": "清冰箱豆腐香菇味噌锅",
            "name_en": "Fridge-Sweep Tofu & Mushroom Miso Pot",
            "energy_level": "normal_15m",
            "prep_minutes": 12,
            "pans_required": 1,
            "knife_required": False,
            "required_equipment": ["pot"],
            "required_slots": [
                {
                    "slot_label_zh": "豆腐",
                    "slot_label_en": "Tofu",
                    "any_tags": ["tofu"],
                    "consume_servings": 1.0,
                },
                {
                    "slot_label_zh": "味噌酱油",
                    "slot_label_en": "Miso / Soy",
                    "any_tags": ["miso", "soy_sauce"],
                    "consume_servings": 1.0,
                },
            ],
            "optional_slots": [
                {
                    "slot_label_zh": "待清理青菜/香菇",
                    "slot_label_en": "Expiring Greens or Mushrooms",
                    "any_tags": ["leafy_veg", "mushroom", "tomato"],
                    "consume_servings": 1.0,
                },
                {
                    "slot_label_zh": "配一碗现成米饭",
                    "slot_label_en": "Rice Side",
                    "any_tags": ["prepped_rice", "rice"],
                    "consume_servings": 1.0,
                },
            ],
            "prep_chain": None,
            "steps_summary_zh": "所有快见底的青菜和香菇丢进小汤锅，加嫩豆腐和味噌煮开即可，专救软掉的叶菜。",
            "steps_summary_en": "Simmer aging greens and mushrooms in one pot with soft tofu and miso paste; pair with prepped rice.",
        },
        {
            "block_id": "one_pot_salmon_rice",
            "archetype": "one_pot",
            "name_zh": "电饭煲三文鱼香菇焖饭（顺便备好明晚米饭）",
            "name_en": "Rice-Cooker Salmon & Shiitake Rice",
            "energy_level": "normal_15m",
            "prep_minutes": 15,
            "pans_required": 1,
            "knife_required": False,
            "required_equipment": ["rice_cooker"],
            "required_slots": [
                {
                    "slot_label_zh": "生大米主食",
                    "slot_label_en": "Dry Calrose Rice",
                    "any_tags": ["raw_rice"],
                    "consume_servings": 2.0,
                },
                {
                    "slot_label_zh": "三文鱼蛋白",
                    "slot_label_en": "Sockeye Salmon",
                    "any_tags": ["salmon"],
                    "consume_servings": 1.0,
                },
            ],
            "optional_slots": [
                {
                    "slot_label_zh": "香菇/青菜",
                    "slot_label_en": "Shiitake or Greens",
                    "any_tags": ["mushroom", "leafy_veg"],
                    "consume_servings": 1.0,
                },
                {
                    "slot_label_zh": "酱油",
                    "slot_label_en": "Soy Sauce",
                    "any_tags": ["soy_sauce"],
                    "consume_servings": 1.0,
                },
            ],
            "prep_chain": {
                "produces_base_id": "prepped_batch_rice",
                "base_name_zh": "顺手留好的熟米饭底（2餐份）",
                "base_name_en": "Prepped Batch Rice Base",
                "base_tags": ["prepped_rice", "prepped_base", "rice"],
                "label_zh": "一次多焖 2 碗饭 -> 明晚直接做 3 分钟炒饭/盖饭",
                "label_en": "Prep base once -> serves 2 quick meals",
                "serves_extra_meals": 2,
                "next_meal_hook_zh": "盛完今晚的饭，多焖的 2 碗直接装盒冷藏，明晚 5 分钟变炒饭或盖饭。",
                "next_meal_hook_en": "Box the extra 2 cups of rice immediately after plating so tomorrow turns into a 5-min fried rice or topping bowl.",
            },
            "steps_summary_zh": "米和水按平时下电饭煲，上面直接放三文鱼块、香菇和一勺酱油，按煮饭键后完全不用管。",
            "steps_summary_en": "Load rice, salmon fillet, shiitake, and a splash of soy into the rice cooker. Press cook and walk away.",
        },
        {
            "block_id": "base_rice_pork_belly_greens",
            "archetype": "base_plus_topping",
            "name_zh": "熟米饭底 + 香煎五花肉配青菜",
            "name_en": "Prepped Rice + Skillet Pork Belly & Greens",
            "energy_level": "normal_15m",
            "prep_minutes": 18,
            "pans_required": 1,
            "knife_required": True,
            "required_equipment": ["skillet"],
            "required_slots": [
                {
                    "slot_label_zh": "米饭底",
                    "slot_label_en": "Rice Base",
                    "any_tags": ["prepped_rice", "rice"],
                    "consume_servings": 1.0,
                },
                {
                    "slot_label_zh": "五花肉或鸡腿肉",
                    "slot_label_en": "Pork Belly or Chicken",
                    "any_tags": ["pork", "chicken"],
                    "consume_servings": 1.0,
                },
            ],
            "optional_slots": [
                {
                    "slot_label_zh": "青菜或西兰花",
                    "slot_label_en": "Bok Choy or Broccoli",
                    "any_tags": ["leafy_veg", "broccoli"],
                    "consume_servings": 1.0,
                }
            ],
            "prep_chain": None,
            "steps_summary_zh": "用预留熟米饭打底，平底锅煸香五花肉后同锅炒青菜，盖在热饭上。",
            "steps_summary_en": "Reheat prepped rice bowl, crisp pork belly slices in one skillet, and wilt greens in the rendered fat.",
        },
        {
            "block_id": "one_pot_beef_tomato_pasta",
            "archetype": "one_pot",
            "name_zh": "一锅番茄牛肉意面",
            "name_en": "One-Pot Beef & Tomato Pasta",
            "energy_level": "normal_15m",
            "prep_minutes": 18,
            "pans_required": 1,
            "knife_required": False,
            "required_equipment": ["pot"],
            "required_slots": [
                {
                    "slot_label_zh": "意面底",
                    "slot_label_en": "Pasta Base",
                    "any_tags": ["pasta", "noodle"],
                    "consume_servings": 1.5,
                },
                {
                    "slot_label_zh": "牛肉馅",
                    "slot_label_en": "Ground Beef",
                    "any_tags": ["beef"],
                    "consume_servings": 1.5,
                },
                {
                    "slot_label_zh": "番茄",
                    "slot_label_en": "Vine Tomatoes",
                    "any_tags": ["tomato"],
                    "consume_servings": 1.0,
                },
            ],
            "optional_slots": [
                {
                    "slot_label_zh": "奶酪收尾",
                    "slot_label_en": "Cheddar Topping",
                    "any_tags": ["cheese"],
                    "consume_servings": 0.5,
                }
            ],
            "prep_chain": None,
            "steps_summary_zh": "深锅煸散牛肉馅，丢进番茄和水直接下意面同煮 10 分钟收汁。",
            "steps_summary_en": "Brown ground beef in a deep pot, add tomatoes, water, and dry pasta together until thickened.",
        },
        {
            "block_id": "weekend_batch_chicken_potato",
            "archetype": "one_pot",
            "name_zh": "周末大锅炖鸡腿土豆（分装2顿工作日晚餐）",
            "name_en": "Weekend Batch Chicken & Potato Simmer",
            "energy_level": "weekend_40m",
            "prep_minutes": 35,
            "pans_required": 2,
            "knife_required": True,
            "required_equipment": ["pot", "rice_cooker"],
            "required_slots": [
                {
                    "slot_label_zh": "鸡腿肉",
                    "slot_label_en": "Chicken Thighs",
                    "any_tags": ["chicken"],
                    "consume_servings": 3.0,
                },
                {
                    "slot_label_zh": "耐放根茎菜",
                    "slot_label_en": "Potatoes or Carrots",
                    "any_tags": ["potato", "carrot"],
                    "consume_servings": 2.0,
                },
            ],
            "optional_slots": [
                {
                    "slot_label_zh": "酱油味噌底料",
                    "slot_label_en": "Soy / Miso Seasoning",
                    "any_tags": ["soy_sauce", "miso"],
                    "consume_servings": 1.5,
                }
            ],
            "prep_chain": {
                "produces_base_id": "prepped_braised_chicken_base",
                "base_name_zh": "分装好的鸡腿土豆熟底（2顿份）",
                "base_name_en": "Prepped Braised Chicken & Root Base",
                "base_tags": ["prepped_base", "prepped_chicken"],
                "label_zh": "一次炖一锅 -> 分装 2 顿工作日免切热菜",
                "label_en": "Prep base once -> serves 2 meals",
                "serves_extra_meals": 2,
                "next_meal_hook_zh": "放凉后直接按每顿一份装进两个保鲜盒，周中下班微波 3 分钟配饭吃。",
                "next_meal_hook_en": "Portion 2 extra boxes before washing up so two weeknights become 3-minute reheat bowls.",
            },
            "steps_summary_zh": "趁周末有空把鸡腿肉、土豆、胡萝卜和酱油一锅焖 25 分钟，顺便连明后两天的盒子一起分好。",
            "steps_summary_en": "Simmer chicken thighs, potatoes, carrots, and soy sauce for 25 mins while batching two weekday containers.",
        },
        {
            "block_id": "weekend_steak_broccoli_plate",
            "archetype": "base_plus_topping",
            "name_zh": "周末牛排配烤西兰花与土豆",
            "name_en": "Weekend Ribeye Steak + Broccoli Plate",
            "energy_level": "weekend_40m",
            "prep_minutes": 30,
            "pans_required": 2,
            "knife_required": True,
            "required_equipment": ["skillet", "pot"],
            "required_slots": [
                {
                    "slot_label_zh": "第3层周末牛排",
                    "slot_label_en": "Tier-3 Ribeye Steak",
                    "any_tags": ["steak"],
                    "consume_servings": 1.0,
                },
                {
                    "slot_label_zh": "西兰花或土豆配菜",
                    "slot_label_en": "Broccoli or Potatoes",
                    "any_tags": ["broccoli", "potato"],
                    "consume_servings": 1.0,
                },
            ],
            "optional_slots": [
                {
                    "slot_label_zh": "嫩姜青葱",
                    "slot_label_en": "Ginger & Scallion",
                    "any_tags": ["aromatic"],
                    "consume_servings": 0.5,
                }
            ],
            "prep_chain": None,
            "steps_summary_zh": "周末精力充沛时留给第 3 层兴致菜：平底锅煎牛排，另用一口小锅烫西兰花或煎土豆。",
            "steps_summary_en": "Reserve Tier-3 steak for high-energy weekend nights: sear steak in a skillet while steaming broccoli or potatoes.",
        },
    ]


def build_demo_whitelist_prices() -> dict[str, Any]:
    return {
        "active_month": "2026-12",
        "region": "Seattle / Ballard & Eastside, WA (Synthetic Demo)",
        "household_principles": {
            "food_waste_rate": "<5%",
            "chase_weekly_deals": False,
            "buying_strategy": "Waterline-First Restock + Whitelist Price Anchors",
        },
        "cross_store_comparisons": [
            {
                "cat": "熟食速食冷冻",
                "item": "日式鸡肉煎饺 (冷冻)",
                "best": "Trader Joe's (Ballard)：$3.49/袋 (4顿份)",
                "alt": "QFC：$5.49/袋",
                "note": "第 1 层兜底核心，单顿不到 $0.90。",
            },
            {
                "cat": "蛋奶豆制品",
                "item": "有机散养鸡蛋 (24枚)",
                "best": "Costco (Seattle)：$8.99/盒",
                "alt": "PCC：$7.49/12枚",
                "note": "6 个月铁稳价，Costco 买 24 枚省一半。",
            },
            {
                "cat": "蛋奶豆制品",
                "item": "超嫩有机豆腐",
                "best": "Uwajimaya (Seattle)：$1.69/盒",
                "alt": "PCC：$2.99/盒",
                "note": "亚超常年稳价，免切直接进汤面。",
            },
        ],
        "snapshots": [
            {
                "month": "2026-12",
                "skus": [
                    {
                        "id": "chicken_gyoza_t1",
                        "category": "熟食速食冷冻",
                        "name_zh": "日式鸡肉煎饺 (冷冻)",
                        "name_en": "Chicken Gyoza Potstickers",
                        "unit": "$/袋",
                        "household_actual": {
                            "store": "Trader Joe's (Ballard)",
                            "price": 3.49,
                            "date": "2026-12-04",
                            "note": "每袋约4顿Tier-1兜底",
                        },
                        "market_prices": [
                            {"store": "Trader Joe's (Ballard)", "price_low": 3.49, "price_high": 3.79, "note": "常态主力"},
                            {"store": "QFC / Kroger", "price_low": 5.29, "price_high": 5.99, "note": "贵50%+"},
                        ],
                        "best_buy_store": "Trader Joe's (Ballard)",
                        "saving_tip": "Tier-1 兜底首选，6分钟煎好且不用洗菜板。",
                    },
                    {
                        "id": "ramen_noodles_t1",
                        "category": "熟食速食冷冻",
                        "name_zh": "日式拉面鲜面条",
                        "name_en": "Fresh Ramen Noodles 2pk",
                        "unit": "$/袋",
                        "household_actual": {
                            "store": "Uwajimaya (Seattle)",
                            "price": 3.99,
                            "date": "2026-12-01",
                            "note": "自带汤包2人份",
                        },
                        "market_prices": [
                            {"store": "Uwajimaya (Seattle)", "price_low": 3.79, "price_high": 4.29, "note": "冷藏鲜面"},
                            {"store": "QFC / Kroger", "price_low": 4.99, "price_high": 5.49, "note": "货少价高"},
                        ],
                        "best_buy_store": "Uwajimaya (Seattle)",
                        "saving_tip": "去亚超补青菜豆腐时顺手拿两袋维持 Tier-1 水位。",
                    },
                    {
                        "id": "organic_eggs_24",
                        "category": "蛋奶豆与咖啡",
                        "name_zh": "有机散养鸡蛋 (24枚)",
                        "name_en": "Kirkland Organic Pasture Eggs 24ct",
                        "unit": "$/盒",
                        "household_actual": {
                            "store": "Costco (Seattle)",
                            "price": 8.99,
                            "date": "2026-12-02",
                            "note": "6个月0波动铁稳",
                        },
                        "market_prices": [
                            {"store": "Costco (Seattle)", "price_low": 8.99, "price_high": 8.99, "note": "$4.50/打"},
                            {"store": "PCC Community Markets", "price_low": 6.99, "price_high": 7.99, "note": "12枚"},
                        ],
                        "best_buy_store": "Costco (Seattle)",
                        "saving_tip": "单枚 $0.37，百搭炒饭、拉面和吐司。",
                    },
                    {
                        "id": "organic_tofu",
                        "category": "蛋奶豆与咖啡",
                        "name_zh": "超嫩有机豆腐",
                        "name_en": "Organic Silken Soft Tofu",
                        "unit": "$/盒",
                        "household_actual": {
                            "store": "Uwajimaya (Seattle)",
                            "price": 1.69,
                            "date": "2026-12-01",
                            "note": "常年稳在$1.59-$1.79",
                        },
                        "market_prices": [
                            {"store": "Uwajimaya (Seattle)", "price_low": 1.49, "price_high": 1.79, "note": "极稳低价"},
                            {"store": "PCC Community Markets", "price_low": 2.79, "price_high": 3.19, "note": "盒装"},
                        ],
                        "best_buy_store": "Uwajimaya (Seattle)",
                        "saving_tip": "每次去 Uwajimaya 带 2 盒，直接舀进味噌锅零切配。",
                    },
                    {
                        "id": "baby_bok_choy",
                        "category": "蔬菜",
                        "name_zh": "上海青苗",
                        "name_en": "Shanghai Baby Bok Choy",
                        "unit": "$/lb",
                        "household_actual": {
                            "store": "Uwajimaya (Seattle)",
                            "price": 2.55,
                            "date": "2026-12-01",
                            "note": "冬季叶菜主力",
                        },
                        "market_prices": [
                            {"store": "Uwajimaya (Seattle)", "price_low": 1.99, "price_high": 2.69, "note": "新鲜散装"},
                            {"store": "QFC / Kroger", "price_low": 3.49, "price_high": 3.99, "note": "小袋装"},
                        ],
                        "best_buy_store": "Uwajimaya (Seattle)",
                        "saving_tip": "一次买 1lb 即可（3-4天吃完），别囤多以免发黄。",
                    },
                    {
                        "id": "shiitake_mushrooms",
                        "category": "蔬菜",
                        "name_zh": "鲜香菇",
                        "name_en": "Fresh Shiitake Mushrooms",
                        "unit": "$/lb",
                        "household_actual": {
                            "store": "Uwajimaya (Seattle)",
                            "price": 5.29,
                            "date": "2026-12-01",
                            "note": "适合焖饭和汤",
                        },
                        "market_prices": [
                            {"store": "Uwajimaya (Seattle)", "price_low": 4.99, "price_high": 5.49, "note": "散装按需取"},
                            {"store": "PCC Community Markets", "price_low": 8.99, "price_high": 9.99, "note": "小盒"},
                        ],
                        "best_buy_store": "Uwajimaya (Seattle)",
                        "saving_tip": "散装拿 0.8lb 刚好够两顿焖饭和味噌汤。",
                    },
                    {
                        "id": "organic_carrots",
                        "category": "蔬菜",
                        "name_zh": "有机整根胡萝卜 (1lb)",
                        "name_en": "Organic Carrots 1lb Bag",
                        "unit": "$/袋",
                        "household_actual": {
                            "store": "Trader Joe's (Ballard)",
                            "price": 0.99,
                            "date": "2026-12-02",
                            "note": "6个月铁稳 $0.99",
                        },
                        "market_prices": [
                            {"store": "Trader Joe's (Ballard)", "price_low": 0.99, "price_high": 0.99, "note": "1lb"},
                            {"store": "PCC Community Markets", "price_low": 1.99, "price_high": 2.29, "note": "1lb"},
                        ],
                        "best_buy_store": "Trader Joe's (Ballard)",
                        "saving_tip": "耐放根茎菜，TJ's 常态 $0.99 顺路带。",
                    },
                    {
                        "id": "broccoli_crowns",
                        "category": "蔬菜",
                        "name_zh": "西兰花皇冠",
                        "name_en": "Fresh Broccoli Crowns",
                        "unit": "$/lb",
                        "household_actual": {
                            "store": "QFC / Kroger",
                            "price": 1.99,
                            "date": "2026-12-01",
                            "note": "家门口顺路补缺",
                        },
                        "market_prices": [
                            {"store": "QFC / Kroger", "price_low": 1.79, "price_high": 2.19, "note": "散称"},
                            {"store": "Costco (Seattle)", "price_low": 2.69, "price_high": 2.89, "note": "2lb预洗小朵"},
                        ],
                        "best_buy_store": "QFC / Kroger",
                        "saving_tip": "两人份散称两朵即可，避免 2lb 大袋吃不完。",
                    },
                    {
                        "id": "yukon_potatoes",
                        "category": "蔬菜",
                        "name_zh": "黄金土豆 (10lb)",
                        "name_en": "Yukon Gold Potatoes 10lb",
                        "unit": "$/袋",
                        "household_actual": {
                            "store": "Costco (Seattle)",
                            "price": 6.29,
                            "date": "2026-11-24",
                            "note": "耐放3周+",
                        },
                        "market_prices": [
                            {"store": "Costco (Seattle)", "price_low": 5.99, "price_high": 6.49, "note": "10lb"},
                            {"store": "QFC / Kroger", "price_low": 4.99, "price_high": 5.99, "note": "5lb"},
                        ],
                        "best_buy_store": "Costco (Seattle)",
                        "saving_tip": "周末炖肉和平日救急的双面根茎底。",
                    },
                    {
                        "id": "sockeye_salmon",
                        "category": "肉禽海鲜",
                        "name_zh": "野生红三文鱼排",
                        "name_en": "Wild Pacific Sockeye Salmon Fillet",
                        "unit": "$/lb",
                        "household_actual": {
                            "store": "Costco (Seattle)",
                            "price": 15.49,
                            "date": "2026-12-02",
                            "note": "冬季常态价",
                        },
                        "market_prices": [
                            {"store": "Costco (Seattle)", "price_low": 11.99, "price_high": 15.49, "note": "大条可分切冷冻"},
                            {"store": "PCC Community Markets", "price_low": 18.99, "price_high": 21.99, "note": "本地鲜切"},
                        ],
                        "best_buy_store": "Costco (Seattle)",
                        "saving_tip": "买回家先切条分冻，一顿拿一条丢电饭煲。",
                    },
                    {
                        "id": "chicken_thighs",
                        "category": "肉禽海鲜",
                        "name_zh": "去骨去皮鸡腿肉",
                        "name_en": "Boneless Skinless Chicken Thighs",
                        "unit": "$/lb",
                        "household_actual": {
                            "store": "Costco (Seattle)",
                            "price": 3.39,
                            "date": "2026-12-02",
                            "note": "自带独立小包",
                        },
                        "market_prices": [
                            {"store": "Costco (Seattle)", "price_low": 3.29, "price_high": 3.59, "note": "家庭分装"},
                            {"store": "Trader Joe's (Ballard)", "price_low": 3.99, "price_high": 4.49, "note": "小盒"},
                        ],
                        "best_buy_store": "Costco (Seattle)",
                        "saving_tip": "自带真空分包，按顿取用几乎零浪费。",
                    },
                    {
                        "id": "ground_beef",
                        "category": "肉禽海鲜",
                        "name_zh": "草饲瘦牛肉馅 (88/12)",
                        "name_en": "Grass-Fed Ground Beef 88/12",
                        "unit": "$/lb",
                        "household_actual": {
                            "store": "Costco (Seattle)",
                            "price": 6.49,
                            "date": "2026-11-24",
                            "note": "3连包冷冻",
                        },
                        "market_prices": [
                            {"store": "Costco (Seattle)", "price_low": 6.29, "price_high": 6.69, "note": "三连包"},
                            {"store": "Trader Joe's (Ballard)", "price_low": 6.99, "price_high": 7.49, "note": "1lb"},
                        ],
                        "best_buy_store": "Costco (Seattle)",
                        "saving_tip": "不需要切肉，解冻即下锅做番茄牛肉意面。",
                    },
                    {
                        "id": "pork_belly",
                        "category": "肉禽海鲜",
                        "name_zh": "带皮五花肉",
                        "name_en": "Skin-On Pork Belly",
                        "unit": "$/lb",
                        "household_actual": {
                            "store": "Uwajimaya (Seattle)",
                            "price": 5.49,
                            "date": "2026-12-01",
                            "note": "分量适中",
                        },
                        "market_prices": [
                            {"store": "Uwajimaya (Seattle)", "price_low": 5.19, "price_high": 5.79, "note": "带皮小条"},
                            {"store": "Costco (Seattle)", "price_low": 4.49, "price_high": 4.99, "note": "无皮整条"},
                        ],
                        "best_buy_store": "Uwajimaya (Seattle)",
                        "saving_tip": "买 1.5lb 切片吃 2 顿刚好。",
                    },
                    {
                        "id": "frozen_shrimp",
                        "category": "肉禽海鲜",
                        "name_zh": "去壳大虾仁 (2lb)",
                        "name_en": "Raw Tail-Off Peeled Shrimp 2lb",
                        "unit": "$/袋",
                        "household_actual": {
                            "store": "Costco (Seattle)",
                            "price": 15.99,
                            "date": "2026-11-24",
                            "note": "免剥壳冷冻常备",
                        },
                        "market_prices": [
                            {"store": "Costco (Seattle)", "price_low": 14.99, "price_high": 16.49, "note": "2lb"},
                            {"store": "Trader Joe's (Ballard)", "price_low": 8.99, "price_high": 9.99, "note": "1lb"},
                        ],
                        "best_buy_store": "Costco (Seattle)",
                        "saving_tip": "煮面时随手抓一把，5分钟补足蛋白。",
                    },
                    {
                        "id": "calrose_rice",
                        "category": "饮品与主食",
                        "name_zh": "优质珍珠米 (15lb)",
                        "name_en": "Nishiki / Tamanishiki Rice 15lb",
                        "unit": "$/袋",
                        "household_actual": {
                            "store": "Uwajimaya (Seattle)",
                            "price": 21.99,
                            "date": "2026-11-18",
                            "note": "每袋吃约3个月",
                        },
                        "market_prices": [
                            {"store": "Uwajimaya (Seattle)", "price_low": 20.99, "price_high": 22.99, "note": "15lb"},
                            {"store": "QFC / Kroger", "price_low": 11.99, "price_high": 13.49, "note": "5lb"},
                        ],
                        "best_buy_store": "Uwajimaya (Seattle)",
                        "saving_tip": "家庭基础主食，单餐米成本约 $0.92。",
                    },
                    {
                        "id": "sourdough_bread",
                        "category": "饮品与主食",
                        "name_zh": "手工酸种面包",
                        "name_en": "Artisan Sourdough Loaf",
                        "unit": "$/条",
                        "household_actual": {
                            "store": "Trader Joe's (Ballard)",
                            "price": 3.79,
                            "date": "2026-12-02",
                            "note": "切片冷冻随吃随烤",
                        },
                        "market_prices": [
                            {"store": "Trader Joe's (Ballard)", "price_low": 3.49, "price_high": 3.99, "note": "常态低价"},
                            {"store": "PCC Community Markets", "price_low": 6.49, "price_high": 7.49, "note": "烘焙坊"},
                        ],
                        "best_buy_store": "Trader Joe's (Ballard)",
                        "saving_tip": "切片冷冻可延长到 30 天，不发霉。",
                    },
                    {
                        "id": "greek_yogurt",
                        "category": "蛋奶豆与咖啡",
                        "name_zh": "希腊高蛋白原味酸奶 (32oz)",
                        "name_en": "Organic Plain Greek Yogurt 32oz",
                        "unit": "$/桶",
                        "household_actual": {
                            "store": "Trader Joe's (Ballard)",
                            "price": 5.49,
                            "date": "2026-12-04",
                            "note": "0口锅早餐/夜宵底",
                        },
                        "market_prices": [
                            {"store": "Trader Joe's (Ballard)", "price_low": 5.49, "price_high": 5.79, "note": "32oz"},
                            {"store": "QFC / Kroger", "price_low": 5.99, "price_high": 6.99, "note": "32oz"},
                        ],
                        "best_buy_store": "Trader Joe's (Ballard)",
                        "saving_tip": "比单杯酸奶省 50%，疲惫夜零厨具垫肚子。",
                    },
                    {
                        "id": "organic_blueberries",
                        "category": "水果",
                        "name_zh": "有机蓝莓 (18oz)",
                        "name_en": "Organic Blueberries 18oz",
                        "unit": "$/盒",
                        "household_actual": {
                            "store": "Costco (Seattle)",
                            "price": 5.89,
                            "date": "2026-12-02",
                            "note": "洗净直接配酸奶",
                        },
                        "market_prices": [
                            {"store": "Costco (Seattle)", "price_low": 4.99, "price_high": 6.29, "note": "18oz"},
                            {"store": "PCC Community Markets", "price_low": 4.49, "price_high": 5.49, "note": "6oz"},
                        ],
                        "best_buy_store": "Costco (Seattle)",
                        "saving_tip": "零切配水果，洗一把就能配酸奶或燕麦。",
                    },
                    {
                        "id": "hass_avocados",
                        "category": "水果",
                        "name_zh": "哈斯牛油果 (4个装)",
                        "name_en": "Hass Avocados 4ct Bag",
                        "unit": "$/袋",
                        "household_actual": {
                            "store": "Trader Joe's (Ballard)",
                            "price": 3.98,
                            "date": "2026-12-02",
                            "note": "大小适中",
                        },
                        "market_prices": [
                            {"store": "Trader Joe's (Ballard)", "price_low": 3.69, "price_high": 4.29, "note": "4个"},
                            {"store": "QFC / Kroger", "price_low": 1.50, "price_high": 2.00, "note": "单个"},
                        ],
                        "best_buy_store": "Trader Joe's (Ballard)",
                        "saving_tip": "配酸种面包+煎蛋就是 7 分钟一餐。",
                    },
                    {
                        "id": "baby_spinach",
                        "category": "蔬菜",
                        "name_zh": "有机嫩菠菜 (6oz小袋)",
                        "name_en": "Organic Baby Spinach",
                        "unit": "$/袋",
                        "household_actual": {
                            "store": "Trader Joe's (Ballard)",
                            "price": 2.29,
                            "date": "2026-12-08",
                            "note": "改买6oz小袋零萎蔫",
                        },
                        "market_prices": [
                            {"store": "Trader Joe's (Ballard)", "price_low": 2.29, "price_high": 2.49, "note": "6oz刚好两顿"},
                            {"store": "Costco (Seattle)", "price_low": 4.49, "price_high": 4.99, "note": "1lb大盒易放烂"},
                        ],
                        "best_buy_store": "Trader Joe's (Ballard)",
                        "saving_tip": "复盘后从 Costco 1lb 大盒换成 TJ's 6oz 小袋，彻底解决第6天发黄浪费。",
                    },
                    {
                        "id": "organic_milk",
                        "category": "蛋奶豆与咖啡",
                        "name_zh": "有机全脂鲜奶 (半加仑)",
                        "name_en": "Organic Whole Milk Half Gallon",
                        "unit": "$/盒",
                        "household_actual": {
                            "store": "Trader Joe's (Ballard)",
                            "price": 4.29,
                            "date": "2026-12-02",
                            "note": "半加仑不过期",
                        },
                        "market_prices": [
                            {"store": "Trader Joe's (Ballard)", "price_low": 4.29, "price_high": 4.49, "note": "半加仑"},
                            {"store": "PCC Community Markets", "price_low": 5.49, "price_high": 5.99, "note": "本地牧场"},
                        ],
                        "best_buy_store": "Trader Joe's (Ballard)",
                        "saving_tip": "两人厨房买半加仑刚好一周喝完。",
                    },
                ],
            }
        ],
    }


def _make_receipt(
    *,
    image_file: str,
    date_str: str,
    time_str: str,
    store_std: str,
    store_name: str,
    items: list[dict[str, Any]],
    status: str = "active",
    scope: str = "daily_grocery",
    receipt_type: str = "grocery",
    tax: float = 0.0,
    tip: float = 0.0,
    notes: str = "",
) -> dict[str, Any]:
    subtotal = round(sum(float(i["line_total"]) for i in items), 2)
    total_savings = round(sum(float(i.get("discount", 0.0)) for i in items), 2)
    total = round(subtotal + tax + tip, 2)
    return {
        "image_file": image_file,
        "status": status,
        "scope": scope,
        "receipt_type": receipt_type,
        "date": date_str,
        "time": time_str,
        "store_std": store_std,
        "store_name": store_name,
        "store_address_or_city": "Seattle, WA",
        "subtotal": subtotal,
        "tax": round(tax, 2),
        "tip": round(tip, 2),
        "total": total,
        "total_savings": total_savings,
        "payment_method": "Jordan · Visa ****3184",
        "notes": notes,
        "items": items,
    }


def _item(
    category: str,
    zh: str,
    en: str,
    raw: str,
    qty: float,
    weight_lb: float,
    unit_price: float,
    unit_type: str,
    line_total: float,
    discount: float = 0.0,
) -> dict[str, Any]:
    return {
        "category": category,
        "product_name_zh": zh,
        "product_name_en": en,
        "raw_name": raw,
        "quantity": qty,
        "weight_lb": weight_lb,
        "unit_price": unit_price,
        "unit_type": unit_type,
        "line_total": round(line_total, 2),
        "discount": round(discount, 2),
    }


def build_demo_receipts() -> dict[str, dict[str, Any]]:
    nov_receipts = {
        "month": "2026-11",
        "receipts": [
            _make_receipt(
                image_file="SEA_202611_01.jpg",
                date_str="2026-11-17",
                time_str="17:45",
                store_std="Uwajimaya (Seattle)",
                store_name="UWAJIMAYA SEATTLE",
                notes="第1周：珍珠米大袋 + 亚超调味 + 鲜面条 + 豆腐",
                items=[
                    _item("主食粮油调味", "优质珍珠米 (15lb)", "Nishiki / Tamanishiki Rice 15lb", "NISHIKI RICE 15LB", 1, 0.0, 21.99, "袋", 21.99),
                    _item("主食粮油调味", "生抽酱油 / 味噌酱补货", "Japanese Soy Sauce / Miso", "KIKKOMAN / MISO", 1, 0.0, 5.19, "瓶", 5.19),
                    _item("熟食速食冷冻", "日式拉面鲜面条", "Fresh Ramen Noodles 2pk", "SUN NOODLE RAMEN", 2, 0.0, 3.99, "袋", 7.98),
                    _item("蛋奶豆制品", "超嫩有机豆腐", "Organic Silken Soft Tofu", "ORG SOFT TOFU", 2, 0.0, 1.69, "盒", 3.38),
                    _item("蔬菜", "上海青苗", "Shanghai Baby Bok Choy", "BABY BOK CHOY", 1, 1.15, 2.52, "lb", 2.90),
                    _item("蔬菜", "鲜香菇", "Fresh Shiitake Mushrooms", "FRESH SHIITAKE", 1, 0.80, 5.25, "lb", 4.20),
                ],
            ),
            _make_receipt(
                image_file="SEA_202611_02.jpg",
                date_str="2026-11-18",
                time_str="18:10",
                store_std="Trader Joe's (Ballard)",
                store_name="TRADER JOE'S #130 BALLARD",
                notes="第1周：冷冻煎饺 + 酸奶 + 酸种面包 + 胡萝卜",
                items=[
                    _item("熟食速食冷冻", "日式鸡肉煎饺 (冷冻)", "Chicken Gyoza Potstickers", "CHKN GYOZA FROZ", 2, 0.0, 3.49, "袋", 6.98),
                    _item("蛋奶豆制品", "希腊高蛋白原味酸奶 (32oz)", "Organic Greek Yogurt 32oz", "ORG GREEK YOGURT", 1, 0.0, 5.49, "桶", 5.49),
                    _item("零食饮料烘焙", "手工酸种面包", "Artisan Sourdough Loaf", "SOURDOUGH BREAD", 1, 0.0, 3.79, "条", 3.79),
                    _item("蔬菜", "有机整根胡萝卜 (1lb)", "Organic Carrots 1lb", "ORG CARROTS 1LB", 1, 0.0, 0.99, "袋", 0.99),
                    _item("水果", "哈斯牛油果 (4个装)", "Hass Avocados 4ct", "HASS AVOCADOS 4CT", 1, 0.0, 3.98, "袋", 3.98),
                ],
            ),
            _make_receipt(
                image_file="SEA_202611_03.jpg",
                date_str="2026-11-24",
                time_str="16:35",
                store_std="Costco (Seattle)",
                store_name="COSTCO WHOLESALE #0001",
                notes="第2周：大宗蛋白、鸡蛋、冷冻虾仁、意面与土豆",
                items=[
                    _item("蛋奶豆制品", "有机散养鸡蛋 (24枚)", "Kirkland Organic Pasture Eggs 24ct", "KS ORG EGGS 24CT", 1, 0.0, 8.99, "盒", 8.99),
                    _item("肉禽", "去骨去皮鸡腿肉", "Boneless Skinless Chicken Thighs", "KS CHKN THIGHS", 1, 3.45, 3.39, "lb", 11.70),
                    _item("肉禽", "草饲瘦牛肉馅 (88/12)", "Grass-Fed Ground Beef", "ORG GROUND BEEF", 1, 3.60, 6.49, "lb", 23.36),
                    _item("海鲜", "去壳大虾仁 (2lb)", "Raw Peeled Shrimp 2lb", "KS RAW SHRIMP 2LB", 1, 0.0, 15.99, "袋", 15.99),
                    _item("主食粮油调味", "有机燕麦片 / 意面家庭装", "Organic Rolled Oats / Pasta Pack", "ORG OATS & PASTA", 1, 0.0, 11.29, "组", 11.29),
                    _item("蔬菜", "黄金土豆 (10lb)", "Yukon Gold Potatoes 10lb", "YUKON GOLD 10LB", 1, 0.0, 6.29, "袋", 6.29),
                    _item("水果", "有机蓝莓 (18oz)", "Organic Blueberries 18oz", "ORG BLUEBERRIES 18OZ", 1, 0.0, 5.89, "盒", 5.89),
                    _item("蔬菜", "有机嫩菠菜 (1lb)", "Organic Baby Spinach 1lb", "ORG BABY SPINACH", 1, 0.0, 4.49, "盒", 4.49),
                ],
            ),
            _make_receipt(
                image_file="SEA_202611_04.jpg",
                date_str="2026-11-29",
                time_str="19:15",
                store_std="Dick's Drive-In",
                store_name="DICK'S DRIVE-IN WALLINGFORD",
                scope="daily_dining",
                receipt_type="dining",
                tax=2.05,
                notes="加班后外食对比基线",
                items=[
                    _item("餐饮外卖", "汉堡薯条外带", "Burgers & Fries Takeout", "FOOD & BEVERAGE", 1, 0.0, 20.45, "餐", 20.45),
                ],
            ),
        ],
    }

    dec_receipts = {
        "month": "2026-12",
        "receipts": [
            _make_receipt(
                image_file="SEA_202612_01.jpg",
                date_str="2026-12-02",
                time_str="17:48",
                store_std="Costco (Seattle)",
                store_name="COSTCO WHOLESALE #0001",
                notes="第3周：三文鱼、肋眼牛排（Tier-3）与奶酪番茄补货",
                items=[
                    _item("海鲜", "野生红三文鱼排", "Wild Sockeye Salmon Fillet", "WILD SOCKEYE SALMON", 1, 2.80, 15.49, "lb", 43.37),
                    _item("肉禽", "精选牛排 / 肋眼切块", "USDA Choice Ribeye / Strip", "CHOICE BEEF STEAK", 1, 2.10, 14.90, "lb", 31.29),
                    _item("蛋奶豆制品", "熟成车打奶酪块 (2lb)", "Tillamook Sharp Cheddar 2lb", "TILLAMOOK CHEDDAR 2LB", 1, 0.0, 10.99, "块", 10.99),
                    _item("蔬菜", "带枝串番茄 (4lb)", "Tomatoes on the Vine 4lb", "TOMATOES VINE 4LB", 1, 0.0, 7.79, "盒", 7.79),
                    _item("零食饮料烘焙", "无糖风味气泡水 (24罐)", "Sparkling Water 24-Pack", "SPARKLING WTR 24PK", 1, 0.0, 10.99, "箱", 10.99),
                ],
            ),
            _make_receipt(
                image_file="SEA_202612_02.jpg",
                date_str="2026-12-06",
                time_str="18:05",
                store_std="QFC / Kroger",
                store_name="QFC #847 BALLARD",
                notes="家门口补西兰花与蜂蜜脆苹果",
                items=[
                    _item("蔬菜", "西兰花皇冠", "Fresh Broccoli Crowns", "BROCCOLI CROWNS", 1, 1.45, 2.00, "lb", 2.90),
                    _item("水果", "华州蜜脆苹果", "WA Honeycrisp Apples", "WA HONEYCRISP APPL", 1, 2.60, 1.55, "lb", 4.03),
                ],
            ),
            _make_receipt(
                image_file="SEA_202612_03.jpg",
                date_str="2026-12-08",
                time_str="12:40",
                store_std="Uwajimaya (Seattle)",
                store_name="UWAJIMAYA SEATTLE",
                notes="五花肉、抹茶甜点（Tier-3）与酱油",
                items=[
                    _item("肉禽", "带皮五花肉", "Skin-On Pork Belly", "PORK BELLY SKIN ON", 1, 1.50, 5.49, "lb", 8.24),
                    _item("零食饮料烘焙", "抹茶红豆麻薯/烘焙点心", "Matcha Bakery Treats", "UWAJIMAYA BAKERY", 1, 0.0, 6.84, "盒", 6.84),
                ],
            ),
            _make_receipt(
                image_file="SEA_202612_04.jpg",
                date_str="2026-12-11",
                time_str="17:30",
                store_std="Uwajimaya (Seattle)",
                store_name="UWAJIMAYA SEATTLE",
                notes="第4周末前短效叶菜与嫩豆腐补货",
                items=[
                    _item("蔬菜", "上海青苗", "Shanghai Baby Bok Choy", "BABY BOK CHOY", 1, 1.10, 2.55, "lb", 2.81),
                    _item("蛋奶豆制品", "超嫩有机豆腐", "Organic Silken Soft Tofu", "ORG SOFT TOFU", 1, 0.0, 1.69, "盒", 1.69),
                    _item("蔬菜", "鲜香菇", "Fresh Shiitake Mushrooms", "FRESH SHIITAKE", 1, 0.75, 5.29, "lb", 3.97),
                ],
            ),
            _make_receipt(
                image_file="SEA_202612_CANCELLED.jpg",
                date_str="2026-12-12",
                time_str="14:15",
                store_std="Target",
                store_name="TARGET BALLARD",
                status="cancelled_pair",
                scope="special_refund_or_zero",
                receipt_type="household",
                notes="退换抵消单，桥接层必须自动跳过",
                items=[
                    _item("熟食速食冷冻", "冷冻鸡肉煎饺测试退单", "Cancelled Frozen Gyoza", "CANCELLED GYOZA", 2, 0.0, 5.99, "袋", 11.98),
                ],
            ),
            _make_receipt(
                image_file="SEA_202612_DINING.jpg",
                date_str="2026-12-12",
                time_str="19:50",
                store_std="Ballard Noodle Bar",
                store_name="BALLARD NOODLE BAR",
                scope="daily_dining",
                receipt_type="dining",
                tax=2.15,
                tip=4.00,
                notes="低配夜外出吃面",
                items=[
                    _item("餐饮外卖", "拉面堂食外食", "Ramen Bowl Dining", "DINING RAMEN", 1, 0.0, 18.40, "餐", 18.40),
                ],
            ),
        ],
    }

    # Live sample receipt compatible with home-ledger-harness, ready for one-click import in Tab 4 / CLI!
    sample_live_receipt = {
        "month": "2026-12",
        "receipts": [
            _make_receipt(
                image_file="SEA_202612_LIVE_BRIDGE.jpg",
                date_str="2026-12-14",
                time_str="17:20",
                store_std="Trader Joe's (Ballard)",
                store_name="TRADER JOE'S #130 BALLARD",
                notes="下班顺路快速补足第1层兜底水位线 + 酸奶酸种面包",
                items=[
                    _item("熟食速食冷冻", "日式鸡肉煎饺 (冷冻)", "Chicken Gyoza Potstickers", "CHKN GYOZA FROZ", 1, 0.0, 3.49, "袋", 3.49),
                    _item("熟食速食冷冻", "日式拉面鲜面条", "Fresh Ramen Noodles 2pk", "SUN NOODLE RAMEN", 1, 0.0, 3.99, "袋", 3.99),
                    _item("蛋奶豆制品", "希腊高蛋白原味酸奶 (32oz)", "Organic Greek Yogurt 32oz", "ORG GREEK YOGURT", 1, 0.0, 5.49, "桶", 5.49),
                    _item("零食饮料烘焙", "手工酸种面包", "Artisan Sourdough Loaf", "SOURDOUGH BREAD", 1, 0.0, 3.79, "条", 3.79),
                    _item("蔬菜", "有机整根胡萝卜 (1lb)", "Organic Carrots 1lb", "ORG CARROTS 1LB", 1, 0.0, 0.99, "袋", 0.99),
                ],
            )
        ],
    }

    for payload in (nov_receipts, dec_receipts, sample_live_receipt):
        for receipt in payload["receipts"]:
            errs = validate_receipt_record(receipt)
            if errs:
                raise AssertionError(f"Generated invalid demo receipt: {errs}")

    return {
        "2026-11": nov_receipts,
        "2026-12": dec_receipts,
        "sample_live": sample_live_receipt,
    }


def generate_demo_dataset(
    out_dir: str | Path | None = None,
    seed: int = DEMO_SEED,
) -> dict[str, Any]:
    """Deterministically generate 4-week Seattle kitchen & home-ledger-harness demo bundle."""
    rng = random.Random(seed)
    config = build_demo_kitchen_config()
    blocks = build_demo_meal_blocks()
    whitelist = build_demo_whitelist_prices()
    receipts_by_month = build_demo_receipts()

    state: dict[str, Any] = {
        "as_of_date": "2026-11-17",
        "zero_thought_waterline": config["zero_thought_waterline"],
        "tier3_max_items": config["tier3_max_items"],
        "items": [],
        "ingested_receipts": [],
        "unmapped_skus": [],
    }
    logs: list[dict[str, Any]] = []

    all_receipts = receipts_by_month["2026-11"]["receipts"] + receipts_by_month["2026-12"]["receipts"]
    receipts_by_date: dict[str, list[dict[str, Any]]] = {}
    for rec in all_receipts:
        receipts_by_date.setdefault(rec["date"], []).append(rec)

    start_day = date(2026, 11, 17)
    end_day = date(2026, 12, 14)
    total_days = (end_day - start_day).days + 1

    waterline_history: list[dict[str, Any]] = []

    for offset in range(total_days):
        cur = start_day + timedelta(days=offset)
        cur_iso = cur.isoformat()
        state["as_of_date"] = cur_iso

        if cur_iso in receipts_by_date:
            ingest_receipts_payload(
                state,
                {"month": cur_iso[:7], "receipts": receipts_by_date[cur_iso]},
                custom_rules=config["sku_mapping_rules"],
                whitelist_data=whitelist,
            )

        # Realistic Seattle 4-week meal cadence
        weekday = cur.weekday()  # 0=Mon .. 6=Sun
        if cur_iso in ("2026-11-29", "2026-12-12"):
            log_low_spec_night(
                logs,
                as_of_date=cur_iso,
                note="Long workday — takeout ramen/burger night (zero guilt, system stays intact).",
                est_cost_usd=21.50 if cur_iso == "2026-11-29" else 24.55,
            )
        else:
            if weekday in (5, 6):
                energy = "weekend_40m" if offset % 2 == 0 else "normal_15m"
                max_pans = 2
            elif weekday in (1, 3):
                energy = "exhausted_5m"
                max_pans = 1
            else:
                energy = rng.choice(["exhausted_5m", "normal_15m", "normal_15m"])
                max_pans = 1

            picked = pick_meals(
                state,
                blocks,
                energy_level=energy,
                max_pans=max_pans,
                as_of_date=cur_iso,
                meal_logs=logs,
                available_equipment=config["equipment"],
            )
            if picked["picks"]:
                chosen = picked["picks"][0]
                friction = ""
                if chosen["block_id"] == "weekend_batch_chicken_potato":
                    friction = "Chopping Yukon potatoes took 8 mins; batched 2 extra weekday boxes to compensate."
                elif chosen["block_id"] == "freezer_gyoza_rescue" and weekday in (1, 3):
                    friction = "Zero-chop Tuesday rescue — done in 7 mins, 1 skillet."
                cook_meal(
                    state,
                    blocks,
                    chosen["block_id"],
                    as_of_date=cur_iso,
                    meal_logs=logs,
                    friction_note=friction,
                )
            else:
                log_low_spec_night(
                    logs,
                    as_of_date=cur_iso,
                    note="Low stock fallback — ordered takeout cleanly.",
                    est_cost_usd=22.00,
                )

        # Record 1 realistic spinach waste lesson on Nov 30 so 5-min retro demonstrates shrinking pack size
        if cur_iso == "2026-11-30":
            for item in state["items"]:
                if item["item_id"] == "baby_spinach" and item["stock_state"] != "out":
                    set_stock_state(state, "baby_spinach", "out")
                    logs[-1]["wasted_items"].append(
                        {
                            "item_id": "baby_spinach",
                            "note": "1lb Costco spinach box too big for 2 people — wilted on day 6; switch to TJ's small bag.",
                        }
                    )

        waterline_history.append(
            {
                "date": cur_iso,
                "zero_thought_meals": compute_zero_thought_meals_remaining(state),
                "waterline": config["zero_thought_waterline"],
            }
        )

    # Calibrate final Dec 14 snapshot cleanly for a clear, illustrative demo state:
    # - Tier 1: 3 meals remaining (1 below waterline=4, so Restock P1 fires AND live Tab 4 import brings it to 9!)
    # - Tier 2: Baby Bok Choy (urgent, 1 day left) & Soft Tofu (urgent, 2 days left), plus some low/out staples
    # - Tier 3: 2/3 cap used (Ribeye + Matcha Bakery)
    state["as_of_date"] = DEMO_AS_OF_DATE
    for item in state["items"]:
        iid = item["item_id"]
        if iid == "chicken_gyoza_t1":
            item["servings_remaining"] = 2.0
            item["stock_state"] = "plenty"
        elif iid == "ramen_noodles_t1":
            item["servings_remaining"] = 1.0
            item["stock_state"] = "low"
        elif iid == "baby_bok_choy":
            item["servings_remaining"] = 2.0
            item["stock_state"] = "low"
            item["restocked_on"] = "2026-12-11"
            item["expires_on"] = "2026-12-15"  # 1 day left -> urgent rescue!
        elif iid == "organic_tofu":
            item["servings_remaining"] = 2.0
            item["stock_state"] = "low"
            item["restocked_on"] = "2026-12-11"
            item["expires_on"] = "2026-12-16"  # 2 days left -> urgent rescue!
        elif iid == "shiitake_mushrooms":
            item["servings_remaining"] = 2.0
            item["stock_state"] = "low"
            item["restocked_on"] = "2026-12-12"
            item["expires_on"] = "2026-12-17"  # 3 days left -> watch rescue
        elif iid == "greek_yogurt":
            set_stock_state(state, iid, "out")
        elif iid == "sourdough_bread":
            set_stock_state(state, iid, "out")
        elif iid == "organic_carrots":
            set_stock_state(state, iid, "low")
            item["restocked_on"] = "2026-12-08"
            item["expires_on"] = "2026-12-22"
        elif iid == "broccoli_crowns":
            item["servings_remaining"] = 2.0
            item["stock_state"] = "low"
            item["restocked_on"] = "2026-12-11"
            item["expires_on"] = "2026-12-19"
        elif iid == "vine_tomatoes":
            item["servings_remaining"] = 3.0
            item["stock_state"] = "plenty"
            item["restocked_on"] = "2026-12-11"
            item["expires_on"] = "2026-12-19"
        elif iid == "pork_belly":
            item["servings_remaining"] = 2.0
            item["stock_state"] = "low"
            item["restocked_on"] = "2026-12-12"
            item["expires_on"] = "2026-12-19"
        elif iid == "yukon_potatoes":
            item["servings_remaining"] = 5.0
            item["stock_state"] = "plenty"
            item["restocked_on"] = "2026-12-06"
            item["expires_on"] = "2026-12-27"
        elif iid == "organic_blueberries":
            item["servings_remaining"] = 2.0
            item["stock_state"] = "low"
            item["restocked_on"] = "2026-12-12"
            item["expires_on"] = "2026-12-18"
        elif iid == "organic_eggs_24":
            item["servings_remaining"] = 6.0
            item["stock_state"] = "plenty"
            item["restocked_on"] = "2026-12-06"
            item["expires_on"] = "2026-12-27"
        elif iid == "calrose_rice":
            item["servings_remaining"] = 12.0
            item["stock_state"] = "plenty"
        elif iid == "chicken_thighs":
            item["servings_remaining"] = 3.0
            item["stock_state"] = "low"
            item["restocked_on"] = "2026-12-06"
            item["expires_on"] = "2026-12-27"
        elif iid == "prepped_braised_chicken_base":
            item["servings_remaining"] = 1.0
            item["stock_state"] = "low"
            item["restocked_on"] = "2026-12-13"
            item["expires_on"] = "2026-12-16"
        elif iid == "choice_ribeye_t3":
            item["servings_remaining"] = 2.0
            item["stock_state"] = "low"
            item["restocked_on"] = "2026-12-12"
            item["expires_on"] = "2026-12-19"
        elif iid == "matcha_bakery_t3":
            item["servings_remaining"] = 2.0
            item["stock_state"] = "low"
            item["restocked_on"] = "2026-12-13"
            item["expires_on"] = "2026-12-18"

    # Ensure prepped batch rice base is available for quick fridge-sweep fried rice!
    has_batch_rice = any(i["item_id"] == "prepped_batch_rice" for i in state["items"])
    if not has_batch_rice:
        state["items"].append(
            {
                "item_id": "prepped_batch_rice",
                "name_zh": "顺手留好的熟米饭底（2餐份）",
                "name_en": "Prepped Batch Rice Base",
                "tier": 2,
                "slot_role": "staple_dry",
                "stock_state": "low",
                "servings_remaining": 2.0,
                "prep_friction": "zero_prep",
                "prep_window_days": 3,
                "restocked_on": "2026-12-13",
                "expires_on": "2026-12-16",
                "unit_cost_usd": 0.92,
                "is_prep_chain_base": True,
                "tags": ["prepped_rice", "prepped_base", "rice"],
            }
        )

    # Ensure everyday scallion & ginger aromatic anchor is on hand for creator video matching
    has_scallion = any(i["item_id"] == "ginger_scallion" for i in state["items"])
    if not has_scallion:
        state["items"].append(
            {
                "item_id": "ginger_scallion",
                "name_zh": "小葱与生姜",
                "name_en": "Scallions & Ginger",
                "tier": 2,
                "slot_role": "condiment",
                "stock_state": "plenty",
                "servings_remaining": 5.0,
                "prep_friction": "chop_required",
                "prep_window_days": 10,
                "restocked_on": "2026-12-11",
                "expires_on": "2026-12-21",
                "unit_cost_usd": 0.35,
                "tags": ["aromatic", "condiment"],
            }
        )

    # Enrich recent cooking logs with realistic human creator-video journal entries
    if len(logs) >= 6:
        logs[-1]["friction_note"] = "照着美食作家王刚做了蛋炒饭 · 隔夜米饭提前捏散，只放盐和葱花 10 分钟搞定。"
        logs[-3]["friction_note"] = "照着小高姐做了不出水番茄炒蛋 · 盐全撒在番茄上，鸡蛋蓬松不析水。"
        logs[-4]["friction_note"] = "照着 J. Kenji López-Alt 做了升级版泡面 · 提前半分钟关火余温烫熟，加了蛋和上海青。"

    waterline_history[-1]["zero_thought_meals"] = compute_zero_thought_meals_remaining(state)

    errors = validate_pantry_state(state)
    if errors:
        raise AssertionError(f"Generated invalid demo pantry_state: {errors}")

    if out_dir is not None:
        base = Path(out_dir)
        save_json(base / "kitchen_config.json", config)
        save_json(base / "meal_blocks.json", {"blocks": blocks})
        save_json(base / "pantry_state.json", state)
        save_json(base / "meal_log.json", {"logs": logs})
        save_json(base / "home_ledger_sample" / "whitelist_prices.json", whitelist)
        save_json(base / "home_ledger_sample" / "receipts" / "2026-11.json", receipts_by_month["2026-11"])
        save_json(base / "home_ledger_sample" / "receipts" / "2026-12.json", receipts_by_month["2026-12"])
        save_json(base / "home_ledger_sample" / "sample_live_receipt.json", receipts_by_month["sample_live"])

    restock = compute_restock_checklist(state, blocks, whitelist)
    retro = compute_weekly_retro(
        state,
        logs,
        as_of_date=DEMO_AS_OF_DATE,
        takeout_baseline_usd=config["takeout_baseline_usd"],
    )

    picks_by_mode = {
        "exhausted_5m": pick_meals(state, blocks, energy_level="exhausted_5m", max_pans=1, as_of_date=DEMO_AS_OF_DATE, meal_logs=logs),
        "normal_15m": pick_meals(state, blocks, energy_level="normal_15m", max_pans=1, as_of_date=DEMO_AS_OF_DATE, meal_logs=logs),
        "weekend_40m": pick_meals(state, blocks, energy_level="weekend_40m", max_pans=2, as_of_date=DEMO_AS_OF_DATE, meal_logs=logs),
    }

    video_picks_by_mood = {
        "exhausted_10m": pick_tonight_videos(state, mood="exhausted_10m", max_pans=1, as_of_date=DEMO_AS_OF_DATE),
        "normal_20m": pick_tonight_videos(state, mood="normal_20m", max_pans=1, as_of_date=DEMO_AS_OF_DATE),
        "weekend_40m": pick_tonight_videos(state, mood="weekend_40m", max_pans=2, as_of_date=DEMO_AS_OF_DATE),
    }

    return {
        "meta": {
            "seed": seed,
            "as_of_date": DEMO_AS_OF_DATE,
            "window": "2026-11-17 to 2026-12-14 (28 days)",
            "household": config["household_name"],
            "region": config["region"],
        },
        "kitchen_config": config,
        "meal_blocks": blocks,
        "pantry_state": state,
        "meal_logs": logs,
        "whitelist_prices": whitelist,
        "sample_live_receipt": receipts_by_month["sample_live"],
        "inventory_summary": summarize_inventory(state, DEMO_AS_OF_DATE),
        "waterline": get_waterline_status(state),
        "tier3": get_tier3_status(state),
        "expiring_alerts": get_expiring_alerts(state, DEMO_AS_OF_DATE, within_days=3),
        "restock": restock,
        "retro": retro,
        "picks_by_mode": picks_by_mode,
        "waterline_history": waterline_history,
        "creators": CREATORS,
        "ingredient_groups": INGREDIENT_GROUPS,
        "cooking_methods": COOKING_METHODS,
        "video_recipes": get_creator_catalog(),
        "ingredient_catalog": INGREDIENT_CATALOG,
        "pantry_staples": sorted(PANTRY_STAPLES),
        "pantry_id_to_tokens": PANTRY_ID_TO_TOKENS,
        "pantry_tag_to_tokens": PANTRY_TAG_TO_TOKENS,
        "video_picks_by_mood": video_picks_by_mood,
    }
