// Pure strict TypeScript engine mirroring inventory.py, planner.py, ledger_bridge.py & video_shelf.py

const BRIDGE_FOOD_CATEGORIES = new Set<string>([
  '肉禽',
  '海鲜',
  '蔬菜',
  '水果',
  '蛋奶豆制品',
  '主食粮油调味',
  '熟食速食冷冻',
  '零食饮料烘焙',
]);

const NON_MEAL_SKIP_TOKENS = [
  'coffee',
  'roast beans',
  'sparkling water',
  'sparkling wtr',
  'pouches',
  '咖啡',
  '气泡水',
  '果泥',
];

interface SkuRule {
  tokens: string[];
  item_id: string;
  tier: 1 | 2 | 3;
  slot_role: SlotRole;
  prep_friction: PrepFriction;
  prep_window_days: number;
  servings_per_unit: number;
  whitelist_id?: string;
  tags: string[];
}

const TS_SKU_RULES: SkuRule[] = [
  {
    tokens: ['gyoza', 'potsticker', 'dumpling', '水饺', '煎饺', '馄饨', '包子', '烧卖'],
    item_id: 'chicken_gyoza_t1',
    tier: 1,
    slot_role: 'instant_meal',
    prep_friction: 'zero_prep',
    prep_window_days: 90,
    servings_per_unit: 4,
    whitelist_id: 'chicken_gyoza_t1',
    tags: ['dumpling', 'gyoza', 'freezer', 'tier1_fast'],
  },
  {
    tokens: ['ramen', 'sun noodle', 'instant noodle', '方便面', '拉面', '拌面', '螺蛳粉'],
    item_id: 'ramen_noodles_t1',
    tier: 1,
    slot_role: 'instant_meal',
    prep_friction: 'zero_prep',
    prep_window_days: 30,
    servings_per_unit: 2,
    whitelist_id: 'ramen_noodles_t1',
    tags: ['noodle', 'ramen', 'instant', 'tier1_fast'],
  },
  {
    tokens: ['instant rice', 'udon bowl', 'frozen fried rice', '自热', '方便米饭', '即食汤'],
    item_id: 'ready_meal_bowls_t1',
    tier: 1,
    slot_role: 'instant_meal',
    prep_friction: 'zero_prep',
    prep_window_days: 90,
    servings_per_unit: 2,
    tags: ['instant', 'ready_bowl', 'tier1_fast'],
  },
  {
    tokens: ['nishiki', 'tamanishiki', 'calrose', 'rice 15lb', 'jasmine rice', '珍珠米', '大米'],
    item_id: 'calrose_rice',
    tier: 2,
    slot_role: 'staple_dry',
    prep_friction: 'zero_prep',
    prep_window_days: 180,
    servings_per_unit: 24,
    whitelist_id: 'calrose_rice',
    tags: ['rice', 'raw_rice', 'staple'],
  },
  {
    tokens: ['oats & pasta', 'rolled oats', 'pasta', '燕麦', '意面', '挂面'],
    item_id: 'oats_and_pasta',
    tier: 2,
    slot_role: 'staple_dry',
    prep_friction: 'zero_prep',
    prep_window_days: 180,
    servings_per_unit: 10,
    tags: ['oats', 'pasta', 'noodle', 'staple'],
  },
  {
    tokens: ['soy sauce', 'miso', 'kikkoman', '酱油', '味噌', '生抽'],
    item_id: 'soy_miso_sauce',
    tier: 2,
    slot_role: 'condiment',
    prep_friction: 'zero_prep',
    prep_window_days: 180,
    servings_per_unit: 20,
    tags: ['condiment', 'soy_sauce', 'miso'],
  },
  {
    tokens: ['sourdough', '酸种面包', '吐司'],
    item_id: 'sourdough_bread',
    tier: 2,
    slot_role: 'staple_dry',
    prep_friction: 'zero_prep',
    prep_window_days: 7,
    servings_per_unit: 8,
    whitelist_id: 'sourdough_bread',
    tags: ['bread', 'toast', 'staple'],
  },
  {
    tokens: ['eggs', 'egg', '鸡蛋'],
    item_id: 'organic_eggs_24',
    tier: 2,
    slot_role: 'protein',
    prep_friction: 'zero_prep',
    prep_window_days: 21,
    servings_per_unit: 12,
    whitelist_id: 'organic_eggs_24',
    tags: ['egg', 'protein'],
  },
  {
    tokens: ['tofu', '豆腐'],
    item_id: 'organic_tofu',
    tier: 2,
    slot_role: 'protein',
    prep_friction: 'rinse_only',
    prep_window_days: 7,
    servings_per_unit: 2,
    whitelist_id: 'organic_tofu',
    tags: ['tofu', 'protein'],
  },
  {
    tokens: ['greek yogurt', '酸奶'],
    item_id: 'greek_yogurt',
    tier: 2,
    slot_role: 'protein',
    prep_friction: 'zero_prep',
    prep_window_days: 14,
    servings_per_unit: 6,
    whitelist_id: 'greek_yogurt',
    tags: ['yogurt', 'breakfast', 'protein'],
  },
  {
    tokens: ['whole milk', 'oat milk', 'soymilk', '鲜奶', '燕麦奶', '豆浆'],
    item_id: 'milk_or_soy',
    tier: 2,
    slot_role: 'staple_dry',
    prep_friction: 'zero_prep',
    prep_window_days: 10,
    servings_per_unit: 6,
    whitelist_id: 'organic_milk',
    tags: ['milk', 'breakfast'],
  },
  {
    tokens: ['cheddar', 'cheese', '奶酪'],
    item_id: 'sharp_cheddar',
    tier: 2,
    slot_role: 'protein',
    prep_friction: 'zero_prep',
    prep_window_days: 30,
    servings_per_unit: 10,
    tags: ['cheese', 'topping'],
  },
  {
    tokens: ['chicken thigh', 'chkn thigh', '鸡腿肉'],
    item_id: 'chicken_thighs',
    tier: 2,
    slot_role: 'protein',
    prep_friction: 'chop_required',
    prep_window_days: 45,
    servings_per_unit: 6,
    whitelist_id: 'chicken_thighs',
    tags: ['chicken', 'protein', 'meat'],
  },
  {
    tokens: ['ground beef', '牛肉馅'],
    item_id: 'ground_beef',
    tier: 2,
    slot_role: 'protein',
    prep_friction: 'zero_prep',
    prep_window_days: 45,
    servings_per_unit: 6,
    whitelist_id: 'ground_beef',
    tags: ['beef', 'protein', 'meat'],
  },
  {
    tokens: ['pork belly', '五花肉'],
    item_id: 'pork_belly',
    tier: 2,
    slot_role: 'protein',
    prep_friction: 'chop_required',
    prep_window_days: 7,
    servings_per_unit: 4,
    whitelist_id: 'pork_belly',
    tags: ['pork', 'protein', 'meat'],
  },
  {
    tokens: ['ribeye', 'beef steak', '牛排', '肋眼'],
    item_id: 'choice_ribeye_t3',
    tier: 3,
    slot_role: 'weekend_novelty',
    prep_friction: 'zero_prep',
    prep_window_days: 7,
    servings_per_unit: 3,
    tags: ['steak', 'protein', 'weekend_novelty'],
  },
  {
    tokens: ['sockeye', 'salmon', '三文鱼'],
    item_id: 'sockeye_salmon',
    tier: 2,
    slot_role: 'protein',
    prep_friction: 'zero_prep',
    prep_window_days: 45,
    servings_per_unit: 7,
    whitelist_id: 'sockeye_salmon',
    tags: ['salmon', 'fish', 'protein'],
  },
  {
    tokens: ['shrimp', '虾仁'],
    item_id: 'frozen_shrimp',
    tier: 2,
    slot_role: 'staple_frozen',
    prep_friction: 'zero_prep',
    prep_window_days: 90,
    servings_per_unit: 8,
    whitelist_id: 'frozen_shrimp',
    tags: ['shrimp', 'protein', 'freezer'],
  },
  {
    tokens: ['bok choy', '上海青'],
    item_id: 'baby_bok_choy',
    tier: 2,
    slot_role: 'produce_easy',
    prep_friction: 'rinse_only',
    prep_window_days: 4,
    servings_per_unit: 3,
    whitelist_id: 'baby_bok_choy',
    tags: ['leafy_veg', 'veg', 'bok_choy'],
  },
  {
    tokens: ['spinach', '菠菜'],
    item_id: 'baby_spinach',
    tier: 2,
    slot_role: 'produce_easy',
    prep_friction: 'rinse_only',
    prep_window_days: 4,
    servings_per_unit: 4,
    whitelist_id: 'baby_spinach',
    tags: ['leafy_veg', 'veg', 'spinach'],
  },
  {
    tokens: ['carrot', '胡萝卜'],
    item_id: 'organic_carrots',
    tier: 2,
    slot_role: 'produce_easy',
    prep_friction: 'chop_required',
    prep_window_days: 14,
    servings_per_unit: 4,
    whitelist_id: 'organic_carrots',
    tags: ['root_veg', 'veg', 'carrot'],
  },
  {
    tokens: ['broccoli', '西兰花'],
    item_id: 'broccoli_crowns',
    tier: 2,
    slot_role: 'produce_easy',
    prep_friction: 'chop_required',
    prep_window_days: 6,
    servings_per_unit: 4,
    whitelist_id: 'broccoli_crowns',
    tags: ['hearty_veg', 'veg', 'broccoli'],
  },
  {
    tokens: ['shiitake', 'mushroom', '香菇'],
    item_id: 'shiitake_mushrooms',
    tier: 2,
    slot_role: 'produce_easy',
    prep_friction: 'rinse_only',
    prep_window_days: 5,
    servings_per_unit: 3,
    whitelist_id: 'shiitake_mushrooms',
    tags: ['mushroom', 'veg'],
  },
  {
    tokens: ['tomato', 'tomatoes', '番茄', '圣女果'],
    item_id: 'vine_tomatoes',
    tier: 2,
    slot_role: 'produce_easy',
    prep_friction: 'rinse_only',
    prep_window_days: 6,
    servings_per_unit: 5,
    tags: ['tomato', 'veg'],
  },
  {
    tokens: ['potato', 'potatoes', '土豆'],
    item_id: 'yukon_potatoes',
    tier: 2,
    slot_role: 'produce_prep',
    prep_friction: 'chop_required',
    prep_window_days: 21,
    servings_per_unit: 10,
    whitelist_id: 'yukon_potatoes',
    tags: ['potato', 'hearty_veg', 'veg'],
  },
  {
    tokens: ['ginger', 'scallion', 'green onion', '姜', '葱'],
    item_id: 'ginger_scallion',
    tier: 2,
    slot_role: 'condiment',
    prep_friction: 'chop_required',
    prep_window_days: 10,
    servings_per_unit: 8,
    tags: ['aromatic', 'condiment'],
  },
  {
    tokens: ['avocado', '牛油果'],
    item_id: 'hass_avocados',
    tier: 2,
    slot_role: 'produce_easy',
    prep_friction: 'rinse_only',
    prep_window_days: 5,
    servings_per_unit: 4,
    whitelist_id: 'hass_avocados',
    tags: ['avocado', 'topping', 'fruit'],
  },
  {
    tokens: ['blueberr', '蓝莓'],
    item_id: 'organic_blueberries',
    tier: 2,
    slot_role: 'produce_easy',
    prep_friction: 'rinse_only',
    prep_window_days: 6,
    servings_per_unit: 5,
    whitelist_id: 'organic_blueberries',
    tags: ['berry', 'breakfast', 'fruit'],
  },
  {
    tokens: ['honeycrisp', 'apple', '苹果'],
    item_id: 'honeycrisp_apples',
    tier: 2,
    slot_role: 'produce_easy',
    prep_friction: 'zero_prep',
    prep_window_days: 14,
    servings_per_unit: 6,
    tags: ['fruit', 'snack'],
  },
  {
    tokens: ['matcha', 'bakery', '麻薯', '点心', 'pastry'],
    item_id: 'matcha_bakery_t3',
    tier: 3,
    slot_role: 'weekend_novelty',
    prep_friction: 'zero_prep',
    prep_window_days: 4,
    servings_per_unit: 3,
    tags: ['weekend_novelty', 'treat'],
  },
];

