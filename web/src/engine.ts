// Pure strict TypeScript engine mirroring inventory.py, planner.py & ledger_bridge.py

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

function pickBestItemForSlot(
  items: PantryItem[],
  anyTags: string[],
  consume: number,
  virtualRem: Record<string, number>,
  asOfDate: string
): PantryItem | null {
  const tagSet = new Set(anyTags);
  const urgRank: Record<string, number> = { urgent: 0, watch: 1, fresh: 2, long_shelf: 3 };
  const cands: Array<{ item: PantryItem; ur: number; pc: number; dl: number }> = [];

  for (const item of items) {
    if (item.stock_state === 'out') continue;
    const avail = virtualRem[item.item_id] ?? item.servings_remaining;
    if (avail < Math.min(0.25, consume)) continue;
    if (!item.tags.some((t) => tagSet.has(t))) continue;

    const urg = classifyUrgency(item, asOfDate);
    const dl = daysUntilExpiry(item, asOfDate);
    cands.push({
      item,
      ur: urgRank[urg] ?? 4,
      pc: item.is_prep_chain_base ? 0 : 1,
      dl: dl !== null ? dl : 9999,
    });
  }
  if (!cands.length) return null;
  cands.sort((a, b) => a.ur - b.ur || a.pc - b.pc || a.dl - b.dl || a.item.item_id.localeCompare(b.item.item_id));
  return cands[0].item;
}

