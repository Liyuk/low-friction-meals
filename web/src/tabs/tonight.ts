// Tab 1: 今晚吃啥 / Tonight's Pick — 3-Second First Screen, 10s Quick Fridge, Lucky Pick & <=3 Scannable Cards

const QUICK_FRIDGE_TOKENS: Array<{ token: string; zh: string; en: string }> = [
  { token: 'egg', zh: '鸡蛋', en: 'Eggs' },
  { token: 'tomato', zh: '番茄', en: 'Tomato' },
  { token: 'bok_choy', zh: '青菜/上海青', en: 'Bok Choy' },
  { token: 'firm_tofu', zh: '豆腐', en: 'Tofu' },
  { token: 'cooked_rice', zh: '隔夜米饭', en: 'Cooked Rice' },
  { token: 'noodles', zh: '挂面/面条', en: 'Noodles' },
  { token: 'instant_ramen', zh: '方便面', en: 'Instant Ramen' },
  { token: 'pork_belly', zh: '五花肉', en: 'Pork Belly' },
  { token: 'chicken_thigh', zh: '鸡腿肉', en: 'Chicken Thigh' },
  { token: 'potato', zh: '土豆', en: 'Potato' },
  { token: 'shiitake_mushroom', zh: '香菇', en: 'Shiitake' },
  { token: 'dumpling', zh: '冷冻饺子', en: 'Frozen Gyoza' },
  { token: 'shrimp', zh: '虾仁', en: 'Shrimp' },
  { token: 'ground_beef', zh: '牛肉末', en: 'Ground Beef' },
  { token: 'spaghetti', zh: '意大利面', en: 'Spaghetti' },
  { token: 'onion', zh: '洋葱', en: 'Onion' },
  { token: 'scallion', zh: '葱姜蒜', en: 'Scallion/Garlic' },
];

