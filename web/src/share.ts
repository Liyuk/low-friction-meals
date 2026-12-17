// Zero-Backend Viral Engine: Two-Player #menu= Partner Vote + 3:4 Native Canvas PNG Poster Generator

function utf8ToBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToUtf8(b64url: string): string {
  const padLen = (4 - (b64url.length % 4)) % 4;
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function encodePartnerMenuHash(payload: PartnerMenuPayload): string {
  return '#menu=' + utf8ToBase64Url(JSON.stringify(payload));
}

function decodePartnerMenuFromHash(hashStr: string): PartnerMenuPayload | null {
  if (!hashStr || !hashStr.startsWith('#menu=')) return null;
  try {
    const raw = hashStr.slice(6);
    if (!raw) return null;
    const parsed = JSON.parse(base64UrlToUtf8(raw)) as Partial<PartnerMenuPayload>;
    if (parsed.v !== 1 || !Array.isArray(parsed.r) || !parsed.r.length) return null;
    return {
      v: 1,
      l: parsed.l === 'en' ? 'en' : 'zh',
      m: typeof parsed.m === 'string' ? parsed.m : 'exhausted_10m',
      p: typeof parsed.p === 'number' ? parsed.p : 1,
      r: parsed.r.slice(0, 3).map(String),
      n: typeof parsed.n === 'string' && parsed.n.trim() ? parsed.n.trim() : undefined,
      f: typeof parsed.f === 'string' && parsed.f.trim() ? parsed.f.trim() : undefined,
    };
  } catch {
    return null;
  }
}

function buildPartnerInviteUrl(ctx: AppContext, recipeIds: string[], fromName?: string, noteText?: string): string {
  const payload: PartnerMenuPayload = {
    v: 1,
    l: ctx.lang,
    m: ctx.mood,
    p: ctx.maxPans,
    r: recipeIds.slice(0, 3),
  };
  if (fromName && fromName.trim()) payload.f = fromName.trim();
  if (noteText && noteText.trim()) payload.n = noteText.trim();
  const base = window.location.href.split('#')[0].split('?')[0];
  return `${base}${encodePartnerMenuHash(payload)}`;
}

function buildWeChatInviteText(
  ctx: AppContext,
  recipes: VideoRecipe[],
  url: string,
  fromName?: string,
  noteText?: string
): string {
  const senderPrefix = fromName?.trim()
    ? tx(ctx.lang, `${fromName.trim()} 发起今晚点菜：`, `${fromName.trim()} asks: What's for dinner?`)
    : tx(ctx.lang, '🍽️ 今晚吃啥？你来翻牌！', "🍽️ Tonight's Dinner — You Pick!");

  const dishLines = recipes
    .slice(0, 3)
    .map((r, idx) => {
      const title = tx(ctx.lang, r.title_zh, r.title_en);
      const creator = tx(ctx.lang, r.creator_zh, r.creator_en);
      const mins = tx(ctx.lang, `${r.total_minutes}分钟`, `${r.total_minutes}m`);
      const pans = tx(ctx.lang, `${r.pans_required}口锅`, `${r.pans_required} pan`);
      return `${idx + 1}. ${title}（${creator} · ${mins} · ${pans}）`;
    })
    .join('\n');

  const noteLine = noteText?.trim()
    ? tx(ctx.lang, `\n📝 附言：${noteText.trim()}`, `\n📝 Note: ${noteText.trim()}`)
    : '';

  const tail = tx(
    ctx.lang,
    `\n点开直接选 👇\n${url}`,
    `\nTap to vote 👇\n${url}`
  );

  return `${senderPrefix}\n${dishLines}${noteLine}${tail}`;
}

function closeShareModals(): void {
  const shareModal = document.getElementById('shareMenuModal');
  if (shareModal) shareModal.remove();
  const cardModal = document.getElementById('shareCardModal');
  if (cardModal) cardModal.remove();
}

function fallbackExecCopy(text: string): void {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
  } catch {
    // ignore
  }
  ta.remove();
}