function addDaysIso(dateStr: string, days: number): string {
  const parts = dateStr.split('-').map((n) => parseInt(n, 10));
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
  return d.toISOString().slice(0, 10);
}

function diffDaysIso(targetIso: string, baseIso: string): number {
  const a = Date.parse(targetIso + 'T00:00:00Z');
  const b = Date.parse(baseIso + 'T00:00:00Z');
  return Math.round((a - b) / 86400000);
}

function normalizeStockState(servings: number, lowThresh: number): StockState {
  if (servings <= 0) return 'out';
  if (servings <= lowThresh) return 'low';
  return 'plenty';
}

function computeWaterlineStatus(state: PantryState): WaterlineStatus {
  let rem = 0;
  for (const item of state.items) {
    if (item.tier === 1 && item.stock_state !== 'out' && item.servings_remaining > 0) {
      rem += Math.round(item.servings_remaining);
    }
  }
  const waterline = state.zero_thought_waterline || 4;
  const deficit = Math.max(0, waterline - rem);
  return {
    zero_thought_meals_remaining: rem,
    zero_thought_waterline: waterline,
    deficit,
    ok: rem >= waterline,
    status: rem >= waterline ? 'healthy' : 'below_waterline',
  };
}

function getTier3Status(state: PantryState): Tier3Status {
  const active = state.items.filter((i) => i.tier === 3 && i.stock_state !== 'out');
  const maxItems = state.tier3_max_items || 3;
  return {
    active_count: active.length,
    max_items: maxItems,
    headroom: Math.max(0, maxItems - active.length),
    at_or_over_cap: active.length >= maxItems,
  };
}

