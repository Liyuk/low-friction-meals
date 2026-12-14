// Main browser application bootstrapper, bilingual router (?tab=...&lang=zh|en), #menu= partner mode, and localStorage persistence

interface Window {
  __LOW_FRICTION_MEALS_BUNDLE__?: DemoBundle;
}

const STORAGE_KEYS = {
  lang: 'lfm_lang_v3',
  theme: 'lfm_theme_v3',
  pantry: 'lfm_pantry_v3',
  logs: 'lfm_logs_v3',
  favorites: 'lfm_video_favorites_v2',
  tweaks: 'lfm_video_tweaks_v2',
  customVideos: 'lfm_custom_videos_v2',
};

const THEME_ORDER: ThemeId[] = ['warm-kitchen', 'clean-light', 'night-kitchen'];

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

function removeStorageKey(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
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
    try {
      const savedRaw = window.localStorage.getItem(STORAGE_KEYS.lang);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw) as unknown;
        if (parsed === 'en' || parsed === 'zh') return parsed;
      }
    } catch {
      // ignore
    }
    const navLang = (navigator.language || 'zh').toLowerCase();
    return navLang.startsWith('zh') ? 'zh' : 'en';
  }

  function parseThemeFromStorage(): ThemeId {
    const saved = loadJsonStorage<string>(STORAGE_KEYS.theme, 'warm-kitchen');
    if (saved === 'clean-light' || saved === 'night-kitchen') return saved;
    return 'warm-kitchen';
  }

  function applyThemeToDom(theme: ThemeId): void {
    if (theme === 'warm-kitchen') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }

  function parseTabFromUrl(): TabId {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('tab');
    if (t === 'tonight' || t === 'videos' || t === 'fridge' || t === 'log') return t;
    if (t === 'inventory' || t === 'restock' || t === 'ledger-bridge') return 'fridge';
    return 'tonight';
  }

  const savedPantry = loadJsonStorage<PantryState | null>(STORAGE_KEYS.pantry, null);
  const savedLogs = loadJsonStorage<MealLogEntry[] | null>(STORAGE_KEYS.logs, null);
  const initialFavs = new Set<string>(
    loadJsonStorage<string[]>(STORAGE_KEYS.favorites, [
      'wang_tomato_egg',
      'gaojie_tomato_egg_calibrated',
      'kenji_souped_up_ramen',
    ])
  );
  const initialTweaks = loadJsonStorage<Record<string, string>>(STORAGE_KEYS.tweaks, {});
  const initialCustom = loadJsonStorage<VideoRecipe[]>(STORAGE_KEYS.customVideos, []);
  const initialTheme = parseThemeFromStorage();
  applyThemeToDom(initialTheme);

  function persistAllState(): void {
    saveJsonStorage(STORAGE_KEYS.pantry, ctx.state);
    saveJsonStorage(STORAGE_KEYS.logs, ctx.logs);
    saveJsonStorage(STORAGE_KEYS.favorites, Array.from(ctx.favorites));
    saveJsonStorage(STORAGE_KEYS.tweaks, ctx.tweakNotes);
    saveJsonStorage(STORAGE_KEYS.customVideos, ctx.customRecipes);
  }

  const ctx: AppContext = {
    lang: parseLangFromUrlOrStorage(),
    theme: initialTheme,
    activeTab: parseTabFromUrl(),
    fridgeSubTab: 'pantry',
    state: savedPantry && Array.isArray(savedPantry.items) ? savedPantry : working.pantry_state,
    blocks: working.meal_blocks,
    logs: Array.isArray(savedLogs) ? savedLogs : working.meal_logs,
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
    luckyPickId: null,
    showQuickFridge: false,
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
    partnerMenu: decodePartnerMenuFromHash(window.location.hash),
    onStateMutated: (msg?: string) => {
      persistAllState();
      renderAll();
      if (msg) showToast(msg);
    },
    navigateTab: (tab) => {
      ctx.activeTab = tab;
      if (tab === 'fridge' && ctx.fridgeSubTab === 'log') {
        ctx.fridgeSubTab = 'pantry';
      }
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
    cycleTheme: () => {
      const idx = THEME_ORDER.indexOf(ctx.theme);
      const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
      ctx.theme = next;
      applyThemeToDom(next);
      saveJsonStorage(STORAGE_KEYS.theme, next);
      syncHeader();
      const label =
        next === 'warm-kitchen'
          ? tx(ctx.lang, '已切换：暖纸食谱', 'Theme: Warm Kitchen')
          : next === 'clean-light'
            ? tx(ctx.lang, '已切换：清新纯白', 'Theme: Clean Light')
            : tx(ctx.lang, '已切换：深夜护眼', 'Theme: Late Night');
      showToast(label);
    },
    resetDemo: () => {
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
      ctx.luckyPickId = null;
      removeStorageKey(STORAGE_KEYS.pantry);
      removeStorageKey(STORAGE_KEYS.logs);
      ctx.onStateMutated(tx(ctx.lang, '已恢复初始演示冰箱状态', 'Reset kitchen demo to baseline'));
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
    const lang = ctx.lang;

    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = tx(
      lang,
      '今晚吃啥 · 不动脑厨房 & 27 道博主视频自动配菜',
      "Tonight's Dinner · Creator Video Shelf & Fridge Matcher"
    );

    const titleTextEl = document.getElementById('headerBrandText');
    if (titleTextEl) {
      titleTextEl.textContent = tx(lang, '今晚吃啥', "Tonight's Dinner");
    }

    const subEl = document.getElementById('headerSubText');
    if (subEl) {
      subEl.textContent = tx(
        lang,
        '不动脑厨房 · 少洗锅 · 27 道博主视频自动配你家冰箱',
        'Stop scrolling saved recipes · Pick energy & pans → get ≤3 creator videos from your fridge'
      );
    }

    const langBtn = document.getElementById('langToggleBtn');
    if (langBtn) {
      langBtn.textContent = lang === 'zh' ? '中/EN' : 'EN/中';
    }

    const themeBtn = document.getElementById('themeCycleBtn');
    if (themeBtn) {
      const themeIcon = ctx.theme === 'warm-kitchen' ? '🌅' : ctx.theme === 'clean-light' ? '☀️' : '🌙';
      const themeLabel =
        ctx.theme === 'warm-kitchen'
          ? tx(lang, '暖纸食谱', 'Warm Kitchen')
          : ctx.theme === 'clean-light'
            ? tx(lang, '清新纯白', 'Clean Light')
            : tx(lang, '深夜护眼', 'Late Night');
      themeBtn.textContent = `${themeIcon} ${themeLabel}`;
    }

    const shareLabel = document.getElementById('headerShareMenuLabel');
    if (shareLabel) {
      shareLabel.textContent = tx(lang, '甩给TA选', 'Share Menu');
    }

    const tabLabels: Record<'tonight' | 'videos' | 'fridge', string> = {
      tonight: tx(lang, '🍳 今晚吃啥', "🍳 Tonight's Dinner"),
      videos: tx(lang, '📺 视频收藏', '📺 Video Shelf'),
      fridge: tx(lang, '🧊 我家冰箱', '🧊 My Fridge'),
    };

    const navEl = document.querySelector<HTMLElement>('nav.tabs');
    if (navEl) {
      navEl.style.display = ctx.partnerMenu ? 'none' : 'flex';
    }

    document.querySelectorAll<HTMLButtonElement>('.tab-btn[data-tab]').forEach((btn) => {
      const t = btn.getAttribute('data-tab') as 'tonight' | 'videos' | 'fridge' | null;
      if (!t) return;
      const active = t === ctx.activeTab || (t === 'fridge' && ctx.activeTab === 'log');
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      if (tabLabels[t]) btn.textContent = tabLabels[t];
    });

    const footerNote = document.getElementById('footerPrivacyNote');
    if (footerNote) {
      footerNote.textContent = tx(
        lang,
        '100% 本地离线 · 零追踪 · 零广告 · 开源单文件',
        '100% local offline · Zero tracking · Single-file open source'
      );
    }
  }

  function renderAll(): void {
    syncHeader();
    const container = document.getElementById('tabContent');
    if (!container) return;

    if (ctx.partnerMenu) {
      renderPartnerVoteView(container, ctx);
      return;
    }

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

  document.getElementById('themeCycleBtn')?.addEventListener('click', () => {
    ctx.cycleTheme();
  });

  document.getElementById('headerShareMenuBtn')?.addEventListener('click', () => {
    openShareMenuModal(ctx);
  });

  window.addEventListener('hashchange', () => {
    ctx.partnerMenu = decodePartnerMenuFromHash(window.location.hash);
    renderAll();
  });

  renderAll();
})();
