// Tab 3: Waterline-Triggered Restock Checklist grouped by home-ledger-harness whitelist best_buy_store

const RESTOCK_STORAGE_KEY = 'lfm_restock_checked_v1';

function loadCheckedSet(): Set<string> {
  try {
    const raw = window.localStorage.getItem(RESTOCK_STORAGE_KEY);
    if (!raw) return new Set<string>();
    const arr = JSON.parse(raw) as unknown;
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set<string>();
  } catch {
    return new Set<string>();
  }
}

function saveCheckedSet(checked: Set<string>): void {
  try {
    window.localStorage.setItem(RESTOCK_STORAGE_KEY, JSON.stringify(Array.from(checked)));
  } catch {
    // ignore storage errors in restricted environments
  }
}

function renderRestockTab(container: HTMLElement, ctx: AppContext): void {
  const checklist = computeRestockInBrowser(ctx.state, ctx.blocks, ctx.whitelist);
  const checkedSet = loadCheckedSet();

  const stores = ['ALL', ...checklist.by_store.map((g) => g.store)];
  const visibleGroups =
    ctx.storeFilter === 'ALL'
      ? checklist.by_store
      : checklist.by_store.filter((g) => g.store === ctx.storeFilter);

  const summaryHtml = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h3 class="panel-title">Waterline-First Restock Checklist · 水位线补货清单</h3>
          <p class="panel-sub">
            Rule: Restock Tier 1 first whenever zero-thought meals &lt; ${checklist.waterline.zero_thought_waterline}; then replenish low/out Tier-2 modular blocks. Tagged with <code>whitelist_prices.json</code> best-buy stores.
          </p>
        </div>
        <div class="header-controls">
          <span class="status-pill ${checklist.waterline.ok ? 'ok' : 'warn'} mono">
            Tier-1: ${checklist.waterline.zero_thought_meals_remaining}/${checklist.waterline.zero_thought_waterline}
          </span>
          <span class="status-pill neutral mono">${checklist.total_needed_items} items · est ${fmtUsd(checklist.est_total_usd)}</span>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div class="seg-group" role="group" aria-label="Filter by Best-Buy Store">
          ${stores
            .map(
              (st) =>
                `<button type="button" class="seg-btn ${ctx.storeFilter === st ? 'active' : ''}" data-store-filter="${escapeHtml(st)}">${st === 'ALL' ? 'All Stores' : escapeHtml(st)}</button>`
            )
            .join('')}
        </div>
        <div class="header-controls">
          <button type="button" class="btn-secondary" id="copyRestockBtn">Copy Unchecked List</button>
          <button type="button" class="btn-secondary" id="clearChecksBtn">&circlearrowleft; Clear Checkoffs</button>
        </div>
      </div>
    </div>
  `;

  let groupsHtml = '';
  if (!visibleGroups.length) {
    groupsHtml = `
      <div class="panel">
        <h3 class="panel-title">Kitchen fully stocked above waterline</h3>
        <p class="panel-sub">Nothing needed right now. Tier-3 weekend extras never auto-trigger grocery errands.</p>
      </div>
    `;
  } else {
    groupsHtml = visibleGroups
      .map((grp) => {
        const rowsHtml = grp.items
          .map((row) => {
            const checked = checkedSet.has(row.item_id);
            const priCls = row.priority === 1 ? 'b-red' : 'b-blue';
            const priceText = fmtPriceUnit(row.baseline_price_usd, row.price_unit);
            const blockLabel = row.unlocks_blocks_count === 1 ? 'block' : 'blocks';
            return `
              <div class="check-row ${checked ? 'checked' : ''}">
                <label class="check-label">
                  <input type="checkbox" data-check-item="${escapeHtml(row.item_id)}" ${checked ? 'checked' : ''} />
                  <div>
                    <div style="font-weight:700;font-size:13.5px;">
                      ${escapeHtml(row.name_en)}
                      <span style="color:var(--muted);font-weight:500;">(${escapeHtml(row.name_zh)})</span>
                    </div>
                    <div style="font-size:12px;color:var(--muted);margin-top:2px;">
                      <span class="badge ${priCls}">${escapeHtml(row.priority_label)}</span>
                      <span class="badge b-gray">State: ${escapeHtml(row.stock_state)}</span>
                      <span class="badge b-green">Unlocks ${row.unlocks_blocks_count} ${blockLabel}</span>
                      ${row.alt_store_note ? `<span style="margin-left:6px;">${escapeHtml(row.alt_store_note)}</span>` : ''}
                      ${row.saving_tip ? `<div style="margin-top:3px;color:var(--muted);">Tip: ${escapeHtml(row.saving_tip)}</div>` : ''}
                    </div>
                  </div>
                </label>
                <div class="mono" style="font-weight:700;white-space:nowrap;">${escapeHtml(priceText)}</div>
              </div>
            `;
          })
          .join('');

        return `
          <section class="store-card">
            <div class="panel-head" style="margin-bottom:8px;">
              <div>
                <h3 class="panel-title">${escapeHtml(grp.store)}</h3>
                <p class="panel-sub">${grp.count} item(s) matched to best-buy baseline</p>
              </div>
              <span class="badge b-blue mono">Est. ${fmtUsd(grp.est_total_usd)}</span>
            </div>
            ${rowsHtml}
          </section>
        `;
      })
      .join('');
  }

  container.innerHTML = summaryHtml + groupsHtml;

  container.querySelectorAll<HTMLButtonElement>('button[data-store-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-store-filter') || 'ALL';
      ctx.storeFilter = val;
      ctx.onStateMutated();
    });
  });

  container.querySelectorAll<HTMLInputElement>('input[data-check-item]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const iid = cb.getAttribute('data-check-item');
      if (!iid) return;
      if (cb.checked) checkedSet.add(iid);
      else checkedSet.delete(iid);
      saveCheckedSet(checkedSet);
      ctx.onStateMutated();
    });
  });

  container.querySelector('#clearChecksBtn')?.addEventListener('click', () => {
    checkedSet.clear();
    saveCheckedSet(checkedSet);
    ctx.onStateMutated('Cleared restock checkoffs');
  });

  container.querySelector('#copyRestockBtn')?.addEventListener('click', () => {
    const lines: string[] = [];
    for (const grp of visibleGroups) {
      const unchecked = grp.items.filter((i) => !checkedSet.has(i.item_id));
      if (!unchecked.length) continue;
      lines.push(`## ${grp.store} (Est. ${fmtUsd(grp.est_total_usd)})`);
      for (const it of unchecked) {
        const p = it.baseline_price_usd !== null ? ` · ${fmtUsd(it.baseline_price_usd)} ${it.price_unit}` : '';
        lines.push(`- [ ] ${it.name_en} (${it.name_zh})${p} [${it.priority_label}]`);
      }
      lines.push('');
    }
    const text = lines.join('\n').trim() || 'All restock items already checked off!';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      void navigator.clipboard.writeText(text);
    }
    ctx.onStateMutated('Copied unchecked restock checklist!');
  });
}
