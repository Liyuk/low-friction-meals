// Tab 2: 视频收藏夹 / Video Recipe Shelf — Search, Filter by Creator/Mood/Pans/Fridge Match, Add Custom Video, JSON Export/Import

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

function renderVideosTab(container: HTMLElement, ctx: AppContext): void {
  const allRecipes = getAllVideoRecipes(ctx);
  const enriched = allRecipes.map((recipe) => ({
    recipe,
    match: matchRecipeToFridgeInBrowser(recipe, ctx),
  }));

  const readyCount = enriched.filter((e) => e.match.missing_count === 0).length;
  const missingOneCount = enriched.filter((e) => e.match.missing_count === 1).length;

  const q = ctx.videoSearch.trim().toLowerCase();
  const filtered = enriched.filter(({ recipe, match }) => {
    if (ctx.videoCreatorFilter === 'favorites' && !ctx.favorites.has(recipe.recipe_id)) return false;
    if (ctx.videoCreatorFilter === 'custom' && !recipe.is_custom) return false;
    if (
      ctx.videoCreatorFilter !== 'all' &&
      ctx.videoCreatorFilter !== 'favorites' &&
      ctx.videoCreatorFilter !== 'custom' &&
      recipe.creator_id !== ctx.videoCreatorFilter
    ) {
      return false;
    }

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
      const haystack = [
        recipe.title_zh,
        recipe.title_en,
        recipe.creator_zh,
        recipe.creator_en,
        recipe.pitfall_zh,
        recipe.pitfall_en,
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

  const creatorOptions: Array<{ id: string; label: string }> = [
    { id: 'all', label: `${tx(ctx.lang, '全部博主', 'All Creators')} (${allRecipes.length})` },
    { id: 'wang', label: tx(ctx.lang, '美食作家王刚', 'Chef Wang') },
    { id: 'gaojie', label: tx(ctx.lang, '小高姐', 'Magic Ingredients') },
    { id: 'laofangu', label: tx(ctx.lang, '老饭骨', 'Laofangu') },
    { id: 'cunlv', label: tx(ctx.lang, '村驴', 'Cunlv') },
    { id: 'kenji', label: 'J. Kenji López-Alt' },
    { id: 'custom', label: `${tx(ctx.lang, '我的自添', 'My Custom')} (${ctx.customRecipes.length})` },
    { id: 'favorites', label: `★ ${tx(ctx.lang, '我的收藏', 'Favorites')} (${ctx.favorites.size})` },
  ];

  const headerPanel = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h3 class="panel-title">📺 ${tx(ctx.lang, '私藏做菜视频收藏夹', 'Creator Video Recipe Shelf')}</h3>
          <p class="panel-sub">
            ${tx(
              ctx.lang,
              `共收录 ${allRecipes.length} 道高频家常视频 · 当前冰箱：✅ 家里全齐 ${readyCount} 道 · 🟡 仅缺 1 样 ${missingOneCount} 道`,
              `${allRecipes.length} curated home-cooking videos · Your fridge now: ✅ ${readyCount} all ready · 🟡 ${missingOneCount} missing 1 item`
            )}
          </p>
        </div>
        <div class="header-controls">
          <button type="button" class="btn-primary-sm" id="toggleAddVideoBtn">
            ${ctx.showAddVideoForm ? tx(ctx.lang, '收起添加表单', 'Close Form') : tx(ctx.lang, '+ 添加我的私藏视频', '+ Add My Video')}
          </button>
          <button type="button" class="btn-secondary" id="exportTopCardBtn">🖼️ ${tx(ctx.lang, '生成 TOP 榜海报', 'Top Menu Card')}</button>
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
          placeholder="${escapeHtml(tx(ctx.lang, '搜菜名、UP主、食材或自己的手感笔记（例如：番茄、王刚、土豆、少放盐）...', 'Search dish, creator, ingredient, or tweak note (e.g. tomato, Kenji, potato)...'))}"
          aria-label="${escapeHtml(tx(ctx.lang, '搜索视频收藏夹', 'Search video recipes'))}"
        />
        <label class="toggle-check">
          <input type="checkbox" id="assumeStaplesToggle" ${ctx.assumeStaples ? 'checked' : ''} />
          <span>${tx(ctx.lang, '常备调料默认都有（油盐糖酱醋淀粉葱姜蒜）', 'Assume basic pantry seasonings on hand')}</span>
        </label>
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
            <h3 class="panel-title">+ ${tx(ctx.lang, '添加我自己的 B站 / YouTube 做菜视频', 'Add Your Own Bilibili / YouTube Cooking Video')}</h3>
            <p class="panel-sub">${tx(ctx.lang, '保存在浏览器 localStorage 中，可随时导出 JSON 备份，自动参与今晚吃啥匹配。', 'Saved locally in your browser (exportable as JSON) and matched against your fridge automatically.')}</p>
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
            <span>${tx(ctx.lang, '精力档位', 'Mood Tier')}</span>
            <select id="newVideoMood" class="text-input">
              <option value="exhausted_10m">${tx(ctx.lang, '累瘫 10 分钟', 'Exhausted 10m')}</option>
              <option value="normal_20m" selected>${tx(ctx.lang, '正常 20 分钟', 'Normal 20m')}</option>
              <option value="weekend_40m">${tx(ctx.lang, '周末认真做', 'Weekend 40m')}</option>
            </select>
          </label>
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
        </div>
        <div class="form-grid-2" style="margin-top:10px;">
          <label class="form-field">
            <span>${tx(ctx.lang, '核心食材（逗号分隔，自动对齐冰箱）*', 'Core Ingredients (comma-separated)*')}</span>
            <input type="text" id="newVideoIngs" class="text-input" required placeholder="${escapeHtml(tx(ctx.lang, '例如：鸡蛋, 番茄, 嫩豆腐', 'e.g. egg, tomato, tofu'))}" />
          </label>
          <label class="form-field">
            <span>${tx(ctx.lang, '防翻车一句话提醒（可选）', 'Key Pitfall Tip (Optional)')}</span>
            <input type="text" id="newVideoPitfall" class="text-input" placeholder="${escapeHtml(tx(ctx.lang, '例如：先小火煎蛋再放番茄出汁', 'e.g. Don’t crowd the pan'))}" />
          </label>
        </div>
        <div class="form-grid-2" style="margin-top:10px;">
          <label class="form-field">
            <span>${tx(ctx.lang, '3 步快手做法（每行一步，可选）', '3 Quick Steps (one per line, optional)')}</span>
            <textarea id="newVideoSteps" class="text-input" rows="3" placeholder="${escapeHtml(tx(ctx.lang, '1. 备菜切片\n2. 中火下锅翻炒\n3. 调味出锅', '1. Prep items\n2. Sear in pan\n3. Season & serve'))}"></textarea>
          </label>
          <label class="form-field">
            <span>${tx(ctx.lang, '我的手感笔记（可选）', 'My Tweak Note (Optional)')}</span>
            <textarea id="newVideoTweak" class="text-input" rows="3" placeholder="${escapeHtml(tx(ctx.lang, '例如：少放半勺生抽刚好，加一把葱花更香', 'e.g. Half the soy sauce works best for me'))}"></textarea>
          </label>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">
          <button type="button" class="btn-secondary" id="cancelAddVideoBtn">${tx(ctx.lang, '取消', 'Cancel')}</button>
          <button type="submit" class="btn-primary" style="width:auto;padding:8px 18px;">${tx(ctx.lang, '保存到我的收藏夹', 'Save to My Shelf')}</button>
        </div>
      </form>
    `
    : '';

  const gridHtml = filtered.length
    ? `<div class="videos-grid">${filtered
        .map((row) => renderRecipeCardHtml(row.recipe, row.match, ctx, { showDelete: true, expandDetails: true }))
        .join('')}</div>`
    : `
      <div class="panel">
        <h3 class="panel-title">${tx(ctx.lang, '没有找到匹配的菜谱视频', 'No matching videos found')}</h3>
        <p class="panel-sub">${tx(ctx.lang, '换个关键词或放宽筛选项试试，也可以直接点击右上角添加你自己的收藏视频。', 'Try clearing filters or add your own Bilibili/YouTube video above.')}</p>
      </div>
    `;

  container.innerHTML = headerPanel + addFormHtml + gridHtml;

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

  container.querySelector('#toggleAddVideoBtn')?.addEventListener('click', () => {
    ctx.showAddVideoForm = !ctx.showAddVideoForm;
    ctx.onStateMutated();
  });

  container.querySelector('#exportTopCardBtn')?.addEventListener('click', () => {
    const favList = allRecipes.filter((r) => ctx.favorites.has(r.recipe_id));
    const topRecipes = (favList.length >= 3 ? favList : filtered.map((f) => f.recipe)).slice(0, 3);
    openShareCardModal(ctx, 'top', topRecipes.length ? topRecipes : allRecipes.slice(0, 3));
  });

  container.querySelector('#cancelAddVideoBtn')?.addEventListener('click', () => {
    ctx.showAddVideoForm = false;
    ctx.onStateMutated();
  });

  container.querySelector<HTMLInputElement>('#assumeStaplesToggle')?.addEventListener('change', (e) => {
    ctx.assumeStaples = (e.target as HTMLInputElement).checked;
    ctx.onStateMutated();
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-creator-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.videoCreatorFilter = btn.getAttribute('data-creator-filter') || 'all';
      ctx.onStateMutated();
    });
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
      version: '2.0.0',
      favorites: Array.from(ctx.favorites),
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
    ctx.onStateMutated(tx(ctx.lang, '已导出收藏夹与手感笔记 JSON', 'Exported shelf & tweak notes JSON'));
  });

  container.querySelector<HTMLInputElement>('#importShelfFile')?.addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as {
          favorites?: unknown;
          tweak_notes?: unknown;
          custom_videos?: unknown;
        };
        if (Array.isArray(parsed.favorites)) {
          parsed.favorites.forEach((id) => ctx.favorites.add(String(id)));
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
    const mood = (container.querySelector<HTMLSelectElement>('#newVideoMood')?.value || 'normal_20m') as MoodTier;
    const mins = Math.max(1, Number(container.querySelector<HTMLInputElement>('#newVideoMins')?.value || 15));
    const pans = Number(container.querySelector<HTMLSelectElement>('#newVideoPans')?.value || 1);
    const ingsRaw = container.querySelector<HTMLInputElement>('#newVideoIngs')?.value || '';
    const pitfall = (container.querySelector<HTMLInputElement>('#newVideoPitfall')?.value || '').trim();
    const stepsRaw = container.querySelector<HTMLTextAreaElement>('#newVideoSteps')?.value || '';
    const tweak = (container.querySelector<HTMLTextAreaElement>('#newVideoTweak')?.value || '').trim();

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