function daysUntilExpiry(item: PantryItem, asOfDate: string): number | null {
  if (item.stock_state === 'out') return null;
  let expiresOn = item.expires_on ?? null;
  if (!expiresOn && item.restocked_on && item.prep_window_days !== null) {
    expiresOn = addDaysIso(item.restocked_on, item.prep_window_days);
  }
  if (!expiresOn) return null;
  return diffDaysIso(expiresOn, asOfDate);
}

function classifyUrgency(item: PantryItem, asOfDate: string): string {
  if (item.stock_state === 'out') return 'out';
  if (item.prep_window_days === null || item.prep_window_days >= 45) return 'long_shelf';
  const dl = daysUntilExpiry(item, asOfDate);
  if (dl === null) return 'fresh';
  if (dl <= 2) return 'urgent';
  if (dl <= 4) return 'watch';
  return 'fresh';
}

function getExpiringAlerts(state: PantryState, withinDays = 3): Array<{ item: PantryItem; daysLeft: number; urgency: string }> {
  const res: Array<{ item: PantryItem; daysLeft: number; urgency: string }> = [];
  for (const item of state.items) {
    if (item.stock_state === 'out' || item.tier === 1) continue;
    if (item.prep_window_days === null || item.prep_window_days > 30) continue;
    const dl = daysUntilExpiry(item, state.as_of_date);
    if (dl !== null && dl <= withinDays) {
      res.push({ item, daysLeft: dl, urgency: classifyUrgency(item, state.as_of_date) });
    }
  }
  res.sort((a, b) => a.daysLeft - b.daysLeft || a.item.item_id.localeCompare(b.item.item_id));
  return res;
}

function deductServingsInBrowser(state: PantryState, itemId: string, servings: number): void {
  const item = state.items.find((i) => i.item_id === itemId);
  if (!item) return;
  const rem = Math.max(0, Math.round((item.servings_remaining - servings) * 100) / 100);
  item.servings_remaining = rem;
  const lowThresh = item.tier === 1 ? 1 : 2;
  item.stock_state = normalizeStockState(rem, lowThresh);
}

function setStockStateInBrowser(state: PantryState, itemId: string, nextState: StockState, lang: Lang): { ok: boolean; msg: string } {
  const item = state.items.find((i) => i.item_id === itemId);
  if (!item) return { ok: false, msg: tx(lang, '没找到该食材', 'Item not found') };
  if (item.tier === 3 && item.stock_state === 'out' && nextState !== 'out') {
    const t3 = getTier3Status(state);
    if (t3.active_count >= t3.max_items) {
      return {
        ok: false,
        msg: tx(
          lang,
          `周末想吃的菜最多留 ${t3.max_items} 样，先吃完现有的一样再加吧`,
          `Weekend treats capped at ${t3.max_items} so nothing spoils in the fridge`
        ),
      };
    }
  }
  item.stock_state = nextState;
  if (nextState === 'out') {
    item.servings_remaining = 0;
  } else if (nextState === 'low') {
    item.servings_remaining = Math.round(Math.min(Math.max(item.servings_remaining, 1), 2) * 100) / 100;
  } else {
    item.servings_remaining = Math.round(Math.max(item.servings_remaining, 4) * 100) / 100;
  }
  const stateLabel =
    nextState === 'plenty'
      ? tx(lang, '够吃', 'Plenty')
      : nextState === 'low'
        ? tx(lang, '快没了', 'Low')
        : tx(lang, '用完了', 'Out');
  return { ok: true, msg: `${tx(lang, item.name_zh, item.name_en)} -> ${stateLabel}` };
}

function extractPantryTokensInBrowser(
  ctx: AppContext
): { available: Set<string>; tokenMeta: Map<string, { item: PantryItem; urgency: string; daysLeft: number | null }> } {
  const available = new Set<string>();
  const tokenMeta = new Map<string, { item: PantryItem; urgency: string; daysLeft: number | null }>();

  for (const item of ctx.state.items) {
    if (item.stock_state === 'out' || item.servings_remaining <= 0) continue;

    const tokens = new Set<string>(ctx.pantryIdToTokens[item.item_id] || []);
    for (const tag of item.tags) {
      if (ctx.ingredientCatalog[tag]) tokens.add(tag);
      for (const tok of ctx.pantryTagToTokens[tag] || []) {
        tokens.add(tok);
      }
    }

    const urgency = classifyUrgency(item, ctx.state.as_of_date);
    const dl = daysUntilExpiry(item, ctx.state.as_of_date);
    tokens.forEach((tok) => {
      available.add(tok);
      const prev = tokenMeta.get(tok);
      if (!prev || (dl !== null && (prev.daysLeft === null || dl < prev.daysLeft))) {
        tokenMeta.set(tok, { item, urgency, daysLeft: dl });
      }
    });
  }
  return { available, tokenMeta };
}

