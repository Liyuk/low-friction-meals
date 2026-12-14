// Tab 3: 冰箱与买菜 / Fridge & Grocery — Friendly Pantry, Spoiling Alerts, Store-Grouped Grocery List & home-ledger-harness Receipt Import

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
    // ignore storage errors
  }
}

function buildSampleCostcoPayload(): HomeLedgerPayload {
  return {
    month: '2026-12',
    receipts: [
      {
        image_file: 'SEA_202612_LIVE_COSTCO.jpg',
        status: 'active',
        scope: 'daily_grocery',
        receipt_type: 'grocery',
        date: '2026-12-14',
        time: '18:05',
        store_std: 'Costco (Seattle)',
        store_name: 'COSTCO WHOLESALE #0001',
        store_address_or_city: 'Seattle, WA',
        subtotal: 26.67,
        tax: 0.0,
        tip: 0.0,
        total: 26.67,
        total_savings: 0.0,
        payment_method: 'Jordan · Visa ****3184',
        notes: 'Costco 鸡腿肉 + 有机鸡蛋 + 蓝莓补货',
        items: [
          {
            category: '肉禽',
            product_name_zh: '去骨去皮鸡腿肉',
            product_name_en: 'Boneless Skinless Chicken Thighs',
            raw_name: 'KS CHKN THIGHS',
            quantity: 1,
            weight_lb: 3.48,
            unit_price: 3.39,
            unit_type: 'lb',
            line_total: 11.79,
            discount: 0.0,
          },
          {
            category: '蛋奶豆制品',
            product_name_zh: '有机散养鸡蛋 (24枚)',
            product_name_en: 'Kirkland Organic Pasture Eggs 24ct',
            raw_name: 'KS ORG EGGS 24CT',
            quantity: 1,
            weight_lb: 0.0,
            unit_price: 8.99,
            unit_type: '盒',
            line_total: 8.99,
            discount: 0.0,
          },
          {
            category: '水果',
            product_name_zh: '有机蓝莓 (18oz)',
            product_name_en: 'Organic Blueberries 18oz',
            raw_name: 'ORG BLUEBERRIES 18OZ',
            quantity: 1,
            weight_lb: 0.0,
            unit_price: 5.89,
            unit_type: '盒',
            line_total: 5.89,
            discount: 0.0,
          },
        ],
      },
    ],
  };
}

function buildSampleCancelledPayload(): HomeLedgerPayload {
  return {
    month: '2026-12',
    receipts: [
      {
        image_file: 'SEA_202612_TEST_CANCELLED.jpg',
        status: 'cancelled_pair',
        scope: 'special_refund_or_zero',
        receipt_type: 'household',
        date: '2026-12-14',
        time: '15:00',
        store_std: 'Target',
        store_name: 'TARGET BALLARD',
        store_address_or_city: 'Seattle, WA',
        subtotal: 11.98,
        tax: 0.0,
        tip: 0.0,
        total: 11.98,
        total_savings: 0.0,
        payment_method: 'Jordan · Visa ****3184',
        notes: 'Same-day return pair — must be ignored by bridge',
        items: [
          {
            category: '熟食速食冷冻',
            product_name_zh: '退货测试煎饺',
            product_name_en: 'Returned Gyoza Pack',
            raw_name: 'RETURNED GYOZA',
            quantity: 2,
            weight_lb: 0.0,
            unit_price: 5.99,
            unit_type: '袋',
            line_total: 11.98,
            discount: 0.0,
          },
        ],
      },
    ],
  };
}

let draftReceiptText = '';

function renderFridgeSubnavHtml(ctx: AppContext): string {
  const isPantry = ctx.activeTab === 'fridge' && ctx.fridgeSubTab === 'pantry';
  const isLog = ctx.activeTab === 'log';
  const isAdv = ctx.activeTab === 'fridge' && ctx.fridgeSubTab === 'advanced';
  return `
    <div class="subnav-bar" role="tablist" aria-label="${escapeHtml(tx(ctx.lang, '冰箱子菜单', 'Fridge Sub-views'))}">
      <button type="button" class="subnav-btn ${isPantry ? 'active' : ''}" data-fridge-sub="pantry">
        🧊 ${tx(ctx.lang, '库存与买菜', 'Pantry & Grocery')}
      </button>
      <button type="button" class="subnav-btn ${isLog ? 'active' : ''}" data-tab="log" data-fridge-sub="log">
        📓 ${tx(ctx.lang, '做菜手账', 'Cooking Journal')}
      </button>
      <button type="button" class="subnav-btn ${isAdv ? 'active' : ''}" data-fridge-sub="advanced">
        ⚙️ ${tx(ctx.lang, '高级工具', 'Advanced Tools')}
      </button>
    </div>
  `;
}