function pickMealsInBrowser(
  state: PantryState,
  blocks: MealBlock[],
  energyLevel: EnergyLevel,
  maxPans: 0 | 1 | 2,
  logs: MealLogEntry[]
): RankedMealPick[] {
  const refDate = state.as_of_date;
  const yesterday = addDaysIso(refDate, -1);
  const yesterdayBlocks = new Set(logs.filter((l) => l.date === yesterday).map((l) => l.block_id));

  const scored: RankedMealPick[] = [];

  for (const block of blocks) {
    if (block.pans_required > maxPans) continue;
    const virtualRem: Record<string, number> = {};
    for (const item of state.items) virtualRem[item.item_id] = item.servings_remaining;

    const matched: MatchedSlotInfo[] = [];
    let missing = false;
    for (const slot of block.required_slots) {
      const chosen = pickBestItemForSlot(state.items, slot.any_tags, slot.consume_servings, virtualRem, refDate);
      if (!chosen) {
        missing = true;
        break;
      }
      virtualRem[chosen.item_id] = Math.max(0, virtualRem[chosen.item_id] - slot.consume_servings);
      matched.push({
        slot_label_zh: slot.slot_label_zh,
        slot_label_en: slot.slot_label_en,
        required: true,
        item_id: chosen.item_id,
        name_zh: chosen.name_zh,
        name_en: chosen.name_en,
        tier: chosen.tier,
        consume_servings: slot.consume_servings,
        unit_cost_usd: Math.round(chosen.unit_cost_usd * slot.consume_servings * 100) / 100,
        urgency: classifyUrgency(chosen, refDate),
        days_left: daysUntilExpiry(chosen, refDate),
        is_prep_chain_base: Boolean(chosen.is_prep_chain_base),
      });
    }
    if (missing) continue;

    for (const slot of block.optional_slots) {
      const chosen = pickBestItemForSlot(state.items, slot.any_tags, slot.consume_servings, virtualRem, refDate);
      if (!chosen) continue;
      virtualRem[chosen.item_id] = Math.max(0, virtualRem[chosen.item_id] - slot.consume_servings);
      matched.push({
        slot_label_zh: slot.slot_label_zh,
        slot_label_en: slot.slot_label_en,
        required: false,
        item_id: chosen.item_id,
        name_zh: chosen.name_zh,
        name_en: chosen.name_en,
        tier: chosen.tier,
        consume_servings: slot.consume_servings,
        unit_cost_usd: Math.round(chosen.unit_cost_usd * slot.consume_servings * 100) / 100,
        urgency: classifyUrgency(chosen, refDate),
        days_left: daysUntilExpiry(chosen, refDate),
        is_prep_chain_base: Boolean(chosen.is_prep_chain_base),
      });
    }

    let score = 50;
    const reasons: string[] = [];

    if (energyLevel === 'exhausted_5m') {
      if (block.archetype === 'freezer_rescue') {
        score += 28;
        reasons.push('Tier-1 freezer rescue');
      }
      if (block.energy_level === 'exhausted_5m' || block.prep_minutes <= 10) {
        score += 26;
        reasons.push('5–10m fast start');
      } else if (block.energy_level === 'weekend_40m' || block.prep_minutes >= 25) {
        score -= 45;
      } else {
        score -= 10;
      }
      if (!block.knife_required) {
        score += 14;
        reasons.push('No knife / board');
      } else {
        score -= 24;
      }
      if (block.pans_required === 0) {
        score += 18;
        reasons.push('0-pan cleanup');
      } else if (block.pans_required === 1) {
        score += 6;
      }
    } else if (energyLevel === 'normal_15m') {
      if (block.energy_level === 'normal_15m') {
        score += 26;
        reasons.push('15m weekday rhythm');
      } else if (block.energy_level === 'exhausted_5m') {
        score += 8;
      } else if (block.prep_minutes >= 30) {
        score -= 22;
      }
      if (block.archetype !== 'freezer_rescue') score += 8;
      if (block.pans_required <= 1) {
        score += 12;
        reasons.push('1-pot easy wash');
      }
    } else {
      if (block.energy_level === 'weekend_40m') {
        score += 42;
        reasons.push('Weekend batch window');
      } else if (block.energy_level === 'normal_15m') {
        score += 10;
      }
      if (block.prep_chain) {
        score += 22;
        reasons.push(block.prep_chain.label_en);
      }
      if (matched.some((m) => m.tier === 3)) {
        score += 26;
        reasons.push('Uses Tier-3 weekend item');
      }
    }

    const rescueItems: MatchedSlotInfo[] = [];
    for (const m of matched) {
      const urgBoost = m.required ? 24 : 10;
      const watchBoost = m.required ? 12 : 5;
      if (m.urgency === 'urgent') {
        score += urgBoost;
        rescueItems.push(m);
      } else if (m.urgency === 'watch') {
        score += watchBoost;
        rescueItems.push(m);
      }
      if (m.is_prep_chain_base) {
        score += 16;
        reasons.push(`Reuses ${m.name_en}`);
      }
    }

    if (block.archetype === 'fridge_sweep' && rescueItems.length) score += 10;
    if (yesterdayBlocks.has(block.block_id) && !(energyLevel === 'exhausted_5m' && block.archetype === 'freezer_rescue')) {
      score -= 15;
    }

    const estCost = Math.round(matched.reduce((acc, m) => acc + m.unit_cost_usd, 0) * 100) / 100;
    scored.push({
      block_id: block.block_id,
      archetype: block.archetype,
      name_zh: block.name_zh,
      name_en: block.name_en,
      energy_level: block.energy_level,
      prep_minutes: block.prep_minutes,
      pans_required: block.pans_required,
      knife_required: block.knife_required,
      score: Math.round(score * 10) / 10,
      score_reasons: Array.from(new Set(reasons)),
      est_meal_cost_usd: estCost,
      matched_items: matched,
      rescue_items: rescueItems,
      prep_chain: block.prep_chain,
      steps_summary_zh: block.steps_summary_zh,
      steps_summary_en: block.steps_summary_en,
    });
  }

  scored.sort(
    (a, b) => b.score - a.score || a.pans_required - b.pans_required || a.prep_minutes - b.prep_minutes || a.block_id.localeCompare(b.block_id)
  );
  // Hard Anti-Paralysis Cap: <= 3 choices
  return scored.slice(0, 3);
}

function deductServingsInBrowser(state: PantryState, itemId: string, servings: number): void {
  const item = state.items.find((i) => i.item_id === itemId);
  if (!item) return;
  const rem = Math.max(0, Math.round((item.servings_remaining - servings) * 100) / 100);
  item.servings_remaining = rem;
  const lowThresh = item.tier === 1 ? 1 : 2;
  item.stock_state = normalizeStockState(rem, lowThresh);
}

