// Tab 1: 今晚吃啥 / Tonight's Pick — Mood + Pan limit + Fridge Chips -> Top 2-3 Creator Video Picks + Freezer Backups

function renderRecipeCardHtml(
  recipe: VideoRecipe,
  match: RecipeFridgeMatch,
  ctx: AppContext,
  opts: { rankIdx?: number; showDelete?: boolean }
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
  const subTitle = ctx.lang === 'zh' ? recipe.title_en : recipe.title_zh;
  const creatorName = ctx.lang === 'zh' ? recipe.creator_zh : recipe.creator_en;

  const ingChips = recipe.core_ingredients
    .map((tok) => renderIngredientTag(tok, match, ctx))
    .join('');

  const missingHints = match.missing_ingredients
    .filter((m) => (ctx.lang === 'zh' ? m.sub_zh : m.sub_en))
    .map((m) => `${tx(ctx.lang, m.name_zh, m.name_en)}: ${tx(ctx.lang, m.sub_zh, m.sub_en)}`)
    .join(' · ');

  const expiringCallout = match.expiring_hits.length
    ? `<div class="rescue-box">🔥 ${tx(ctx.lang, '顺手消耗快过期食材：', 'Uses spoiling items: ')}${escapeHtml(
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
          ${activeNote ? escapeHtml(activeNote) : escapeHtml(tx(ctx.lang, '还没记笔记——下次做完顺手写一句咸淡或火候微调', 'No tweak note yet — save your seasoning or timing tweak after cooking'))}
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

  const groupText = groupBadgeLabel(recipe.ingredient_group, ctx.ingredientGroups, ctx.lang);
  const formatText = formatBadgeLabel(recipe.dish_format, ctx.dishFormats, ctx.lang);
  const categoryPill = groupText
    ? `<span class="badge b-gray">${escapeHtml(formatText ? `${groupText} · ${formatText}` : groupText)}</span>`
    : '';

  const folderButtons: Array<{ key: UserFolderKey; label: string }> = [
    { key: 'signature', label: tx(ctx.lang, '🔥 拿手', '🔥 Go-To') },
    { key: 'weekend_try', label: tx(ctx.lang, '📌 周末试', '📌 Try Later') },
    { key: 'emergency_10m', label: tx(ctx.lang, '⚡ 救急', '⚡ 10m') },
  ];
  const folderRowHtml = `
    <div class="folder-tag-row" role="group" aria-label="${escapeHtml(tx(ctx.lang, '加入收藏夹分组', 'Assign to folder'))}">
      ${folderButtons
        .map((fb) => {
          const on = ctx.folders[fb.key].has(recipe.recipe_id);
          return `<button type="button" class="folder-pill ${on ? 'is-tagged' : ''}" data-folder-toggle="${fb.key}" data-recipe-id="${escapeHtml(recipe.recipe_id)}" aria-pressed="${on ? 'true' : 'false'}">${escapeHtml(fb.label)}</button>`;
        })
        .join('')}
    </div>
  `;

  const rankPrefix = opts.rankIdx !== undefined ? `${opts.rankIdx + 1}. ` : '';

  return `
    <article class="pick-card ${opts.rankIdx === 0 ? 'top-pick' : ''}" data-recipe-card="${escapeHtml(recipe.recipe_id)}">
      <div>
        <div class="card-top-row">
          <div class="badge-row">
            <span class="creator-pill ${creatorBadgeCls(recipe.creator_id)}">${escapeHtml(creatorName)}</span>
            <span class="badge ${badgeCls}">${escapeHtml(matchBadge)}</span>
            <span class="badge b-gray">${recipe.total_minutes} ${tx(ctx.lang, '分钟', 'min')}</span>
            <span class="badge b-gray">${escapeHtml(panLabel(recipe.pans_required, ctx.lang))}</span>
            ${categoryPill}
            ${!recipe.knife_required ? `<span class="badge b-green">${tx(ctx.lang, '不用刀', 'No knife')}</span>` : ''}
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

        <h3 class="pick-title">${rankPrefix}${escapeHtml(mainTitle)}</h3>
        <p class="pick-title-zh">${escapeHtml(subTitle)}</p>

        <div class="ing-chip-row">${ingChips}</div>
        ${missingHints ? `<div class="sub-hint">🔄 ${tx(ctx.lang, '手边替代：', 'Swap tip: ')}${escapeHtml(missingHints)}</div>` : ''}

        <ol class="recipe-steps">
          ${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
        </ol>

        ${pitfall ? `<div class="pitfall-box">💡 <strong>${tx(ctx.lang, '防翻车关键：', 'Key Tip: ')}</strong>${escapeHtml(pitfall)}</div>` : ''}
      </div>

      <div class="card-footer-stack">
        ${expiringCallout}
        ${tweakHtml}
        ${folderRowHtml}
        ${cookPromptHtml}
        <div class="card-cta-row">
          <button type="button" class="btn-stove" data-stove-mode="${escapeHtml(recipe.recipe_id)}">
            🍳 ${tx(ctx.lang, '灶台模式', 'Stove Mode')}
          </button>
          <a class="btn-video" href="${escapeHtml(recipe.video_url)}" target="_blank" rel="noopener noreferrer">
            ▶ ${tx(ctx.lang, '打开视频', 'Watch Video')}
          </a>
          <button type="button" class="btn-primary" data-start-cook="${escapeHtml(recipe.recipe_id)}">
            ✓ ${tx(ctx.lang, '做了这道菜', 'Cooked It')}
          </button>
        </div>
      </div>
    </article>
  `;
}

function bindRecipeCardEvents(container: HTMLElement, ctx: AppContext): void {
  container.querySelectorAll<HTMLButtonElement>('button[data-stove-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rid = btn.getAttribute('data-stove-mode');
      if (rid) ctx.openStoveMode(rid);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-toggle-fav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rid = btn.getAttribute('data-toggle-fav');
      if (!rid) return;
      if (ctx.favorites.has(rid)) ctx.favorites.delete(rid);
      else ctx.favorites.add(rid);
      ctx.onStateMutated();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-folder-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fk = btn.getAttribute('data-folder-toggle') as UserFolderKey | null;
      const rid = btn.getAttribute('data-recipe-id');
      if (!fk || !rid || !ctx.folders[fk]) return;
      if (ctx.folders[fk].has(rid)) ctx.folders[fk].delete(rid);
      else ctx.folders[fk].add(rid);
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
  const alerts = getExpiringAlerts(ctx.state, 3);
  const result = pickTonightVideosInBrowser(ctx);
  const picks = result;

  const freezerItems = ctx.state.items.filter(
    (i) => i.tier === 1 && i.stock_state !== 'out' && i.servings_remaining > 0
  );

  const homeLogs = ctx.logs.filter((l) => l.block_id !== 'low_spec_takeout');
  const avgHomeCost = homeLogs.length
    ? homeLogs.reduce((s, l) => s + l.est_meal_cost_usd, 0) / homeLogs.length
    : 0;
  const takeoutBase = ctx.config.takeout_baseline_usd || 22.5;
  const totalSaved = Math.max(0, (takeoutBase - avgHomeCost) * homeLogs.length);

  const freezerDesc = freezerItems.length
    ? freezerItems
        .map((i) => `${tx(ctx.lang, i.name_zh, i.name_en)} (${Math.round(i.servings_remaining)}${tx(ctx.lang, '顿', '')})`)
        .join(' · ')
    : tx(ctx.lang, '冷冻救急已经见底，去买菜清单补一袋煎饺吧', 'Freezer backups empty — pick up gyoza or ramen');

  const kpisHtml = `
    <div class="kpi-grid kpi-grid-3">
      <div class="kpi-card">
        <div class="kpi-label">${tx(ctx.lang, '冷冻救急还剩几顿', 'Freezer Backups')}</div>
        <div class="kpi-val mono" style="color:${wl.ok ? 'var(--green)' : 'var(--amber)'}">
          ${tx(ctx.lang, `还能顶 ${wl.zero_thought_meals_remaining} 顿`, `${wl.zero_thought_meals_remaining} meals left`)}
        </div>
        <div class="kpi-sub">${escapeHtml(freezerDesc)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${tx(ctx.lang, '这几样菜快放坏了', 'Spoiling Soon')}</div>
        <div class="kpi-val mono" style="color:${alerts.length ? 'var(--amber)' : 'var(--green)'}">
          ${alerts.length} ${tx(ctx.lang, '样急着吃', 'items soon')}
        </div>
        <div class="kpi-sub">${
          alerts.length
            ? escapeHtml(
                alerts
                  .slice(0, 3)
                  .map((a) => `${tx(ctx.lang, a.item.name_zh, a.item.name_en)} (${tx(ctx.lang, `剩${a.daysLeft}天`, `${a.daysLeft}d`)})`)
                  .join(' · ')
              )
            : tx(ctx.lang, '近期食材都还新鲜', 'Everything in the fridge is still fresh')
        }</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${tx(ctx.lang, '自己做饭比外卖省', 'Home vs Takeout')}</div>
        <div class="kpi-val mono" style="color:var(--green)">${homeLogs.length ? `${fmtUsd(avgHomeCost)} / ${tx(ctx.lang, '顿', 'meal')}` : '—'}</div>
        <div class="kpi-sub">${
          homeLogs.length
            ? tx(
                ctx.lang,
                `对比外卖 ${fmtUsd(takeoutBase)} · 已省约 ${fmtUsd(totalSaved)}`,
                `vs ${fmtUsd(takeoutBase)} takeout · ~${fmtUsd(totalSaved)} saved`
              )
            : tx(ctx.lang, `外卖参考 ${fmtUsd(takeoutBase)}/顿 · 做好第一顿自动记录`, `Takeout ref ${fmtUsd(takeoutBase)}/meal · logs start after meal #1`)
        }</div>
      </div>
    </div>
  `;

  // Tap-to-filter fridge ingredients (prioritize what's actually in the fridge)
  const { available, tokenMeta } = extractPantryTokensInBrowser(ctx);
  const chipTokens = [
    'bok_choy',
    'spinach',
    'broccoli',
    'firm_tofu',
    'cooked_rice',
    'shiitake_mushroom',
    'egg',
    'milk',
    'tomato',
    'potato',
    'pork_belly',
    'chicken_thigh',
    'salmon',
    'shrimp',
    'frozen_dumplings',
    'instant_ramen',
    'noodles',
    'spaghetti',
    'ground_beef',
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

  const blankStarterHtml =
    ctx.state.items.length === 0
      ? `
      <div class="panel blank-starter-panel" id="blankKitchenStarter">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">🍳 ${tx(ctx.lang, `已切到你自己的空白厨房（${ctx.builtinRecipes.length} 道博主视频已保留）`, `Your Blank Kitchen Is Ready (${ctx.builtinRecipes.length} Creator Videos Kept)`)}</h3>
            <p class="panel-sub">${tx(
              ctx.lang,
              '点几下冰箱里现成的常备菜，立刻亮出「家里全齐」的做法；也可以去「冰箱与买菜」导入小票或自由添加食材。',
              'Tap what is currently in your fridge to light up ready-to-cook creator videos, or open Fridge & Grocery to add custom items or import a receipt.'
            )}</p>
          </div>
          <button type="button" class="btn-secondary" id="jumpFridgeFromBlankBtn">${tx(ctx.lang, '去冰箱页完整建库 →', 'Manage Fridge →')}</button>
        </div>
        <div class="chip-wrap">
          ${QUICK_FRIDGE_PRESETS.map(
            (p) =>
              `<button type="button" class="filter-chip" data-quick-add-preset="${escapeHtml(p.item_id)}">+ ${escapeHtml(tx(ctx.lang, p.name_zh, p.name_en))}</button>`
          ).join('')}
        </div>
      </div>
    `
      : '';

  const controlsHtml = `
    ${blankStarterHtml}
    <div class="control-bar">
      <div class="control-row">
        <div class="control-group">
          <span class="control-label">${tx(ctx.lang, '今晚有多少力气', 'How tired are you?')}</span>
          <div class="seg-group" role="group" aria-label="${escapeHtml(tx(ctx.lang, '今晚精力', 'Energy mood'))}">
            <button type="button" class="seg-btn ${ctx.mood === 'exhausted_10m' ? 'active' : ''}" data-mood="exhausted_10m">${tx(ctx.lang, '累瘫 10 分钟', 'Exhausted 10m')}</button>
            <button type="button" class="seg-btn ${ctx.mood === 'normal_20m' ? 'active' : ''}" data-mood="normal_20m">${tx(ctx.lang, '正常 20 分钟', 'Normal 20m')}</button>
            <button type="button" class="seg-btn ${ctx.mood === 'weekend_40m' ? 'active' : ''}" data-mood="weekend_40m">${tx(ctx.lang, '周末认真做', 'Weekend 40m')}</button>
          </div>
        </div>
        <div class="control-group">
          <span class="control-label">${tx(ctx.lang, '最多愿意洗几口锅', 'Cleanup limit')}</span>
          <div class="seg-group" role="group" aria-label="${escapeHtml(tx(ctx.lang, '洗锅上限', 'Max pans'))}">
            <button type="button" class="seg-btn ${ctx.maxPans === 0 ? 'active' : ''}" data-pans="0">${tx(ctx.lang, '不用开火 0 锅', '0 pans')}</button>
            <button type="button" class="seg-btn ${ctx.maxPans === 1 ? 'active' : ''}" data-pans="1">${tx(ctx.lang, '最多洗 1 口锅', '1 pan')}</button>
            <button type="button" class="seg-btn ${ctx.maxPans === 2 ? 'active' : ''}" data-pans="2">${tx(ctx.lang, '2 口锅以上', '2+ pans')}</button>
          </div>
        </div>
      </div>
      ${
        chipTokens.length
          ? `
        <div class="chip-filter-row">
          <span class="control-label">${tx(ctx.lang, '点选冰箱里先想吃掉的菜：', 'Tap fridge items to prioritize:')}</span>
          <div class="chip-wrap">
            ${filterChipsHtml}
            ${
              ctx.selectedIngredients.size
                ? `<button type="button" class="link-btn" id="clearIngChipsBtn">${tx(ctx.lang, '清空选择', 'Clear')}</button>`
                : ''
            }
          </div>
        </div>
      `
          : ''
      }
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
              '视频菜谱至少需要一口锅或微波/煮锅；完全不想开火时，可以直接吃水果/酸奶吐司，或直接用下面 1 口锅 8 分钟煮冷冻饺子/泡面。',
              'All saved cooking videos use 1+ pan. For true 0-stove nights, grab ready-to-eat fruit/yogurt, or tap a 1-pot freezer backup below.'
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
          '可以取消部分点选的食材标签，或切到「视频收藏夹」看看缺 1 样菜也能做的替代方案。',
          'Try clearing an ingredient chip or browse the Video Recipe Shelf for 1-missing-item swaps.'
        )}</p>
      </div>
    `;
  } else {
    const cards = picks
      .map((row, idx) => renderRecipeCardHtml(row.recipe, row.match, ctx, { rankIdx: idx }))
      .join('');
    picksHtml = `
      <div class="section-label-row">
        <span>${tx(
          ctx.lang,
          `为你挑出最顺手的 ${picks.length} 个做法（优先「家里全齐」和快放坏的菜，不让你在 ${ctx.builtinRecipes.length} 个视频里挑花眼）`,
          `Top ${picks.length} matches from ${ctx.builtinRecipes.length} saved videos (all-ready & spoiling-soon items ranked first)`
        )}</span>
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
          <button type="button" class="link-btn" id="exportTonightCardBtn">🖼️ ${tx(ctx.lang, '生成菜单卡', 'Menu Card')}</button>
          <button type="button" class="link-btn" id="jumpAllVideosBtn">${tx(ctx.lang, '去收藏夹看全部 →', 'Browse all videos →')}</button>
        </div>
      </div>
      <div class="picks-grid">${cards}</div>
    `;
  }

  const freezerBarHtml = `
    <div class="low-spec-bar">
      <div class="freezer-bar-info">
        <strong>🧊 ${tx(ctx.lang, `冷冻救急还能顶 ${wl.zero_thought_meals_remaining} 顿`, `Freezer Backups: ${wl.zero_thought_meals_remaining} meals left`)}</strong>
        <span style="color:var(--muted)">
          ${tx(
            ctx.lang,
            '实在累了直接煮一碗，或点份外卖休息一晚——不算破戒，明天继续就行。',
            'Tired nights are what freezer dumplings and takeout are for. Zero guilt, pick right back up tomorrow.'
          )}
        </span>
      </div>
      <div class="freezer-bar-actions">
        ${freezerItems
          .slice(0, 2)
          .map(
            (item) =>
              `<button type="button" class="btn-secondary" data-cook-freezer="${escapeHtml(item.item_id)}">🍲 ${tx(
                ctx.lang,
                `煮${item.name_zh.replace(/（.*?）/g, '')}`,
                `Cook ${item.name_en}`
              )}</button>`
          )
          .join('')}
        <button type="button" id="logLowSpecBtn" class="btn-secondary">🛵 ${tx(ctx.lang, '今晚太累点外卖', 'Ordered Takeout Tonight')}</button>
      </div>
    </div>
  `;

  container.innerHTML = kpisHtml + controlsHtml + picksHtml + freezerBarHtml;

  container.querySelectorAll<HTMLButtonElement>('button[data-mood]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-mood') as MoodTier;
      if (val) {
        ctx.mood = val;
        ctx.onStateMutated();
      }
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-pans]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.maxPans = Number(btn.getAttribute('data-pans')) as 0 | 1 | 2;
      ctx.onStateMutated();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-ing-chip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tok = btn.getAttribute('data-ing-chip');
      if (!tok) return;
      if (ctx.selectedIngredients.has(tok)) ctx.selectedIngredients.delete(tok);
      else ctx.selectedIngredients.add(tok);
      ctx.onStateMutated();
    });
  });

  container.querySelector('#clearIngChipsBtn')?.addEventListener('click', () => {
    ctx.selectedIngredients.clear();
    ctx.onStateMutated();
  });

  container.querySelector('#switchOnePanBtn')?.addEventListener('click', () => {
    ctx.maxPans = 1;
    ctx.onStateMutated();
  });

  container.querySelector('#exportTonightCardBtn')?.addEventListener('click', () => {
    openShareCardModal(
      ctx,
      'tonight',
      picks.map((p) => p.recipe)
    );
  });

  container.querySelector('#jumpAllVideosBtn')?.addEventListener('click', () => {
    ctx.navigateTab('videos');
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
      date: ctx.state.as_of_date,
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

  container.querySelector('#jumpFridgeFromBlankBtn')?.addEventListener('click', () => {
    ctx.navigateTab('fridge');
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-quick-add-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const iid = btn.getAttribute('data-quick-add-preset');
      const preset = QUICK_FRIDGE_PRESETS.find((p) => p.item_id === iid);
      if (!preset) return;
      const res = addOrRestockCustomItemInBrowser(
        ctx.state,
        {
          item_id: preset.item_id,
          name_zh: preset.name_zh,
          name_en: preset.name_en,
          tier: preset.tier,
          prep_window_days: preset.prep_window_days,
          servings: preset.servings,
          tags: preset.tags,
        },
        ctx.lang
      );
      ctx.onStateMutated(res.msg);
    });
  });

  bindRecipeCardEvents(container, ctx);
}