function matchRecipeToFridgeInBrowser(recipe: VideoRecipe, ctx: AppContext): RecipeFridgeMatch {
  const { available, tokenMeta } = extractPantryTokensInBrowser(ctx);
  const reqTokens = [...recipe.core_ingredients];
  if (!ctx.assumeStaples) {
    for (const st of recipe.pantry_staples) {
      if (!reqTokens.includes(st)) reqTokens.push(st);
    }
  }

  const matched: string[] = [];
  const missing: MissingIngredientDetail[] = [];
  const expiringHits: ExpiringHit[] = [];

  for (const tok of reqTokens) {
    const isStaple = ctx.assumeStaples && ctx.pantryStaples.has(tok);
    if (available.has(tok) || isStaple) {
      matched.push(tok);
      const meta = tokenMeta.get(tok);
      if (meta && (meta.urgency === 'urgent' || meta.urgency === 'watch')) {
        expiringHits.push({
          token: tok,
          name_zh: meta.item.name_zh,
          name_en: meta.item.name_en,
          days_left: meta.daysLeft,
          urgency: meta.urgency,
        });
      }
    } else {
      const info = ctx.ingredientCatalog[tok];
      missing.push({
        token: tok,
        name_zh: info ? info.zh : tok,
        name_en: info ? info.en : tok,
        sub_zh: info ? info.sub_zh : '',
        sub_en: info ? info.sub_en : '',
      });
    }
  }

  for (const tok of recipe.optional_ingredients || []) {
    if (available.has(tok)) {
      const meta = tokenMeta.get(tok);
      if (meta && (meta.urgency === 'urgent' || meta.urgency === 'watch')) {
        expiringHits.push({
          token: tok,
          name_zh: meta.item.name_zh,
          name_en: meta.item.name_en,
          days_left: meta.daysLeft,
          urgency: meta.urgency,
        });
      }
    }
  }

  const mCount = missing.length;
  if (mCount === 0) {
    return {
      tier: 'ready',
      badge_zh: '✅ 家里全齐',
      badge_en: '✅ All Ready',
      missing_count: 0,
      matched_tokens: matched,
      missing_ingredients: [],
      expiring_hits: expiringHits,
    };
  }
  if (mCount === 1) {
    return {
      tier: 'missing_one',
      badge_zh: `🟡 仅缺 1 样（${missing[0].name_zh}）`,
      badge_en: `🟡 Missing 1 (${missing[0].name_en})`,
      missing_count: 1,
      matched_tokens: matched,
      missing_ingredients: missing,
      expiring_hits: expiringHits,
    };
  }
  return {
    tier: 'missing_many',
    badge_zh: `🔵 缺 ${mCount} 样`,
    badge_en: `🔵 Missing ${mCount}`,
    missing_count: mCount,
    matched_tokens: matched,
    missing_ingredients: missing,
    expiring_hits: expiringHits,
  };
}

function getAllVideoRecipes(ctx: AppContext): VideoRecipe[] {
  return [...ctx.customRecipes, ...ctx.builtinRecipes];
}

function pickTonightVideosInBrowser(ctx: AppContext): RankedVideoPick[] {
  const all = getAllVideoRecipes(ctx);
  const scored: RankedVideoPick[] = [];
  const filterSet = ctx.selectedIngredients;

  for (const recipe of all) {
    if (recipe.pans_required > ctx.maxPans) continue;
    const match = matchRecipeToFridgeInBrowser(recipe, ctx);
    const allTokens = new Set<string>([...recipe.core_ingredients, ...(recipe.optional_ingredients || [])]);

    let filterHits = 0;
    if (filterSet.size > 0) {
      filterSet.forEach((f) => {
        if (allTokens.has(f)) filterHits += 1;
      });
      if (filterHits === 0) continue;
    }

    let score = 60;
    if (match.missing_count === 0) score += 50;
    else if (match.missing_count === 1) score += 18;
    else score -= 18 * match.missing_count;

    if (recipe.mood_tier === ctx.mood) score += 28;
    else if (ctx.mood === 'exhausted_10m' && recipe.mood_tier === 'weekend_40m') score -= 40;
    else if (ctx.mood === 'exhausted_10m' && recipe.mood_tier === 'normal_20m') score -= 6;
    else if (ctx.mood === 'normal_20m' && recipe.mood_tier === 'exhausted_10m') score += 10;
    else if (ctx.mood === 'weekend_40m' && recipe.mood_tier === 'normal_20m') score += 8;

    score += 15 * match.expiring_hits.length;
    if (recipe.pans_required <= 1) score += 6;
    if (ctx.mood === 'exhausted_10m' && !recipe.knife_required) score += 8;
    if (ctx.favorites.has(recipe.recipe_id)) score += 4;
    score += 12 * filterHits;

    scored.push({ recipe, match, score: Math.round(score * 10) / 10 });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      a.match.missing_count - b.match.missing_count ||
      a.recipe.total_minutes - b.recipe.total_minutes ||
      a.recipe.recipe_id.localeCompare(b.recipe.recipe_id)
  );
  return scored.slice(0, 3);
}

