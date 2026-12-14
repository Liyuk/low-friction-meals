// Tab 4: home-ledger-harness Receipt Bridge — Live Idempotent JSON Importer + Audit Log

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
        notes: 'Costco 大包装鸡腿肉 + 有机鸡蛋 + 蓝莓补货',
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

function renderLedgerBridgeTab(container: HTMLElement, ctx: AppContext): void {
  if (!draftReceiptText) {
    draftReceiptText = JSON.stringify(ctx.sampleLiveReceipt, null, 2);
  }

  const res = ctx.lastBridgeResult;
  let resultHtml = '';
  if (res) {
    if (!res.ok) {
      resultHtml = `
        <div class="panel" style="border-left:4px solid var(--red);background:var(--red-soft);">
          <h3 class="panel-title" style="color:var(--red)">Schema / Reconciliation Rejected</h3>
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
            <td><strong>${escapeHtml(ev.name_en)}</strong></td>
            <td><span class="badge ${ev.tier === 1 ? 'b-purple' : ev.tier === 2 ? 'b-blue' : 'b-amber'}">Tier ${ev.tier}</span></td>
            <td class="mono">+${ev.servings_added} srv</td>
            <td class="mono">${fmtUsd(ev.unit_cost_usd)}/srv</td>
          </tr>
        `
        )
        .join('');

      const dedupBanner =
        res.added_items === 0 && res.skipped_duplicates > 0
          ? `<span class="badge b-green">Idempotent Replay Confirmed: ${res.skipped_duplicates} duplicate lines skipped</span>`
          : `<span class="badge b-blue">+${res.added_items} items ingested · ${res.skipped_duplicates} dup skipped · ${res.skipped_non_grocery} non-grocery ignored</span>`;

      resultHtml = `
        <div class="panel" style="border-left:4px solid var(--green);">
          <div class="panel-head">
            <div>
              <h3 class="panel-title">Bridge Execution Result</h3>
              <p class="panel-sub">Tier-1 Zero-Thought Waterline: <strong class="mono">${res.waterline_before} &rarr; ${res.waterline_after} meals</strong></p>
            </div>
            ${dedupBanner}
          </div>
          ${
            res.applied_events.length
              ? `<div class="table-wrap"><table><thead><tr><th>(receipt_id, line_idx)</th><th>Store</th><th>Mapped Item</th><th>Tier</th><th>Stock Delta</th><th>Unit Cost</th></tr></thead><tbody>${eventRows}</tbody></table></div>`
              : `<p style="font-size:13px;color:var(--muted);margin:0;">No new pantry lines modified (duplicates or non-grocery/cancelled slips safely skipped).</p>`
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
        <td class="mono">${rec.line_indices.length} lines</td>
        <td class="mono">${rec.items_added} mapped</td>
        <td><span class="badge b-green">$0.00 Reconciled</span></td>
      </tr>
    `
    )
    .join('');

  container.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h3 class="panel-title">home-ledger-harness Live Receipt Bridge</h3>
          <p class="panel-sub">100% compatible with <code>schemas/receipt.schema.json</code> &amp; <code>whitelist_prices.json</code> — enforces <code>$0.00</code> reconciliation and <code>(receipt_id, line_idx)</code> idempotency.</p>
        </div>
        <span class="badge b-blue mono">${ctx.state.ingested_receipts.length} receipts tracked</span>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <button type="button" class="btn-secondary" id="loadSampleTjBtn">Load Sample TJ's Restock (Boosts Tier-1 3 &rarr; 9)</button>
        <button type="button" class="btn-secondary" id="loadSampleCostcoBtn">Load Sample Costco Protein Receipt</button>
        <button type="button" class="btn-secondary" id="loadSampleCancelBtn">Load Cancelled Slip (Verify Skip)</button>
        <button type="button" class="btn-primary" id="runBridgeImportBtn" style="width:auto;padding:7px 16px;">Run Idempotent Import</button>
      </div>

      <textarea id="receiptJsonEditor" class="json-editor" aria-label="home-ledger-harness receipt JSON payload">${escapeHtml(draftReceiptText)}</textarea>
    </div>

    ${resultHtml}

    <div class="panel">
      <div class="panel-head">
        <div>
          <h3 class="panel-title">Ingested Receipt Provenance Ledger</h3>
          <p class="panel-sub">Re-importing any tracked <code>(receipt_id, line_idx)</code> is a guaranteed no-op.</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Receipt ID</th>
              <th>Date</th>
              <th>Canonical Store</th>
              <th>Lines Checked</th>
              <th>Kitchen Items Mapped</th>
              <th>Gate Status</th>
            </tr>
          </thead>
          <tbody>${ingestedRows}</tbody>
        </table>
      </div>
    </div>
  `;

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
      ctx.onStateMutated(`Imported ${result.added_items} items · Waterline ${result.waterline_before} -> ${result.waterline_after}`);
    } else {
      ctx.onStateMutated(`Idempotent replay: ${result.skipped_duplicates} duplicate lines skipped`);
    }
  });
}