function cookMealInBrowser(state: PantryState, blocks: MealBlock[], blockId: string, logs: MealLogEntry[]): string {
  const block = blocks.find((b) => b.block_id === blockId);
  if (!block) return 'Unknown meal block';
  const picks = pickMealsInBrowser(state, [block], block.energy_level, 2, logs);
  const chosen = picks[0];
  if (!chosen) return 'Missing required items for this block.';

  const consumed: ConsumedEntry[] = [];
  for (const m of chosen.matched_items) {
    deductServingsInBrowser(state, m.item_id, m.consume_servings);
    consumed.push({
      item_id: m.item_id,
      servings_used: m.consume_servings,
      est_cost_usd: m.unit_cost_usd,
    });
  }

  let prepCreated: string | null = null;
  if (block.prep_chain) {
    const pc = block.prep_chain;
    const existing = state.items.find((i) => i.item_id === pc.produces_base_id);
    const extra = pc.serves_extra_meals || 2;
    if (existing) {
      existing.servings_remaining += extra;
      existing.stock_state = existing.servings_remaining >= 2 ? 'plenty' : 'low';
      existing.restocked_on = state.as_of_date;
      existing.expires_on = addDaysIso(state.as_of_date, 3);
    } else {
      state.items.push({
        item_id: pc.produces_base_id,
        name_zh: pc.base_name_zh || pc.label_zh,
        name_en: pc.base_name_en || pc.label_en,
        tier: 2,
        slot_role: 'staple_dry',
        stock_state: extra >= 2 ? 'plenty' : 'low',
        servings_remaining: extra,
        prep_friction: 'zero_prep',
        prep_window_days: 3,
        restocked_on: state.as_of_date,
        expires_on: addDaysIso(state.as_of_date, 3),
        unit_cost_usd: Math.round((chosen.est_meal_cost_usd / Math.max(1, extra + 1)) * 100) / 100,
        is_prep_chain_base: true,
        tags: pc.base_tags || ['prepped_base'],
      });
    }
    prepCreated = pc.produces_base_id;
  }

  logs.push({
    log_id: `log_live_${logs.length + 1}`,
    date: state.as_of_date,
    meal_slot: 'dinner',
    block_id: block.block_id,
    block_name_en: block.name_en,
    block_name_zh: block.name_zh,
    archetype: block.archetype,
    energy_level: block.energy_level,
    pans_used: block.pans_required,
    consumed_items: consumed,
    wasted_items: [],
    friction_note: prepCreated ? `Cooked via picker -> prepped ${prepCreated}` : '',
    prep_chain_created: prepCreated,
    is_low_spec_mode: block.archetype === 'freezer_rescue',
    est_meal_cost_usd: chosen.est_meal_cost_usd,
  });

  return prepCreated
    ? `Logged "${block.name_en}" + created prepped base (${block.prep_chain?.label_en})`
    : `Logged "${block.name_en}" — stock deducted!`;
}

function setStockStateInBrowser(state: PantryState, itemId: string, nextState: StockState): { ok: boolean; msg: string } {
  const item = state.items.find((i) => i.item_id === itemId);
  if (!item) return { ok: false, msg: 'Item not found' };
  if (item.tier === 3 && item.stock_state === 'out' && nextState !== 'out') {
    const t3 = getTier3Status(state);
    if (t3.active_count >= t3.max_items) {
      return { ok: false, msg: `Tier-3 Cap Guard (${t3.active_count}/${t3.max_items}) — clear an existing weekend item first!` };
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
  return { ok: true, msg: `${item.name_en} -> ${nextState}` };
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
  whitelist: WhitelistPricesData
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
    const altNote = altMp ? `vs ${altMp.store}: $${altMp.price_low.toFixed(2)}–$${altMp.price_high.toFixed(2)}` : '';

    const itemTags = new Set(item.tags);
    const unlocks = blocks.filter((b) => b.required_slots.some((s) => s.any_tags.some((t) => itemTags.has(t)))).length;

    const priority = item.tier === 1 && !waterline.ok ? 1 : item.tier === 1 ? 2 : 3;
    const priorityLabel =
      priority === 1 ? 'P1 · Tier-1 Waterline Rescue' : priority === 2 ? 'P2 · Tier-1 Top-Up' : 'P2 · Modular Block';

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
            warnings.push(`Tier-3 impulse cap warning: ${it.product_name_en}`);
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
            warnings.push(`Tier-3 impulse cap warning: ${it.product_name_en}`);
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