function cookVideoRecipeInBrowser(ctx: AppContext, recipe: VideoRecipe, tweakNote: string): string {
  const consumed: ConsumedEntry[] = [];
  const usedIds = new Set<string>();
  const allTok = [...recipe.core_ingredients, ...(recipe.optional_ingredients || [])];

  for (const tok of allTok) {
    for (const item of ctx.state.items) {
      if (usedIds.has(item.item_id) || item.stock_state === 'out' || item.servings_remaining <= 0) continue;
      const itemToks = new Set<string>(ctx.pantryIdToTokens[item.item_id] || []);
      for (const t of item.tags) {
        if (ctx.ingredientCatalog[t]) itemToks.add(t);
        for (const mapped of ctx.pantryTagToTokens[t] || []) itemToks.add(mapped);
      }
      if (itemToks.has(tok)) {
        const useAmt = item.slot_role === 'condiment' ? 0.5 : 1.0;
        deductServingsInBrowser(ctx.state, item.item_id, useAmt);
        usedIds.add(item.item_id);
        consumed.push({
          item_id: item.item_id,
          servings_used: useAmt,
          est_cost_usd: Math.round(item.unit_cost_usd * useAmt * 100) / 100,
        });
        break;
      }
    }
  }

  const estCost = Math.round(consumed.reduce((s, c) => s + c.est_cost_usd, 0) * 100) / 100 || 2.8;
  const cleanNote = tweakNote.trim();
  if (cleanNote) {
    ctx.tweakNotes[recipe.recipe_id] = cleanNote;
  }
  const savedNote = cleanNote || ctx.tweakNotes[recipe.recipe_id] || tx(ctx.lang, recipe.default_tweak_zh, recipe.default_tweak_en);

  ctx.logs.push({
    log_id: `log_video_${ctx.logs.length + 1}`,
    date: ctx.state.as_of_date,
    meal_slot: 'dinner',
    block_id: recipe.recipe_id,
    block_name_en: recipe.title_en,
    block_name_zh: recipe.title_zh,
    archetype: 'video_recipe',
    energy_level: recipe.mood_tier === 'exhausted_10m' ? 'exhausted_5m' : recipe.mood_tier === 'normal_20m' ? 'normal_15m' : 'weekend_40m',
    pans_used: recipe.pans_required,
    consumed_items: consumed,
    wasted_items: [],
    friction_note: savedNote
      ? tx(ctx.lang, `照着${recipe.creator_zh}做了${recipe.title_zh} · ${savedNote}`, `Made ${recipe.title_en} (${recipe.creator_en}) · ${savedNote}`)
      : tx(ctx.lang, `照着${recipe.creator_zh}做了${recipe.title_zh}`, `Cooked ${recipe.title_en} (${recipe.creator_en})`),
    prep_chain_created: null,
    is_low_spec_mode: false,
    est_meal_cost_usd: estCost,
    creator_zh: recipe.creator_zh,
    creator_en: recipe.creator_en,
    total_minutes: recipe.total_minutes,
  });

  return tx(
    ctx.lang,
    `已记下「${recipe.title_zh}」并扣减对应食材！`,
    `Logged "${recipe.title_en}" and updated fridge stock!`
  );
}

function cookFreezerBackupInBrowser(ctx: AppContext, itemId: string): string {
  const item = ctx.state.items.find((i) => i.item_id === itemId);
  if (!item) return tx(ctx.lang, '没有找到这项冷冻常备', 'Item not found');
  if (item.servings_remaining <= 0 || item.stock_state === 'out') {
    return tx(ctx.lang, '这项已经吃完了，记得去买菜清单补货', 'Out of stock — check Grocery list');
  }
  deductServingsInBrowser(ctx.state, item.item_id, 1.0);
  ctx.logs.push({
    log_id: `log_freezer_${ctx.logs.length + 1}`,
    date: ctx.state.as_of_date,
    meal_slot: 'dinner',
    block_id: item.item_id,
    block_name_en: item.name_en,
    block_name_zh: item.name_zh,
    archetype: 'freezer_rescue',
    energy_level: 'exhausted_5m',
    pans_used: 1,
    consumed_items: [{ item_id: item.item_id, servings_used: 1.0, est_cost_usd: item.unit_cost_usd }],
    wasted_items: [],
    friction_note: tx(ctx.lang, `下班太累直接煮了${item.name_zh}（10分钟搞定）`, `Quick freezer meal: ${item.name_en} (10m, 1 pan)`),
    prep_chain_created: null,
    is_low_spec_mode: true,
    est_meal_cost_usd: item.unit_cost_usd,
    total_minutes: 8,
  });
  return tx(ctx.lang, `已记录「${item.name_zh}」，扣减 1 顿冷冻存货`, `Logged ${item.name_en} (-1 freezer meal)`);
}

function getWhitelistSkus(whitelist: WhitelistPricesData): WhitelistSku[] {
  if (whitelist.snapshots && whitelist.snapshots.length) {
    return whitelist.snapshots[whitelist.snapshots.length - 1].skus || [];
  }
  return whitelist.skus || [];
}

function computeRestockInBrowser(
  state: PantryState,
  blocks: MealBlock[],
  whitelist: WhitelistPricesData,
  lang: Lang
): RestockChecklistResult {
  const waterline = computeWaterlineStatus(state);
  const wlSkus = getWhitelistSkus(whitelist);
  const needed: RestockItemRow[] = [];

  for (const item of state.items) {
    if (item.tier === 3 || item.is_prep_chain_base) continue;
    const t1Need = item.tier === 1 && (!waterline.ok || item.stock_state === 'out' || item.stock_state === 'low');
    const t2Need = item.tier === 2 && (item.stock_state === 'out' || item.stock_state === 'low');
    if (!t1Need && !t2Need) continue;

    let sku = wlSkus.find((s) => s.id === item.whitelist_id);
    if (!sku) {
      const lower = item.name_en.toLowerCase();
      sku = wlSkus.find((s) => lower.includes(s.name_en.toLowerCase()) || s.name_en.toLowerCase().includes(lower));
    }

    const bestStore = sku?.best_buy_store || item.preferred_store || 'Local Grocery';
    const basePrice = sku?.household_actual?.price ?? item.baseline_price_usd ?? null;
    const priceUnit = sku?.unit || item.price_unit || '$/ea';
    const altMp = sku?.market_prices.find((m) => m.store !== bestStore);
    const altNote = altMp ? `${tx(lang, '对比', 'vs')} ${altMp.store}: $${altMp.price_low.toFixed(2)}–$${altMp.price_high.toFixed(2)}` : '';

    const itemTags = new Set(item.tags);
    const unlocks = blocks.filter((b) => b.required_slots.some((s) => s.any_tags.some((t) => itemTags.has(t)))).length;

    const priority = item.tier === 1 && !waterline.ok ? 1 : item.tier === 1 ? 2 : 3;
    const priorityLabel =
      priority === 1
        ? tx(lang, '优先 · 冷冻救急', 'Priority · Freezer Backup')
        : priority === 2
          ? tx(lang, '顺手补 · 救急常备', 'Top-Up · Quick Backup')
          : tx(lang, '买菜补齐', 'Fridge Staple');

    needed.push({
      item_id: item.item_id,
      name_zh: item.name_zh,
      name_en: item.name_en,
      tier: item.tier,
      slot_role: item.slot_role,
      stock_state: item.stock_state,
      servings_remaining: item.servings_remaining,
      priority,
      priority_label: priorityLabel,
      best_buy_store: bestStore,
      baseline_price_usd: basePrice,
      price_unit: priceUnit,
      alt_store_note: altNote,
      saving_tip: sku?.saving_tip || '',
      unlocks_blocks_count: unlocks,
    });
  }

  needed.sort(
    (a, b) =>
      a.priority - b.priority ||
      (a.stock_state === 'out' ? 0 : 1) - (b.stock_state === 'out' ? 0 : 1) ||
      b.unlocks_blocks_count - a.unlocks_blocks_count ||
      a.best_buy_store.localeCompare(b.best_buy_store)
  );

  const storeMap = new Map<string, RestockItemRow[]>();
  for (const row of needed) {
    const arr = storeMap.get(row.best_buy_store) || [];
    arr.push(row);
    storeMap.set(row.best_buy_store, arr);
  }

  const byStore: RestockStoreGroup[] = [];
  storeMap.forEach((items, store) => {
    const est = Math.round(items.reduce((s, r) => s + (r.baseline_price_usd || 0), 0) * 100) / 100;
    byStore.push({ store, count: items.length, est_total_usd: est, items });
  });
  byStore.sort(
    (a, b) => Math.min(...a.items.map((x) => x.priority)) - Math.min(...b.items.map((x) => x.priority)) || b.count - a.count
  );

  return {
    waterline,
    total_needed_items: needed.length,
    est_total_usd: Math.round(byStore.reduce((s, g) => s + g.est_total_usd, 0) * 100) / 100,
    items: needed,
    by_store: byStore,
  };
}

