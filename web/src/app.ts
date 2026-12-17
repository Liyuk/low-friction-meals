// Main browser application bootstrapper, bilingual router (?tab=...&lang=zh|en), Blank Kitchen persistence, and Mobile Stove Mode

interface Window {
  __LOW_FRICTION_MEALS_BUNDLE__?: DemoBundle;
}

interface PersistedWorkspace {
  mode: KitchenMode;
  state: PantryState;
  logs: MealLogEntry[];
  waterlineHistory: WaterlineHistoryPoint[];
}

const STORAGE_KEYS = {
  lang: 'lfm_lang_v2',
  favorites: 'lfm_video_favorites_v2',
  folders: 'lfm_video_folders_v22',
  tweaks: 'lfm_video_tweaks_v2',
  customVideos: 'lfm_custom_videos_v2',
  workspace: 'lfm_kitchen_workspace_v21',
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
  let timerInterval: number | null = null;
  let wakeLockSentinel: WakeLockSentinelLike | null = null;
  let wakeLockDesired = false;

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

  const savedWorkspace = loadJsonStorage<PersistedWorkspace | null>(STORAGE_KEYS.workspace, null);
  const initialMode: KitchenMode = savedWorkspace?.mode === 'blank' ? 'blank' : 'sample';
  if (savedWorkspace && savedWorkspace.state && Array.isArray(savedWorkspace.logs)) {
    working.pantry_state = savedWorkspace.state;
    working.meal_logs = savedWorkspace.logs;
    working.waterline_history = Array.isArray(savedWorkspace.waterlineHistory)
      ? savedWorkspace.waterlineHistory
      : [];
  }

  const initialFavs = new Set<string>(
    loadJsonStorage<string[]>(STORAGE_KEYS.favorites, ['wang_tomato_egg', 'gaojie_tomato_egg_calibrated', 'kenji_souped_up_ramen'])
  );
  const savedFolders = loadJsonStorage<Partial<Record<UserFolderKey, string[]>>>(STORAGE_KEYS.folders, {
    signature: ['wang_tomato_egg', 'cunlv_hand_torn_cabbage'],
    weekend_try: ['laofangu_braised_pork', 'gaojie_scallion_pancakes'],
    emergency_10m: ['kenji_souped_up_ramen', 'gaojie_all_thumbs_flatbread'],
  });
  const initialFolders: Record<UserFolderKey, Set<string>> = {
    signature: new Set<string>(Array.isArray(savedFolders.signature) ? savedFolders.signature : []),
    weekend_try: new Set<string>(Array.isArray(savedFolders.weekend_try) ? savedFolders.weekend_try : []),
    emergency_10m: new Set<string>(Array.isArray(savedFolders.emergency_10m) ? savedFolders.emergency_10m : []),
  };
  const initialTweaks = loadJsonStorage<Record<string, string>>(STORAGE_KEYS.tweaks, {});
  const legacyGroupMap: Record<string, IngredientGroupId> = {
    eggs: 'eggs_dairy',
    tofu: 'tofu_soy',
    veggies: 'vegetables',
    staples: 'grains_noodles',
    soups: 'pork',
  };
  const legacyFormatMap: Record<string, DishFormatId> = {
    braise_stew: 'braise_steam',
    steam_boil: 'braise_steam',
  };
  const validGroups = new Set<string>([
    'pork',
    'beef_lamb',
    'poultry',
    'seafood',
    'eggs_dairy',
    'tofu_soy',
    'vegetables',
    'mushrooms',
    'cured_frozen_pantry',
    'grains_noodles',
  ]);
  const validFormats = new Set<string>(['stir_fry', 'braise_steam', 'soup_hotpot', 'one_pot_staple', 'cold_no_cook']);
  const initialCustom = loadJsonStorage<VideoRecipe[]>(STORAGE_KEYS.customVideos, []).map((r) => {
    const rawGroup = String(r.ingredient_group || 'vegetables');
    const mappedGroup = (validGroups.has(rawGroup) ? rawGroup : legacyGroupMap[rawGroup] || 'vegetables') as IngredientGroupId;
    const rawFmt = String(r.dish_format || r.cooking_method || 'stir_fry');
    const mappedFmt = (validFormats.has(rawFmt) ? rawFmt : legacyFormatMap[rawFmt] || 'stir_fry') as DishFormatId;
    return { ...r, ingredient_group: mappedGroup, dish_format: mappedFmt };
  });

  function persistUserShelf(): void {
    saveJsonStorage(STORAGE_KEYS.favorites, Array.from(ctx.favorites));
    saveJsonStorage(STORAGE_KEYS.folders, {
      signature: Array.from(ctx.folders.signature),
      weekend_try: Array.from(ctx.folders.weekend_try),
      emergency_10m: Array.from(ctx.folders.emergency_10m),
    });
    saveJsonStorage(STORAGE_KEYS.tweaks, ctx.tweakNotes);
    saveJsonStorage(STORAGE_KEYS.customVideos, ctx.customRecipes);
    const workspace: PersistedWorkspace = {
      mode: ctx.kitchenMode,
      state: ctx.state,
      logs: ctx.logs,
      waterlineHistory: ctx.waterlineHistory,
    };
    saveJsonStorage(STORAGE_KEYS.workspace, workspace);
  }

  function stopTimerLoop(): void {
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
    ctx.timerRunning = false;
  }

  async function releaseWakeLock(): Promise<void> {
    if (wakeLockSentinel) {
      try {
        await wakeLockSentinel.release();
      } catch {
        // ignore release error
      }
      wakeLockSentinel = null;
    }
  }

  async function requestWakeLock(notifyUnsupported = false): Promise<void> {
    const nav = navigator as unknown as NavigatorWithWakeLock;
    if (!nav.wakeLock || typeof nav.wakeLock.request !== 'function') {
      ctx.wakeLockStatus = 'unsupported';
      renderStoveOnly();
      if (notifyUnsupported) {
        showToast(tx(ctx.lang, '当前浏览器不支持防息屏接口，建议手动调长屏幕常亮', 'Wake Lock is unsupported on this browser'));
      }
      return;
    }
    try {
      const sentinel = await nav.wakeLock.request('screen');
      wakeLockSentinel = sentinel;
      ctx.wakeLockStatus = 'active';
      sentinel.addEventListener?.('release', () => {
        if (!wakeLockDesired) {
          ctx.wakeLockStatus = 'off';
          renderStoveOnly();
        }
      });
      renderStoveOnly();
    } catch {
      ctx.wakeLockStatus = 'unsupported';
      renderStoveOnly();
      if (notifyUnsupported) {
        showToast(tx(ctx.lang, '浏览器暂未授予防息屏权限（或需 HTTPS 环境）', 'Could not lock screen awake in this browser context'));
      }
    }
  }

  function renderStoveOnly(): void {
    const stoveRoot = document.getElementById('stoveModeRoot');
    if (stoveRoot) {
      renderStoveMode(stoveRoot, ctx);
    }
  }

  const ctx: AppContext = {
    lang: parseLangFromUrlOrStorage(),
    activeTab: parseTabFromUrl(),
    kitchenMode: initialMode,
    state: working.pantry_state,
    blocks: working.meal_blocks,
    logs: working.meal_logs,
    whitelist: working.whitelist_prices,
    config: working.kitchen_config,
    sampleLiveReceipt: working.sample_live_receipt,
    waterlineHistory: working.waterline_history,
    creators: working.creators || [],
    ingredientGroups: working.ingredient_groups || [],
    dishFormats: working.dish_formats || [],
    builtinRecipes: working.video_recipes || [],
    customRecipes: initialCustom,
    favorites: initialFavs,
    folders: initialFolders,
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
    videoFolderFilter: 'all',
    videoIngredientGroup: 'all',
    videoFormatFilter: 'all',
    videoCreatorFilter: 'all',
    videoMoodFilter: 'all',
    videoPanFilter: 'all',
    videoMatchFilter: 'all',
    showAddVideoForm: false,
    showBatchImportModal: false,
    batchImportRawText: '',
    batchImportDrafts: [],
    showAddFridgeForm: false,
    editingTweakId: null,
    cookingRecipeId: null,
    stoveRecipeId: null,
    stoveCheckedIngs: new Set<string>(),
    stoveCheckedSteps: new Set<number>(),
    wakeLockStatus: 'idle',
    timerSecondsLeft: 180,
    timerRunning: false,
    storeFilter: 'ALL',
    lastBridgeResult: null,
    partnerMenu: decodePartnerMenuFromHash(window.location.hash),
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
    enterBlankMode: () => {
      const todayIso = new Date().toISOString().slice(0, 10);
      ctx.kitchenMode = 'blank';
      ctx.state = {
        as_of_date: todayIso,
        zero_thought_waterline: working.pantry_state.zero_thought_waterline || 4,
        tier3_max_items: working.pantry_state.tier3_max_items || 3,
        items: [],
        ingested_receipts: [],
        unmapped_skus: [],
      };
      ctx.logs = [];
      ctx.waterlineHistory = [];
      ctx.lastBridgeResult = null;
      ctx.storeFilter = 'ALL';
      ctx.selectedIngredients.clear();
      ctx.editingTweakId = null;
      ctx.cookingRecipeId = null;
      ctx.onStateMutated(
        tx(
          ctx.lang,
          `已清空演示食材并切到你自己的厨房，${ctx.builtinRecipes.length} 道博主视频已全部保留！`,
          `Cleared sample pantry — your own blank kitchen is ready with all ${ctx.builtinRecipes.length} creator videos kept!`
        )
      );
    },
    loadSampleKitchen: () => {
      working = cloneState();
      ctx.kitchenMode = 'sample';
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
      ctx.onStateMutated(
        tx(ctx.lang, '已恢复示例厨房（西雅图家庭演示数据）', 'Loaded Sample Kitchen (Seattle reference pantry)')
      );
    },
    openStoveMode: (recipeId: string) => {
      ctx.stoveRecipeId = recipeId;
      ctx.stoveCheckedIngs.clear();
      ctx.stoveCheckedSteps.clear();
      stopTimerLoop();
      const recipe = getAllVideoRecipes(ctx).find((r) => r.recipe_id === recipeId);
      ctx.timerSecondsLeft = recipe ? Math.max(60, recipe.cook_minutes * 60) : 180;
      wakeLockDesired = true;
      ctx.wakeLockStatus = 'off';
      renderStoveOnly();
      void requestWakeLock(false);
    },
    closeStoveMode: () => {
      ctx.stoveRecipeId = null;
      stopTimerLoop();
      wakeLockDesired = false;
      ctx.wakeLockStatus = 'idle';
      void releaseWakeLock();
      renderStoveOnly();
    },
    toggleWakeLock: () => {
      if (ctx.wakeLockStatus === 'active') {
        wakeLockDesired = false;
        ctx.wakeLockStatus = 'off';
        void releaseWakeLock();
        renderStoveOnly();
      } else {
        wakeLockDesired = true;
        void requestWakeLock(true);
      }
    },
    setTimerSeconds: (seconds: number) => {
      stopTimerLoop();
      ctx.timerSecondsLeft = Math.max(0, seconds);
      renderStoveOnly();
    },
    toggleTimerRunning: () => {
      if (ctx.timerRunning) {
        stopTimerLoop();
        renderStoveOnly();
        return;
      }
      if (ctx.timerSecondsLeft <= 0) {
        ctx.timerSecondsLeft = 180;
      }
      ctx.timerRunning = true;
      renderStoveOnly();
      timerInterval = window.setInterval(() => {
        if (ctx.timerSecondsLeft > 0) {
          ctx.timerSecondsLeft -= 1;
          const clockEl = document.getElementById('stoveTimerDisplay');
          if (clockEl) {
            clockEl.textContent = formatTimerClock(ctx.timerSecondsLeft);
          }
          if (ctx.timerSecondsLeft === 0) {
            stopTimerLoop();
            playStoveTimerChime();
            showToast(tx(ctx.lang, '⏰ 灶台计时器时间到！', '⏰ Stove timer finished!'));
            renderStoveOnly();
          }
        } else {
          stopTimerLoop();
          renderStoveOnly();
        }
      }, 1000);
    },
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx.stoveRecipeId && wakeLockDesired) {
      void requestWakeLock(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ctx.stoveRecipeId) {
      ctx.closeStoveMode();
    }
  });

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
    const totalBuiltIn = ctx.builtinRecipes.length;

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
        `今晚少纠结 · ${totalBuiltIn} 道起步库视频（10 大食材 × 5 种形态）+ 批量导入 B站/YouTube · 自动配冰箱、灶台防息屏与小票同步`,
        `Less dinner guesswork · ${totalBuiltIn} Starter Pack videos (10 groups × 5 formats) + Batch URL Importer · stove mode & receipt sync`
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

    const bannerLeft = document.getElementById('demoBannerLeft');
    if (bannerLeft) {
      bannerLeft.innerHTML =
        ctx.kitchenMode === 'blank'
          ? tx(
              lang,
              `<strong>🍳 我的专属厨房（空白自建模式）：</strong>已清空演示食材 · ${totalBuiltIn} 道起步库视频已保留，随时批量导入你的 B站/YouTube 收藏与本机冰箱。`,
              `<strong>🍳 My Own Kitchen (Blank Mode):</strong> Sample pantry cleared · ${totalBuiltIn}-video Starter Pack kept · batch-import your Bilibili/YouTube shelf locally.`
            )
          : tx(
              lang,
              `<strong>📖 示例厨房预览：</strong>当前展示西雅图参考冰箱与 ${totalBuiltIn} 道起步库视频（Starter Pack · 10 大食材 × 5 种形态）；可随时清空演示，批量导入你自己的 B站/YouTube 收藏。`,
              `<strong>📖 Sample Kitchen Preview:</strong> Showing sample pantry + ${totalBuiltIn}-video Starter Pack across 10 MECE groups × 5 formats — clear anytime & batch-import your own shelf.`
            );
    }

    const blankBtn = document.getElementById('startBlankKitchenBtn') as HTMLButtonElement | null;
    if (blankBtn) {
      blankBtn.textContent = tx(lang, '开始我自己的厨房（清空演示）', 'Start My Own Kitchen (Blank Mode)');
      blankBtn.classList.toggle('is-current-mode', ctx.kitchenMode === 'blank');
    }

    const sampleBtn = document.getElementById('loadSampleKitchenBtn') as HTMLButtonElement | null;
    if (sampleBtn) {
      sampleBtn.textContent = tx(lang, '恢复示例厨房', 'Load Sample Kitchen');
      sampleBtn.classList.toggle('is-current-mode', ctx.kitchenMode === 'sample');
    }

    const shareLabel = document.getElementById('headerShareMenuLabel');
    if (shareLabel) {
      shareLabel.textContent = tx(lang, '甩给TA选', 'Ask Partner');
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

    if (ctx.partnerMenu) {
      renderPartnerVoteView(container, ctx);
    } else if (ctx.activeTab === 'tonight') {
      renderTonightTab(container, ctx);
    } else if (ctx.activeTab === 'videos') {
      renderVideosTab(container, ctx);
    } else if (ctx.activeTab === 'fridge') {
      renderFridgeTab(container, ctx);
    } else {
      renderLogTab(container, ctx);
    }
    renderStoveOnly();
  }

  document.querySelectorAll<HTMLButtonElement>('.tab-btn[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.partnerMenu = null;
      const tab = btn.getAttribute('data-tab') as TabId | null;
      if (tab) ctx.navigateTab(tab);
    });
  });

  document.getElementById('langToggleBtn')?.addEventListener('click', () => {
    ctx.setLang(ctx.lang === 'zh' ? 'en' : 'zh');
  });

  document.getElementById('headerShareMenuBtn')?.addEventListener('click', () => {
    openShareMenuModal(ctx);
  });

  document.getElementById('startBlankKitchenBtn')?.addEventListener('click', () => {
    ctx.enterBlankMode();
  });

  document.getElementById('loadSampleKitchenBtn')?.addEventListener('click', () => {
    ctx.loadSampleKitchen();
  });

  window.addEventListener('hashchange', () => {
    const nextPm = decodePartnerMenuFromHash(window.location.hash);
    if (nextPm) {
      ctx.partnerMenu = nextPm;
      renderAll();
    }
  });

  const themeSelect = document.getElementById('themeSelect') as HTMLSelectElement | null;
  themeSelect?.addEventListener('change', () => {
    const val = themeSelect.value;
    if (val === 'ceramic-linen' || val === 'classic') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', val);
    }
  });

  renderAll();
})();
