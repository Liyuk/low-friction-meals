// Tab 1: Tonight's Picker — Energy & Cleanup Router + <=3 Modular Blocks + 5-Minute Anti-Guilt Retro

function renderTonightTab(container: HTMLElement, ctx: AppContext): void {
  const wl = computeWaterlineStatus(ctx.state);
  const alerts = getExpiringAlerts(ctx.state, 3);
  const picks = pickMealsInBrowser(ctx.state, ctx.blocks, ctx.energyLevel, ctx.maxPans, ctx.logs);

  const homeLogs = ctx.logs.filter((l) => l.block_id !== 'low_spec_takeout');
  const lowSpecCount = ctx.logs.filter((l) => l.is_low_spec_mode).length;
  const avgHomeCost = homeLogs.length
    ? homeLogs.reduce((s, l) => s + l.est_meal_cost_usd, 0) / homeLogs.length
    : 0;
  const takeoutBase = ctx.config.takeout_baseline_usd || 22.5;
  const totalSaved = Math.max(0, (takeoutBase - avgHomeCost) * homeLogs.length);

  // Top repeated blocks for 5-min retro
  const counts = new Map<string, { name_en: string; name_zh: string; count: number; avg: number; sum: number }>();
  for (const log of homeLogs) {
    const prev = counts.get(log.block_id) || {
      name_en: log.block_name_en,
      name_zh: log.block_name_zh,
      count: 0,
      avg: 0,
      sum: 0,
    };
    prev.count += 1;
    prev.sum += log.est_meal_cost_usd;
    prev.avg = prev.sum / prev.count;
    counts.set(log.block_id, prev);
  }
  const topBlocks = Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
  const wastedList = ctx.logs.flatMap((l) => l.wasted_items.map((w) => ({ date: l.date, ...w })));
  const frictionNotes = ctx.logs.filter((l) => l.friction_note).slice(-4).reverse();

  const kpisHtml = `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Tier-1 Zero-Thought Buffer</div>
        <div class="kpi-val mono" style="color:${wl.ok ? 'var(--green)' : 'var(--amber)'}">${wl.zero_thought_meals_remaining} / ${wl.zero_thought_waterline}</div>
        <div class="kpi-sub">${wl.ok ? 'Waterline healthy — no emergency run needed' : `${wl.deficit} meal below waterline (P1 restock active)`}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Expiring Tier-2 Rescue</div>
        <div class="kpi-val mono" style="color:${alerts.length ? 'var(--amber)' : 'var(--green)'}">${alerts.length} items</div>
        <div class="kpi-sub">${alerts.length ? `Urgent: ${escapeHtml(alerts[0].item.name_en)} (${alerts[0].daysLeft}d left)` : 'Nothing urgent within 3 days'}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Avg Home Modular Meal</div>
        <div class="kpi-val mono" style="color:var(--green)">${fmtUsd(avgHomeCost)}</div>
        <div class="kpi-sub">vs ${fmtUsd(takeoutBase)} Seattle takeout (28d saved ~${fmtUsd(totalSaved)})</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Anti-Paralysis Cap</div>
        <div class="kpi-val mono" style="color:var(--primary)">${picks.length} / 3 picks</div>
        <div class="kpi-sub">No rigid 500-recipe scroll — 4 modular archetypes</div>
      </div>
    </div>
  `;

  const controlsHtml = `
    <div class="control-bar">
      <div class="control-group">
        <span class="control-label">Current Energy · 当前精力</span>
        <div class="seg-group" role="group" aria-label="Energy Level">
          <button type="button" class="seg-btn ${ctx.energyLevel === 'exhausted_5m' ? 'active' : ''}" data-energy="exhausted_5m">Exhausted 5-min</button>
          <button type="button" class="seg-btn ${ctx.energyLevel === 'normal_15m' ? 'active' : ''}" data-energy="normal_15m">Normal 15-min</button>
          <button type="button" class="seg-btn ${ctx.energyLevel === 'weekend_40m' ? 'active' : ''}" data-energy="weekend_40m">Weekend 40-min</button>
        </div>
      </div>
      <div class="control-group">
        <span class="control-label">Cleanup Friction · 洗锅上限</span>
        <div class="seg-group" role="group" aria-label="Max Pans">
          <button type="button" class="seg-btn ${ctx.maxPans === 0 ? 'active' : ''}" data-pans="0">0 pans (Bowl)</button>
          <button type="button" class="seg-btn ${ctx.maxPans === 1 ? 'active' : ''}" data-pans="1">1 pan</button>
          <button type="button" class="seg-btn ${ctx.maxPans === 2 ? 'active' : ''}" data-pans="2">2+ pans</button>
        </div>
      </div>
    </div>
  `;

  let picksHtml = '';
  if (!picks.length) {
    picksHtml = `
      <div class="panel">
        <h3 class="panel-title">No ${ctx.maxPans}-pan match right now — Low-Spec Rescue Ready</h3>
        <p class="panel-sub">Try relaxing Max Pans or check the Restock Checklist / Ledger Bridge to top up Tier-1 buffer.</p>
      </div>
    `;
  } else {
    const cards = picks
      .map((pick, idx) => {
        const arch = archetypeBadge(pick.archetype);
        const slotsHtml = pick.matched_items
          .map((m) => {
            const rescueTag =
              m.urgency === 'urgent' || m.urgency === 'watch'
                ? `<span class="badge b-amber">${m.days_left ?? 1}d left</span>`
                : m.is_prep_chain_base
                  ? '<span class="badge b-purple">Prepped Base</span>'
                  : '';
            return `
              <li class="slot-item">
                <span>${escapeHtml(m.name_en)} <span style="color:var(--muted)">(${escapeHtml(m.name_zh)})</span> ${rescueTag}</span>
                <span class="mono" style="color:var(--muted)">${fmtUsd(m.unit_cost_usd)}</span>
              </li>
            `;
          })
          .join('');

        const rescueBanner = pick.rescue_items.length
          ? `<div class="rescue-box">Rescues expiring Tier-2: ${escapeHtml(pick.rescue_items.map((r) => `${r.name_en} (${r.days_left}d)`).join(', '))}</div>`
          : '';
        const prepChainBanner = pick.prep_chain
          ? `<div class="prep-chain-box"><strong>Prep Chain:</strong> ${escapeHtml(pick.prep_chain.label_en)}<br><span style="opacity:0.88">${escapeHtml(pick.prep_chain.next_meal_hook_en)}</span></div>`
          : '';

        return `
          <article class="pick-card ${idx === 0 ? 'top-pick' : ''}">
            <div>
              <div class="badge-row">
                <span class="badge ${arch.cls}">${escapeHtml(arch.label)}</span>
                <span class="badge b-gray">${pick.prep_minutes}m</span>
                <span class="badge b-gray">${pick.pans_required} pan</span>
                ${!pick.knife_required ? '<span class="badge b-green">No Knife</span>' : '<span class="badge b-gray">Knife</span>'}
                <span class="badge b-blue mono">${fmtUsd(pick.est_meal_cost_usd)}/meal</span>
              </div>
              <h3 class="pick-title">${idx + 1}. ${escapeHtml(pick.name_en)}</h3>
              <p class="pick-title-zh">${escapeHtml(pick.name_zh)}</p>
              <div class="pick-steps">${escapeHtml(pick.steps_summary_en)}</div>
              <ul class="slot-list">${slotsHtml}</ul>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
              ${rescueBanner}
              ${prepChainBanner}
              <button type="button" class="btn-primary" data-cook-block="${escapeHtml(pick.block_id)}">
                &check; Cooked This (Deduct Stock &amp; Log)
              </button>
            </div>
          </article>
        `;
      })
      .join('');
    picksHtml = `<div class="picks-grid">${cards}</div>`;
  }

  const lowSpecBarHtml = `
    <div class="low-spec-bar">
      <div>
        <strong>Low-Spec Fallback Validated (Anti-Guilt Rule):</strong>
        <span style="color:var(--muted)">Exhausted nights, consecutive Tier-1 repeats, or takeout never break the system — don't let one missed day turn into two.</span>
      </div>
      <button type="button" id="logLowSpecBtn" class="btn-secondary">Log Low-Spec / Takeout Night (Zero Guilt)</button>
    </div>
  `;

  const retroHtml = `
    <div class="grid-2">
      <section class="panel">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">5-Minute Anti-Guilt Retro · 每周五分钟复盘</h3>
            <p class="panel-sub">${homeLogs.length} home modular meals · ${lowSpecCount} valid low-spec/takeout nights over 28 days</p>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;font-size:13px;">
          <div>
            <strong>1. Most Repeated Blocks (What actually stuck):</strong>
            <ul class="slot-list">
              ${topBlocks
                .map(
                  (b) =>
                    `<li class="slot-item"><span>${escapeHtml(b.name_en)} <span style="color:var(--muted)">(${escapeHtml(b.name_zh)})</span></span><span class="mono">${b.count}× · ${fmtUsd(b.avg)}</span></li>`
                )
                .join('')}
            </ul>
          </div>
          <div>
            <strong>2. Spoiled / Unused Signals (Fix pack size, not willpower):</strong>
            ${
              wastedList.length
                ? wastedList
                    .map(
                      (w) =>
                        `<div style="margin-top:4px;padding:7px 9px;background:var(--amber-soft);border-radius:7px;font-size:12px;"><strong>${escapeHtml(w.date)} · ${escapeHtml(w.item_id)}:</strong> ${escapeHtml(w.note)}</div>`
                    )
                    .join('')
                : '<p style="margin:4px 0;color:var(--muted)">Zero wasted items logged.</p>'
            }
          </div>
          <div>
            <strong>3. Recent Friction &amp; Prep Notes:</strong>
            ${frictionNotes
              .map(
                (n) =>
                  `<div style="margin-top:4px;font-size:12px;color:var(--muted);"><span class="mono">${escapeHtml(n.date)}</span> · ${escapeHtml(n.friction_note)}</div>`
              )
              .join('')}
          </div>
        </div>
      </section>
      <section class="panel">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">Real Receipt Cost Delta · 真实外食对比</h3>
            <p class="panel-sub">Per-meal costs propagated from <code>home-ledger-harness</code> Seattle grocery SKUs</p>
          </div>
        </div>
        ${renderCostDeltaSvg(avgHomeCost, takeoutBase)}
        <div style="margin-top:14px;padding:10px 12px;background:var(--surface-2);border-radius:8px;font-size:12.5px;">
          <strong>Savings Anchor:</strong> Each home modular meal saves <span class="mono" style="color:var(--green);font-weight:700">${fmtUsd(Math.max(0, takeoutBase - avgHomeCost))}</span> vs Seattle takeout (~<span class="mono" style="font-weight:700">${fmtUsd(totalSaved)}</span> saved across 28 days).
        </div>
      </section>
    </div>
  `;

  container.innerHTML = kpisHtml + controlsHtml + picksHtml + lowSpecBarHtml + retroHtml;

  container.querySelectorAll<HTMLButtonElement>('button[data-energy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-energy') as EnergyLevel;
      if (val) {
        ctx.energyLevel = val;
        ctx.onStateMutated();
      }
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-pans]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.getAttribute('data-pans')) as 0 | 1 | 2;
      ctx.maxPans = val;
      ctx.onStateMutated();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-cook-block]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bid = btn.getAttribute('data-cook-block');
      if (bid) {
        const msg = cookMealInBrowser(ctx.state, ctx.blocks, bid, ctx.logs);
        ctx.onStateMutated(msg);
      }
    });
  });

  const lowSpecBtn = container.querySelector<HTMLButtonElement>('#logLowSpecBtn');
  lowSpecBtn?.addEventListener('click', () => {
    ctx.logs.push({
      log_id: `log_low_${ctx.logs.length + 1}`,
      date: ctx.state.as_of_date,
      meal_slot: 'dinner',
      block_id: 'low_spec_takeout',
      block_name_en: 'Low-Spec Mode (Takeout / Zero-Cook)',
      block_name_zh: '低配兜底夜（外卖 / 不开火）',
      archetype: 'low_spec_fallback',
      energy_level: 'exhausted_5m',
      pans_used: 0,
      consumed_items: [],
      wasted_items: [],
      friction_note: 'Logged low-spec / takeout night without breaking streak.',
      prep_chain_created: null,
      is_low_spec_mode: true,
      est_meal_cost_usd: ctx.config.takeout_baseline_usd || 22.5,
    });
    ctx.onStateMutated('Logged low-spec night — system stays intact!');
  });
}