function ingestReceiptPayloadInBrowser(
  state: PantryState,
  rawJson: string,
  whitelist: WhitelistPricesData
): BridgeImportResult {
  const before = computeWaterlineStatus(state).zero_thought_meals_remaining;
  let parsed: HomeLedgerPayload | HomeLedgerReceipt;
  try {
    parsed = JSON.parse(rawJson) as HomeLedgerPayload | HomeLedgerReceipt;
  } catch (err) {
    return {
      ok: false,
      error: `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
      added_items: 0,
      skipped_duplicates: 0,
      skipped_non_grocery: 0,
      skipped_non_meal: 0,
      tier3_cap_warnings: [],
      applied_events: [],
      waterline_before: before,
      waterline_after: before,
    };
  }

  const receipts: HomeLedgerReceipt[] =
    'receipts' in parsed && Array.isArray(parsed.receipts)
      ? parsed.receipts
      : 'image_file' in parsed && Array.isArray(parsed.items)
        ? [parsed]
        : [];

  if (!receipts.length) {
    return {
      ok: false,
      error: 'Expected a home-ledger-harness payload with "receipts": [...] or a single receipt object.',
      added_items: 0,
      skipped_duplicates: 0,
      skipped_non_grocery: 0,
      skipped_non_meal: 0,
      tier3_cap_warnings: [],
      applied_events: [],
      waterline_before: before,
      waterline_after: before,
    };
  }

  const seenLineKeys = new Set<string>();
  for (const r of state.ingested_receipts) {
    for (const lidx of r.line_indices) {
      seenLineKeys.add(`${r.receipt_id}#${lidx}`);
    }
  }

  const wlSkus = getWhitelistSkus(whitelist);
  const wlById = new Map<string, WhitelistSku>();
  for (const sku of wlSkus) wlById.set(sku.id, sku);

  let addedItems = 0;
  let skippedDuplicates = 0;
  let skippedNonGrocery = 0;
  let skippedNonMeal = 0;
  const warnings: string[] = [];
  const events: BridgeImportEvent[] = [];

  for (const rec of receipts) {
    if (!rec.image_file || !Array.isArray(rec.items)) {
      return {
        ok: false,
        error: 'Receipt missing required image_file or items[] fields.',
        added_items: 0,
        skipped_duplicates: 0,
        skipped_non_grocery: 0,
        skipped_non_meal: 0,
        tier3_cap_warnings: [],
        applied_events: [],
        waterline_before: before,
        waterline_after: before,
      };
    }

    const lineSum = rec.items.reduce((acc, it) => acc + Number(it.line_total || 0), 0);
    const reconciled = Math.round((lineSum + Number(rec.tax || 0) + Number(rec.tip || 0)) * 100) / 100;
    const total = Math.round(Number(rec.total || 0) * 100) / 100;
    if (Math.abs(reconciled - total) > 0.01) {
      return {
        ok: false,
        error: `${rec.image_file}: $0.00 reconciliation failed (items+tax+tip=$${reconciled.toFixed(2)} != total=$${total.toFixed(2)})`,
        added_items: 0,
        skipped_duplicates: 0,
        skipped_non_grocery: 0,
        skipped_non_meal: 0,
        tier3_cap_warnings: [],
        applied_events: [],
        waterline_before: before,
        waterline_after: before,
      };
    }

    if (rec.status !== 'active' || (rec.scope !== 'daily_grocery' && rec.receipt_type !== 'grocery')) {
      skippedNonGrocery += 1;
      continue;
    }

    const newLines: number[] = [];
    let recAdded = 0;

    for (let idx = 0; idx < rec.items.length; idx++) {
      const it = rec.items[idx];
      const key = `${rec.image_file}#${idx}`;
      if (seenLineKeys.has(key)) {
        skippedDuplicates += 1;
        continue;
      }

      if (!BRIDGE_FOOD_CATEGORIES.has(it.category)) {
        seenLineKeys.add(key);
        newLines.push(idx);
        continue;
      }

      const hay = `${it.raw_name} ${it.product_name_en} ${it.product_name_zh}`.toLowerCase();
      if (NON_MEAL_SKIP_TOKENS.some((tok) => hay.includes(tok))) {
        skippedNonMeal += 1;
        seenLineKeys.add(key);
        newLines.push(idx);
        continue;
      }

      const rule = TS_SKU_RULES.find((r) => r.tokens.some((tok) => hay.includes(tok)));
      if (!rule) {
        seenLineKeys.add(key);
        newLines.push(idx);
        continue;
      }

      const qty = Math.max(1, Number(it.quantity || 1));
      const servings = Math.round(qty * rule.servings_per_unit * 100) / 100;
      const unitCost = Math.round((Number(it.line_total || 0) / Math.max(1, servings)) * 100) / 100;
      const wlEntry = rule.whitelist_id ? wlById.get(rule.whitelist_id) : undefined;
      const existing = state.items.find((x) => x.item_id === rule.item_id);

      if (existing) {
        if (rule.tier === 3 && existing.stock_state === 'out') {
          const t3 = getTier3Status(state);
          if (t3.active_count >= t3.max_items) {
            warnings.push(`Weekend treats cap warning: ${it.product_name_en}`);
          }
        }
        existing.servings_remaining = Math.round((existing.servings_remaining + servings) * 100) / 100;
        existing.stock_state = normalizeStockState(existing.servings_remaining, rule.tier === 1 ? 1 : 2);
        existing.unit_cost_usd = unitCost;
        existing.restocked_on = rec.date;
        existing.expires_on = addDaysIso(rec.date, rule.prep_window_days);
        existing.last_receipt = {
          receipt_id: rec.image_file,
          line_idx: idx,
          date: rec.date,
          store_std: rec.store_std,
          raw_name: it.raw_name,
          line_total: it.line_total,
        };
      } else {
        if (rule.tier === 3) {
          const t3 = getTier3Status(state);
          if (t3.active_count >= t3.max_items) {
            warnings.push(`Weekend treats cap warning: ${it.product_name_en}`);
          }
        }
        state.items.push({
          item_id: rule.item_id,
          name_zh: it.product_name_zh,
          name_en: it.product_name_en,
          tier: rule.tier,
          slot_role: rule.slot_role,
          stock_state: normalizeStockState(servings, rule.tier === 1 ? 1 : 2),
          servings_remaining: servings,
          prep_friction: rule.prep_friction,
          prep_window_days: rule.prep_window_days,
          restocked_on: rec.date,
          expires_on: addDaysIso(rec.date, rule.prep_window_days),
          unit_cost_usd: unitCost,
          whitelist_id: rule.whitelist_id ?? null,
          preferred_store: wlEntry?.best_buy_store || rec.store_std,
          baseline_price_usd: wlEntry?.household_actual?.price ?? null,
          price_unit: wlEntry?.unit ?? null,
          is_prep_chain_base: false,
          tags: [...rule.tags],
          last_receipt: {
            receipt_id: rec.image_file,
            line_idx: idx,
            date: rec.date,
            store_std: rec.store_std,
            raw_name: it.raw_name,
            line_total: it.line_total,
          },
        });
      }

      seenLineKeys.add(key);
      newLines.push(idx);
      addedItems += 1;
      recAdded += 1;
      events.push({
        receipt_id: rec.image_file,
        line_idx: idx,
        date: rec.date,
        store_std: rec.store_std,
        item_id: rule.item_id,
        name_en: it.product_name_en,
        name_zh: it.product_name_zh,
        tier: rule.tier,
        servings_added: servings,
        unit_cost_usd: unitCost,
      });
    }

    if (newLines.length) {
      const existingRec = state.ingested_receipts.find((r) => r.receipt_id === rec.image_file);
      if (existingRec) {
        existingRec.line_indices = Array.from(new Set([...existingRec.line_indices, ...newLines])).sort((a, b) => a - b);
        existingRec.items_added += recAdded;
      } else {
        state.ingested_receipts.push({
          receipt_id: rec.image_file,
          file_hash: 'live-browser',
          date: rec.date,
          store_std: rec.store_std,
          line_indices: newLines,
          items_added: recAdded,
        });
      }
      if (rec.date > state.as_of_date) state.as_of_date = rec.date;
    }
  }

  const after = computeWaterlineStatus(state).zero_thought_meals_remaining;
  return {
    ok: true,
    added_items: addedItems,
    skipped_duplicates: skippedDuplicates,
    skipped_non_grocery: skippedNonGrocery,
    skipped_non_meal: skippedNonMeal,
    tier3_cap_warnings: warnings,
    applied_events: events,
    waterline_before: before,
    waterline_after: after,
  };
}

