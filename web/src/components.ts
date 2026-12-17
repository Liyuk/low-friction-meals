// Shared formatting, bilingual helpers, HTML escaping, and zero-CDN inline SVG visualizations

function escapeHtml(raw: string | number | null | undefined): string {
  const s = String(raw ?? '');
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function tx(lang: Lang, zh: string, en: string): string {
  return lang === 'zh' ? zh : en;
}

function fmtUsd(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—';
  return '$' + amount.toFixed(2);
}

function fmtPriceUnit(price: number | null | undefined, unit: string | null | undefined): string {
  if (price === null || price === undefined || Number.isNaN(price)) return '—';
  const cleanUnit = String(unit ?? '').replace(/^\$\/?/, '').trim();
  return cleanUnit ? `${fmtUsd(price)} / ${cleanUnit}` : fmtUsd(price);
}

function moodLabel(mood: MoodTier, lang: Lang): string {
  if (mood === 'exhausted_10m') return tx(lang, '累瘫 10 分钟', 'Exhausted 10m');
  if (mood === 'normal_20m') return tx(lang, '正常 20 分钟', 'Normal 20m');
  return tx(lang, '周末认真做', 'Weekend 40m');
}

function panLabel(pans: number, lang: Lang): string {
  if (pans === 0) return tx(lang, '不用开火 0 锅', '0 pans');
  if (pans === 1) return tx(lang, '最多洗 1 口锅', '1 pan');
  return tx(lang, `${pans} 口锅`, `${pans} pans`);
}

function creatorBadgeCls(creatorId: string): string {
  switch (creatorId) {
    case 'wang':
      return 'c-wang';
    case 'gaojie':
      return 'c-gaojie';
    case 'laofangu':
      return 'c-laofangu';
    case 'cunlv':
      return 'c-cunlv';
    case 'kenji':
      return 'c-kenji';
    case 'amanda':
      return 'c-amanda';
    case 'suipo':
      return 'c-suipo';
    case 'meishitai':
      return 'c-meishitai';
    case 'shangshi':
      return 'c-shangshi';
    case 'tiantian':
      return 'c-tiantian';
    case 'homecook':
      return 'c-homecook';
    default:
      return 'c-custom';
  }
}

function groupBadgeLabel(groupId: IngredientGroupId | undefined, groups: IngredientGroupInfo[], lang: Lang): string {
  if (!groupId) return '';
  const g = groups.find((x) => x.group_id === groupId);
  if (!g) return groupId;
  return `${g.icon} ${tx(lang, g.name_zh, g.name_en)}`;
}

function formatBadgeLabel(formatId: DishFormatId | undefined, formats: DishFormatInfo[], lang: Lang): string {
  if (!formatId) return '';
  const f = formats.find((x) => x.format_id === formatId);
  if (!f) return formatId;
  return tx(lang, f.name_zh, f.name_en);
}

function urgencyBadge(urgency: string, daysLeft: number | null, lang: Lang): string {
  if (urgency === 'out') return `<span class="badge b-red">${tx(lang, '用完了', 'Out')}</span>`;
  if (urgency === 'urgent') {
    const label =
      daysLeft !== null
        ? daysLeft <= 0
          ? tx(lang, '今天快吃完!', 'Use today!')
          : tx(lang, `剩 ${daysLeft} 天`, `${daysLeft}d left`)
        : tx(lang, '快放坏了', 'Use soon');
    return `<span class="badge b-red">! ${escapeHtml(label)}</span>`;
  }
  if (urgency === 'watch') {
    const label = tx(lang, `剩 ${daysLeft ?? 3} 天`, `${daysLeft ?? 3}d left`);
    return `<span class="badge b-amber">${escapeHtml(label)}</span>`;
  }
  if (urgency === 'long_shelf') {
    return `<span class="badge b-gray">${tx(lang, '耐放/冷冻', 'Shelf / Freezer')}</span>`;
  }
  const freshLabel = daysLeft !== null ? tx(lang, `可放 ${daysLeft} 天`, `${daysLeft}d fresh`) : tx(lang, '新鲜', 'Fresh');
  return `<span class="badge b-green">${escapeHtml(freshLabel)}</span>`;
}

function renderWaterlineSvg(history: WaterlineHistoryPoint[], lang: Lang): string {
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
      const fill = below ? '#B4322A' : '#486B43';
      return `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="3.4" fill="${fill}"><title>${escapeHtml(pt.p.date)}: ${pt.p.zero_thought_meals}</title></circle>`;
    })
    .join('');

  const targetLabel = tx(lang, `建议常备 ${history[0].waterline} 顿`, `Keep ${history[0].waterline}+ freezer meals`);

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="${escapeHtml(tx(lang, '28天冷冻救急余量变化', '28-day freezer backup count'))}">
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + innerH}" stroke="var(--border)" />
      <line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="var(--border)" />
      <line x1="${padL}" y1="${waterlineY.toFixed(1)}" x2="${w - padR}" y2="${waterlineY.toFixed(1)}" stroke="#B46914" stroke-dasharray="5 4" stroke-width="1.5" />
      <text x="${padL + 6}" y="${(waterlineY - 5).toFixed(1)}" font-size="10.5" font-weight="700" fill="#B46914">${escapeHtml(targetLabel)}</text>
      <polyline fill="none" stroke="var(--primary)" stroke-width="2.2" points="${polyline}" />
      ${dots}
      <text x="${padL}" y="${h - 6}" font-size="10.5" fill="var(--muted)">${escapeHtml(history[0].date)}</text>
      <text x="${w - padR}" y="${h - 6}" text-anchor="end" font-size="10.5" fill="var(--muted)">${escapeHtml(history[history.length - 1].date)}</text>
      <text x="6" y="${padT + 8}" font-size="10.5" fill="var(--muted)">${maxY}</text>
      <text x="10" y="${padT + innerH}" font-size="10.5" fill="var(--muted)">0</text>
    </svg>
  `;
}

function renderCostDeltaSvg(avgHome: number, takeoutBaseline: number, lang: Lang): string {
  const maxVal = Math.max(takeoutBaseline, avgHome, 25);
  const homePct = Math.round((avgHome / maxVal) * 100);
  const takePct = Math.round((takeoutBaseline / maxVal) * 100);
  return `
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
      <div>
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:3px;">
          <span>${escapeHtml(tx(lang, '自己做饭每顿平均成本', 'Home-cooked meal avg'))}</span>
          <span class="mono" style="color:var(--green)">${fmtUsd(avgHome)} / ${tx(lang, '顿', 'meal')}</span>
        </div>
        <div class="meter-bar" style="height:12px;"><div class="meter-fill" style="width:${homePct}%;"></div></div>
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:3px;">
          <span>${escapeHtml(tx(lang, '平常点外卖基准价', 'Typical takeout meal'))}</span>
          <span class="mono" style="color:var(--amber)">${fmtUsd(takeoutBaseline)} / ${tx(lang, '顿', 'meal')}</span>
        </div>
        <div class="meter-bar" style="height:12px;"><div class="meter-fill warn" style="width:${takePct}%;"></div></div>
      </div>
    </div>
  `;
}

function renderIngredientTag(tok: string, match: RecipeFridgeMatch, ctx: AppContext): string {
  const info = ctx.ingredientCatalog[tok];
  const label = info ? tx(ctx.lang, info.zh, info.en) : tok;
  const isMissing = match.missing_ingredients.some((m) => m.token === tok);
  const isExpiring = match.expiring_hits.some((e) => e.token === tok);
  if (isMissing) {
    return `<span class="ing-chip is-missing">${tx(ctx.lang, '缺', 'Need')} · ${escapeHtml(label)}</span>`;
  }
  if (isExpiring) {
    return `<span class="ing-chip is-expiring">🔥 ${escapeHtml(label)}</span>`;
  }
  return `<span class="ing-chip is-have">✓ ${escapeHtml(label)}</span>`;
}