function renderRecipeCardHtml(
  recipe: VideoRecipe,
  match: RecipeFridgeMatch,
  ctx: AppContext,
  opts: { rankIdx?: number; showDelete?: boolean; expandDetails?: boolean; isLucky?: boolean }
): string {
  const isFav = ctx.favorites.has(recipe.recipe_id);
  const customNote = ctx.tweakNotes[recipe.recipe_id];
  const activeNote = customNote !== undefined ? customNote : tx(ctx.lang, recipe.default_tweak_zh, recipe.default_tweak_en);
  const isEditing = ctx.editingTweakId === recipe.recipe_id;
  const isCooking = ctx.cookingRecipeId === recipe.recipe_id;

  const badgeCls =
    match.tier === 'ready' ? 'b-green' : match.tier === 'missing_one' ? 'b-amber' : 'b-blue';
  const matchBadge = tx(ctx.lang, match.badge_zh, match.badge_en);

  const steps = ctx.lang === 'zh' ? recipe.steps_zh : recipe.steps_en;
  const pitfall = ctx.lang === 'zh' ? recipe.pitfall_zh : recipe.pitfall_en;
  const mainTitle = ctx.lang === 'zh' ? recipe.title_zh : recipe.title_en;
  const creatorName = ctx.lang === 'zh' ? recipe.creator_zh : recipe.creator_en;

  const ingChips = recipe.core_ingredients
    .map((tok) => renderIngredientTag(tok, match, ctx))
    .join('');

  const missingHints = match.missing_ingredients
    .filter((m) => (ctx.lang === 'zh' ? m.sub_zh : m.sub_en))
    .map((m) => `${tx(ctx.lang, m.name_zh, m.name_en)}: ${tx(ctx.lang, m.sub_zh, m.sub_en)}`)
    .join(' · ');

  const expiringCallout = match.expiring_hits.length
    ? `<div class="rescue-box">🔥 ${tx(ctx.lang, '顺手消耗：', 'Uses soon: ')}${escapeHtml(
        match.expiring_hits
          .map((e) => `${tx(ctx.lang, e.name_zh, e.name_en)} (${tx(ctx.lang, `剩${e.days_left ?? 1}天`, `${e.days_left ?? 1}d`)})`)
          .join('、')
      )}</div>`
    : '';

  const tweakHtml = isEditing
    ? `
      <div class="tweak-edit-box">
        <label class="tweak-label" for="tweakInput-${escapeHtml(recipe.recipe_id)}">📝 ${tx(ctx.lang, '我的手感笔记', 'My Tweak Note')}</label>
        <input id="tweakInput-${escapeHtml(recipe.recipe_id)}" type="text" class="text-input" value="${escapeHtml(activeNote)}" placeholder="${escapeHtml(tx(ctx.lang, '例如：少放半勺盐刚好 / 番茄多炒一分钟', 'e.g. Use half the sugar, splash vinegar at the end'))}" />
        <div class="tweak-actions">
          <button type="button" class="btn-primary-sm" data-save-tweak="${escapeHtml(recipe.recipe_id)}">${tx(ctx.lang, '保存笔记', 'Save Note')}</button>
          <button type="button" class="btn-secondary-sm" data-cancel-tweak="${escapeHtml(recipe.recipe_id)}">${tx(ctx.lang, '取消', 'Cancel')}</button>
        </div>
      </div>
    `
    : `
      <div class="tweak-box">
        <div class="tweak-head">
          <span>📝 <strong>${tx(ctx.lang, '我的手感笔记', 'My Tweak Note')}</strong></span>
          <button type="button" class="link-btn" data-edit-tweak="${escapeHtml(recipe.recipe_id)}">${activeNote ? tx(ctx.lang, '修改', 'Edit') : tx(ctx.lang, '+ 记一句', '+ Add note')}</button>
        </div>
        <div class="tweak-body ${activeNote ? '' : 'is-empty'}">
          ${activeNote ? escapeHtml(activeNote) : escapeHtml(tx(ctx.lang, '还没记笔记——下次做完顺手写一句咸淡或火候微调', 'No tweak note yet — save your seasoning tweak after cooking'))}
        </div>
      </div>
    `;

  const cookPromptHtml = isCooking
    ? `
      <div class="cook-confirm-box">
        <label class="tweak-label" for="cookNoteInput-${escapeHtml(recipe.recipe_id)}">${tx(ctx.lang, '刚做完顺手记一句手感（可留空）', 'Quick 1-line tweak note (optional)')}</label>
        <input id="cookNoteInput-${escapeHtml(recipe.recipe_id)}" type="text" class="text-input" value="${escapeHtml(activeNote)}" placeholder="${escapeHtml(tx(ctx.lang, '例如：少放半勺盐刚好 · 10分钟搞定', 'e.g. Less salt worked great · 10 mins'))}" />
        <div class="tweak-actions">
          <button type="button" class="btn-primary-sm" data-confirm-cook="${escapeHtml(recipe.recipe_id)}">✓ ${tx(ctx.lang, '确认记录并扣减食材', 'Save & Update Fridge')}</button>
          <button type="button" class="btn-secondary-sm" data-cancel-cook="${escapeHtml(recipe.recipe_id)}">${tx(ctx.lang, '取消', 'Cancel')}</button>
        </div>
      </div>
    `
    : '';

  const detailsOpen = opts.expandDetails || isEditing ? 'open' : '';

  return `
    <article class="pick-card ${opts.rankIdx === 0 ? 'top-pick' : ''} ${opts.isLucky ? 'is-lucky' : ''}" data-recipe-card="${escapeHtml(recipe.recipe_id)}" data-creator="${escapeHtml(recipe.creator_id)}">
      <div class="card-main-body">
        ${opts.isLucky ? `<div class="lucky-ribbon">🎲 ${tx(ctx.lang, '盲抽选中！今晚就吃它', 'Lucky Pick! Tonight’s Winner')}</div>` : ''}
        <div class="card-top-row">
          <div class="badge-row">
            <span class="creator-pill ${creatorBadgeCls(recipe.creator_id)}">${escapeHtml(creatorName)}</span>
            <span class="badge ${badgeCls}">${escapeHtml(matchBadge)}</span>
            <span class="badge b-gray">${recipe.total_minutes} ${tx(ctx.lang, '分钟', 'min')}</span>
            <span class="badge b-gray">${escapeHtml(panLabel(recipe.pans_required, ctx.lang))}</span>
          </div>
          <div class="card-icon-actions">
            <button type="button" class="star-btn ${isFav ? 'is-fav' : ''}" data-toggle-fav="${escapeHtml(recipe.recipe_id)}" aria-label="${escapeHtml(tx(ctx.lang, '收藏菜谱', 'Toggle favorite'))}" title="${escapeHtml(tx(ctx.lang, '收藏', 'Favorite'))}">${isFav ? '★' : '☆'}</button>
            ${
              opts.showDelete && recipe.is_custom
                ? `<button type="button" class="del-btn" data-delete-custom="${escapeHtml(recipe.recipe_id)}" title="${escapeHtml(tx(ctx.lang, '删除自添视频', 'Delete custom video'))}">&times;</button>`
                : ''
            }
          </div>
        </div>

        <h3 class="pick-title">${escapeHtml(mainTitle)}</h3>

        <div class="ing-chip-row">${ingChips}</div>
        ${missingHints ? `<div class="sub-hint">🔄 ${tx(ctx.lang, '手边替代：', 'Swap: ')}${escapeHtml(missingHints)}</div>` : ''}
        ${expiringCallout}

        ${pitfall ? `<div class="pitfall-box">💡 <strong>${tx(ctx.lang, '防翻车：', 'Tip: ')}</strong>${escapeHtml(pitfall)}</div>` : ''}

        <details class="steps-details" ${detailsOpen}>
          <summary class="steps-summary">${tx(ctx.lang, '3 步做法 & 我的手感笔记', '3 Quick Steps & My Tweak Note')}</summary>
          <ol class="recipe-steps">
            ${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
          </ol>
          ${tweakHtml}
        </details>
      </div>

      <div class="card-footer-stack">
        ${cookPromptHtml}
        <div class="card-cta-row">
          <a class="btn-video" href="${escapeHtml(recipe.video_url)}" target="_blank" rel="noopener noreferrer">
            ▶ ${tx(ctx.lang, '看视频', 'Video')}
          </a>
          <button type="button" class="btn-primary" data-start-cook="${escapeHtml(recipe.recipe_id)}">
            ✓ ${tx(ctx.lang, '就吃这个', 'Cooked It')}
          </button>
          <button type="button" class="btn-card-share" data-card-recipe="${escapeHtml(recipe.recipe_id)}" title="${escapeHtml(tx(ctx.lang, '生成单菜海报图', 'Export PNG Card'))}">
            🖼️ ${tx(ctx.lang, '出图', 'Card')}
          </button>
        </div>
      </div>
    </article>
  `;
}

