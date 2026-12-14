// Tab 2: 3-Tier Kitchen & Waterline — Tier 1 Zero-Thought Meter, Tier 2 Rescue, Tier 3 Cap Guard

function renderInventoryTab(container: HTMLElement, ctx: AppContext): void {
  const wl = computeWaterlineStatus(ctx.state);
  const t3 = getTier3Status(ctx.state);
  const alerts = getExpiringAlerts(ctx.state, 3);

  const tier1Items = ctx.state.items.filter((i) => i.tier === 1);
  const tier2Items = ctx.state.items.filter((i) => i.tier === 2);
  const tier3Items = ctx.state.items.filter((i) => i.tier === 3);

  const wlPct = Math.min(100, Math.round((wl.zero_thought_meals_remaining / Math.max(1, wl.zero_thought_waterline * 2)) * 100));

  const headerCards = `
    <div class="grid-2" style="margin-bottom:16px;">
      <section class="panel" style="margin-bottom:0;">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">Tier-1 Zero-Thought Waterline · 第1层兜底水位线</h3>
            <p class="panel-sub">Threshold: <strong>&ge; ${wl.zero_thought_waterline}</strong> zero-thought meals before restock triggers</p>
          </div>
          <span class="status-pill ${wl.ok ? 'ok' : 'warn'} mono">${wl.zero_thought_meals_remaining} / ${wl.zero_thought_waterline} meals</span>
        </div>
        <div class="meter-bar" style="height:12px;">
          <div class="meter-fill ${wl.ok ? '' : 'warn'}" style="width:${wlPct}%"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-bottom:10px;">
          <span>${wl.ok ? 'Buffer healthy — exhausted weeknights are covered.' : `Deficit of ${wl.deficit} meal(s) — P1 restock flagged in Restock tab.`}</span>
          <button type="button" class="btn-secondary" id="jumpRestockBtn">Open Restock List &rarr;</button>
        </div>
        ${renderWaterlineSvg(ctx.waterlineHistory)}
      </section>

      <section class="panel" style="margin-bottom:0;">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">Tier-2 Expiring Rescue &amp; Tier-3 Cap Guard</h3>
            <p class="panel-sub">Lightweight prep-window signals + hard weekend impulse cap (${t3.active_count}/${t3.max_items})</p>
          </div>
          <span class="status-pill ${t3.at_or_over_cap ? 'warn' : 'ok'} mono">Tier-3 Cap: ${t3.active_count} / ${t3.max_items}</span>
        </div>
        ${
          alerts.length
            ? `<div style="display:flex;flex-direction:column;gap:7px;">
                ${alerts
                  .map(
                    (a) => `
                    <div class="rescue-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                      <span>${escapeHtml(a.item.name_en)} <span style="opacity:0.8">(${escapeHtml(a.item.name_zh)})</span></span>
                      <span class="mono">${a.daysLeft <= 0 ? 'Use today!' : `${a.daysLeft}d left`}</span>
                    </div>
                  `
                  )
                  .join('')}
               </div>`
            : '<div class="prep-chain-box">No Tier-2 perishables expiring within 3 days.</div>'
        }
        <div style="margin-top:12px;padding:10px 12px;background:var(--surface-2);border-radius:8px;font-size:12.5px;">
          <strong>Tier-3 Cap Guard (${t3.active_count}/${t3.max_items}):</strong>
          <span style="color:var(--muted)">Weekend impulse items are capped at ${t3.max_items} active slots so novelty buys never rot behind weekday staples.</span>
          <div style="margin-top:8px;">
            <button type="button" class="btn-secondary" id="jumpTonightBtn">Route Expiring Items into Fridge Sweep &rarr;</button>
          </div>
        </div>
      </section>
    </div>
  `;

  const renderItemCard = (item: PantryItem): string => {
    const urg = classifyUrgency(item, ctx.state.as_of_date);
    const dl = daysUntilExpiry(item, ctx.state.as_of_date);
    const cardCls = item.stock_state === 'out' ? 'inv-item is-out' : urg === 'urgent' ? 'inv-item is-urgent' : 'inv-item';
    const prov = item.last_receipt
      ? `<span class="badge b-gray mono" title="${escapeHtml(item.last_receipt.raw_name)}">${escapeHtml(item.last_receipt.store_std.split(' ')[0])} · ${escapeHtml(item.last_receipt.date.slice(5))}</span>`
      : item.is_prep_chain_base
        ? '<span class="badge b-purple">Prep-Chain Base</span>'
        : '';

    return `
      <div class="${cardCls}">
        <div class="inv-top">
          <div>
            <div class="inv-name">${escapeHtml(item.name_en)}</div>
            <div class="inv-sub">${escapeHtml(item.name_zh)} · <span class="mono">${item.servings_remaining} srv</span> · <span class="mono">${fmtUsd(item.unit_cost_usd)}/srv</span></div>
          </div>
          ${urgencyBadge(urg, dl)}
        </div>
        <div class="inv-actions">
          <div>${prov}</div>
          <div class="stock-toggle" role="group" aria-label="Stock state for ${escapeHtml(item.name_en)}">
            <button type="button" class="stock-btn ${item.stock_state === 'plenty' ? 'active s-plenty' : ''}" data-item-id="${escapeHtml(item.item_id)}" data-state="plenty">Plenty</button>
            <button type="button" class="stock-btn ${item.stock_state === 'low' ? 'active s-low' : ''}" data-item-id="${escapeHtml(item.item_id)}" data-state="low">Low</button>
            <button type="button" class="stock-btn ${item.stock_state === 'out' ? 'active s-out' : ''}" data-item-id="${escapeHtml(item.item_id)}" data-state="out">Out</button>
          </div>
        </div>
      </div>
    `;
  };

  const tierBoard = `
    <div class="grid-3">
      <section class="tier-col">
        <div class="tier-head">
          <div>
            <h3 class="panel-title">Tier 1 · Zero-Thought</h3>
            <p class="panel-sub">Instant &amp; freezer defaults (legitimate daily infra)</p>
          </div>
          <span class="badge b-purple mono">${wl.zero_thought_meals_remaining} meals</span>
        </div>
        ${tier1Items.map(renderItemCard).join('')}
      </section>

      <section class="tier-col">
        <div class="tier-head">
          <div>
            <h3 class="panel-title">Tier 2 · Modular Blocks</h3>
            <p class="panel-sub">Staples, quick proteins, easy veg, go-to sauces</p>
          </div>
          <span class="badge b-blue mono">${tier2Items.filter((i) => i.stock_state !== 'out').length}/${tier2Items.length} in stock</span>
        </div>
        ${tier2Items
          .slice()
          .sort((a, b) => (a.stock_state === 'out' ? 1 : 0) - (b.stock_state === 'out' ? 1 : 0))
          .map(renderItemCard)
          .join('')}
      </section>

      <section class="tier-col">
        <div class="tier-head">
          <div>
            <h3 class="panel-title">Tier 3 · Weekend Cap</h3>
            <p class="panel-sub">Hard-capped at ${t3.max_items} active inspiration items</p>
          </div>
          <span class="badge ${t3.at_or_over_cap ? 'b-amber' : 'b-green'} mono">${t3.active_count}/${t3.max_items} cap</span>
        </div>
        ${tier3Items.map(renderItemCard).join('')}
      </section>
    </div>
  `;

  container.innerHTML = headerCards + tierBoard;

  container.querySelector('#jumpRestockBtn')?.addEventListener('click', () => ctx.navigateTab('restock'));
  container.querySelector('#jumpTonightBtn')?.addEventListener('click', () => ctx.navigateTab('tonight'));

  container.querySelectorAll<HTMLButtonElement>('button[data-item-id][data-state]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const iid = btn.getAttribute('data-item-id');
      const st = btn.getAttribute('data-state') as StockState;
      if (iid && st) {
        const res = setStockStateInBrowser(ctx.state, iid, st);
        ctx.onStateMutated(res.msg);
      }
    });
  });
}