interface QuickFridgePreset {
  item_id: string;
  name_zh: string;
  name_en: string;
  tier: 1 | 2 | 3;
  slot_role: SlotRole;
  prep_friction: PrepFriction;
  prep_window_days: number;
  servings: number;
  unit_cost_usd: number;
  tags: string[];
}

const QUICK_FRIDGE_PRESETS: QuickFridgePreset[] = [
  {
    item_id: 'chicken_gyoza_t1',
    name_zh: '冷冻煎饺',
    name_en: 'Frozen Gyoza',
    tier: 1,
    slot_role: 'instant_meal',
    prep_friction: 'zero_prep',
    prep_window_days: 90,
    servings: 4,
    unit_cost_usd: 0.9,
    tags: ['gyoza', 'dumpling', 'tier1_fast'],
  },
  {
    item_id: 'ramen_noodles_t1',
    name_zh: '方便面 / 拉面',
    name_en: 'Ramen Noodles',
    tier: 1,
    slot_role: 'instant_meal',
    prep_friction: 'zero_prep',
    prep_window_days: 30,
    servings: 2,
    unit_cost_usd: 1.99,
    tags: ['ramen', 'noodle', 'instant_ramen', 'noodles'],
  },
  {
    item_id: 'organic_eggs_24',
    name_zh: '鸡蛋',
    name_en: 'Eggs',
    tier: 2,
    slot_role: 'protein',
    prep_friction: 'zero_prep',
    prep_window_days: 21,
    servings: 8,
    unit_cost_usd: 0.37,
    tags: ['egg'],
  },
  {
    item_id: 'vine_tomatoes',
    name_zh: '番茄',
    name_en: 'Tomatoes',
    tier: 2,
    slot_role: 'produce_easy',
    prep_friction: 'rinse_only',
    prep_window_days: 6,
    servings: 4,
    unit_cost_usd: 0.85,
    tags: ['tomato'],
  },
  {
    item_id: 'prepped_batch_rice',
    name_zh: '隔夜熟米饭',
    name_en: 'Cooked Rice',
    tier: 2,
    slot_role: 'staple_dry',
    prep_friction: 'zero_prep',
    prep_window_days: 4,
    servings: 4,
    unit_cost_usd: 0.45,
    tags: ['prepped_rice', 'cooked_rice', 'rice'],
  },
  {
    item_id: 'organic_tofu',
    name_zh: '老豆腐 / 嫩豆腐',
    name_en: 'Tofu',
    tier: 2,
    slot_role: 'protein',
    prep_friction: 'rinse_only',
    prep_window_days: 7,
    servings: 4,
    unit_cost_usd: 0.85,
    tags: ['tofu', 'firm_tofu'],
  },
  {
    item_id: 'baby_bok_choy',
    name_zh: '上海青 / 小油菜',
    name_en: 'Bok Choy / Greens',
    tier: 2,
    slot_role: 'produce_easy',
    prep_friction: 'rinse_only',
    prep_window_days: 4,
    servings: 3,
    unit_cost_usd: 0.95,
    tags: ['bok_choy', 'leafy_veg', 'greens'],
  },
  {
    item_id: 'yukon_potatoes',
    name_zh: '土豆',
    name_en: 'Potatoes',
    tier: 2,
    slot_role: 'produce_prep',
    prep_friction: 'chop_required',
    prep_window_days: 21,
    servings: 6,
    unit_cost_usd: 0.65,
    tags: ['potato'],
  },
  {
    item_id: 'pork_belly',
    name_zh: '五花肉',
    name_en: 'Pork Belly',
    tier: 2,
    slot_role: 'protein',
    prep_friction: 'chop_required',
    prep_window_days: 6,
    servings: 4,
    unit_cost_usd: 2.2,
    tags: ['pork', 'pork_belly'],
  },
  {
    item_id: 'chicken_thighs',
    name_zh: '鸡腿肉',
    name_en: 'Chicken Thighs',
    tier: 2,
    slot_role: 'protein',
    prep_friction: 'chop_required',
    prep_window_days: 14,
    servings: 4,
    unit_cost_usd: 1.85,
    tags: ['chicken', 'chicken_thigh'],
  },
  {
    item_id: 'oats_and_pasta',
    name_zh: '挂面 / 意面',
    name_en: 'Noodles / Spaghetti',
    tier: 2,
    slot_role: 'staple_dry',
    prep_friction: 'zero_prep',
    prep_window_days: 180,
    servings: 6,
    unit_cost_usd: 0.6,
    tags: ['pasta', 'noodle', 'spaghetti', 'noodles'],
  },
  {
    item_id: 'frozen_shrimp',
    name_zh: '冷冻虾仁',
    name_en: 'Frozen Shrimp',
    tier: 2,
    slot_role: 'staple_frozen',
    prep_friction: 'zero_prep',
    prep_window_days: 90,
    servings: 6,
    unit_cost_usd: 2.0,
    tags: ['shrimp', 'freezer'],
  },
  {
    item_id: 'ground_beef',
    name_zh: '牛肉末 / 牛肉',
    name_en: 'Ground Beef',
    tier: 2,
    slot_role: 'protein',
    prep_friction: 'zero_prep',
    prep_window_days: 45,
    servings: 4,
    unit_cost_usd: 2.4,
    tags: ['beef', 'ground_beef'],
  },
  {
    item_id: 'ginger_scallion',
    name_zh: '小葱 / 姜蒜',
    name_en: 'Scallion & Ginger',
    tier: 2,
    slot_role: 'condiment',
    prep_friction: 'chop_required',
    prep_window_days: 10,
    servings: 8,
    unit_cost_usd: 0.25,
    tags: ['aromatic', 'scallion'],
  },
];