function bindRecipeCardEvents(container: HTMLElement, ctx: AppContext): void {
  container.querySelectorAll<HTMLButtonElement>('button[data-toggle-fav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rid = btn.getAttribute('data-toggle-fav');
      if (!rid) return;
      if (ctx.favorites.has(rid)) ctx.favorites.delete(rid);
      else ctx.favorites.add(rid);
      ctx.onStateMutated();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-edit-tweak]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.editingTweakId = btn.getAttribute('data-edit-tweak');
      ctx.onStateMutated();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-cancel-tweak]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.editingTweakId = null;
      ctx.onStateMutated();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-save-tweak]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rid = btn.getAttribute('data-save-tweak');
      if (!rid) return;
      const input = container.querySelector<HTMLInputElement>(`#tweakInput-${rid}`);
      ctx.tweakNotes[rid] = (input?.value || '').trim();
      ctx.editingTweakId = null;
      ctx.onStateMutated(tx(ctx.lang, '已保存手感笔记到本地', 'Saved personal tweak note'));
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-start-cook]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rid = btn.getAttribute('data-start-cook');
      if (!rid) return;
      ctx.cookingRecipeId = ctx.cookingRecipeId === rid ? null : rid;
      ctx.onStateMutated();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-cancel-cook]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.cookingRecipeId = null;
      ctx.onStateMutated();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-confirm-cook]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rid = btn.getAttribute('data-confirm-cook');
      if (!rid) return;
      const recipe = getAllVideoRecipes(ctx).find((r) => r.recipe_id === rid);
      if (!recipe) return;
      const input = container.querySelector<HTMLInputElement>(`#cookNoteInput-${rid}`);
      const note = input ? input.value : '';
      const msg = cookVideoRecipeInBrowser(ctx, recipe, note);
      ctx.cookingRecipeId = null;
      ctx.onStateMutated(msg);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-card-recipe]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rid = btn.getAttribute('data-card-recipe');
      if (!rid) return;
      const recipe = getAllVideoRecipes(ctx).find((r) => r.recipe_id === rid);
      if (recipe) openShareCardModal(ctx, 'single', [recipe]);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-delete-custom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rid = btn.getAttribute('data-delete-custom');
      if (!rid) return;
      ctx.customRecipes = ctx.customRecipes.filter((r) => r.recipe_id !== rid);
      ctx.favorites.delete(rid);
      ctx.onStateMutated(tx(ctx.lang, '已删除自添视频', 'Removed custom video'));
    });
  });
}

