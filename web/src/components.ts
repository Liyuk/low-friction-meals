// Shared formatting, HTML escaping, and zero-CDN inline SVG visualizations

function escapeHtml(raw: string | number | null | undefined): string {
  const s = String(raw ?? '');
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtUsd(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—';
  return '$' + amount.toFixed(2);
}

function fmtPriceUnit(price: number | null | undefined, unit: string | null | undefined): string {
  if (price === null || price === undefined || Number.isNaN(price)) return 'Best-buy anchor';
  const cleanUnit = String(unit ?? '').replace(/^\$\/?/, '').trim();
  return cleanUnit ? `${fmtUsd(price)} / ${cleanUnit}` : fmtUsd(price);
}

function archetypeBadge(arch: Archetype): { label: string; cls: string } {
  switch (arch) {
    case 'freezer_rescue':
      return { label: 'Freezer Rescue · 冷冻兜底', cls: 'b-purple' };
    case 'one_pot':
      return { label: 'One-Pot · 一锅完成', cls: 'b-blue' };
    case 'base_plus_topping':
      return { label: 'Base + Topping · 主食加配料', cls: 'b-green' };
    case 'fridge_sweep':
      return { label: 'Fridge Sweep · 剩余清理', cls: 'b-amber' };
  }
}

function urgencyBadge(urgency: string, daysLeft: number | null): string {
  if (urgency === 'out') return '<span class="badge b-red">Out</span>';
  if (urgency === 'urgent') {
    const label = daysLeft !== null ? (daysLeft <= 0 ? 'Use today!' : `${daysLeft}d left`) : 'Urgent';
    return `<span class="badge b-red">! ${escapeHtml(label)}</span>`;
  }
  if (urgency === 'watch') {
    return `<span class="badge b-amber">${escapeHtml(daysLeft ?? 3)}d left</span>`;
  }
  if (urgency === 'long_shelf') {
    return '<span class="badge b-gray">Shelf / Freezer</span>';
  }
  return `<span class="badge b-green">${daysLeft !== null ? `${daysLeft}d fresh` : 'Fresh'}</span>`;
}

function renderWaterlineSvg(history: WaterlineHistoryPoint[]): string {
  if (!history.length) return '';
  const w = 620;
  const h = 148;
  const padL = 32;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const maxY = Math.max(8, ...history.map((p) => Math.max(p.zero_thought_meals, p.waterline + 2)));
  const waterlineY = padT + innerH - (history[0].waterline / maxY) * innerH;

  const pts = history.map((p, idx) => {
    const x = padL + (history.length === 1 ? innerW / 2 : (idx / (history.length - 1)) * innerW);
    const y = padT + innerH - (p.zero_thought_meals / maxY) * innerH;
    return { x, y, p };
  });

  const polyline = pts.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');
  const dots = pts
    .map((pt) => {
      const below = pt.p.zero_thought_meals < pt.p.waterline;
      const fill = below ? '#b91c1c' : '#047857';
      return `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="3.2" fill="${fill}"><title>${escapeHtml(pt.p.date)}: ${pt.p.zero_thought_meals} Tier-1 meals</title></circle>`;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="28-day Tier 1 zero-thought waterline trajectory">
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + innerH}" stroke="var(--border)" />
      <line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="var(--border)" />
      <line x1="${padL}" y1="${waterlineY.toFixed(1)}" x2="${w - padR}" y2="${waterlineY.toFixed(1)}" stroke="#d97706" stroke-dasharray="5 4" stroke-width="1.5" />
      <text x="${padL + 6}" y="${(waterlineY - 5).toFixed(1)}" font-size="10.5" font-weight="700" fill="#b45309">Waterline (${history[0].waterline} meals)</text>
      <polyline fill="none" stroke="var(--primary)" stroke-width="2.2" points="${polyline}" />
      ${dots}
      <text x="${padL}" y="${h - 6}" font-size="10.5" fill="var(--muted)">${escapeHtml(history[0].date)}</text>
      <text x="${w - padR}" y="${h - 6}" text-anchor="end" font-size="10.5" fill="var(--muted)">${escapeHtml(history[history.length - 1].date)}</text>
      <text x="6" y="${padT + 8}" font-size="10.5" fill="var(--muted)">${maxY}</text>
      <text x="10" y="${padT + innerH}" font-size="10.5" fill="var(--muted)">0</text>
    </svg>
  `;
}

function renderCostDeltaSvg(avgHome: number, takeoutBaseline: number): string {
  const maxVal = Math.max(takeoutBaseline, avgHome, 25);
  const homePct = Math.round((avgHome / maxVal) * 100);
  const takePct = Math.round((takeoutBaseline / maxVal) * 100);
  return `
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
      <div>
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:3px;">
          <span>Home Modular Meal (receipt avg)</span>
          <span class="mono" style="color:var(--green)">${fmtUsd(avgHome)} / meal</span>
        </div>
        <div class="meter-bar" style="height:12px;"><div class="meter-fill" style="width:${homePct}%;"></div></div>
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:3px;">
          <span>Seattle Takeout Baseline</span>
          <span class="mono" style="color:var(--amber)">${fmtUsd(takeoutBaseline)} / meal</span>
        </div>
        <div class="meter-bar" style="height:12px;"><div class="meter-fill warn" style="width:${takePct}%;"></div></div>
      </div>
    </div>
  `;
}
