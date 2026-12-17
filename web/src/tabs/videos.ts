// Tab 2: 精选起步库 + 我的 B站/YouTube 收藏 / Starter Pack + Batch URL Importer — 10x5 Orthogonal MECE Taxonomy

function parseIngredientTokensInput(raw: string, catalog: Record<string, IngredientInfo>): string[] {
  const parts = raw
    .split(/[,，、\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const tokens: string[] = [];
  const entries = Object.entries(catalog);

  for (const part of parts) {
    const low = part.toLowerCase();
    const matched = entries.find(
      ([tok, info]) =>
        tok === low ||
        info.zh.toLowerCase().includes(low) ||
        low.includes(info.zh.toLowerCase()) ||
        info.en.toLowerCase().includes(low) ||
        low.includes(info.en.toLowerCase())
    );
    tokens.push(matched ? matched[0] : part);
  }
  return Array.from(new Set(tokens));
}

function inferGroupFromTokens(tokens: string[]): IngredientGroupId {
  const s = new Set(tokens);
  if (
    s.has('chinese_sausage') ||
    s.has('cured_pork') ||
    s.has('spam') ||
    s.has('kimchi') ||
    s.has('frozen_dumplings') ||
    s.has('canned_tuna') ||
    s.has('canned_sardines') ||
    s.has('fish_balls') ||
    s.has('meatballs') ||
    s.has('zhacai') ||
    s.has('bacon') ||
    s.has('instant_ramen') ||
    s.has('curry_cubes')
  ) {
    return 'cured_frozen_pantry';
  }
  if (
    s.has('pork_belly') ||
    s.has('pork_loin') ||
    s.has('pork_shoulder') ||
    s.has('pork_tenderloin') ||
    s.has('pork_ribs') ||
    s.has('pork_liver') ||
    s.has('ground_pork')
  ) {
    return 'pork';
  }
  if (s.has('beef_brisket') || s.has('beef_flank') || s.has('sliced_beef') || s.has('ground_beef') || s.has('lamb_slices')) {
    return 'beef_lamb';
  }
  if (s.has('chicken_thigh') || s.has('chicken_wings') || s.has('duck')) {
    return 'poultry';
  }
  if (
    s.has('shrimp') ||
    s.has('fish_fillet') ||
    s.has('whole_fish') ||
    s.has('salmon') ||
    s.has('cod') ||
    s.has('squid') ||
    s.has('clams') ||
    s.has('hairtail') ||
    s.has('fish_head') ||
    s.has('scallops') ||
    s.has('oysters')
  ) {
    return 'seafood';
  }
  if (s.has('firm_tofu') || s.has('silken_tofu') || s.has('dougan') || s.has('tofu_skin') || s.has('fuzhu') || s.has('bean_sprouts')) {
    return 'tofu_soy';
  }
  if (
    s.has('shiitake_mushroom') ||
    s.has('king_oyster_mushroom') ||
    s.has('oyster_mushroom') ||
    s.has('nameko_mushroom') ||
    s.has('tea_tree_mushroom') ||
    s.has('cremini_mushroom') ||
    s.has('enoki_mushroom') ||
    s.has('wood_ear_mushroom')
  ) {
    return 'mushrooms';
  }
  if ((s.has('egg') || s.has('century_egg') || s.has('salted_egg') || s.has('quail_egg') || s.has('milk')) && !s.has('cooked_rice') && !s.has('noodles') && !s.has('spaghetti') && !s.has('all_purpose_flour')) {
    return 'eggs_dairy';
  }
  if (s.has('cooked_rice') || s.has('raw_rice') || s.has('noodles') || s.has('spaghetti') || s.has('all_purpose_flour') || s.has('rice_noodles') || s.has('millet')) {
    return 'grains_noodles';
  }
  return 'vegetables';
}

function inferIngredientsFromTitle(title: string, catalog: Record<string, IngredientInfo>): string[] {
  const low = title.toLowerCase();
  const keywordMap: Array<[RegExp, string]> = [
    [/排骨|ribs?/i, 'pork_ribs'],
    [/五花|扣肉|狮子头|pork belly/i, 'pork_belly'],
    [/里脊|肉丝|肉片|回锅|小炒肉|锅包肉|pork/i, 'pork_loin'],
    [/肉末|肉沫|minced pork/i, 'ground_pork'],
    [/牛腩|牛腱|牛排|牛肉|肥牛|beef/i, 'beef_flank'],
    [/羊|lamb/i, 'lamb_slices'],
    [/鸡翅|wings/i, 'chicken_wings'],
    [/鸡|chicken/i, 'chicken_thigh'],
    [/鸭|duck/i, 'duck'],
    [/三文鱼|salmon/i, 'salmon'],
    [/鳕鱼|cod/i, 'cod'],
    [/虾|shrimp|prawn/i, 'shrimp'],
    [/鱿鱼|squid/i, 'squid'],
    [/花蛤|蛤蜊|clam/i, 'clams'],
    [/扇贝|scallop/i, 'scallops'],
    [/生蚝|oyster/i, 'oysters'],
    [/带鱼|hairtail/i, 'hairtail'],
    [/鱼|fish|bass/i, 'fish_fillet'],
    [/皮蛋|松花蛋|century egg/i, 'century_egg'],
    [/咸蛋|salted egg/i, 'salted_egg'],
    [/牛奶|双皮奶|姜撞奶|milk/i, 'milk'],
    [/蛋|egg|omelet|tamagoyaki/i, 'egg'],
    [/千张|豆皮|干豆腐|tofu skin/i, 'tofu_skin'],
    [/腐竹|fuzhu/i, 'fuzhu'],
    [/豆干|香干|dougan/i, 'dougan'],
    [/豆芽|sprout/i, 'bean_sprouts'],
    [/嫩豆腐|内酯豆腐|silken/i, 'silken_tofu'],
    [/豆腐|tofu/i, 'firm_tofu'],
    [/金针菇|enoki/i, 'enoki_mushroom'],
    [/杏鲍菇|king oyster/i, 'king_oyster_mushroom'],
    [/平菇|oyster mushroom/i, 'oyster_mushroom'],
    [/口蘑|cremini|button mushroom/i, 'cremini_mushroom'],
    [/香菇|shiitake/i, 'shiitake_mushroom'],
    [/木耳|wood ear/i, 'wood_ear_mushroom'],
    [/腊肠|lap cheong|sausage/i, 'chinese_sausage'],
    [/腊肉|cured pork/i, 'cured_pork'],
    [/午餐肉|spam/i, 'spam'],
    [/泡菜|辣白菜|kimchi/i, 'kimchi'],
    [/水饺|煎饺|饺子|dumpling|gyoza/i, 'frozen_dumplings'],
    [/金枪鱼|tuna/i, 'canned_tuna'],
    [/培根|bacon|carbonara/i, 'bacon'],
    [/鱼丸|fish ball/i, 'fish_balls'],
    [/肉丸|meatball/i, 'meatballs'],
    [/榨菜|zhacai/i, 'zhacai'],
    [/方便面|泡面|ramen/i, 'instant_ramen'],
    [/花菜|菜花|cauliflower/i, 'cauliflower'],
    [/西兰花|broccoli/i, 'broccoli'],
    [/西葫芦|zucchini/i, 'zucchini'],
    [/山药|yam/i, 'chinese_yam'],
    [/莲藕|藕|lotus/i, 'lotus_root'],
    [/生菜|油麦菜|lettuce/i, 'lettuce'],
    [/菠菜|spinach/i, 'spinach'],
    [/南瓜|pumpkin|kabocha/i, 'pumpkin'],
    [/冬瓜|winter melon/i, 'winter_melon'],
    [/白萝卜|萝卜|daikon/i, 'daikon'],
    [/土豆|potato/i, 'potato'],
    [/番茄|西红柿|tomato/i, 'tomato'],
    [/包菜|圆白菜|cabbage/i, 'green_cabbage'],
    [/白菜|娃娃菜|napa/i, 'napa_cabbage'],
    [/茄子|eggplant/i, 'eggplant'],
    [/青椒|辣椒|尖椒|pepper|chili/i, 'green_chili'],
    [/韭菜|chive/i, 'chives'],
    [/黄瓜|cucumber/i, 'cucumber'],
    [/粉丝|vermicelli/i, 'glass_noodles'],
    [/面条|阳春面|打卤面|凉面|拌面|担担面|油泼面|炸酱面|noodle/i, 'noodles'],
    [/炒饭|蛋炒饭|煲仔饭|拌饭|fried rice/i, 'cooked_rice'],
    [/馒头|花卷|饼|包子|盒子|flour|pancake|bun/i, 'all_purpose_flour'],
    [/粥|小米|congee|porridge/i, 'raw_rice'],
  ];

  const found: string[] = [];
  for (const [re, tok] of keywordMap) {
    if (re.test(low) && catalog[tok] && !found.includes(tok)) {
      found.push(tok);
      if (found.length >= 4) break;
    }
  }
  return found.length ? found : ['egg'];
}

function inferGroupAndFormatFromTitle(title: string, tokens: string[]): { group: IngredientGroupId; format: DishFormatId } {
  const low = title.toLowerCase();

  let group: IngredientGroupId = inferGroupFromTokens(tokens);
  if (/腊肠|腊肉|午餐肉|泡菜|水饺|煎饺|饺子|部队锅|金枪鱼|沙丁鱼|培根|鱼丸|肉丸|榨菜|泡面|kimchi|spam|dumpling|tuna|bacon/i.test(low)) {
    group = 'cured_frozen_pantry';
  } else if (/金针菇|杏鲍菇|平菇|香菇|口蘑|茶树菇|滑子菇|木耳|菌菇|mushroom|enoki/i.test(low)) {
    group = 'mushrooms';
  } else if (/三文鱼|鳕鱼|鱿鱼|花蛤|蛤蜊|扇贝|生蚝|带鱼|鱼头|鲈鱼|桂鱼|酸菜鱼|水煮鱼|虾|salmon|cod|squid|clam|scallop|oyster|shrimp|fish/i.test(low)) {
    group = 'seafood';
  } else if (/排骨|五花|里脊|肉丝|回锅|红烧肉|狮子头|卤肉|锅包肉|梅菜|pork/i.test(low)) {
    group = 'pork';
  } else if (/牛|羊|罗宋|牛腩|牛河|beef|lamb/i.test(low)) {
    group = 'beef_lamb';
  } else if (/鸡|鸭|chicken|duck/i.test(low)) {
    group = 'poultry';
  } else if (/豆腐|腐竹|豆干|香干|千张|干豆腐|豆芽|豆皮|tofu|fuzhu/i.test(low)) {
    group = 'tofu_soy';
  } else if (/皮蛋|咸蛋|鹌鹑蛋|蒸蛋|炒蛋|煎蛋|厚蛋烧|茶叶蛋|姜撞奶|双皮奶|布丁|egg|custard|milk/i.test(low)) {
    group = 'eggs_dairy';
  } else if (/面|饭|粥|馒头|花卷|葱油饼|灌饼|凉皮|韭菜盒子|意面|noodle|rice|mantou|pasta/i.test(low)) {
    group = 'grains_noodles';
  }

  let format: DishFormatId = 'stir_fry';
  if (/凉拌|口水鸡|白切鸡|盐水鸭|凉面|凉皮|拍黄瓜|皮蛋豆腐|烧椒皮蛋|冷吃|salad|cold/i.test(low)) {
    format = 'cold_no_cook';
  } else if (/汤|锅|羹|粥|酸菜鱼|水煮|罗宋|部队锅|jjigae|soup|hotpot|congee|porridge/i.test(low)) {
    format = 'soup_hotpot';
  } else if (/面|炒饭|煲仔饭|拌饭|煎饺|锅贴|三明治|灌饼|葱油饼|手残饼|盒子|意面|ramen|fried rice|noodle|pasta|melt|potstickers/i.test(low)) {
    format = 'one_pot_staple';
  } else if (/蒸|炖|焖|卤|扣肉|烧鸡|红烧|粉蒸|双皮奶|姜撞奶|布丁|茶叶蛋|馒头|花卷|steam|braise|stew/i.test(low)) {
    format = 'braise_steam';
  }

  return { group, format };
}

function normalizeVideoUrl(rawUrl: string): { url: string; platform: 'bilibili' | 'youtube' | 'other'; shortId: string } {
  const cleaned = rawUrl.trim().replace(/[),.;!?'"\]】]+$/g, '');
  try {
    const u = new URL(cleaned);
    const host = u.hostname.toLowerCase();
    if (host.includes('bilibili.com') || host.includes('b23.tv')) {
      const bvMatch = u.pathname.match(/BV[0-9A-Za-z]+/);
      const canonical = bvMatch ? `https://www.bilibili.com/video/${bvMatch[0]}` : cleaned;
      return { url: canonical, platform: 'bilibili', shortId: bvMatch ? bvMatch[0] : 'B站' };
    }
    if (host.includes('youtube.com') || host.includes('youtu.be')) {
      let vid = '';
      if (host === 'youtu.be') {
        vid = u.pathname.replace(/^\//, '').split('/')[0] || '';
      } else if (u.pathname.startsWith('/shorts/')) {
        vid = u.pathname.split('/')[2] || '';
      } else {
        vid = u.searchParams.get('v') || '';
      }
      const canonical = vid ? `https://www.youtube.com/watch?v=${vid}` : cleaned;
      return { url: canonical, platform: 'youtube', shortId: vid || 'YT' };
    }
  } catch {
    // fallback below
  }
  return { url: cleaned, platform: 'other', shortId: 'Link' };
}

function parseBatchImportText(rawText: string, ctx: AppContext): BatchImportDraftRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const existingCustomUrls = new Set(ctx.customRecipes.map((r) => normalizeVideoUrl(r.video_url).url));
  const seenInBatch = new Set<string>();
  const drafts: BatchImportDraftRow[] = [];

  lines.forEach((line, idx) => {
    const urlMatch = line.match(/https?:\/\/[^\s<>"'|]+/i);
    if (!urlMatch) return;
    const norm = normalizeVideoUrl(urlMatch[0]);
    if (!norm.url || seenInBatch.has(norm.url)) return;
    seenInBatch.add(norm.url);

    let title = '';
    if (line.includes('|')) {
      const parts = line.split('|').map((p) => p.trim());
      const nonUrl = parts.find((p) => !/^https?:\/\//i.test(p)) || '';
      title = nonUrl;
    } else {
      const bracketMatch = line.match(/【([^】]+)】/);
      if (bracketMatch) {
        title = bracketMatch[1].trim();
      } else {
        title = line.replace(urlMatch[0], '').replace(/^[-\s•*·|]+|[-\s•*·|]+$/g, '').trim();
      }
    }
    if (!title) {
      title =
        norm.platform === 'bilibili'
          ? `B站收藏菜谱 (${norm.shortId})`
          : norm.platform === 'youtube'
          ? `YouTube Recipe (${norm.shortId})`
          : `自添菜谱 #${idx + 1}`;
    }

    const ings = inferIngredientsFromTitle(title, ctx.ingredientCatalog);
    const { group, format } = inferGroupAndFormatFromTitle(title, ings);
    const creator =
      norm.platform === 'bilibili'
        ? tx(ctx.lang, 'B站 UP 主收藏', 'Bilibili Creator')
        : norm.platform === 'youtube'
        ? tx(ctx.lang, 'YouTube 频道收藏', 'YouTube Creator')
        : tx(ctx.lang, '我的私藏', 'Custom Recipe');

    drafts.push({
      id: `batch_${Date.now()}_${idx}`,
      url: norm.url,
      platform: norm.platform,
      title,
      creator,
      ingredient_group: group,
      dish_format: format,
      core_ingredients_text: ings.map((t) => ctx.ingredientCatalog[t]?.zh || t).join(', '),
      include: !existingCustomUrls.has(norm.url),
    });
  });

  return drafts;
}

function matchesBookmarkFolder(recipe: VideoRecipe, folder: BookmarkFolderId, ctx: AppContext): boolean {
  if (folder === 'all') return true;
  if (folder === 'favorites') return ctx.favorites.has(recipe.recipe_id);
  if (folder === 'custom') return Boolean(recipe.is_custom);
  return ctx.folders[folder].has(recipe.recipe_id);
}

function renderVideosTab(container: HTMLElement, ctx: AppContext): void {
  const allRecipes = getAllVideoRecipes(ctx);
  const enriched = allRecipes.map((recipe) => ({
    recipe,
    match: matchRecipeToFridgeInBrowser(recipe, ctx),
  }));

  const readyCount = enriched.filter((e) => e.match.missing_count === 0).length;
  const missingOneCount = enriched.filter((e) => e.match.missing_count === 1).length;

  // Row 1 stats: 10 strict raw-ingredient groups (scoped by folder filter if active)
  const groupStats = new Map<string, { total: number; ready: number }>();
  const folderScoped = enriched.filter(({ recipe }) => matchesBookmarkFolder(recipe, ctx.videoFolderFilter, ctx));
  groupStats.set('all', {
    total: folderScoped.length,
    ready: folderScoped.filter((e) => e.match.missing_count === 0).length,
  });
  for (const g of ctx.ingredientGroups) {
    groupStats.set(g.group_id, { total: 0, ready: 0 });
  }
  for (const row of folderScoped) {
    const gid = row.recipe.ingredient_group || 'vegetables';
    const cur = groupStats.get(gid) || { total: 0, ready: 0 };
    cur.total += 1;
    if (row.match.missing_count === 0) cur.ready += 1;
    groupStats.set(gid, cur);
  }

  // Row 2 stats: 5 orthogonal dish formats intersecting cleanly with folder + ingredient group
  const groupAndFolderScoped = folderScoped.filter(({ recipe }) => {
    const rGroup = recipe.ingredient_group || 'vegetables';
    return ctx.videoIngredientGroup === 'all' || rGroup === ctx.videoIngredientGroup;
  });
  const formatCounts = new Map<string, number>();
  formatCounts.set('all', groupAndFolderScoped.length);
  for (const f of ctx.dishFormats) {
    formatCounts.set(f.format_id, 0);
  }
  for (const row of groupAndFolderScoped) {
    const fid = row.recipe.dish_format || 'stir_fry';
    formatCounts.set(fid, (formatCounts.get(fid) || 0) + 1);
  }

  const q = ctx.videoSearch.trim().toLowerCase();
  const filtered = enriched.filter(({ recipe, match }) => {
    if (!matchesBookmarkFolder(recipe, ctx.videoFolderFilter, ctx)) return false;

    const rGroup = recipe.ingredient_group || 'vegetables';
    if (ctx.videoIngredientGroup !== 'all' && rGroup !== ctx.videoIngredientGroup) return false;

    const rFormat = recipe.dish_format || 'stir_fry';
    if (ctx.videoFormatFilter !== 'all' && rFormat !== ctx.videoFormatFilter) return false;

    if (ctx.videoCreatorFilter !== 'all' && recipe.creator_id !== ctx.videoCreatorFilter) return false;

    if (ctx.videoMoodFilter !== 'all' && recipe.mood_tier !== ctx.videoMoodFilter) return false;
    if (ctx.videoPanFilter === '0' && recipe.pans_required !== 0) return false;
    if (ctx.videoPanFilter === '1' && recipe.pans_required > 1) return false;
    if (ctx.videoPanFilter === '2' && recipe.pans_required < 2) return false;

    if (ctx.videoMatchFilter === 'ready' && match.missing_count !== 0) return false;
    if (ctx.videoMatchFilter === 'within1' && match.missing_count > 1) return false;

    if (q) {
      const note = ctx.tweakNotes[recipe.recipe_id] || recipe.default_tweak_zh || recipe.default_tweak_en;
      const ingLabels = recipe.core_ingredients
        .map((t) => {
          const info = ctx.ingredientCatalog[t];
          return info ? `${t} ${info.zh} ${info.en}` : t;
        })
        .join(' ');
      const grpLabel = groupBadgeLabel(recipe.ingredient_group, ctx.ingredientGroups, ctx.lang);
      const fmtLabel = formatBadgeLabel(recipe.dish_format, ctx.dishFormats, ctx.lang);
      const haystack = [
        recipe.title_zh,
        recipe.title_en,
        recipe.creator_zh,
        recipe.creator_en,
        recipe.pitfall_zh,
        recipe.pitfall_en,
        grpLabel,
        fmtLabel,
        note,
        ingLabels,
        ...recipe.steps_zh,
        ...recipe.steps_en,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    const favDiff = (ctx.favorites.has(b.recipe.recipe_id) ? 1 : 0) - (ctx.favorites.has(a.recipe.recipe_id) ? 1 : 0);
    if (favDiff !== 0) return favDiff;
    if (a.match.missing_count !== b.match.missing_count) return a.match.missing_count - b.match.missing_count;
    return a.recipe.total_minutes - b.recipe.total_minutes;
  });

  const folderTabs: Array<{ id: BookmarkFolderId; icon: string; label: string; count: number }> = [
    { id: 'all', icon: '📚', label: tx(ctx.lang, '全部菜谱', 'All Recipes'), count: allRecipes.length },
    { id: 'favorites', icon: '★', label: tx(ctx.lang, '我的收藏', 'Favorites'), count: ctx.favorites.size },
    { id: 'signature', icon: '🔥', label: tx(ctx.lang, '拿手常做', 'Go-To Hits'), count: ctx.folders.signature.size },
    { id: 'weekend_try', icon: '📌', label: tx(ctx.lang, '周末想试', 'Weekend Try'), count: ctx.folders.weekend_try.size },
    { id: 'emergency_10m', icon: '⚡', label: tx(ctx.lang, '10分钟救急', '10m Rescue'), count: ctx.folders.emergency_10m.size },
    { id: 'custom', icon: '＋', label: tx(ctx.lang, '我的自添', 'My Custom'), count: ctx.customRecipes.length },
  ];

  const allStats = groupStats.get('all') || { total: folderScoped.length, ready: readyCount };
  const meceCellsHtml = [
    `
      <button type="button" class="mece-cat-btn ${ctx.videoIngredientGroup === 'all' ? 'active' : ''}" data-group-filter="all">
        <span class="mece-cat-top"><span class="mece-cat-icon">🍱</span><span class="mece-cat-name">${tx(ctx.lang, '全部食材', 'All Ingredients')}</span></span>
        <span class="mece-cat-meta"><span class="mono">${allStats.total}</span> · <span class="mece-ready-pill ${allStats.ready > 0 ? 'has-ready' : ''}">✅ ${allStats.ready} ${tx(ctx.lang, '齐', 'ready')}</span></span>
      </button>
    `,
    ...ctx.ingredientGroups.map((g) => {
      const st = groupStats.get(g.group_id) || { total: 0, ready: 0 };
      const active = ctx.videoIngredientGroup === g.group_id;
      return `
        <button type="button" class="mece-cat-btn ${active ? 'active' : ''}" data-group-filter="${escapeHtml(g.group_id)}">
          <span class="mece-cat-top"><span class="mece-cat-icon">${escapeHtml(g.icon)}</span><span class="mece-cat-name">${escapeHtml(tx(ctx.lang, g.name_zh, g.name_en))}</span></span>
          <span class="mece-cat-meta"><span class="mono">${st.total}</span> · <span class="mece-ready-pill ${st.ready > 0 ? 'has-ready' : ''}">✅ ${st.ready} ${tx(ctx.lang, '齐', 'ready')}</span></span>
        </button>
      `;
    }),
  ].join('');

  const formatPillsHtml = [
    `
      <button type="button" class="format-pill ${ctx.videoFormatFilter === 'all' ? 'active' : ''}" data-format-filter="all">
        <span>🍽️ ${tx(ctx.lang, '全部形态', 'All Formats')}</span>
        <span class="folder-count mono">${formatCounts.get('all') || 0}</span>
      </button>
    `,
    ...ctx.dishFormats.map((f) => {
      const active = ctx.videoFormatFilter === f.format_id;
      return `
        <button type="button" class="format-pill ${active ? 'active' : ''}" data-format-filter="${escapeHtml(f.format_id)}">
          <span>${escapeHtml(tx(ctx.lang, f.name_zh, f.name_en))}</span>
          <span class="folder-count mono">${formatCounts.get(f.format_id) || 0}</span>
        </button>
      `;
    }),
  ].join('');

  const creatorCounts = new Map<string, number>();
  for (const r of allRecipes) {
    creatorCounts.set(r.creator_id, (creatorCounts.get(r.creator_id) || 0) + 1);
  }
  const creatorOptions: Array<{ id: string; label: string }> = [
    { id: 'all', label: `${tx(ctx.lang, '全部博主', 'All Creators')} (${allRecipes.length})` },
    ...ctx.creators
      .filter((c) => (creatorCounts.get(c.creator_id) || 0) > 0)
      .map((c) => ({
        id: c.creator_id,
        label: `${tx(ctx.lang, c.name_zh.replace(' Magic Ingredients', ''), c.name_en)} (${creatorCounts.get(c.creator_id) || 0})`,
      })),
  ];

  const hasActiveSubFilters =
    ctx.videoFolderFilter !== 'all' ||
    ctx.videoIngredientGroup !== 'all' ||
    ctx.videoFormatFilter !== 'all' ||
    ctx.videoCreatorFilter !== 'all' ||
    ctx.videoMoodFilter !== 'all' ||
    ctx.videoPanFilter !== 'all' ||
    ctx.videoMatchFilter !== 'all' ||
    Boolean(q);

  const starterCount = ctx.builtinRecipes.length;
  const headerPanel = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h3 class="panel-title">📺 ${tx(
            ctx.lang,
            `精选起步库（Starter Pack · ${starterCount} 道实操视频）+ 我的 B站/YouTube 收藏`,
            `Starter Pack (${starterCount} Verified Videos) + My Bilibili / YouTube Shelf`
          )}</h3>
          <p class="panel-sub">
            ${tx(
              ctx.lang,
              `起步库 ${starterCount} 道 + 自添 ${ctx.customRecipes.length} 道 · 当前筛选 ${filtered.length} 道 · 冰箱现配：✅ 家里全齐 ${readyCount} 道 · 🟡 仅缺 1 样 ${missingOneCount} 道`,
              `Starter Pack ${starterCount} + Custom ${ctx.customRecipes.length} · ${filtered.length} shown · Fridge match: ✅ ${readyCount} ready · 🟡 ${missingOneCount} missing 1`
            )}
          </p>
        </div>
        <div class="header-controls">
          <button type="button" class="btn-primary-sm" id="openBatchImportBtn">
            ＋ ${tx(ctx.lang, '批量导入 B站/YouTube 收藏', 'Batch Import Bilibili/YouTube')}
          </button>
          <button type="button" class="btn-secondary" id="toggleAddVideoBtn">
            ${ctx.showAddVideoForm ? tx(ctx.lang, '收起单条表单', 'Close Form') : tx(ctx.lang, '+ 添加单道视频', '+ Add 1 Video')}
          </button>
          <button type="button" class="btn-secondary" id="exportShelfBtn">${tx(ctx.lang, '导出 JSON', 'Export JSON')}</button>
          <label class="btn-secondary" style="cursor:pointer;">
            ${tx(ctx.lang, '导入 JSON', 'Import JSON')}
            <input type="file" id="importShelfFile" accept="application/json,.json" style="display:none;" />
          </label>
        </div>
      </div>

      <div class="shelf-search-row">
        <input
          id="videoSearchInput"
          type="search"
          class="text-input"
          value="${escapeHtml(ctx.videoSearch)}"
          placeholder="${escapeHtml(tx(ctx.lang, '搜菜名、UP主、食材或自己的手感笔记（例如：三文鱼、金针菇、腊肠、砂锅、少放盐）...', 'Search dish, creator, ingredient, or tweak note (e.g. salmon, mushroom, kimchi)...'))}"
          aria-label="${escapeHtml(tx(ctx.lang, '搜索视频收藏夹', 'Search video recipes'))}"
        />
        <label class="toggle-check">
          <input type="checkbox" id="assumeStaplesToggle" ${ctx.assumeStaples ? 'checked' : ''} />
          <span>${tx(ctx.lang, '常备调料默认都有（油盐糖酱醋淀粉葱姜蒜）', 'Assume basic pantry seasonings on hand')}</span>
        </label>
      </div>

      <div class="folder-bar" role="group" aria-label="${escapeHtml(tx(ctx.lang, '个人收藏夹分组', 'Personal bookmark folders'))}">
        <span class="shelf-row-label">📁 ${tx(ctx.lang, '收藏夹：', 'Folders:')}</span>
        <div class="folder-pills-wrap">
          ${folderTabs
            .map(
              (f) => `
              <button type="button" class="folder-btn ${ctx.videoFolderFilter === f.id ? 'active' : ''}" data-folder-filter="${escapeHtml(f.id)}">
                <span>${f.icon} ${escapeHtml(f.label)}</span>
                <span class="folder-count mono">${f.count}</span>
              </button>
            `
            )
            .join('')}
        </div>
      </div>

      <div class="mece-section">
        <div class="mece-section-head">
          <span class="shelf-row-label">🧭 ${tx(ctx.lang, '第 1 维 · 纯主食材分类（MECE 10 类 · 绝不混杂菜品形态 · 实时统计家里全齐）：', 'Axis 1 · Primary Raw Ingredient (MECE 10 Groups · Live Fridge Match):')}</span>
          ${
            hasActiveSubFilters
              ? `<button type="button" class="link-btn" id="resetShelfFiltersBtn">${tx(ctx.lang, '重置全部筛选', 'Reset All Filters')}</button>`
              : ''
          }
        </div>
        <div class="mece-grid" role="group" aria-label="${escapeHtml(tx(ctx.lang, '按主食材分类筛选', 'Filter by primary ingredient group'))}">
          ${meceCellsHtml}
        </div>
      </div>

      <div class="format-bar" role="group" aria-label="${escapeHtml(tx(ctx.lang, '按菜品做法形态筛选', 'Filter by dish format'))}">
        <span class="shelf-row-label">🍳 ${tx(ctx.lang, '第 2 维 · 菜品形态（与主食材正交交叉）：', 'Axis 2 · Dish Format (Orthogonal):')}</span>
        <div class="folder-pills-wrap">
          ${formatPillsHtml}
        </div>
      </div>

      <div class="shelf-filter-stack">
        <div class="seg-group" role="group" aria-label="${escapeHtml(tx(ctx.lang, '按博主筛选', 'Filter by creator'))}">
          ${creatorOptions
            .map(
              (c) =>
                `<button type="button" class="seg-btn ${ctx.videoCreatorFilter === c.id ? 'active' : ''}" data-creator-filter="${escapeHtml(c.id)}">${escapeHtml(c.label)}</button>`
            )
            .join('')}
        </div>

        <div class="shelf-subfilters">
          <select id="videoMoodSelect" class="theme-select" aria-label="${escapeHtml(tx(ctx.lang, '精力时间筛选', 'Filter by mood'))}">
            <option value="all" ${ctx.videoMoodFilter === 'all' ? 'selected' : ''}>${tx(ctx.lang, '全部时间精力', 'All energy moods')}</option>
            <option value="exhausted_10m" ${ctx.videoMoodFilter === 'exhausted_10m' ? 'selected' : ''}>${tx(ctx.lang, '累瘫 10 分钟', 'Exhausted 10m')}</option>
            <option value="normal_20m" ${ctx.videoMoodFilter === 'normal_20m' ? 'selected' : ''}>${tx(ctx.lang, '正常 20 分钟', 'Normal 20m')}</option>
            <option value="weekend_40m" ${ctx.videoMoodFilter === 'weekend_40m' ? 'selected' : ''}>${tx(ctx.lang, '周末认真做', 'Weekend 40m')}</option>
          </select>

          <select id="videoPanSelect" class="theme-select" aria-label="${escapeHtml(tx(ctx.lang, '洗锅数量筛选', 'Filter by pan count'))}">
            <option value="all" ${ctx.videoPanFilter === 'all' ? 'selected' : ''}>${tx(ctx.lang, '不限锅数', 'Any pan count')}</option>
            <option value="1" ${ctx.videoPanFilter === '1' ? 'selected' : ''}>${tx(ctx.lang, '最多洗 1 口锅', 'Max 1 pan')}</option>
            <option value="2" ${ctx.videoPanFilter === '2' ? 'selected' : ''}>${tx(ctx.lang, '2 口锅+', '2+ pans')}</option>
          </select>

          <select id="videoMatchSelect" class="theme-select" aria-label="${escapeHtml(tx(ctx.lang, '冰箱配菜筛选', 'Filter by fridge match'))}">
            <option value="all" ${ctx.videoMatchFilter === 'all' ? 'selected' : ''}>${tx(ctx.lang, '全部配菜状态', 'All fridge states')}</option>
            <option value="ready" ${ctx.videoMatchFilter === 'ready' ? 'selected' : ''}>${tx(ctx.lang, '✅ 只看家里全齐', '✅ All Ready only')}</option>
            <option value="within1" ${ctx.videoMatchFilter === 'within1' ? 'selected' : ''}>${tx(ctx.lang, '🟡 最多缺 1 样', '🟡 Missing <= 1')}</option>
          </select>
        </div>
      </div>
    </div>
  `;

  const addFormHtml = ctx.showAddVideoForm
    ? `
      <form class="panel add-video-form" id="addCustomVideoForm">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">+ ${tx(ctx.lang, '添加单道 B站 / YouTube 做菜视频', 'Add Your Own Bilibili / YouTube Cooking Video')}</h3>
            <p class="panel-sub">${tx(ctx.lang, '保存在浏览器 localStorage 中，可随时导出 JSON 备份，自动参与今晚吃啥匹配与二维分类筛选。', 'Saved locally in your browser (exportable as JSON) and matched against your fridge automatically.')}</p>
          </div>
        </div>
        <div class="form-grid-2">
          <label class="form-field">
            <span>${tx(ctx.lang, '菜名（中文）*', 'Dish Title (Chinese or Primary)*')}</span>
            <input type="text" id="newVideoTitleZh" class="text-input" required placeholder="${escapeHtml(tx(ctx.lang, '例如：青椒焖蛋 / 懒人香菇鸡腿饭', 'e.g. Blistered Pepper & Egg'))}" />
          </label>
          <label class="form-field">
            <span>${tx(ctx.lang, '英文名（可选）', 'English Title (Optional)')}</span>
            <input type="text" id="newVideoTitleEn" class="text-input" placeholder="e.g. Braised Pepper & Egg" />
          </label>
          <label class="form-field">
            <span>${tx(ctx.lang, '视频链接（B站 / YouTube）*', 'Video URL (Bilibili / YouTube)*')}</span>
            <input type="url" id="newVideoUrl" class="text-input" required placeholder="https://www.bilibili.com/video/BV..." />
          </label>
          <label class="form-field">
            <span>${tx(ctx.lang, 'UP主 / 作者名字*', 'Creator Name*')}</span>
            <input type="text" id="newVideoCreator" class="text-input" required placeholder="${escapeHtml(tx(ctx.lang, '例如：绵羊料理 / 曼食慢语 / 我的拿手菜', 'e.g. Chef Wang / My Home Recipe'))}" />
          </label>
        </div>
        <div class="form-grid-3" style="margin-top:10px;">
          <label class="form-field">
            <span>${tx(ctx.lang, '主食材分类（MECE 10类）', 'Primary Ingredient Group')}</span>
            <select id="newVideoGroup" class="text-input">
              ${ctx.ingredientGroups
                .map(
                  (g) =>
                    `<option value="${escapeHtml(g.group_id)}">${escapeHtml(`${g.icon} ${tx(ctx.lang, g.name_zh, g.name_en)}`)}</option>`
                )
                .join('')}
            </select>
          </label>
          <label class="form-field">
            <span>${tx(ctx.lang, '菜品形态（5 类正交）', 'Dish Format')}</span>
            <select id="newVideoFormat" class="text-input">
              ${ctx.dishFormats
                .map(
                  (f) =>
                    `<option value="${escapeHtml(f.format_id)}">${escapeHtml(tx(ctx.lang, f.name_zh, f.name_en))}</option>`
                )
                .join('')}
            </select>
          </label>
          <label class="form-field">
            <span>${tx(ctx.lang, '精力档位', 'Mood Tier')}</span>
            <select id="newVideoMood" class="text-input">
              <option value="exhausted_10m">${tx(ctx.lang, '累瘫 10 分钟', 'Exhausted 10m')}</option>
              <option value="normal_20m" selected>${tx(ctx.lang, '正常 20 分钟', 'Normal 20m')}</option>
              <option value="weekend_40m">${tx(ctx.lang, '周末认真做', 'Weekend 40m')}</option>
            </select>
          </label>
        </div>
        <div class="form-grid-3" style="margin-top:10px;">
          <label class="form-field">
            <span>${tx(ctx.lang, '总用时（分钟）', 'Total Minutes')}</span>
            <input type="number" id="newVideoMins" class="text-input" min="1" max="180" value="15" />
          </label>
          <label class="form-field">
            <span>${tx(ctx.lang, '洗几口锅', 'Pans Used')}</span>
            <select id="newVideoPans" class="text-input">
              <option value="0">${tx(ctx.lang, '0 锅（不用开火）', '0 pans')}</option>
              <option value="1" selected>${tx(ctx.lang, '1 口锅', '1 pan')}</option>
              <option value="2">${tx(ctx.lang, '2 口锅+', '2+ pans')}</option>
            </select>
          </label>
          <label class="form-field">
            <span>${tx(ctx.lang, '核心食材（逗号分隔，自动对齐冰箱）*', 'Core Ingredients (comma-separated)*')}</span>
            <input type="text" id="newVideoIngs" class="text-input" required placeholder="${escapeHtml(tx(ctx.lang, '例如：鸡蛋, 番茄, 嫩豆腐', 'e.g. egg, tomato, tofu'))}" />
          </label>
        </div>
        <div class="form-grid-2" style="margin-top:10px;">
          <label class="form-field">
            <span>${tx(ctx.lang, '防翻车一句话提醒（可选）', 'Key Pitfall Tip (Optional)')}</span>
            <input type="text" id="newVideoPitfall" class="text-input" placeholder="${escapeHtml(tx(ctx.lang, '例如：先小火煎蛋再放番茄出汁', 'e.g. Don’t crowd the pan'))}" />
          </label>
          <label class="form-field">
            <span>${tx(ctx.lang, '我的手感笔记（可选）', 'My Tweak Note (Optional)')}</span>
            <input type="text" id="newVideoTweak" class="text-input" placeholder="${escapeHtml(tx(ctx.lang, '例如：少放半勺生抽刚好，加一把葱花更香', 'e.g. Half the soy sauce works best for me'))}" />
          </label>
        </div>
        <div style="margin-top:10px;">
          <label class="form-field">
            <span>${tx(ctx.lang, '3 步快手做法（每行一步，可选）', '3 Quick Steps (one per line, optional)')}</span>
            <textarea id="newVideoSteps" class="text-input" rows="2" placeholder="${escapeHtml(tx(ctx.lang, '1. 备菜切片\n2. 中火下锅翻炒\n3. 调味出锅', '1. Prep items\n2. Sear in pan\n3. Season & serve'))}"></textarea>
          </label>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">
          <button type="button" class="btn-secondary" id="cancelAddVideoBtn">${tx(ctx.lang, '取消', 'Cancel')}</button>
          <button type="submit" class="btn-primary" style="width:auto;padding:8px 18px;">${tx(ctx.lang, '保存到我的收藏夹', 'Save to My Shelf')}</button>
        </div>
      </form>
    `
    : '';

  const includedDraftCount = ctx.batchImportDrafts.filter((d) => d.include).length;
  const batchModalHtml = ctx.showBatchImportModal
    ? `
      <div class="modal-backdrop" id="batchImportBackdrop" role="dialog" aria-modal="true" aria-labelledby="batchImportTitle">
        <div class="modal-card modal-card-wide">
          <div class="modal-head">
            <div>
              <h3 class="modal-title" id="batchImportTitle">＋ ${tx(ctx.lang, '批量导入 B站 / YouTube 收藏视频', 'Batch Import Bilibili / YouTube URLs')}</h3>
              <p class="modal-sub">${tx(
                ctx.lang,
                '直接粘贴多行链接、B站分享文案（【菜名】 https://www.bilibili.com/video/BV...）、YouTube 链接或「URL | 菜名」，自动识别平台并推荐食材分类与形态。',
                'Paste multi-line URLs, Bilibili share snippets (【Title】 https://...), YouTube watch/shorts links, or "URL | Title" lines. Auto-detects platform, ingredient group & dish format.'
              )}</p>
            </div>
            <button type="button" class="modal-close-btn" id="closeBatchImportBtn" aria-label="${escapeHtml(tx(ctx.lang, '关闭', 'Close'))}">×</button>
          </div>

          <label class="form-field">
            <span>${tx(ctx.lang, '粘贴收藏链接（每行一条）', 'Paste Video Links (one per line)')}</span>
            <textarea
              id="batchImportTextarea"
              class="text-input"
              rows="5"
              placeholder="${escapeHtml(
                tx(
                  ctx.lang,
                  '【番茄滑蛋牛肉】 https://www.bilibili.com/video/BV1mAGjzBEaZ\nhttps://www.youtube.com/watch?v=S98binHKaTk | 5分钟香煎三文鱼\nhttps://www.youtube.com/shorts/CeJM8jMJo3Y | 蒜蓉粉丝蒸金针菇',
                  '【Sichuan Tofu Skin】 https://www.bilibili.com/video/BV1mAGjzBEaZ\nhttps://www.youtube.com/watch?v=S98binHKaTk | 5-Min Crispy Salmon\nhttps://www.youtube.com/shorts/CeJM8jMJo3Y | Steamed Enoki Garlic'
                )
              )}"
            >${escapeHtml(ctx.batchImportRawText)}</textarea>
          </label>

          <div class="modal-actions-row" style="margin-top:10px;justify-content:space-between;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn-primary-sm" id="parseBatchUrlsBtn">🔍 ${tx(ctx.lang, '解析链接并智能分类', 'Parse & Auto-Classify')}</button>
              <button type="button" class="btn-secondary-sm" id="fillBatchSampleBtn">✨ ${tx(ctx.lang, '填入示例试试', 'Load Sample Snippet')}</button>
            </div>
            ${
              ctx.batchImportDrafts.length
                ? `<span class="badge b-green">${tx(ctx.lang, `已识别 ${ctx.batchImportDrafts.length} 条 · 勾选导入 ${includedDraftCount} 条`, `Parsed ${ctx.batchImportDrafts.length} · ${includedDraftCount} selected`)}</span>`
                : ''
            }
          </div>

          ${
            ctx.batchImportDrafts.length
              ? `
              <div class="batch-preview-list" id="batchPreviewList">
                ${ctx.batchImportDrafts
                  .map(
                    (row, idx) => `
                    <div class="batch-preview-row ${row.include ? '' : 'is-excluded'}">
                      <div class="batch-row-top">
                        <label class="toggle-check" style="margin:0;">
                          <input type="checkbox" data-batch-include="${idx}" ${row.include ? 'checked' : ''} />
                          <span class="badge ${row.platform === 'bilibili' ? 'b-blue' : row.platform === 'youtube' ? 'b-red' : 'b-gray'}">${
                            row.platform === 'bilibili' ? 'B站' : row.platform === 'youtube' ? 'YouTube' : 'Link'
                          }</span>
                        </label>
                        <input type="text" class="text-input batch-title-input" data-batch-title="${idx}" value="${escapeHtml(row.title)}" aria-label="Dish title" />
                        <span class="mono batch-url-chip" title="${escapeHtml(row.url)}">${escapeHtml(row.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 36))}</span>
                      </div>
                      <div class="batch-row-controls">
                        <select class="theme-select" data-batch-group="${idx}" aria-label="Ingredient group">
                          ${ctx.ingredientGroups
                            .map(
                              (g) =>
                                `<option value="${escapeHtml(g.group_id)}" ${row.ingredient_group === g.group_id ? 'selected' : ''}>${escapeHtml(
                                  `${g.icon} ${tx(ctx.lang, g.name_zh, g.name_en)}`
                                )}</option>`
                            )
                            .join('')}
                        </select>
                        <select class="theme-select" data-batch-format="${idx}" aria-label="Dish format">
                          ${ctx.dishFormats
                            .map(
                              (f) =>
                                `<option value="${escapeHtml(f.format_id)}" ${row.dish_format === f.format_id ? 'selected' : ''}>${escapeHtml(
                                  tx(ctx.lang, f.name_zh, f.name_en)
                                )}</option>`
                            )
                            .join('')}
                        </select>
                        <input type="text" class="text-input batch-ings-input" data-batch-ings="${idx}" value="${escapeHtml(row.core_ingredients_text)}" placeholder="${escapeHtml(tx(ctx.lang, '核心食材（逗号分隔）', 'Core ingredients'))}" />
                      </div>
                    </div>
                  `
                  )
                  .join('')}
              </div>
              <div class="modal-actions-row" style="justify-content:flex-end;">
                <button type="button" class="btn-secondary" id="cancelBatchImportBtn">${tx(ctx.lang, '取消', 'Cancel')}</button>
                <button type="button" class="btn-primary" id="confirmBatchImportBtn" style="width:auto;padding:8px 18px;" ${
                  includedDraftCount === 0 ? 'disabled' : ''
                }>💾 ${tx(ctx.lang, `批量保存到「我的自添」(${includedDraftCount} 道)`, `Save ${includedDraftCount} to My Custom`)}</button>
              </div>
            `
              : ''
          }
        </div>
      </div>
    `
    : '';

  const gridHtml = filtered.length
    ? `<div class="videos-grid">${filtered
        .map((row) => renderRecipeCardHtml(row.recipe, row.match, ctx, { showDelete: true }))
        .join('')}</div>`
    : `
      <div class="panel">
        <h3 class="panel-title">${tx(ctx.lang, '没有找到匹配的菜谱视频', 'No matching videos found')}</h3>
        <p class="panel-sub">${tx(ctx.lang, '换个食材分类或形态、清空筛选，或点击右上角批量导入你自己的收藏视频。', 'Try resetting filters or batch-importing your own Bilibili/YouTube videos above.')}</p>
      </div>
    `;

  container.innerHTML = headerPanel + addFormHtml + gridHtml + batchModalHtml;

  const searchInput = container.querySelector<HTMLInputElement>('#videoSearchInput');
  searchInput?.addEventListener('input', () => {
    const pos = searchInput.selectionStart ?? searchInput.value.length;
    ctx.videoSearch = searchInput.value;
    ctx.onStateMutated();
    const nextInput = container.querySelector<HTMLInputElement>('#videoSearchInput');
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(pos, pos);
    }
  });

  container.querySelector('#openBatchImportBtn')?.addEventListener('click', () => {
    ctx.showBatchImportModal = true;
    ctx.onStateMutated();
  });

  container.querySelector('#closeBatchImportBtn')?.addEventListener('click', () => {
    ctx.showBatchImportModal = false;
    ctx.onStateMutated();
  });

  container.querySelector('#cancelBatchImportBtn')?.addEventListener('click', () => {
    ctx.showBatchImportModal = false;
    ctx.onStateMutated();
  });

  container.querySelector('#batchImportBackdrop')?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).id === 'batchImportBackdrop') {
      ctx.showBatchImportModal = false;
      ctx.onStateMutated();
    }
  });

  container.querySelector('#fillBatchSampleBtn')?.addEventListener('click', () => {
    ctx.batchImportRawText = [
      '【酸辣土豆丝 · 关火余温爆香版】 https://www.bilibili.com/video/BV1AHk1YyEH5',
      'https://www.youtube.com/watch?v=S98binHKaTk | 5分钟脆皮香煎三文鱼',
      'https://www.youtube.com/shorts/CeJM8jMJo3Y | 蒜蓉粉丝蒸金针菇',
    ].join('\n');
    ctx.batchImportDrafts = parseBatchImportText(ctx.batchImportRawText, ctx);
    ctx.onStateMutated();
  });

  container.querySelector<HTMLTextAreaElement>('#batchImportTextarea')?.addEventListener('input', (e) => {
    ctx.batchImportRawText = (e.target as HTMLTextAreaElement).value;
  });

  container.querySelector('#parseBatchUrlsBtn')?.addEventListener('click', () => {
    const ta = container.querySelector<HTMLTextAreaElement>('#batchImportTextarea');
    if (ta) ctx.batchImportRawText = ta.value;
    ctx.batchImportDrafts = parseBatchImportText(ctx.batchImportRawText, ctx);
    ctx.onStateMutated(
      ctx.batchImportDrafts.length
        ? tx(ctx.lang, `已解析 ${ctx.batchImportDrafts.length} 条链接，可微调后批量保存`, `Parsed ${ctx.batchImportDrafts.length} links — review & save`)
        : tx(ctx.lang, '未检测到有效 http/https 视频链接', 'No valid http/https video links found')
    );
  });

  container.querySelectorAll<HTMLInputElement>('input[data-batch-include]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const idx = Number(cb.getAttribute('data-batch-include'));
      if (ctx.batchImportDrafts[idx]) {
        ctx.batchImportDrafts[idx].include = cb.checked;
        ctx.onStateMutated();
      }
    });
  });

  container.querySelectorAll<HTMLInputElement>('input[data-batch-title]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const idx = Number(inp.getAttribute('data-batch-title'));
      if (ctx.batchImportDrafts[idx]) ctx.batchImportDrafts[idx].title = inp.value;
    });
  });

  container.querySelectorAll<HTMLSelectElement>('select[data-batch-group]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const idx = Number(sel.getAttribute('data-batch-group'));
      if (ctx.batchImportDrafts[idx]) ctx.batchImportDrafts[idx].ingredient_group = sel.value as IngredientGroupId;
    });
  });

  container.querySelectorAll<HTMLSelectElement>('select[data-batch-format]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const idx = Number(sel.getAttribute('data-batch-format'));
      if (ctx.batchImportDrafts[idx]) ctx.batchImportDrafts[idx].dish_format = sel.value as DishFormatId;
    });
  });

  container.querySelectorAll<HTMLInputElement>('input[data-batch-ings]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const idx = Number(inp.getAttribute('data-batch-ings'));
      if (ctx.batchImportDrafts[idx]) ctx.batchImportDrafts[idx].core_ingredients_text = inp.value;
    });
  });

  container.querySelector('#confirmBatchImportBtn')?.addEventListener('click', () => {
    const selected = ctx.batchImportDrafts.filter((d) => d.include && d.url && d.title.trim());
    if (!selected.length) return;
    const baseTs = Date.now();
    const existingUrls = new Set(ctx.customRecipes.map((r) => normalizeVideoUrl(r.video_url).url));
    let added = 0;

    selected.forEach((row, idx) => {
      const normUrl = normalizeVideoUrl(row.url).url;
      if (existingUrls.has(normUrl)) return;
      existingUrls.add(normUrl);
      const parsedIngs = parseIngredientTokensInput(row.core_ingredients_text, ctx.ingredientCatalog);
      const newId = `custom_batch_${baseTs}_${idx}`;
      const newRecipe: VideoRecipe = {
        recipe_id: newId,
        creator_id: 'custom',
        creator_zh: row.creator,
        creator_en: row.creator,
        title_zh: row.title.trim(),
        title_en: row.title.trim(),
        ingredient_group: row.ingredient_group,
        dish_format: row.dish_format,
        mood_tier: row.dish_format === 'braise_steam' || row.dish_format === 'soup_hotpot' ? 'normal_20m' : 'exhausted_10m',
        prep_minutes: 5,
        cook_minutes: 10,
        total_minutes: 15,
        pans_required: row.dish_format === 'cold_no_cook' ? 0 : 1,
        knife_required: true,
        video_url: normUrl,
        core_ingredients: parsedIngs.length ? parsedIngs : ['egg'],
        pantry_staples: ['cooking_oil', 'salt'],
        optional_ingredients: [],
        steps_zh: ['点击上方视频链接查看 UP 主分步火候，按家里已有食材微调即可。'],
        steps_en: ['Open the saved video link for step-by-step timing and cook with your pantry ingredients.'],
        pitfall_zh: '备好碗汁再开火，省心不手忙脚乱。',
        pitfall_en: 'Pre-mix sauces beside the stove before heating.',
        default_tweak_zh: '',
        default_tweak_en: '',
        tags: ['custom', 'batch_imported', row.platform],
        is_custom: true,
      };
      ctx.customRecipes.unshift(newRecipe);
      ctx.favorites.add(newId);
      added += 1;
    });

    ctx.showBatchImportModal = false;
    ctx.batchImportRawText = '';
    ctx.batchImportDrafts = [];
    ctx.videoFolderFilter = 'custom';
    ctx.onStateMutated(
      tx(ctx.lang, `已批量导入 ${added} 道视频到「我的自添」！`, `Imported ${added} videos into My Custom!`)
    );
  });

  container.querySelector('#toggleAddVideoBtn')?.addEventListener('click', () => {
    ctx.showAddVideoForm = !ctx.showAddVideoForm;
    ctx.onStateMutated();
  });

  container.querySelector('#cancelAddVideoBtn')?.addEventListener('click', () => {
    ctx.showAddVideoForm = false;
    ctx.onStateMutated();
  });

  container.querySelector<HTMLInputElement>('#assumeStaplesToggle')?.addEventListener('change', (e) => {
    ctx.assumeStaples = (e.target as HTMLInputElement).checked;
    ctx.onStateMutated();
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-folder-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.videoFolderFilter = (btn.getAttribute('data-folder-filter') || 'all') as BookmarkFolderId;
      ctx.onStateMutated();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-group-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.videoIngredientGroup = (btn.getAttribute('data-group-filter') || 'all') as 'all' | IngredientGroupId;
      ctx.onStateMutated();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-format-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.videoFormatFilter = (btn.getAttribute('data-format-filter') || 'all') as 'all' | DishFormatId;
      ctx.onStateMutated();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-creator-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.videoCreatorFilter = btn.getAttribute('data-creator-filter') || 'all';
      ctx.onStateMutated();
    });
  });

  container.querySelector('#resetShelfFiltersBtn')?.addEventListener('click', () => {
    ctx.videoSearch = '';
    ctx.videoFolderFilter = 'all';
    ctx.videoIngredientGroup = 'all';
    ctx.videoFormatFilter = 'all';
    ctx.videoCreatorFilter = 'all';
    ctx.videoMoodFilter = 'all';
    ctx.videoPanFilter = 'all';
    ctx.videoMatchFilter = 'all';
    ctx.onStateMutated();
  });

  container.querySelector<HTMLSelectElement>('#videoMoodSelect')?.addEventListener('change', (e) => {
    ctx.videoMoodFilter = (e.target as HTMLSelectElement).value;
    ctx.onStateMutated();
  });

  container.querySelector<HTMLSelectElement>('#videoPanSelect')?.addEventListener('change', (e) => {
    ctx.videoPanFilter = (e.target as HTMLSelectElement).value;
    ctx.onStateMutated();
  });

  container.querySelector<HTMLSelectElement>('#videoMatchSelect')?.addEventListener('change', (e) => {
    ctx.videoMatchFilter = (e.target as HTMLSelectElement).value;
    ctx.onStateMutated();
  });

  container.querySelector('#exportShelfBtn')?.addEventListener('click', () => {
    const payload = {
      exported_at: new Date().toISOString(),
      version: '2.3.0',
      favorites: Array.from(ctx.favorites),
      folders: {
        signature: Array.from(ctx.folders.signature),
        weekend_try: Array.from(ctx.folders.weekend_try),
        emergency_10m: Array.from(ctx.folders.emergency_10m),
      },
      tweak_notes: ctx.tweakNotes,
      custom_videos: ctx.customRecipes,
    };
    const jsonText = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'low-friction-meals-video-shelf.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    ctx.onStateMutated(tx(ctx.lang, '已导出收藏夹分组与手感笔记 JSON', 'Exported folders, shelf & tweak notes JSON'));
  });

  container.querySelector<HTMLInputElement>('#importShelfFile')?.addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as {
          favorites?: unknown;
          folders?: Partial<Record<UserFolderKey, unknown>>;
          tweak_notes?: unknown;
          custom_videos?: unknown;
        };
        if (Array.isArray(parsed.favorites)) {
          parsed.favorites.forEach((id) => ctx.favorites.add(String(id)));
        }
        if (parsed.folders && typeof parsed.folders === 'object') {
          (['signature', 'weekend_try', 'emergency_10m'] as UserFolderKey[]).forEach((fk) => {
            const arr = parsed.folders?.[fk];
            if (Array.isArray(arr)) {
              arr.forEach((id) => ctx.folders[fk].add(String(id)));
            }
          });
        }
        if (parsed.tweak_notes && typeof parsed.tweak_notes === 'object') {
          Object.entries(parsed.tweak_notes as Record<string, unknown>).forEach(([k, v]) => {
            if (typeof v === 'string') ctx.tweakNotes[k] = v;
          });
        }
        if (Array.isArray(parsed.custom_videos)) {
          const existingIds = new Set(ctx.customRecipes.map((r) => r.recipe_id));
          for (const raw of parsed.custom_videos) {
            const r = raw as VideoRecipe;
            if (r && r.recipe_id && r.video_url && !existingIds.has(r.recipe_id)) {
              r.is_custom = true;
              if (!r.ingredient_group) r.ingredient_group = inferGroupFromTokens(r.core_ingredients || []);
              if (!r.dish_format) {
                const leg = r.cooking_method;
                r.dish_format = leg === 'braise_stew' || leg === 'steam_boil' ? 'braise_steam' : ((leg as DishFormatId) || 'stir_fry');
              }
              ctx.customRecipes.push(r);
              existingIds.add(r.recipe_id);
            }
          }
        }
        ctx.onStateMutated(tx(ctx.lang, '已导入视频收藏夹 JSON！', 'Imported video shelf JSON!'));
      } catch {
        ctx.onStateMutated(tx(ctx.lang, 'JSON 格式无法识别，请检查文件', 'Invalid shelf JSON file'));
      }
    };
    reader.readAsText(file);
  });

  container.querySelector<HTMLFormElement>('#addCustomVideoForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const titleZh = (container.querySelector<HTMLInputElement>('#newVideoTitleZh')?.value || '').trim();
    const titleEn = (container.querySelector<HTMLInputElement>('#newVideoTitleEn')?.value || '').trim() || titleZh;
    const url = (container.querySelector<HTMLInputElement>('#newVideoUrl')?.value || '').trim();
    const creator = (container.querySelector<HTMLInputElement>('#newVideoCreator')?.value || '').trim();
    const groupVal = (container.querySelector<HTMLSelectElement>('#newVideoGroup')?.value || 'vegetables') as IngredientGroupId;
    const formatVal = (container.querySelector<HTMLSelectElement>('#newVideoFormat')?.value || 'stir_fry') as DishFormatId;
    const mood = (container.querySelector<HTMLSelectElement>('#newVideoMood')?.value || 'normal_20m') as MoodTier;
    const mins = Math.max(1, Number(container.querySelector<HTMLInputElement>('#newVideoMins')?.value || 15));
    const pans = Number(container.querySelector<HTMLSelectElement>('#newVideoPans')?.value || 1);
    const ingsRaw = container.querySelector<HTMLInputElement>('#newVideoIngs')?.value || '';
    const pitfall = (container.querySelector<HTMLInputElement>('#newVideoPitfall')?.value || '').trim();
    const stepsRaw = container.querySelector<HTMLTextAreaElement>('#newVideoSteps')?.value || '';
    const tweak = (container.querySelector<HTMLInputElement>('#newVideoTweak')?.value || '').trim();

    if (!titleZh || !url || !creator) return;
    const parsedIngs = parseIngredientTokensInput(ingsRaw, ctx.ingredientCatalog);
    const stepsList = stepsRaw
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const finalSteps = stepsList.length
      ? stepsList.slice(0, 4)
      : [tx(ctx.lang, '照着收藏视频的火候和步骤直接开工。', 'Follow the saved video steps directly.')];

    const newId = `custom_${Date.now()}`;
    const newRecipe: VideoRecipe = {
      recipe_id: newId,
      creator_id: 'custom',
      creator_zh: creator,
      creator_en: creator,
      title_zh: titleZh,
      title_en: titleEn,
      ingredient_group: groupVal,
      dish_format: formatVal,
      mood_tier: mood,
      prep_minutes: Math.max(1, Math.round(mins * 0.4)),
      cook_minutes: Math.max(1, Math.round(mins * 0.6)),
      total_minutes: mins,
      pans_required: pans,
      knife_required: true,
      video_url: url,
      core_ingredients: parsedIngs.length ? parsedIngs : ['egg'],
      pantry_staples: ['cooking_oil', 'salt'],
      optional_ingredients: [],
      steps_zh: finalSteps,
      steps_en: finalSteps,
      pitfall_zh: pitfall || '记得提前备好调料碗，开火后不手忙脚乱。',
      pitfall_en: pitfall || 'Pre-mix sauces beside the stove before turning on the heat.',
      default_tweak_zh: tweak,
      default_tweak_en: tweak,
      tags: ['custom'],
      is_custom: true,
    };

    ctx.customRecipes.unshift(newRecipe);
    ctx.favorites.add(newId);
    if (tweak) ctx.tweakNotes[newId] = tweak;
    ctx.showAddVideoForm = false;
    ctx.onStateMutated(tx(ctx.lang, `已将「${titleZh}」加入私藏视频夹！`, `Added "${titleEn}" to your video shelf!`));
  });

  bindRecipeCardEvents(container, ctx);
}