function renderTonightTab(container: HTMLElement, ctx: AppContext): void {
  const wl = computeWaterlineStatus(ctx.state);
  const picks = pickTonightVideosInBrowser(ctx);

  const freezerItems = ctx.state.items.filter(
    (i) => i.tier === 1 && i.stock_state !== 'out' && i.servings_remaining > 0
  );

  // Tap-to-filter fridge ingredients (prioritize expiring & available items)
  const { available, tokenMeta } = extractPantryTokensInBrowser(ctx);
  const chipTokens = [
    'bok_choy',
    'firm_tofu',
    'cooked_rice',
    'shiitake_mushroom',
    'egg',
    'tomato',
    'potato',
    'pork_belly',
    'chicken_thigh',
    'shrimp',
    'instant_ramen',
    'noodles',
    'spaghetti',
    'ground_beef',
    'onion',
    'scallion',
  ].filter((tok) => available.has(tok));

  chipTokens.sort((a, b) => {
    const ma = tokenMeta.get(a);
    const mb = tokenMeta.get(b);
    const da = ma?.daysLeft ?? 999;
    const db = mb?.daysLeft ?? 999;
    return da - db;
  });

  const filterChipsHtml = chipTokens
    .map((tok) => {
      const info = ctx.ingredientCatalog[tok];
      const label = info ? tx(ctx.lang, info.zh, info.en) : tok;
      const meta = tokenMeta.get(tok);
      const isUrgent = meta && (meta.urgency === 'urgent' || meta.urgency === 'watch');
      const active = ctx.selectedIngredients.has(tok);
      const expTxt = isUrgent && meta?.daysLeft !== null ? ` (${tx(ctx.lang, `剩${meta.daysLeft}天`, `${meta.daysLeft}d`)})` : '';
      return `<button type="button" class="filter-chip ${active ? 'active' : ''} ${isUrgent ? 'is-urgent' : ''}" data-ing-chip="${escapeHtml(tok)}">${isUrgent ? '🔥 ' : ''}${escapeHtml(label)}${escapeHtml(expTxt)}</button>`;
    })
    .join('');

  const quickFridgeDrawerHtml = ctx.showQuickFridge
    ? `
      <div class="quick-fridge-drawer" id="quickFridgeDrawer">
        <div class="quick-fridge-head">
          <div>
            <strong>⚡ ${tx(ctx.lang, '10秒配我的冰箱：点一下勾选家里现在有的菜', '10-Sec Fridge Setup: Tap what you have right now')}</strong>
            <span class="quick-fridge-sub">${tx(ctx.lang, '自动保存到本地，下方菜单实时重排。', 'Auto-saved locally — dinner picks update instantly.')}</span>
          </div>
          <button type="button" class="btn-secondary-sm" id="clearToEmptyFridgeBtn">
            🧹 ${tx(ctx.lang, '清空示例，只勾选我家有的菜', 'Clear All & Start Empty')}
          </button>
        </div>
        <div class="quick-fridge-grid">
          ${QUICK_FRIDGE_TOKENS.map((item) => {
            const hasIt = available.has(item.token);
            return `<button type="button" class="quick-ing-btn ${hasIt ? 'active' : ''}" data-quick-ing="${escapeHtml(item.token)}">${hasIt ? '✓ ' : '+ '}${escapeHtml(tx(ctx.lang, item.zh, item.en))}</button>`;
          }).join('')}
        </div>
      </div>
    `
    : '';

  const controlsHtml = `
    <div class="control-bar">
      <div class="control-row">
        <div class="control-group">
          <div class="seg-group" role="group" aria-label="${escapeHtml(tx(ctx.lang, '今晚精力', 'Energy mood'))}">
            <button type="button" class="seg-btn ${ctx.mood === 'exhausted_10m' ? 'active' : ''}" data-mood="exhausted_10m">😫 ${tx(ctx.lang, '累瘫 10分钟', 'Exhausted 10m')}</button>
            <button type="button" class="seg-btn ${ctx.mood === 'normal_20m' ? 'active' : ''}" data-mood="normal_20m">🙂 ${tx(ctx.lang, '正常 20分钟', 'Normal 20m')}</button>
            <button type="button" class="seg-btn ${ctx.mood === 'weekend_40m' ? 'active' : ''}" data-mood="weekend_40m">🧑‍🍳 ${tx(ctx.lang, '周末慢慢做', 'Weekend 40m')}</button>
          </div>
          <div class="seg-group" role="group" aria-label="${escapeHtml(tx(ctx.lang, '洗锅上限', 'Max pans'))}">
            <button type="button" class="seg-btn ${ctx.maxPans === 0 ? 'active' : ''}" data-pans="0">${tx(ctx.lang, '0 锅', '0 pans')}</button>
            <button type="button" class="seg-btn ${ctx.maxPans === 1 ? 'active' : ''}" data-pans="1">${tx(ctx.lang, '1 口锅', '1 pan')}</button>
            <button type="button" class="seg-btn ${ctx.maxPans === 2 ? 'active' : ''}" data-pans="2">${tx(ctx.lang, '2 锅+', '2+ pans')}</button>
          </div>
        </div>
        <button type="button" class="btn-lucky" id="luckyPickBtn">
          🎲 ${tx(ctx.lang, '盲抽 1 道', 'Lucky Pick')}
        </button>
      </div>
      <div class="chip-filter-row">
        <div class="chip-scroll-strip">
          ${filterChipsHtml || `<span class="chip-empty-hint">${tx(ctx.lang, '冰箱暂无食材，点右侧 10 秒勾选 →', 'Fridge empty — tap 10-sec setup →')}</span>`}
          ${
            ctx.selectedIngredients.size
              ? `<button type="button" class="link-btn" id="clearIngChipsBtn">${tx(ctx.lang, '清空筛选', 'Clear')}</button>`
              : ''
          }
        </div>
        <button type="button" class="btn-quick-fridge ${ctx.showQuickFridge ? 'active' : ''}" id="toggleQuickFridgeBtn">
          ⚡ ${tx(ctx.lang, '10秒配我的冰箱', '10s Fridge Setup')}
        </button>
      </div>
      ${quickFridgeDrawerHtml}
    </div>
  `;

  let picksHtml = '';
  if (ctx.maxPans === 0) {
    picksHtml = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">${tx(ctx.lang, '不想开火（0 锅）时的兜底建议', 'No-Stove (0-Pan) Options')}</h3>
            <p class="panel-sub">${tx(
              ctx.lang,
              '视频菜谱至少需要一口锅；完全不想开火时，可以直接吃酸奶水果吐司，或点下方 1 口锅 8 分钟煮冷冻饺子/拉面。',
              'Saved cooking videos use 1+ pan. Grab ready-to-eat yogurt/fruit, or tap a 1-pot freezer backup below.'
            )}</p>
          </div>
          <button type="button" class="btn-secondary" id="switchOnePanBtn">${tx(ctx.lang, '看看 1 口锅 10 分钟快手菜 →', 'Show 1-Pan 10m Videos →')}</button>
        </div>
      </div>
    `;
  } else if (!picks.length) {
    picksHtml = `
      <div class="panel">
        <h3 class="panel-title">${tx(ctx.lang, '当前筛选下没有匹配的收藏视频', 'No matching videos for this filter')}</h3>
        <p class="panel-sub">${tx(
          ctx.lang,
          '可以取消部分点选的食材标签，或切到「视频收藏」看看缺 1 样菜也能做的替代方案。',
          'Try clearing an ingredient chip or browse Video Shelf for 1-missing-item swaps.'
        )}</p>
      </div>
    `;
  } else {
    const luckyRecipe = ctx.luckyPickId ? picks.find((p) => p.recipe.recipe_id === ctx.luckyPickId)?.recipe : null;
    const luckyBanner = luckyRecipe
      ? `<div class="lucky-banner">🎲 ${tx(
          ctx.lang,
          `盲抽结果：今晚就吃「${luckyRecipe.title_zh}」（${luckyRecipe.creator_zh}）！`,
          `Lucky Pick: "${luckyRecipe.title_en}" (${luckyRecipe.creator_en})!`
        )}</div>`
      : '';

    const cards = picks
      .map((row, idx) =>
        renderRecipeCardHtml(row.recipe, row.match, ctx, {
          rankIdx: idx,
          isLucky: ctx.luckyPickId === row.recipe.recipe_id,
        })
      )
      .join('');

    picksHtml = `
      <div class="section-label-row">
        <span class="section-heading-text">${tx(
          ctx.lang,
          `为你挑出最顺手的 ${picks.length} 道菜（优先用掉快放坏的）`,
          `Top ${picks.length} fridge-matched picks (spoiling items first)`
        )}</span>
        <div class="section-share-actions">
          <button type="button" class="btn-secondary-sm" id="exportMenuCardBtn">🖼️ ${tx(ctx.lang, '生成菜单卡', 'Menu Card')}</button>
        </div>
      </div>
      ${luckyBanner}
      <div class="picks-grid">${cards}</div>
    `;
  }

  const freezerBarHtml = `
    <div class="low-spec-bar">
      <div class="freezer-bar-info">
        <strong>🧊 ${tx(ctx.lang, '实在不想开火？冷冻救急兜底', 'Too tired to cook? Freezer Rescue')}</strong>
        <span class="freezer-bar-sub">
          ${tx(
            ctx.lang,
            `冷冻救急还剩 ${wl.zero_thought_meals_remaining} 顿 · 累了直接煮一碗或点外卖，明天继续就行`,
            `${wl.zero_thought_meals_remaining} freezer backups left · Zero guilt on tired nights`
          )}
        </span>
      </div>
      <div class="freezer-bar-actions">
        ${freezerItems
          .slice(0, 2)
          .map(
            (item) =>
              `<button type="button" class="btn-secondary-sm" data-cook-freezer="${escapeHtml(item.item_id)}">🍲 ${tx(
                ctx.lang,
                `${item.name_zh.replace(/（.*?）/g, '')} (${Math.round(item.servings_remaining)})`,
                `${item.name_en} (${Math.round(item.servings_remaining)})`
              )}</button>`
          )
          .join('')}
        <button type="button" id="logLowSpecBtn" class="btn-secondary-sm">🛵 ${tx(ctx.lang, '今晚点外卖', 'Takeout Night')}</button>
      </div>
    </div>
  `;

  container.innerHTML = controlsHtml + picksHtml + freezerBarHtml;

  container.querySelectorAll<HTMLButtonElement>('button[data-mood]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-mood') as MoodTier;
      if (val) {
        ctx.mood = val;
        ctx.luckyPickId = null;
        ctx.onStateMutated();
      }
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-pans]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.maxPans = Number(btn.getAttribute('data-pans')) as 0 | 1 | 2;
      ctx.luckyPickId = null;
      ctx.onStateMutated();
    });
  });

  container.querySelector('#luckyPickBtn')?.addEventListener('click', () => {
    if (ctx.maxPans === 0) ctx.maxPans = 1;
    const currentPicks = pickTonightVideosInBrowser(ctx);
    if (!currentPicks.length) return;
    const pool = currentPicks.filter((p) => p.recipe.recipe_id !== ctx.luckyPickId);
    const chosen = (pool.length ? pool : currentPicks)[Math.floor(Math.random() * (pool.length || currentPicks.length))];
    ctx.luckyPickId = chosen.recipe.recipe_id;
    ctx.onStateMutated(
      tx(ctx.lang, `🎲 盲抽选中：${chosen.recipe.title_zh}！`, `🎲 Lucky Pick: ${chosen.recipe.title_en}!`)
    );
  });

  container.querySelector('#toggleQuickFridgeBtn')?.addEventListener('click', () => {
    ctx.showQuickFridge = !ctx.showQuickFridge;
    ctx.onStateMutated();
  });

  container.querySelector('#clearToEmptyFridgeBtn')?.addEventListener('click', () => {
    clearFridgeToEmptyInBrowser(ctx.state);
    ctx.selectedIngredients.clear();
    ctx.luckyPickId = null;
    ctx.onStateMutated(tx(ctx.lang, '已清空示例库存，请勾选家里现有的菜', 'Cleared demo fridge — tap what you have!'));
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-quick-ing]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tok = btn.getAttribute('data-quick-ing');
      if (!tok) return;
      toggleQuickIngredientInBrowser(ctx, tok);
      ctx.luckyPickId = null;
      ctx.onStateMutated();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-ing-chip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tok = btn.getAttribute('data-ing-chip');
      if (!tok) return;
      if (ctx.selectedIngredients.has(tok)) ctx.selectedIngredients.delete(tok);
      else ctx.selectedIngredients.add(tok);
      ctx.luckyPickId = null;
      ctx.onStateMutated();
    });
  });

  container.querySelector('#clearIngChipsBtn')?.addEventListener('click', () => {
    ctx.selectedIngredients.clear();
    ctx.luckyPickId = null;
    ctx.onStateMutated();
  });

  container.querySelector('#switchOnePanBtn')?.addEventListener('click', () => {
    ctx.maxPans = 1;
    ctx.onStateMutated();
  });

  container.querySelector('#exportMenuCardBtn')?.addEventListener('click', () => {
    openShareCardModal(ctx, 'tonight', picks.map((p) => p.recipe));
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-cook-freezer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const iid = btn.getAttribute('data-cook-freezer');
      if (!iid) return;
      const msg = cookFreezerBackupInBrowser(ctx, iid);
      ctx.onStateMutated(msg);
    });
  });

  container.querySelector('#logLowSpecBtn')?.addEventListener('click', () => {
    ctx.logs.push({
      log_id: `log_takeout_${ctx.logs.length + 1}`,
      date: new Date().toISOString().slice(0, 10),
      meal_slot: 'dinner',
      block_id: 'low_spec_takeout',
      block_name_en: 'Takeout / Rest Night',
      block_name_zh: '外卖 / 休息一晚',
      archetype: 'low_spec_fallback',
      energy_level: 'exhausted_5m',
      pans_used: 0,
      consumed_items: [],
      wasted_items: [],
      friction_note: tx(ctx.lang, '实在太累，点外卖/外出吃饭休息一晚（不算破戒）。', 'Ordered takeout cleanly to rest — zero guilt.'),
      prep_chain_created: null,
      is_low_spec_mode: true,
      est_meal_cost_usd: ctx.config.takeout_baseline_usd || 22.5,
      total_minutes: 0,
    });
    ctx.onStateMutated(tx(ctx.lang, '已记一笔外卖休息夜，明天继续顺手做饭', 'Logged takeout rest night — see you tomorrow!'));
  });

  bindRecipeCardEvents(container, ctx);
}