function copyTextWithFallback(text: string): void {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => {
      fallbackExecCopy(text);
    });
    return;
  }
  fallbackExecCopy(text);
}

function openShareMenuModal(ctx: AppContext, candidateIds?: string[]): void {
  closeShareModals();
  const picks = pickTonightVideosInBrowser(ctx);
  const allRecipes = getAllVideoRecipes(ctx);
  const targetRecipes: VideoRecipe[] = (
    candidateIds && candidateIds.length
      ? candidateIds.map((id) => allRecipes.find((r) => r.recipe_id === id)).filter((r): r is VideoRecipe => Boolean(r))
      : picks.map((p) => p.recipe)
  ).slice(0, 3);

  const fallbackRecipes = targetRecipes.length ? targetRecipes : allRecipes.slice(0, 3);
  const ids = fallbackRecipes.map((r) => r.recipe_id);

  const modal = document.createElement('div');
  modal.id = 'shareMenuModal';
  modal.className = 'modal-backdrop';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = `
    <div class="modal-card">
      <div class="modal-head">
        <div>
          <h3 class="modal-title">📤 ${tx(ctx.lang, '甩给 TA 选今晚吃啥', 'Share Menu for Partner Vote')}</h3>
          <p class="modal-sub">${tx(
            ctx.lang,
            `已打包这 ${fallbackRecipes.length} 道候选菜，对方点开链接就能直接翻牌，零登录零服务器。`,
            `Packs these ${fallbackRecipes.length} dishes into a single link — no login or backend needed.`
          )}</p>
        </div>
        <button type="button" class="modal-close-btn" id="closeShareMenuModalBtn" aria-label="Close">&times;</button>
      </div>

      <div class="share-preview-pills">
        ${fallbackRecipes
          .map(
            (r) =>
              `<span class="badge b-amber">${escapeHtml(tx(ctx.lang, r.title_zh, r.title_en))} · ${escapeHtml(
                tx(ctx.lang, r.creator_zh, r.creator_en)
              )}</span>`
          )
          .join('')}
      </div>

      <div class="form-grid-2" style="margin-top:10px;">
        <label class="form-field">
          <span>${tx(ctx.lang, '你的称呼（可选）', 'Your Name (Optional)')}</span>
          <input type="text" id="shareFromInput" class="text-input" placeholder="${escapeHtml(tx(ctx.lang, '例如：小李 / 室友', 'e.g. Alex'))}" />
        </label>
        <label class="form-field">
          <span>${tx(ctx.lang, '顺手带句话（可选）', 'Short Note (Optional)')}</span>
          <input type="text" id="shareNoteInput" class="text-input" placeholder="${escapeHtml(tx(ctx.lang, '例如：下班路上买？', 'e.g. Grab missing item on the way home?'))}" />
        </label>
      </div>

      <div class="share-text-preview-wrap">
        <label class="form-field">
          <span>${tx(ctx.lang, '微信 / 短信可直接粘贴的话术预览', 'Ready-to-paste Invite Preview')}</span>
          <textarea id="shareInviteTextarea" class="text-input" rows="5" readonly></textarea>
        </label>
      </div>

      <div class="modal-actions-row">
        <button type="button" class="btn-primary" id="copyWechatInviteBtn" style="width:auto;flex:1;">
          💬 ${tx(ctx.lang, '复制邀请文案 + 链接（发微信）', 'Copy Invite + Link')}
        </button>
        <button type="button" class="btn-secondary" id="copyShareUrlOnlyBtn">
          🔗 ${tx(ctx.lang, '仅复制链接', 'Copy URL')}
        </button>
        <button type="button" class="btn-secondary" id="previewPartnerMenuBtn">
          👀 ${tx(ctx.lang, '预览 TA 打开的样子', 'Preview Partner View')}
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const fromInput = modal.querySelector<HTMLInputElement>('#shareFromInput');
  const noteInput = modal.querySelector<HTMLInputElement>('#shareNoteInput');
  const previewTa = modal.querySelector<HTMLTextAreaElement>('#shareInviteTextarea');

  const refreshPreview = (): { url: string; text: string } => {
    const fromVal = fromInput?.value || '';
    const noteVal = noteInput?.value || '';
    const url = buildPartnerInviteUrl(ctx, ids, fromVal, noteVal);
    const text = buildWeChatInviteText(ctx, fallbackRecipes, url, fromVal, noteVal);
    if (previewTa) previewTa.value = text;
    return { url, text };
  };

  refreshPreview();
  fromInput?.addEventListener('input', refreshPreview);
  noteInput?.addEventListener('input', refreshPreview);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeShareModals();
  });
  modal.querySelector('#closeShareMenuModalBtn')?.addEventListener('click', closeShareModals);

  modal.querySelector('#copyWechatInviteBtn')?.addEventListener('click', () => {
    const { text } = refreshPreview();
    copyTextWithFallback(text);
    ctx.onStateMutated(tx(ctx.lang, '已复制微信点菜邀请，去粘贴给 TA 吧！', 'Copied invite message & link!'));
    closeShareModals();
  });

  modal.querySelector('#copyShareUrlOnlyBtn')?.addEventListener('click', () => {
    const { url } = refreshPreview();
    copyTextWithFallback(url);
    ctx.onStateMutated(tx(ctx.lang, '已复制点菜链接！', 'Copied partner vote URL!'));
  });

  modal.querySelector('#previewPartnerMenuBtn')?.addEventListener('click', () => {
    const fromVal = fromInput?.value || '';
    const noteVal = noteInput?.value || '';
    const payload: PartnerMenuPayload = {
      v: 1,
      l: ctx.lang,
      m: ctx.mood,
      p: ctx.maxPans,
      r: ids,
      f: fromVal.trim() || undefined,
      n: noteVal.trim() || undefined,
    };
    window.location.hash = encodePartnerMenuHash(payload);
    ctx.partnerMenu = payload;
    closeShareModals();
    ctx.onStateMutated();
  });
}

function renderPartnerVoteView(container: HTMLElement, ctx: AppContext): void {
  const pm = ctx.partnerMenu;
  if (!pm) return;
  const allRecipes = getAllVideoRecipes(ctx);
  const candidates = pm.r
    .map((id) => allRecipes.find((r) => r.recipe_id === id))
    .filter((r): r is VideoRecipe => Boolean(r));

  const lang = pm.l || ctx.lang;
  const senderLabel = pm.f
    ? tx(lang, `来自 ${pm.f} 的今晚点菜邀请`, `Dinner invite from ${pm.f}`)
    : tx(lang, '今晚吃啥 · 两人点菜模式', "Tonight's Dinner · Partner Vote");

  const bannerHtml = `
    <section class="partner-banner">
      <div class="partner-banner-main">
        <div class="partner-badge">🍽️ ${tx(lang, '今晚点菜', 'Partner Vote')}</div>
        <h2 class="partner-heading">${escapeHtml(senderLabel)}</h2>
        ${
          pm.n
            ? `<p class="partner-note">📝 ${escapeHtml(pm.n)}</p>`
            : `<p class="partner-note">${tx(
                lang,
                '从下面挑 1 道最想吃的，点按钮就能一键复制回执发回去！',
                'Pick your favorite below and tap the button to copy your reply!'
              )}</p>`
        }
      </div>
      <div class="partner-banner-actions">
        <button type="button" class="btn-secondary" id="exitPartnerModeBtn">
          ${tx(lang, '我也要配我家冰箱 →', 'Build My Own Fridge →')}
        </button>
      </div>
    </section>
  `;

  const cardsHtml = candidates.length
    ? `<div class="picks-grid">${candidates
        .map((recipe, idx) => {
          const match = matchRecipeToFridgeInBrowser(recipe, ctx);
          const title = tx(lang, recipe.title_zh, recipe.title_en);
          const creator = tx(lang, recipe.creator_zh, recipe.creator_en);
          const pitfall = tx(lang, recipe.pitfall_zh, recipe.pitfall_en);
          const missingText = match.missing_ingredients
            .map((m) => tx(lang, m.name_zh, m.name_en))
            .join('、');

          const ingChips = recipe.core_ingredients
            .map((tok) => {
              const info = ctx.ingredientCatalog[tok];
              const label = info ? tx(lang, info.zh, info.en) : tok;
              return `<span class="ing-chip is-have">${escapeHtml(label)}</span>`;
            })
            .join('');

          return `
            <article class="pick-card ${idx === 0 ? 'top-pick' : ''}" data-creator="${escapeHtml(recipe.creator_id)}">
              <div>
                <div class="card-top-row">
                  <div class="badge-row">
                    <span class="creator-pill ${creatorBadgeCls(recipe.creator_id)}">${escapeHtml(creator)}</span>
                    <span class="badge b-gray">${recipe.total_minutes} ${tx(lang, '分钟', 'min')}</span>
                    <span class="badge b-gray">${escapeHtml(panLabel(recipe.pans_required, lang))}</span>
                  </div>
                </div>
                <h3 class="pick-title">${idx + 1}. ${escapeHtml(title)}</h3>
                <div class="ing-chip-row">${ingChips}</div>
                ${
                  missingText
                    ? `<div class="sub-hint">🛒 ${tx(lang, '可能需要顺路带：', 'May need to grab: ')}${escapeHtml(missingText)}</div>`
                    : ''
                }
                ${
                  pitfall
                    ? `<div class="pitfall-box">💡 <strong>${tx(lang, '防翻车：', 'Tip: ')}</strong>${escapeHtml(pitfall)}</div>`
                    : ''
                }
              </div>
              <div class="card-footer-stack">
                <a class="btn-video" href="${escapeHtml(recipe.video_url)}" target="_blank" rel="noopener noreferrer">
                  ▶ ${tx(lang, '先看一眼视频', 'Watch Video')}
                </a>
                <button type="button" class="btn-primary" data-partner-vote="${escapeHtml(recipe.recipe_id)}">
                  ✓ ${tx(lang, '就吃这道！复制回执发给 TA', 'Vote This! Copy Reply')}
                </button>
              </div>
            </article>
          `;
        })
        .join('')}</div>`
    : `<div class="panel"><h3 class="panel-title">${tx(lang, '链接里没有找到菜谱', 'No recipes found in link')}</h3></div>`;

  container.innerHTML = bannerHtml + cardsHtml;

  container.querySelector('#exitPartnerModeBtn')?.addEventListener('click', () => {
    window.history.replaceState({}, '', window.location.pathname + window.location.search);
    ctx.partnerMenu = null;
    ctx.onStateMutated();
  });

  container.querySelectorAll<HTMLButtonElement>('button[data-partner-vote]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rid = btn.getAttribute('data-partner-vote');
      const recipe = candidates.find((r) => r.recipe_id === rid);
      if (!recipe) return;
      const match = matchRecipeToFridgeInBrowser(recipe, ctx);
      const title = tx(lang, recipe.title_zh, recipe.title_en);
      const creator = tx(lang, recipe.creator_zh, recipe.creator_en);
      const missingNames = match.missing_ingredients.map((m) => tx(lang, m.name_zh, m.name_en)).join('、');

      const reply =
        lang === 'zh'
          ? `✅ 今晚翻牌【${title}（${creator}）】！${recipe.total_minutes}分钟·${recipe.pans_required}口锅${
              missingNames ? `，记得顺路带：${missingNames} 🛒` : '，家里食材齐了！'
            }`
          : `✅ Voted for 【${title} (${creator})】! ${recipe.total_minutes}m · ${recipe.pans_required} pan${
              missingNames ? `, grab on the way: ${missingNames} 🛒` : ' — all ingredients ready!'
            }`;

      copyTextWithFallback(reply);
      ctx.onStateMutated(tx(lang, '已复制点菜回执！直接去微信粘贴发给 TA', 'Copied vote reply! Paste it in chat.'));
    });
  });
}

// ============================================================================
// Native HTML5 <canvas> 3:4 Vertical PNG Card Generator (1080 x 1440)
// ============================================================================

function wrapCanvasText(
  ctx2d: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === '\n') {
      if (current) lines.push(current);
      current = '';
      continue;
    }
    const testLine = current + ch;
    if (ctx2d.measureText(testLine).width > maxWidth && current.length > 0) {
      // Try breaking at last space for Latin text
      const lastSpace = current.lastIndexOf(' ');
      if (lastSpace > 4 && /[a-zA-Z0-9]/.test(ch)) {
        lines.push(current.slice(0, lastSpace));
        current = current.slice(lastSpace + 1) + ch;
      } else {
        lines.push(current);
        current = ch;
      }
    } else {
      current = testLine;
    }
  }
  if (current) lines.push(current);
  // Avoid 1-2 character orphan wraps (e.g., "合。") on the final line
  if (lines.length >= 2) {
    const last = lines[lines.length - 1];
    const prev = lines[lines.length - 2];
    if (last.length <= 2 && prev.length > 6 && !/[a-zA-Z0-9]$/.test(prev)) {
      lines[lines.length - 2] = prev.slice(0, -1);
      lines[lines.length - 1] = prev.slice(-1) + last;
    }
  }
  return lines;
}

function drawRoundedRect(
  ctx2d: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx2d.beginPath();
  ctx2d.moveTo(x + r, y);
  ctx2d.lineTo(x + w - r, y);
  ctx2d.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx2d.lineTo(x + w, y + h - r);
  ctx2d.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx2d.lineTo(x + r, y + h);
  ctx2d.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx2d.lineTo(x, y + r);
  ctx2d.quadraticCurveTo(x, y, x + r, y);
  ctx2d.closePath();
}

function generateShareCardDataUrl(
  ctx: AppContext,
  mode: 'tonight' | 'single' | 'top',
  recipes: VideoRecipe[]
): string {
  const W = 1080;
  const H = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) return '';

  const fontStack =
    '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", -apple-system, BlinkMacSystemFont, sans-serif';
  const lang = ctx.lang;
  const list = recipes.slice(0, 3);

  // Background
  c.fillStyle = '#FAF6F0';
  c.fillRect(0, 0, W, H);

  // Subtle decorative top band
  c.fillStyle = '#F2E8DC';
  c.fillRect(0, 0, W, 18);

  // Terracotta pill badge
  const badgeText =
    mode === 'top'
      ? tx(lang, '我的下班保命菜谱 TOP 榜', 'MY WEEKNIGHT SURVIVAL MENU')
      : tx(lang, '今日翻牌菜单卡', "TONIGHT'S DINNER CARD");
  c.font = `700 26px ${fontStack}`;
  const badgeW = Math.min(540, c.measureText(badgeText).width + 64);
  drawRoundedRect(c, 72, 68, badgeW, 56, 28);
  c.fillStyle = '#C85A28';
  c.fill();

  c.fillStyle = '#FFFFFF';
  c.textBaseline = 'middle';
  c.fillText(badgeText, 104, 96);

  // Date & stamp on top right
  const todayStr = new Date().toISOString().slice(0, 10);
  c.font = `600 24px ${fontStack}`;
  c.fillStyle = '#7A6F64';
  c.textAlign = 'right';
  c.fillText(todayStr, W - 72, 96);
  c.textAlign = 'left';

  // Main Poster Title
  c.fillStyle = '#231F1B';
  c.font = `800 54px ${fontStack}`;
  const heroTitle =
    mode === 'top'
      ? tx(lang, '下班不纠结，直接照着做', 'No-Stress Weeknight Favorites')
      : list.length === 1
        ? tx(lang, list[0].title_zh, list[0].title_en)
        : tx(lang, '今晚吃啥 · 冰箱现配菜单', "Tonight's Fridge-Matched Picks");
  const titleLines = wrapCanvasText(c, heroTitle, W - 144).slice(0, 2);
  let cursorY = 175;
  for (const tl of titleLines) {
    c.fillText(tl, 72, cursorY);
    cursorY += 66;
  }

  // Subtitle / Stamp
  c.font = `600 26px ${fontStack}`;
  c.fillStyle = '#6E645A';
  const stampText =
    mode === 'top'
      ? tx(lang, '少洗锅 · 零翻车 · 全部来自你收藏的做菜视频', 'Low cleanup · Tested tweaks · From your saved videos')
      : tx(
          lang,
          `${moodLabel(ctx.mood, lang)} · ${panLabel(ctx.maxPans, lang)} · 自动避开买一堆新菜`,
          `${moodLabel(ctx.mood, lang)} · ${panLabel(ctx.maxPans, lang)} · Fridge-matched`
        );
  c.fillText(stampText, 72, cursorY + 12);
  cursorY += 64;

  // Dish Cards Area
  const areaBottom = H - 175;
  const availableH = areaBottom - cursorY;
  const count = Math.max(1, list.length);
  const gap = 26;
  const cardH = Math.floor((availableH - gap * (count - 1)) / count);

  list.forEach((recipe, idx) => {
    const cardY = cursorY + idx * (cardH + gap);
    const cardX = 72;
    const cardW = W - 144;

    // Subtle shadow
    drawRoundedRect(c, cardX, cardY + 6, cardW, cardH, 24);
    c.fillStyle = 'rgba(35, 31, 27, 0.06)';
    c.fill();

    // Card surface
    drawRoundedRect(c, cardX, cardY, cardW, cardH, 24);
    c.fillStyle = '#FFFDF9';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = idx === 0 ? '#C85A28' : '#E8DFD3';
    c.stroke();

    // Left accent stripe
    drawRoundedRect(c, cardX + 20, cardY + 24, 8, cardH - 48, 4);
    c.fillStyle = idx === 0 ? '#C85A28' : '#2F7A4F';
    c.fill();

    const innerX = cardX + 48;
    const innerW = cardW - 80;
    let y = cardY + 44;

    // Creator + Time + Pans pill line
    const creator = tx(lang, recipe.creator_zh, recipe.creator_en);
    const metaLine = `${idx + 1}. ${creator}  ·  ${recipe.total_minutes} ${tx(lang, '分钟', 'min')}  ·  ${panLabel(
      recipe.pans_required,
      lang
    )}`;
    c.font = `700 24px ${fontStack}`;
    c.fillStyle = '#C85A28';
    c.fillText(metaLine, innerX, y);
    y += 44;

    // Dish Title
    c.font = `800 36px ${fontStack}`;
    c.fillStyle = '#231F1B';
    const dTitle = tx(lang, recipe.title_zh, recipe.title_en);
    const dLines = wrapCanvasText(c, dTitle, innerW).slice(0, 1);
    c.fillText(dLines[0] || dTitle, innerX, y);
    y += 44;

    // Ingredients line
    const ingStr = recipe.core_ingredients
      .map((tok) => {
        const info = ctx.ingredientCatalog[tok];
        return info ? tx(lang, info.zh, info.en) : tok;
      })
      .join(' · ');
    c.font = `600 23px ${fontStack}`;
    c.fillStyle = '#2F7A4F';
    const ingLines = wrapCanvasText(c, `${tx(lang, '食材：', 'Items: ')}${ingStr}`, innerW).slice(0, 2);
    for (const il of ingLines) {
      c.fillText(il, innerX, y);
      y += 30;
    }
    y += 8;

    // Pitfall Tip + Tweak Note
    const pitfall = tx(lang, recipe.pitfall_zh, recipe.pitfall_en);
    const tweak = ctx.tweakNotes[recipe.recipe_id] || tx(lang, recipe.default_tweak_zh, recipe.default_tweak_en);
    const tipText = pitfall ? `💡 ${pitfall}` : '';
    if (tipText && y + 34 < cardY + cardH - 20) {
      c.font = `500 22px ${fontStack}`;
      c.fillStyle = '#5C5248';
      const tipLines = wrapCanvasText(c, tipText, innerW).slice(0, count === 1 ? 4 : 2);
      for (const tl of tipLines) {
        if (y + 26 < cardY + cardH - 20) {
          c.fillText(tl, innerX, y);
          y += 28;
        }
      }
      y += 2;
    }

    if (tweak && y + 30 < cardY + cardH - 16) {
      c.font = `600 21px ${fontStack}`;
      c.fillStyle = '#8C4A27';
      const twLines = wrapCanvasText(c, `📝 ${tweak}`, innerW).slice(0, count === 1 ? 3 : 1);
      for (const twl of twLines) {
        if (y + 24 < cardY + cardH - 16) {
          c.fillText(twl, innerX, y);
          y += 26;
        }
      }
    }
  });

  // Footer quote & watermark
  c.strokeStyle = '#E8DFD3';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(72, H - 140);
  c.lineTo(W - 72, H - 140);
  c.stroke();

  c.font = `600 24px ${fontStack}`;
  c.fillStyle = '#5C5248';
  c.fillText(
    tx(lang, '「做饭不是考试，今晚能少洗一口锅、吃口热饭就够了。」', '"Cooking is not a test — one warm meal & one pan is a win."'),
    72,
    H - 96
  );

  c.font = `700 22px ${fontStack}`;
  c.fillStyle = '#C85A28';
  c.fillText(
    tx(lang, '今晚吃啥 · liyuk.github.io/low-friction-meals', "Tonight's Dinner · liyuk.github.io/low-friction-meals"),
    72,
    H - 52
  );

  return canvas.toDataURL('image/png');
}

function openShareCardModal(
  ctx: AppContext,
  mode: 'tonight' | 'single' | 'top',
  recipes: VideoRecipe[]
): void {
  closeShareModals();
  const dataUrl = generateShareCardDataUrl(ctx, mode, recipes);
  const modal = document.createElement('div');
  modal.id = 'shareCardModal';
  modal.className = 'modal-backdrop';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = `
    <div class="modal-card modal-card-poster">
      <div class="modal-head">
        <div>
          <h3 class="modal-title">🖼️ ${
            mode === 'top'
              ? tx(ctx.lang, '我的下班保命菜谱 TOP 榜', 'My Weeknight Survival Menu')
              : tx(ctx.lang, '今日翻牌菜单卡 (3:4 高清图)', "Tonight's Dinner Card (3:4 PNG)")
          }</h3>
          <p class="modal-sub">${tx(
            ctx.lang,
            '纯本地浏览器生成，直接保存发朋友圈 / 小红书 / 微信群。',
            'Generated 100% locally in your browser — ready to save and share.'
          )}</p>
        </div>
        <button type="button" class="modal-close-btn" id="closeShareCardModalBtn" aria-label="Close">&times;</button>
      </div>

      <div class="poster-preview-wrap">
        <img id="shareCardPreviewImg" src="${dataUrl}" alt="${escapeHtml(tx(ctx.lang, '菜单分享卡片', 'Shareable menu card'))}" />
      </div>

      <div class="modal-actions-row" style="justify-content:space-between;align-items:center;">
        <span style="font-size:12px;color:var(--muted);">
          📱 ${tx(ctx.lang, '手机端可长按图片直接保存相册', 'Mobile: long-press image to save')}
        </span>
        <button type="button" class="btn-primary" id="downloadShareCardBtn" style="width:auto;padding:9px 18px;">
          ⬇ ${tx(ctx.lang, '保存高清图 (PNG)', 'Download PNG')}
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeShareModals();
  });
  modal.querySelector('#closeShareCardModalBtn')?.addEventListener('click', closeShareModals);
  modal.querySelector('#downloadShareCardBtn')?.addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `tonights-dinner-${mode}-${new Date().toISOString().slice(0, 10)}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    ctx.onStateMutated(tx(ctx.lang, '已导出高清菜单卡 PNG！', 'Downloaded PNG menu card!'));
  });
}
