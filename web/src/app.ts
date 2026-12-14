// Main browser application bootstrapper, URL tab router, and header state synchronization

interface Window {
  __LOW_FRICTION_MEALS_BUNDLE__?: DemoBundle;
}

(function bootstrapApp(): void {
  const initialBundle = window.__LOW_FRICTION_MEALS_BUNDLE__;
  if (!initialBundle) return;

  function cloneState(): DemoBundle {
    return JSON.parse(JSON.stringify(initialBundle)) as DemoBundle;
  }

  let working = cloneState();
  let toastTimer: number | null = null;

  function parseTabFromUrl(): 'tonight' | 'inventory' | 'restock' | 'ledger-bridge' {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('tab');
    if (t === 'inventory' || t === 'restock' || t === 'ledger-bridge' || t === 'tonight') return t;
    return 'tonight';
  }

  const ctx: AppContext = {
    state: working.pantry_state,
    blocks: working.meal_blocks,
    logs: working.meal_logs,
    whitelist: working.whitelist_prices,
    config: working.kitchen_config,
    sampleLiveReceipt: working.sample_live_receipt,
    waterlineHistory: working.waterline_history,
    energyLevel: 'exhausted_5m',
    maxPans: 1,
    activeTab: parseTabFromUrl(),
    storeFilter: 'ALL',
    lastBridgeResult: null,
    onStateMutated: (msg?: string) => {
      renderAll();
      if (msg) showToast(msg);
    },
    navigateTab: (tab) => {
      ctx.activeTab = tab;
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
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

    const wlPill = document.getElementById('headerWaterlinePill');
    if (wlPill) {
      wlPill.className = `status-pill mono ${wl.ok ? 'ok' : 'warn'}`;
      wlPill.textContent = `${wl.ok ? 'OK' : 'LOW'} · Tier-1: ${wl.zero_thought_meals_remaining}/${wl.zero_thought_waterline} meals`;
    }

    const alertPill = document.getElementById('headerExpiringPill');
    if (alertPill) {
      alertPill.className = `status-pill mono ${alerts.length ? 'warn' : 'ok'}`;
      alertPill.textContent = `${alerts.length} Expiring <=3d`;
    }

    const t3Pill = document.getElementById('headerTier3Pill');
    if (t3Pill) {
      t3Pill.className = `status-pill mono ${t3.at_or_over_cap ? 'warn' : 'neutral'}`;
      t3Pill.textContent = `Tier-3 Cap: ${t3.active_count}/${t3.max_items}`;
    }

    document.querySelectorAll<HTMLButtonElement>('.tab-btn[data-tab]').forEach((btn) => {
      const t = btn.getAttribute('data-tab');
      const active = t === ctx.activeTab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function renderAll(): void {
    syncHeader();
    const container = document.getElementById('tabContent');
    if (!container) return;

    if (ctx.activeTab === 'tonight') {
      renderTonightTab(container, ctx);
    } else if (ctx.activeTab === 'inventory') {
      renderInventoryTab(container, ctx);
    } else if (ctx.activeTab === 'restock') {
      renderRestockTab(container, ctx);
    } else {
      renderLedgerBridgeTab(container, ctx);
    }
  }

  document.querySelectorAll<HTMLButtonElement>('.tab-btn[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-tab') as AppContext['activeTab'];
      if (tab) ctx.navigateTab(tab);
    });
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
    ctx.onStateMutated('Reset kitchen state to 2026-12-14 synthetic baseline');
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
