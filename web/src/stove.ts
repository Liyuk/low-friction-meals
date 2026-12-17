// Mobile Stove Mode / 手机灶台模式 — High-Contrast 390px Arm's-Length Cooking Overlay + Screen Wake Lock + Step Timer

function formatTimerClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function playStoveTimerChime(): void {
  try {
    const win = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioCtx = win.AudioContext || win.webkitAudioContext;
    if (!AudioCtx) return;
    const ac = new AudioCtx();
    const now = ac.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.32);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.34);
    });
  } catch {
    // Audio playback may be blocked without user gesture or in headless environments
  }
}

function renderStoveMode(root: HTMLElement, ctx: AppContext): void {
  if (!ctx.stoveRecipeId) {
    root.innerHTML = '';
    document.body.classList.remove('stove-open');
    return;
  }

  const recipe = getAllVideoRecipes(ctx).find((r) => r.recipe_id === ctx.stoveRecipeId);
  if (!recipe) {
    root.innerHTML = '';
    document.body.classList.remove('stove-open');
    return;
  }

  document.body.classList.add('stove-open');
  const match = matchRecipeToFridgeInBrowser(recipe, ctx);
  const steps = ctx.lang === 'zh' ? recipe.steps_zh : recipe.steps_en;
  const pitfall = ctx.lang === 'zh' ? recipe.pitfall_zh : recipe.pitfall_en;
  const mainTitle = ctx.lang === 'zh' ? recipe.title_zh : recipe.title_en;
  const subTitle = ctx.lang === 'zh' ? recipe.title_en : recipe.title_zh;
  const creatorName = ctx.lang === 'zh' ? recipe.creator_zh : recipe.creator_en;
  const activeNote =
    ctx.tweakNotes[recipe.recipe_id] !== undefined
      ? ctx.tweakNotes[recipe.recipe_id]
      : tx(ctx.lang, recipe.default_tweak_zh, recipe.default_tweak_en);

  let wakeLabel = '';
  let wakeCls = 'is-off';
  if (ctx.wakeLockStatus === 'active') {
    wakeLabel = tx(ctx.lang, '🔆 防息屏已开启', '🔆 Screen Kept Awake');
    wakeCls = 'is-active';
  } else if (ctx.wakeLockStatus === 'unsupported') {
    wakeLabel = tx(ctx.lang, '📱 暂不支持防息屏（请手动常亮）', '📱 Wake Lock Unsupported');
    wakeCls = 'is-unsupported';
  } else {
    wakeLabel = tx(ctx.lang, '🌙 防息屏已关闭（点此开启）', '🌙 Screen Wake Lock Off');
    wakeCls = 'is-off';
  }

  const missingMap = new Map<string, MissingIngredientDetail>();
  match.missing_ingredients.forEach((m) => missingMap.set(m.token, m));

  const ingRowsHtml = recipe.core_ingredients
    .map((tok) => {
      const info = ctx.ingredientCatalog[tok];
      const label = info ? tx(ctx.lang, info.zh, info.en) : tok;
      const missing = missingMap.get(tok);
      const checked = ctx.stoveCheckedIngs.has(tok);
      const swap = missing ? tx(ctx.lang, missing.sub_zh, missing.sub_en) : '';
      return `
        <button type="button" class="stove-check-item ${checked ? 'is-done' : ''}" data-stove-ing="${escapeHtml(tok)}" aria-pressed="${checked ? 'true' : 'false'}">
          <span class="stove-checkbox" aria-hidden="true">${checked ? '✓' : ''}</span>
          <span class="stove-check-text">
            <span class="stove-check-main">${escapeHtml(label)}</span>
            ${
              missing
                ? `<span class="stove-check-hint">${tx(ctx.lang, '缺货', 'Need')}${swap ? ` · ${escapeHtml(swap)}` : ''}</span>`
                : `<span class="stove-check-ok">${tx(ctx.lang, '家里已有', 'In fridge')}</span>`
            }
          </span>
        </button>
      `;
    })
    .join('');

  const staplesText = recipe.pantry_staples
    .map((tok) => {
      const info = ctx.ingredientCatalog[tok];
      return info ? tx(ctx.lang, info.zh, info.en) : tok;
    })
    .join(' · ');

  const firstPendingStep = steps.findIndex((_, idx) => !ctx.stoveCheckedSteps.has(idx));
  const stepRowsHtml = steps
    .map((stepText, idx) => {
      const done = ctx.stoveCheckedSteps.has(idx);
      const isNext = idx === firstPendingStep;
      return `
        <button type="button" class="stove-step-item ${done ? 'is-done' : ''} ${isNext ? 'is-next' : ''}" data-stove-step="${idx}" aria-pressed="${done ? 'true' : 'false'}">
          <span class="stove-step-num" aria-hidden="true">${done ? '✓' : idx + 1}</span>
          <span class="stove-step-body">${escapeHtml(stepText)}</span>
        </button>
      `;
    })
    .join('');

  root.innerHTML = `
    <div id="stoveModeOverlay" class="stove-overlay" role="dialog" aria-modal="true" aria-labelledby="stoveDishTitle">
      <div class="stove-sheet">
        <div class="stove-top-bar">
          <button type="button" id="stoveWakeLockBtn" class="stove-wake-btn ${wakeCls}" aria-pressed="${ctx.wakeLockStatus === 'active' ? 'true' : 'false'}">
            ${escapeHtml(wakeLabel)}
          </button>
          <button type="button" id="stoveCloseBtn" class="stove-close-btn" aria-label="${escapeHtml(tx(ctx.lang, '退出灶台模式', 'Close Stove Mode'))}">
            ✕ ${tx(ctx.lang, '退出灶台', 'Close')}
          </button>
        </div>

        <div class="stove-header-card">
          <div class="badge-row" style="margin-bottom:6px;">
            <span class="creator-pill ${creatorBadgeCls(recipe.creator_id)}">${escapeHtml(creatorName)}</span>
            <span class="badge b-gray">${recipe.total_minutes} ${tx(ctx.lang, '分钟', 'min')}</span>
            <span class="badge b-gray">${escapeHtml(panLabel(recipe.pans_required, ctx.lang))}</span>
          </div>
          <h2 id="stoveDishTitle" class="stove-title">${escapeHtml(mainTitle)}</h2>
          <p class="stove-subtitle">${escapeHtml(subTitle)}</p>
        </div>

        <div class="stove-timer-bar">
          <div class="stove-timer-left">
            <span class="stove-timer-label">⏱ ${tx(ctx.lang, '灶台计时器', 'Stove Timer')}</span>
            <span id="stoveTimerDisplay" class="stove-timer-clock mono">${formatTimerClock(ctx.timerSecondsLeft)}</span>
          </div>
          <div class="stove-timer-controls">
            <button type="button" class="stove-timer-chip" data-timer-set="60">1m</button>
            <button type="button" class="stove-timer-chip" data-timer-set="180">3m</button>
            <button type="button" class="stove-timer-chip" data-timer-set="300">5m</button>
            <button type="button" class="stove-timer-chip" data-timer-set="600">10m</button>
            <button type="button" id="stoveTimerToggleBtn" class="stove-timer-action ${ctx.timerRunning ? 'is-running' : ''}">
              ${ctx.timerRunning ? tx(ctx.lang, '暂停', 'Pause') : tx(ctx.lang, '开始', 'Start')}
            </button>
            <button type="button" id="stoveTimerResetBtn" class="stove-timer-chip">${tx(ctx.lang, '归零', 'Reset')}</button>
          </div>
        </div>

        <section class="stove-section">
          <div class="stove-section-head">
            <h3>🧺 ${tx(ctx.lang, '备菜勾选（湿手单手点）', 'Prep Ingredients (Tap to Check)')}</h3>
            <span>${ctx.stoveCheckedIngs.size}/${recipe.core_ingredients.length}</span>
          </div>
          <div class="stove-check-list">${ingRowsHtml}</div>
          ${
            staplesText
              ? `<div class="stove-staples-note">🧂 <strong>${tx(ctx.lang, '常备调料：', 'Pantry staples: ')}</strong>${escapeHtml(staplesText)}</div>`
              : ''
          }
        </section>

        <section class="stove-section">
          <div class="stove-section-head">
            <h3>🔥 ${tx(ctx.lang, '开火步骤（点一下划掉当前步）', 'Cooking Steps (Tap Each Done)')}</h3>
            <span>${ctx.stoveCheckedSteps.size}/${steps.length}</span>
          </div>
          <div class="stove-step-list">${stepRowsHtml}</div>
        </section>

        ${
          pitfall
            ? `
            <div class="stove-pitfall-box">
              <strong>💡 ${tx(ctx.lang, '防翻车关键：', 'Key Tip: ')}</strong>${escapeHtml(pitfall)}
            </div>
          `
            : ''
        }

        <section class="stove-section">
          <label class="stove-tweak-label" for="stoveTweakInput">📝 ${tx(ctx.lang, '做完顺手记一句手感（自动保存到本机）', 'My Tweak Note (Saved Locally)')}</label>
          <div class="stove-tweak-row">
            <input id="stoveTweakInput" type="text" class="text-input" value="${escapeHtml(activeNote)}" placeholder="${escapeHtml(tx(ctx.lang, '例如：生抽减半刚好，关火后再淋香油', 'e.g. Half soy sauce was spot on'))}" />
            <button type="button" id="stoveSaveTweakBtn" class="btn-secondary">${tx(ctx.lang, '存笔记', 'Save')}</button>
          </div>
        </section>

        <div class="stove-bottom-actions">
          <a class="btn-video stove-cta-btn" href="${escapeHtml(recipe.video_url)}" target="_blank" rel="noopener noreferrer">
            ▶ ${tx(ctx.lang, '打开原视频', 'Watch Video')}
          </a>
          <button type="button" id="stoveCookDoneBtn" class="btn-primary stove-cta-btn">
            ✓ ${tx(ctx.lang, '做好了（扣库存记一笔）', 'Cooked It & Log')}
          </button>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#stoveCloseBtn')?.addEventListener('click', () => {
    ctx.closeStoveMode();
  });

  root.querySelector('#stoveModeOverlay')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      ctx.closeStoveMode();
    }
  });

  root.querySelector('#stoveWakeLockBtn')?.addEventListener('click', () => {
    ctx.toggleWakeLock();
  });

  root.querySelectorAll<HTMLButtonElement>('button[data-stove-ing]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tok = btn.getAttribute('data-stove-ing');
      if (!tok) return;
      if (ctx.stoveCheckedIngs.has(tok)) ctx.stoveCheckedIngs.delete(tok);
      else ctx.stoveCheckedIngs.add(tok);
      renderStoveMode(root, ctx);
    });
  });

  root.querySelectorAll<HTMLButtonElement>('button[data-stove-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-stove-step'));
      if (Number.isNaN(idx)) return;
      if (ctx.stoveCheckedSteps.has(idx)) ctx.stoveCheckedSteps.delete(idx);
      else ctx.stoveCheckedSteps.add(idx);
      renderStoveMode(root, ctx);
    });
  });

  root.querySelectorAll<HTMLButtonElement>('button[data-timer-set]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const secs = Number(btn.getAttribute('data-timer-set') || '180');
      ctx.setTimerSeconds(secs);
    });
  });

  root.querySelector('#stoveTimerToggleBtn')?.addEventListener('click', () => {
    ctx.toggleTimerRunning();
  });

  root.querySelector('#stoveTimerResetBtn')?.addEventListener('click', () => {
    ctx.setTimerSeconds(0);
  });

  root.querySelector('#stoveSaveTweakBtn')?.addEventListener('click', () => {
    const input = root.querySelector<HTMLInputElement>('#stoveTweakInput');
    ctx.tweakNotes[recipe.recipe_id] = (input?.value || '').trim();
    ctx.onStateMutated(tx(ctx.lang, '已保存手感笔记到本地', 'Saved personal tweak note'));
  });

  root.querySelector('#stoveCookDoneBtn')?.addEventListener('click', () => {
    const input = root.querySelector<HTMLInputElement>('#stoveTweakInput');
    const note = input ? input.value : '';
    const msg = cookVideoRecipeInBrowser(ctx, recipe, note);
    ctx.closeStoveMode();
    ctx.onStateMutated(msg);
  });
}