function bindFridgeSubnavEvents(container: HTMLElement, ctx: AppContext): void {
  container.querySelectorAll<HTMLButtonElement>('button[data-fridge-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sub = btn.getAttribute('data-fridge-sub') as FridgeSubTab | null;
      if (!sub) return;
      if (sub === 'log') {
        ctx.navigateTab('log');
      } else {
        ctx.fridgeSubTab = sub;
        if (ctx.activeTab !== 'fridge') {
          ctx.navigateTab('fridge');
        } else {
          ctx.onStateMutated();
        }
      }
    });
  });
}

function renderFridgeTab(container: HTMLElement, ctx: AppContext): void {
  if (!draftReceiptText) {
    draftReceiptText = JSON.stringify(ctx.sampleLiveReceipt, null, 2);
  }

  const subnavHtml = renderFridgeSubnavHtml(ctx);
  const wl = computeWaterlineStatus(ctx.state);
  const t3 = getTier3Status(ctx.state);
  const alerts = getExpiringAlerts(ctx.state, 3);
  const checklist = computeRestockInBrowser(ctx.state, ctx.blocks, ctx.whitelist, ctx.lang);
  const checkedSet = loadCheckedSet();

  const tier1Items = ctx.state.items.filter((i) => i.tier === 1);
  const tier2Items = ctx.state.items.filter((i) => i.tier === 2);
  const tier3Items = ctx.state.items.filter((i) => i.tier === 3);
  const wlPct = Math.min(100, Math.round((wl.zero_thought_meals_remaining / Math.max(1, wl.zero_thought_waterline * 2)) * 100));

  const overviewCards = `
    <div class="grid-2" id="fridge-pantry" style="margin-bottom:16px;">
      <section class="panel" style="margin-bottom:0;">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">🧊 ${tx(ctx.lang, '冷冻救急还剩几顿', 'Freezer & Quick Backups')}</h3>
            <p class="panel-sub">${tx(
              ctx.lang,
              `建议家里常备至少 ${wl.zero_thought_waterline} 顿（煎饺 / 拉面），累了不用纠结外卖`,
              `Keep ${wl.zero_thought_waterline}+ quick freezer meals so tired nights stay effortless`
            )}</p>
          </div>
          <span class="status-pill ${wl.ok ? 'ok' : 'warn'} mono">${tx(
            ctx.lang,
            `还能顶 ${wl.zero_thought_meals_remaining} 顿`,
            `${wl.zero_thought_meals_remaining} / ${wl.zero_thought_waterline} meals`
          )}</span>
        </div>
        <div class="meter-bar" style="height:12px;">
          <div class="meter-fill ${wl.ok ? '' : 'warn'}" style="width:${wlPct}%"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-bottom:10px;gap:8px;flex-wrap:wrap;">
          <span>${
            wl.ok
              ? tx(ctx.lang, '冷冻存货充足，下班太累随时顶上。', 'Plenty of quick backups ready for busy nights.')
              : tx(ctx.lang, `比建议量少了 ${wl.deficit} 顿，已自动排进买菜清单最前面。`, `${wl.deficit} meal below target — bumped to top of Grocery List.`)
          }</span>
          <a href="#fridge-grocery" class="link-btn">${tx(ctx.lang, '去买菜清单 ↓', 'Grocery List ↓')}</a>
        </div>
        ${renderWaterlineSvg(ctx.waterlineHistory, ctx.lang)}
      </section>

      <section class="panel" style="margin-bottom:0;">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">🔥 ${tx(ctx.lang, '这几样菜快放坏了（优先做掉）', 'Use Soon Before They Spoil')}</h3>
            <p class="panel-sub">${tx(
              ctx.lang,
              `顺手点右下方按钮，直接去配只用这几样菜的收藏视频`,
              `Jump straight to saved video recipes that clear these first`
            )}</p>
          </div>
          <span class="status-pill ${t3.at_or_over_cap ? 'warn' : 'ok'} mono">${tx(
            ctx.lang,
            `周末想吃 ${t3.active_count}/${t3.max_items}`,
            `Weekend treats ${t3.active_count}/${t3.max_items}`
          )}</span>
        </div>
        ${
          alerts.length
            ? `<div style="display:flex;flex-direction:column;gap:7px;">
                ${alerts
                  .map(
                    (a) => `
                    <div class="rescue-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                      <span>${escapeHtml(tx(ctx.lang, a.item.name_zh, a.item.name_en))}</span>
                      <span class="mono">${a.daysLeft <= 0 ? tx(ctx.lang, '今天快吃完!', 'Use today!') : tx(ctx.lang, `剩 ${a.daysLeft} 天`, `${a.daysLeft}d left`)}</span>
                    </div>
                  `
                  )
                  .join('')}
               </div>`
            : `<div class="prep-chain-box">${tx(ctx.lang, '这几天没有快放坏的菜。', 'Nothing urgent spoiling in the next 3 days.')}</div>`
        }
        <div style="margin-top:12px;padding:10px 12px;background:var(--surface-2);border-radius:8px;font-size:12.5px;">
          <strong>${tx(ctx.lang, `周末想吃的菜（最多留 ${t3.max_items} 样）：`, `Weekend treats limit (${t3.active_count}/${t3.max_items}):`)}</strong>
          <span style="color:var(--muted)">${tx(
            ctx.lang,
            '好肉或甜点一次别囤太多，避免在冰箱角落放过期。',
            'Keep impulse weekend buys small so nothing gets forgotten in the back.'
          )}</span>
          <div style="margin-top:8px;display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn-secondary" id="jumpTonightSpoilingBtn">${tx(ctx.lang, '去今晚吃啥配快坏的菜 →', 'Match Spoiling Items Tonight →')}</button>
            <a href="#fridge-receipt" class="btn-secondary" style="text-decoration:none;">${tx(ctx.lang, '导入超市小票 ↓', 'Import Receipt JSON ↓')}</a>
          </div>
        </div>
      </section>
    </div>
  `;

  // Store-grouped grocery checklist + home-ledger-harness receipt import right above or alongside full fridge grid so key grocery & ledger features are immediately accessible!
  const stores = ['ALL', ...checklist.by_store.map((g) => g.store)];
  const visibleGroups =
    ctx.storeFilter === 'ALL'
      ? checklist.by_store
      : checklist.by_store.filter((g) => g.store === ctx.storeFilter);

  const groceryGroupsHtml = visibleGroups.length
    ? visibleGroups
        .map((grp) => {
          const rowsHtml = grp.items
            .map((row) => {
              const checked = checkedSet.has(row.item_id);
              const priCls = row.priority === 1 ? 'b-red' : 'b-blue';
              const priceText = fmtPriceUnit(row.baseline_price_usd, row.price_unit);
              return `
                <div class="check-row ${checked ? 'checked' : ''}">
                  <label class="check-label">
                    <input type="checkbox" data-check-item="${escapeHtml(row.item_id)}" ${checked ? 'checked' : ''} />
                    <div>
                      <div style="font-weight:700;font-size:13.5px;">
                        ${escapeHtml(tx(ctx.lang, row.name_zh, row.name_en))}
                        <span style="color:var(--muted);font-weight:500;">(${escapeHtml(tx(ctx.lang, row.name_en, row.name_zh))})</span>
                      </div>
                      <div style="font-size:12px;color:var(--muted);margin-top:2px;">
                        <span class="badge ${priCls}">${escapeHtml(row.priority_label)}</span>
                        <span class="badge b-gray">${row.stock_state === 'out' ? tx(ctx.lang, '用完了', 'Out') : tx(ctx.lang, '快没了', 'Low')}</span>
                        ${row.alt_store_note ? `<span style="margin-left:6px;">${escapeHtml(row.alt_store_note)}</span>` : ''}
                        ${row.saving_tip ? `<div style="margin-top:3px;color:var(--muted);">${escapeHtml(row.saving_tip)}</div>` : ''}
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
                  <h4 class="panel-title">${escapeHtml(grp.store)}</h4>
                  <p class="panel-sub">${grp.count} ${tx(ctx.lang, '样常买好价', 'items matched to whitelist price')}</p>
                </div>
                <span class="badge b-blue mono">${tx(ctx.lang, '预计', 'Est.')} ${fmtUsd(grp.est_total_usd)}</span>
              </div>
              ${rowsHtml}
            </section>
          `;
        })
        .join('')
    : `
      <div class="panel">
        <h4 class="panel-title">${tx(ctx.lang, '冰箱和冷冻层都很充裕', 'Everything is stocked up')}</h4>
        <p class="panel-sub">${tx(ctx.lang, '暂时没有急着补买的菜。', 'Nothing urgent on the grocery list right now.')}</p>
      </div>
    `;

  const grocerySectionHtml = `
    <section class="panel" id="fridge-grocery">
      <div class="panel-head">
        <div>
          <h3 class="panel-title">🛒 ${tx(ctx.lang, '顺路买菜清单（按超市分好 + 常买低价参考）', 'Grocery Checklist (Grouped by Best-Price Store)')}</h3>
          <p class="panel-sub">${tx(
            ctx.lang,
            '优先补冷冻救急（煎饺/拉面），再补用完的日常菜；价格参考 home-ledger-harness 白名单常买店。',
            'Prioritizes freezer backups first, then low/out everyday staples using whitelist_prices.json store anchors.'
          )}</p>
        </div>
        <div class="header-controls">
          <span class="status-pill neutral mono">${checklist.total_needed_items} ${tx(ctx.lang, '样', 'items')} · ${tx(ctx.lang, '约', 'est')} ${fmtUsd(checklist.est_total_usd)}</span>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
        <div class="seg-group" role="group" aria-label="${escapeHtml(tx(ctx.lang, '按门店筛选', 'Filter by store'))}">
          ${stores
            .map(
              (st) =>
                `<button type="button" class="seg-btn ${ctx.storeFilter === st ? 'active' : ''}" data-store-filter="${escapeHtml(st)}">${st === 'ALL' ? tx(ctx.lang, '全部超市', 'All Stores') : escapeHtml(st)}</button>`
            )
            .join('')}
        </div>
        <div class="header-controls">
          <button type="button" class="btn-secondary" id="copyRestockBtn">${tx(ctx.lang, '复制未买清单', 'Copy Unchecked List')}</button>
          <button type="button" class="btn-secondary" id="clearChecksBtn">&circlearrowleft; ${tx(ctx.lang, '清空勾选', 'Clear Checkoffs')}</button>
        </div>
      </div>

      <div class="grid-2">${groceryGroupsHtml}</div>
    </section>
  `;

  // Receipt bridge panel
  const res = ctx.lastBridgeResult;
  let resultHtml = '';
  if (res) {
    if (!res.ok) {
      resultHtml = `
        <div class="panel" style="border-left:4px solid var(--red);background:var(--red-soft);">
          <h4 class="panel-title" style="color:var(--red)">${tx(ctx.lang, '小票格式或对账未通过', 'Receipt Validation Failed')}</h4>
          <p class="panel-sub" style="color:var(--red)">${escapeHtml(res.error)}</p>
        </div>
      `;
    } else {
      const eventRows = res.applied_events
        .map(
          (ev) => `
          <tr>
            <td class="mono">${escapeHtml(ev.receipt_id)}#${ev.line_idx}</td>
            <td>${escapeHtml(ev.store_std)}</td>
            <td><strong>${escapeHtml(tx(ctx.lang, ev.name_zh, ev.name_en))}</strong></td>
            <td class="mono">+${ev.servings_added} ${tx(ctx.lang, '份', 'srv')}</td>
            <td class="mono">${fmtUsd(ev.unit_cost_usd)}/${tx(ctx.lang, '份', 'srv')}</td>
          </tr>
        `
        )
        .join('');

      const dedupBanner =
        res.added_items === 0 && res.skipped_duplicates > 0
          ? `<span class="badge b-green">${tx(ctx.lang, `重复小票已自动跳过 ${res.skipped_duplicates} 行（不会重复入库）`, `Idempotent Replay Confirmed: ${res.skipped_duplicates} duplicate lines skipped`)}</span>`
          : `<span class="badge b-blue">+${res.added_items} ${tx(ctx.lang, '样已进冰箱', 'added')} · ${res.skipped_duplicates} ${tx(ctx.lang, '重复跳过', 'dup skipped')} · ${res.skipped_non_grocery} ${tx(ctx.lang, '非生鲜/退货忽略', 'non-grocery ignored')}</span>`;

      resultHtml = `
        <div class="panel" style="border-left:4px solid var(--green);">
          <div class="panel-head">
            <div>
              <h4 class="panel-title">${tx(ctx.lang, '小票同步结果', 'Receipt Import Result')}</h4>
              <p class="panel-sub">${tx(ctx.lang, '冷冻救急可吃顿数：', 'Freezer backups: ')}<strong class="mono">${res.waterline_before} &rarr; ${res.waterline_after}</strong></p>
            </div>
            ${dedupBanner}
          </div>
          ${
            res.applied_events.length
              ? `<div class="table-wrap"><table><thead><tr><th>${tx(ctx.lang, '小票行号', 'Receipt Line')}</th><th>${tx(ctx.lang, '超市', 'Store')}</th><th>${tx(ctx.lang, '入库食材', 'Item')}</th><th>${tx(ctx.lang, '新增份量', 'Added')}</th><th>${tx(ctx.lang, '单份成本', 'Unit Cost')}</th></tr></thead><tbody>${eventRows}</tbody></table></div>`
              : `<p style="font-size:13px;color:var(--muted);margin:0;">${tx(ctx.lang, '没有新食材入库（重复行或非生鲜/退货小票已自动跳过）。', 'No new lines added (duplicates or cancelled/dining slips skipped).')}</p>`
          }
        </div>
      `;
    }
  }

  const ingestedRows = ctx.state.ingested_receipts
    .slice()
    .reverse()
    .map(
      (rec) => `
      <tr>
        <td class="mono">${escapeHtml(rec.receipt_id)}</td>
        <td class="mono">${escapeHtml(rec.date)}</td>
        <td>${escapeHtml(rec.store_std)}</td>
        <td class="mono">${rec.line_indices.length}</td>
        <td class="mono">${rec.items_added}</td>
        <td><span class="badge b-green">${tx(ctx.lang, '$0.00 已对账', '$0.00 Reconciled')}</span></td>
      </tr>
    `
    )
    .join('');

  const receiptBridgeHtml = `
    <section class="panel" id="fridge-receipt">
      <div class="panel-head">
        <div>
          <h3 class="panel-title">🧾 ${tx(ctx.lang, 'home-ledger-harness 超市小票一键导入', 'home-ledger-harness Receipt JSON Import')}</h3>
          <p class="panel-sub">${tx(
            ctx.lang,
            '100% 兼容 home-ledger-harness 小票格式：校验 $0.00 对平，自动剔除退货单和外食小票，同一张小票重导不会重复入库。',
            '100% compatible with home-ledger-harness receipt.schema.json — enforces $0.00 reconciliation and idempotent line deduplication.'
          )}</p>
        </div>
        <span class="badge b-blue mono">${ctx.state.ingested_receipts.length} ${tx(ctx.lang, '张小票已同步', 'receipts synced')}</span>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <button type="button" class="btn-secondary" id="loadSampleTjBtn">${tx(ctx.lang, '载入 TJ’s 补货小票（冷冻救急 3→9 顿）', "Load TJ's Restock (3 → 9 meals)")}</button>
        <button type="button" class="btn-secondary" id="loadSampleCostcoBtn">${tx(ctx.lang, '载入 Costco 肉蛋补货小票', 'Load Costco Protein Receipt')}</button>
        <button type="button" class="btn-secondary" id="loadSampleCancelBtn">${tx(ctx.lang, '载入退货抵消单（验证自动跳过）', 'Load Cancelled Slip (Verify Skip)')}</button>
        <button type="button" class="btn-primary" id="runBridgeImportBtn" style="width:auto;padding:7px 16px;">${tx(ctx.lang, '导入小票并同步冰箱', 'Import Receipt JSON')}</button>
      </div>

      <textarea id="receiptJsonEditor" class="json-editor" aria-label="home-ledger-harness receipt JSON payload">${escapeHtml(draftReceiptText)}</textarea>
    </section>

    ${resultHtml}

    <div class="panel">
      <div class="panel-head">
        <div>
          <h4 class="panel-title">${tx(ctx.lang, '已同步小票记录', 'Synced Receipt History')}</h4>
          <p class="panel-sub">${tx(ctx.lang, '每条商品按小票号 + 行号去重，重复点导入也不会把冰箱数量翻倍。', 'Deduplicated by (receipt_id, line_idx) so re-runs never double-count stock.')}</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>${tx(ctx.lang, '小票编号', 'Receipt ID')}</th>
              <th>${tx(ctx.lang, '日期', 'Date')}</th>
              <th>${tx(ctx.lang, '超市', 'Store')}</th>
              <th>${tx(ctx.lang, '检查行数', 'Lines')}</th>
              <th>${tx(ctx.lang, '入库食材', 'Mapped')}</th>
              <th>${tx(ctx.lang, '状态', 'Status')}</th>
            </tr>
          </thead>
          <tbody>${ingestedRows}</tbody>
        </table>
      </div>
    </div>
  `;

  const renderItemCard = (item: PantryItem): string => {
    const urg = classifyUrgency(item, ctx.state.as_of_date);
    const dl = daysUntilExpiry(item, ctx.state.as_of_date);
    const cardCls = item.stock_state === 'out' ? 'inv-item is-out' : urg === 'urgent' ? 'inv-item is-urgent' : 'inv-item';
    const prov = item.last_receipt
      ? `<span class="badge b-gray mono" title="${escapeHtml(item.last_receipt.raw_name)}">${escapeHtml(item.last_receipt.store_std.split(' ')[0])} · ${escapeHtml(item.last_receipt.date.slice(5))}</span>`
      : item.is_prep_chain_base
        ? `<span class="badge b-purple">${tx(ctx.lang, '提前备好', 'Prepped')}</span>`
        : '';

    return `
      <div class="${cardCls}">
        <div class="inv-top">
          <div>
            <div class="inv-name">${escapeHtml(tx(ctx.lang, item.name_zh, item.name_en))}</div>
            <div class="inv-sub">${escapeHtml(tx(ctx.lang, item.name_en, item.name_zh))} · <span class="mono">${item.servings_remaining} ${tx(ctx.lang, '份', 'srv')}</span> · <span class="mono">${fmtUsd(item.unit_cost_usd)}</span></div>
          </div>
          ${urgencyBadge(urg, dl, ctx.lang)}
        </div>
        <div class="inv-actions">
          <div>${prov}</div>
          <div class="stock-toggle" role="group" aria-label="${escapeHtml(item.name_en)}">
            <button type="button" class="stock-btn ${item.stock_state === 'plenty' ? 'active s-plenty' : ''}" data-item-id="${escapeHtml(item.item_id)}" data-state="plenty">${tx(ctx.lang, '够吃', 'Plenty')}</button>
            <button type="button" class="stock-btn ${item.stock_state === 'low' ? 'active s-low' : ''}" data-item-id="${escapeHtml(item.item_id)}" data-state="low">${tx(ctx.lang, '快没了', 'Low')}</button>
            <button type="button" class="stock-btn ${item.stock_state === 'out' ? 'active s-out' : ''}" data-item-id="${escapeHtml(item.item_id)}" data-state="out">${tx(ctx.lang, '没了', 'Out')}</button>
          </div>
        </div>
      </div>
    `;
  };

  const pantryGridHtml = `
    <div class="grid-3" style="margin-bottom:16px;">
      <section class="tier-col">
        <div class="tier-head">
          <div>
            <h3 class="panel-title">🥟 ${tx(ctx.lang, '冷冻救急（累了直接煮）', 'Freezer Quick Meals')}</h3>
            <p class="panel-sub">${tx(ctx.lang, '饺子、拉面等 10 分钟垫肚子的常备底牌', 'Frozen gyoza, ramen & zero-prep backups')}</p>
          </div>
          <span class="badge b-purple mono">${wl.zero_thought_meals_remaining} ${tx(ctx.lang, '顿', 'meals')}</span>
        </div>
        ${tier1Items.map(renderItemCard).join('')}
      </section>

      <section class="tier-col">
        <div class="tier-head">
          <div>
            <h3 class="panel-title">🥬 ${tx(ctx.lang, '冰箱常备（做菜主力）', 'Everyday Fridge & Pantry')}</h3>
            <p class="panel-sub">${tx(ctx.lang, '粗略标「够吃 / 快没了 / 没了」，不用称克数', 'Coarse Plenty / Low / Out states — no gram math')}</p>
          </div>
          <span class="badge b-blue mono">${tier2Items.filter((i) => i.stock_state !== 'out').length}/${tier2Items.length}</span>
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
            <h3 class="panel-title">🥩 ${tx(ctx.lang, '周末想吃的（最多留 3 样）', 'Weekend Treats (Max 3)')}</h3>
            <p class="panel-sub">${tx(ctx.lang, '防止心血来潮买太多在角落坏掉', 'Keep novelty buys capped so nothing spoils')}</p>
          </div>
          <span class="badge ${t3.at_or_over_cap ? 'b-amber' : 'b-green'} mono">${t3.active_count}/${t3.max_items}</span>
        </div>
        ${tier3Items.map(renderItemCard).join('')}
      </section>
    </div>
  `;

  const advancedToolsHtml = `
    <details id="advancedToolsDrawer" class="panel advanced-drawer" ${ctx.fridgeSubTab === 'advanced' ? 'open' : ''}>
      <summary class="advanced-summary">
        <span>⚙️ ${tx(ctx.lang, '高级工具 · 小票导入、数据备份与恢复示例', 'Advanced Tools · Receipt Sync, Backup & Reset Demo')}</span>
        <span class="badge b-gray mono">${ctx.state.ingested_receipts.length} ${tx(ctx.lang, '张小票', 'receipts')}</span>
      </summary>
      <div class="advanced-body">
        <div class="advanced-backup-row">
          <div>
            <strong>${tx(ctx.lang, '厨房数据备份与恢复', 'Backup & Demo Reset')}</strong>
            <p class="panel-sub">${tx(
              ctx.lang,
              '所有冰箱库存、手账与收藏均保存在本地浏览器；可随时导出备份或恢复初始演示数据。',
              'All fridge stock, journal & favorites live locally in your browser. Export anytime or reset demo.'
            )}</p>
          </div>
          <div class="header-controls">
            <button type="button" class="btn-secondary" id="exportKitchenBackupBtn">⬇ ${tx(ctx.lang, '导出厨房 JSON', 'Export Kitchen JSON')}</button>
            <label class="btn-secondary" style="cursor:pointer;">
              ⬆ ${tx(ctx.lang, '导入厨房 JSON', 'Import Kitchen JSON')}
              <input type="file" id="importKitchenBackupFile" accept="application/json,.json" style="display:none;" />
            </label>
            <button type="button" class="btn-secondary" id="resetDemoBtn">↺ ${tx(ctx.lang, '恢复示例数据', 'Reset Demo')}</button>
          </div>
        </div>
        ${receiptBridgeHtml}
      </div>
    </details>
  `;

  if (ctx.fridgeSubTab === 'advanced') {
    container.innerHTML = subnavHtml + advancedToolsHtml;
  } else {
    container.innerHTML = subnavHtml + overviewCards + grocerySectionHtml + pantryGridHtml + advancedToolsHtml;
  }

  bindFridgeSubnavEvents(container, ctx);

  container.querySelector('#jumpTonightSpoilingBtn')?.addEventListener('click', () => {
    ctx.selectedIngredients.clear();
    const { tokenMeta } = extractPantryTokensInBrowser(ctx);
    tokenMeta.forEach((meta, tok) => {
      if (meta.urgency === 'urgent' || meta.urgency === 'watch') {
        ctx.selectedIngredients.add(tok);
      }
    });
    ctx.navigateTab('tonight');
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-item-id][data-state]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const iid = btn.getAttribute('data-item-id');
      const st = btn.getAttribute('data-state') as StockState;
      if (iid && st) {
        const resSet = setStockStateInBrowser(ctx.state, iid, st, ctx.lang);
        ctx.onStateMutated(resSet.msg);
      }
    });
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-store-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.storeFilter = btn.getAttribute('data-store-filter') || 'ALL';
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
    ctx.onStateMutated(tx(ctx.lang, '已清空买菜勾选', 'Cleared grocery checkoffs'));
  });

  container.querySelector('#copyRestockBtn')?.addEventListener('click', () => {
    const lines: string[] = [tx(ctx.lang, '🛒 今晚顺路买菜清单：', '🛒 Grocery Checklist:')];
    let hasAny = false;
    for (const grp of visibleGroups) {
      const unchecked = grp.items.filter((i) => !checkedSet.has(i.item_id));
      if (!unchecked.length) continue;
      hasAny = true;
      lines.push('');
      lines.push(`📍 ${grp.store}（${tx(ctx.lang, '预计', 'est.')} ${fmtUsd(grp.est_total_usd)}）`);
      for (const it of unchecked) {
        const p = it.baseline_price_usd !== null ? ` · ${fmtUsd(it.baseline_price_usd)}` : '';
        lines.push(`▫️ ${tx(ctx.lang, it.name_zh, it.name_en)}${p}`);
      }
    }
    const text = hasAny ? lines.join('\n').trim() : tx(ctx.lang, '✅ 清单已经全部买齐啦！', '✅ All items checked off!');
    copyTextWithFallback(text);
    ctx.onStateMutated(tx(ctx.lang, '已复制微信买菜清单！', 'Copied WeChat-friendly grocery list!'));
  });

  container.querySelector('#resetDemoBtn')?.addEventListener('click', () => {
    ctx.resetDemo();
  });

  container.querySelector('#exportKitchenBackupBtn')?.addEventListener('click', () => {
    const payload = {
      exported_at: new Date().toISOString(),
      version: '2.1.0',
      pantry_state: ctx.state,
      meal_logs: ctx.logs,
      favorites: Array.from(ctx.favorites),
      tweak_notes: ctx.tweakNotes,
      custom_videos: ctx.customRecipes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tonights-dinner-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    ctx.onStateMutated(tx(ctx.lang, '已导出厨房完整备份 JSON', 'Exported kitchen backup JSON'));
  });

  container.querySelector<HTMLInputElement>('#importKitchenBackupFile')?.addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as {
          pantry_state?: PantryState;
          meal_logs?: MealLogEntry[];
          favorites?: string[];
          tweak_notes?: Record<string, string>;
          custom_videos?: VideoRecipe[];
        };
        if (parsed.pantry_state && Array.isArray(parsed.pantry_state.items)) {
          ctx.state = parsed.pantry_state;
        }
        if (Array.isArray(parsed.meal_logs)) {
          ctx.logs = parsed.meal_logs;
        }
        if (Array.isArray(parsed.favorites)) {
          ctx.favorites = new Set(parsed.favorites.map(String));
        }
        if (parsed.tweak_notes && typeof parsed.tweak_notes === 'object') {
          ctx.tweakNotes = parsed.tweak_notes;
        }
        if (Array.isArray(parsed.custom_videos)) {
          ctx.customRecipes = parsed.custom_videos;
        }
        ctx.onStateMutated(tx(ctx.lang, '已恢复厨房备份数据！', 'Restored kitchen backup!'));
      } catch {
        ctx.onStateMutated(tx(ctx.lang, '备份文件格式无效', 'Invalid backup JSON file'));
      }
    };
    reader.readAsText(file);
  });

  const editor = container.querySelector<HTMLTextAreaElement>('#receiptJsonEditor');
  editor?.addEventListener('input', () => {
    draftReceiptText = editor.value;
  });

  container.querySelector('#loadSampleTjBtn')?.addEventListener('click', () => {
    draftReceiptText = JSON.stringify(ctx.sampleLiveReceipt, null, 2);
    if (editor) editor.value = draftReceiptText;
  });

  container.querySelector('#loadSampleCostcoBtn')?.addEventListener('click', () => {
    draftReceiptText = JSON.stringify(buildSampleCostcoPayload(), null, 2);
    if (editor) editor.value = draftReceiptText;
  });

  container.querySelector('#loadSampleCancelBtn')?.addEventListener('click', () => {
    draftReceiptText = JSON.stringify(buildSampleCancelledPayload(), null, 2);
    if (editor) editor.value = draftReceiptText;
  });

  container.querySelector('#runBridgeImportBtn')?.addEventListener('click', () => {
    const raw = editor ? editor.value : draftReceiptText;
    draftReceiptText = raw;
    const result = ingestReceiptPayloadInBrowser(ctx.state, raw, ctx.whitelist);
    ctx.lastBridgeResult = result;
    if (!result.ok) {
      ctx.onStateMutated(result.error);
    } else if (result.added_items > 0) {
      ctx.onStateMutated(
        tx(
          ctx.lang,
          `已同步 ${result.added_items} 样食材 · 冷冻救急 ${result.waterline_before} -> ${result.waterline_after} 顿`,
          `Imported ${result.added_items} items · Freezer backups ${result.waterline_before} -> ${result.waterline_after}`
        )
      );
    } else {
      ctx.onStateMutated(
        tx(
          ctx.lang,
          `重复小票已跳过（${result.skipped_duplicates} 行未重复入库）`,
          `Idempotent replay: ${result.skipped_duplicates} duplicate lines skipped`
        )
      );
    }
  });
}
