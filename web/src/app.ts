// Main browser application bootstrapper, bilingual router (?tab=...&lang=zh|en), and localStorage persistence

interface Window {
  __LOW_FRICTION_MEALS_BUNDLE__?: DemoBundle;
}

const STORAGE_KEYS = {
  lang: 'lfm_lang_v2',
  favorites: 'lfm_video_favorites_v2',
  tweaks: 'lfm_video_tweaks_v2',
  customVideos: 'lfm_custom_videos_v2',
};

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJsonStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors in restricted environments
  }
}

(function bootstrapApp(): void {
  const initialBundle = window.__LOW_FRICTION_MEALS_BUNDLE__;
  if (!initialBundle) return;

  function cloneState(): DemoBundle {
    return JSON.parse(JSON.stringify(initialBundle)) as DemoBundle;
  }

  let working = cloneState();
  let toastTimer: number | null = null;

  function parseLangFromUrlOrStorage(): Lang {
    const params = new URLSearchParams(window.location.search);
    const l = params.get('lang');
    if (l === 'en' || l === 'zh') return l;
    const saved = loadJsonStorage<string>(STORAGE_KEYS.lang, 'zh');
    return saved === 'en' ? 'en' : 'zh';
  }

  function parseTabFromUrl(): TabId {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('tab');
    if (t === 'tonight' || t === 'videos' || t === 'fridge' || t === 'log') return t;
    if (t === 'inventory' || t === 'restock' || t === 'ledger-bridge') return 'fridge';
    return 'tonight';
  }

  const initialFavs = new Set<string>(
    loadJsonStorage<string[]>(STORAGE_KEYS.favorites, ['wang_tomato_egg', 'gaojie_tomato_egg_calibrated', 'kenji_souped_up_ramen'])
  );
  const initialTweaks = loadJsonStorage<Record<string, string>>(STORAGE_KEYS.tweaks, {});
  const initialCustom = loadJsonStorage<VideoRecipe[]>(STORAGE_KEYS.customVideos, []);

  function persistUserShelf(): void {
    saveJsonStorage(STORAGE_KEYS.favorites, Array.from(ctx.favorites));
    saveJsonStorage(STORAGE_KEYS.tweaks, ctx.tweakNotes);
    saveJsonStorage(STORAGE_KEYS.customVideos, ctx.customRecipes);
  }

  const ctx: AppContext = {
    lang: parseLangFromUrlOrStorage(),
    activeTab: parseTabFromUrl(),
    state: working.pantry_state,
    blocks: working.meal_blocks,
    logs: working.meal_logs,
    whitelist: working.whitelist_prices,
    config: working.kitchen_config,
    sampleLiveReceipt: working.sample_live_receipt,
    waterlineHistory: working.waterline_history,
    creators: working.creators || [],
    builtinRecipes: working.video_recipes || [],
    customRecipes: initialCustom,
    favorites: initialFavs,
    tweakNotes: initialTweaks,
    ingredientCatalog: working.ingredient_catalog || {},
    pantryStaples: new Set<string>(working.pantry_staples || []),
    pantryIdToTokens: working.pantry_id_to_tokens || {},
    pantryTagToTokens: working.pantry_tag_to_tokens || {},
    mood: 'exhausted_10m',
    maxPans: 1,
    selectedIngredients: new Set<string>(),
    assumeStaples: true,
    videoSearch: '',
    videoCreatorFilter: 'all',
    videoMoodFilter: 'all',
    videoPanFilter: 'all',
    videoMatchFilter: 'all',
    showAddVideoForm: false,
    editingTweakId: null,
    cookingRecipeId: null,
    storeFilter: 'ALL',
    lastBridgeResult: null,
    onStateMutated: (msg?: string) => {
      persistUserShelf();
      renderAll();
      if (msg) showToast(msg);
    },
    navigateTab: (tab) => {
      ctx.activeTab = tab;
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      url.searchParams.set('lang', ctx.lang);
      window.history.replaceState({}, '', url.toString());
      renderAll();
    },
    setLang: (lang) => {
      ctx.lang = lang;
      saveJsonStorage(STORAGE_KEYS.lang, lang);
      const url = new URL(window.location.href);
      url.searchParams.set('lang', lang);
      window.history.replaceState({}, '', url.toString());
      renderAll();
    },
  };

  function showToast(message: string): void {
    const el = document.getElementById('toastEl');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      el.classList.remove('show');
    }, 3200);
  }

  function syncHeader(): void {
    const wl = computeWaterlineStatus(ctx.state);
    const t3 = getTier3Status(ctx.state);
    const alerts = getExpiringAlerts(ctx.state, 3);
    const lang = ctx.lang;

    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = tx(
      lang,
      '低摩擦家常厨房 · 私藏视频菜谱 & 冰箱买菜调度',
      'Low-Friction Home Kitchen · Creator Video Shelf & Fridge Matcher'
    );

    const titleTextEl = document.getElementById('headerBrandText');
    if (titleTextEl) {
      titleTextEl.textContent = tx(lang, '低摩擦家常厨房', 'Low-Friction Home Kitchen');
    }

    const subEl = document.getElementById('headerSubText');
    if (subEl) {
      subEl.textContent = tx(
        lang,
        '今晚少纠结 · 27 道博主视频自动配冰箱现有食材 · 顺手记手感、列买菜清单、同步超市小票',
        'Less dinner guesswork · 27 creator videos matched to your fridge · tweak notes, grocery list & receipt sync'
      );
    }

    const wlPill = document.getElementById('headerWaterlinePill');
    if (wlPill) {
      wlPill.className = `status-pill ${wl.ok ? 'ok' : 'warn'}`;
      wlPill.textContent = tx(
        lang,
        `冷冻救急还能顶 ${wl.zero_thought_meals_remaining} 顿`,
        `Freezer backups: ${wl.zero_thought_meals_remaining} meals`
      );
    }

    const alertPill = document.getElementById('headerExpiringPill');
    if (alertPill) {
      alertPill.className = `status-pill ${alerts.length ? 'warn' : 'ok'}`;
      alertPill.textContent = tx(
        lang,
        `${alerts.length} 样菜快放坏了`,
        `${alerts.length} spoiling soon`
      );
    }

    const t3Pill = document.getElementById('headerTier3Pill');
    if (t3Pill) {
      t3Pill.className = `status-pill ${t3.at_or_over_cap ? 'warn' : 'neutral'}`;
      t3Pill.textContent = tx(
        lang,
        `周末想吃 ${t3.active_count}/${t3.max_items}`,
        `Weekend treats ${t3.active_count}/${t3.max_items}`
      );
    }

    const langBtn = document.getElementById('langToggleBtn');
    if (langBtn) {
      langBtn.textContent = lang === 'zh' ? '中文 / EN' : 'EN / 中文';
    }

    const resetBtn = document.getElementById('headerResetBtn');
    if (resetBtn) {
      resetBtn.textContent = tx(lang, '↺ 恢复默认', '↺ Reset Demo');
    }

    const bannerLeft = document.getElementById('demoBannerLeft');
    if (bannerLeft) {
      bannerLeft.innerHTML = tx(
        lang,
        '<strong>本地离线厨房助手：</strong>王刚 / 小高姐 / 老饭骨 / 村驴 / Kenji 视频自动对齐冰箱余量 · 数据全存在本地浏览器，支持导入 <code>home-ledger-harness</code> 超市小票',
        '<strong>Local-First Home Kitchen:</strong> 27 verified creator videos matched to your fridge · Zero external CDN · Pure Python 3.12 + Strict TypeScript · Native <code>home-ledger-harness</code> receipt sync'
      );
    }

    const bannerRight = document.getElementById('demoBannerRight');
    if (bannerRight) {
      bannerRight.textContent = tx(
        lang,
        `4 周演示账本 (${working.meta.as_of_date}) · 本地可编辑`,
        `4-Week Seattle Demo (${working.meta.as_of_date}) · Seed ${working.meta.seed}`
      );
    }

    const tabLabels: Record<TabId, string> = {
      tonight: tx(lang, '1. 今晚吃啥', "1. Tonight's Pick"),
      videos: tx(lang, '2. 视频收藏夹', '2. Video Recipe Shelf'),
      fridge: tx(lang, '3. 冰箱与买菜', '3. Fridge & Grocery'),
      log: tx(lang, '4. 试做复盘本', '4. Cooking Log'),
    };

    document.querySelectorAll<HTMLButtonElement>('.tab-btn[data-tab]').forEach((btn) => {
      const t = btn.getAttribute('data-tab') as TabId | null;
      if (!t) return;
      const active = t === ctx.activeTab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      if (tabLabels[t]) btn.textContent = tabLabels[t];
    });
  }

  function renderAll(): void {
    syncHeader();
    const container = document.getElementById('tabContent');
    if (!container) return;

    if (ctx.activeTab === 'tonight') {
      renderTonightTab(container, ctx);
    } else if (ctx.activeTab === 'videos') {
      renderVideosTab(container, ctx);
    } else if (ctx.activeTab === 'fridge') {
      renderFridgeTab(container, ctx);
    } else {
      renderLogTab(container, ctx);
    }
  }

  document.querySelectorAll<HTMLButtonElement>('.tab-btn[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-tab') as TabId | null;
      if (tab) ctx.navigateTab(tab);
    });
  });

  document.getElementById('langToggleBtn')?.addEventListener('click', () => {
    ctx.setLang(ctx.lang === 'zh' ? 'en' : 'zh');
  });

  document.getElementById('headerResetBtn')?.addEventListener('click', () => {
    working = cloneState();
    ctx.state = working.pantry_state;
    ctx.blocks = working.meal_blocks;
    ctx.logs = working.meal_logs;
    ctx.whitelist = working.whitelist_prices;
    ctx.waterlineHistory = working.waterline_history;
    ctx.lastBridgeResult = null;
    ctx.storeFilter = 'ALL';
    ctx.selectedIngredients.clear();
    ctx.editingTweakId = null;
    ctx.cookingRecipeId = null;
    ctx.onStateMutated(tx(ctx.lang, '已恢复 12-14 初始冰箱演示状态', 'Reset kitchen demo to 2026-12-14 baseline'));
  });

  const themeSelect = document.getElementById('themeSelect') as HTMLSelectElement | null;
  themeSelect?.addEventListener('change', () => {
    const val = themeSelect.value;
    if (val === 'classic') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', val);
    }
  });

  renderAll();
})();