function addOrRestockCustomItemInBrowser(
  state: PantryState,
  input: {
    item_id: string;
    name_zh: string;
    name_en: string;
    tier: 1 | 2 | 3;
    prep_window_days: number;
    servings: number;
    tags: string[];
  },
  lang: Lang
): { ok: boolean; msg: string } {
  const existing = state.items.find((i) => i.item_id === input.item_id);
  if (existing) {
    if (existing.tier === 3 && existing.stock_state === 'out') {
      const t3 = getTier3Status(state);
      if (t3.active_count >= t3.max_items) {
        return {
          ok: false,
          msg: tx(
            lang,
            `周末想吃的菜最多留 ${t3.max_items} 样，先吃完现有的一样再加吧`,
            `Weekend treats capped at ${t3.max_items} so nothing spoils in the fridge`
          ),
        };
      }
    }
    existing.servings_remaining = Math.round((existing.servings_remaining + input.servings) * 100) / 100;
    existing.stock_state = normalizeStockState(existing.servings_remaining, existing.tier === 1 ? 1 : 2);
    existing.restocked_on = state.as_of_date;
    existing.expires_on = addDaysIso(state.as_of_date, input.prep_window_days);
    input.tags.forEach((t) => {
      if (!existing.tags.includes(t)) existing.tags.push(t);
    });
    return {
      ok: true,
      msg: tx(lang, `已将「${existing.name_zh}」补进冰箱`, `Added ${existing.name_en} to your fridge`),
    };
  }

  if (input.tier === 3) {
    const t3 = getTier3Status(state);
    if (t3.active_count >= t3.max_items) {
      return {
        ok: false,
        msg: tx(
          lang,
          `周末想吃的菜最多留 ${t3.max_items} 样，先吃完现有的一样再加吧`,
          `Weekend treats capped at ${t3.max_items} so nothing spoils in the fridge`
        ),
      };
    }
  }

  const slotRole: SlotRole =
    input.tier === 1 ? 'instant_meal' : input.tier === 3 ? 'weekend_novelty' : 'produce_easy';
  state.items.unshift({
    item_id: input.item_id,
    name_zh: input.name_zh,
    name_en: input.name_en,
    tier: input.tier,
    slot_role: slotRole,
    stock_state: normalizeStockState(input.servings, input.tier === 1 ? 1 : 2),
    servings_remaining: input.servings,
    prep_friction: 'rinse_only',
    prep_window_days: input.prep_window_days,
    restocked_on: state.as_of_date,
    expires_on: addDaysIso(state.as_of_date, input.prep_window_days),
    unit_cost_usd: 1.0,
    tags: Array.from(new Set(input.tags)),
  });
  return {
    ok: true,
    msg: tx(lang, `已把「${input.name_zh}」放进冰箱！`, `Added "${input.name_en}" to your fridge!`),
  };
}

