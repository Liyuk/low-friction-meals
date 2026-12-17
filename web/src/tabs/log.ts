// Tab 4: 试做复盘本 / Cooking Log — Warm Human Cooking Journal & Weekly 5-Min Reflection

function renderLogTab(container: HTMLElement, ctx: AppContext): void {
  const homeLogs = ctx.logs.filter((l) => l.block_id !== 'low_spec_takeout');
  const takeoutCount = ctx.logs.filter((l) => l.block_id === 'low_spec_takeout').length;
  const avgHomeCost = homeLogs.length
    ? homeLogs.reduce((s, l) => s + l.est_meal_cost_usd, 0) / homeLogs.length
    : 0;
  const takeoutBase = ctx.config.takeout_baseline_usd || 22.5;
  const totalSaved = Math.max(0, (takeoutBase - avgHomeCost) * homeLogs.length);

  // Top repeated dishes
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
  const topDishes = Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const wastedList = ctx.logs.flatMap((l) => l.wasted_items.map((w) => ({ date: l.date, ...w })));

  const quickNoteForm = `
    <form class="panel" id="quickJournalForm">
      <div class="panel-head">
        <div>
          <h3 class="panel-title">📓 ${tx(ctx.lang, '试做复盘本 · 顺手记一笔手感', 'Cooking Log · Quick Journal Entry')}</h3>
          <p class="panel-sub">${tx(
            ctx.lang,
            '不用记卡路里，只记「今天照谁的视频做的、盐放多放少、锅好不好洗」——下次翻出来就能直接复用。',
            'No calorie math — just jot down what you made, how it tasted, and any seasoning tweaks for next time.'
          )}</p>
        </div>
        <span class="badge b-green mono">${homeLogs.length} ${tx(ctx.lang, '顿在家做', 'home meals')} · ${takeoutCount} ${tx(ctx.lang, '顿外卖休息', 'takeout')}</span>
      </div>
      <div class="journal-form-row">
        <input type="text" id="journalDishInput" class="text-input" required placeholder="${escapeHtml(tx(ctx.lang, '今天做了什么（如：照王刚做了番茄炒蛋）', 'What did you cook? (e.g. Chef Wang Tomato & Eggs)'))}" />
        <input type="text" id="journalNoteInput" class="text-input" placeholder="${escapeHtml(tx(ctx.lang, '手感笔记（如：少放半勺盐刚好 · 10分钟 · 1口锅）', 'Quick note (e.g. Half tsp less salt was spot on · 10m · 1 pan)'))}" />
        <select id="journalPansSelect" class="theme-select" aria-label="${escapeHtml(tx(ctx.lang, '洗了几口锅', 'Pans used'))}">
          <option value="0">${tx(ctx.lang, '0 锅', '0 pans')}</option>
          <option value="1" selected>${tx(ctx.lang, '1 口锅', '1 pan')}</option>
          <option value="2">${tx(ctx.lang, '2 口锅', '2 pans')}</option>
        </select>
        <button type="submit" class="btn-primary-sm">${tx(ctx.lang, '记进复盘本', 'Add Entry')}</button>
      </div>
    </form>
  `;

  const journalEntries = ctx.logs
    .slice()
    .reverse()
    .slice(0, 14)
    .map((log) => {
      const mmdd = log.date.slice(5);
      const isTakeout = log.block_id === 'low_spec_takeout';
      const title = tx(ctx.lang, log.block_name_zh, log.block_name_en);
      const creatorBadge = log.creator_zh
        ? `<span class="badge b-blue">${escapeHtml(tx(ctx.lang, log.creator_zh, log.creator_en || log.creator_zh))}</span>`
        : '';
      const timeBadge = log.total_minutes ? `<span class="badge b-gray">${log.total_minutes}${tx(ctx.lang, '分钟', 'm')}</span>` : '';
      const panBadge = `<span class="badge b-gray">${escapeHtml(panLabel(log.pans_used, ctx.lang))}</span>`;
      const noteText = log.friction_note || tx(ctx.lang, '顺手做完这一顿。', 'Cooked and logged cleanly.');

      return `
        <div class="journal-entry ${isTakeout ? 'is-takeout' : ''}">
          <div class="journal-date mono">${escapeHtml(mmdd)}</div>
          <div class="journal-body">
            <div class="journal-title-row">
              <strong>${escapeHtml(title)}</strong>
              ${creatorBadge}
              ${timeBadge}
              ${panBadge}
              <span class="mono" style="color:var(--muted);font-size:12px;">${fmtUsd(log.est_meal_cost_usd)}</span>
            </div>
            <div class="journal-note">${escapeHtml(noteText)}</div>
          </div>
        </div>
      `;
    })
    .join('');

  const retroSummaryHtml = `
    <div class="grid-2">
      <section class="panel">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">🗓️ ${tx(ctx.lang, '每周 5 分钟不内疚复盘', '5-Minute Weekly Check-In')}</h3>
            <p class="panel-sub">${tx(ctx.lang, '只看三件小事，买多放坏了就调小包装，不怪自己没毅力', 'Adjust pack sizes and habits — never blame willpower')}</p>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px;font-size:13px;">
          <div>
            <strong>1. ${tx(ctx.lang, '这段时间最常顺手做的菜：', 'Most repeated dishes:')}</strong>
            ${
              topDishes.length
                ? `<ul class="slot-list">
                    ${topDishes
                      .map(
                        (d) =>
                          `<li class="slot-item"><span>${escapeHtml(tx(ctx.lang, d.name_zh, d.name_en))}</span><span class="mono">${d.count}× · ${fmtUsd(d.avg)}</span></li>`
                      )
                      .join('')}
                  </ul>`
                : `<p style="margin:4px 0;color:var(--muted)">${tx(ctx.lang, '还没有做饭记录——在「今晚吃啥」或「灶台模式」点一次「做了这道菜」就会出现在这里。', 'No meals logged yet — tap Cooked It on any dish card to start your journal.')}</p>`
            }
          </div>

          <div>
            <strong>2. ${tx(ctx.lang, '哪样菜买多放坏了（下次改买小包装）：', 'What spoiled (fix pack size, not willpower):')}</strong>
            ${
              wastedList.length
                ? wastedList
                    .map(
                      (w) =>
                        `<div class="rescue-box" style="margin-top:6px;"><strong>${escapeHtml(w.date)} · ${escapeHtml(w.item_id)}:</strong> ${escapeHtml(w.note)}</div>`
                    )
                    .join('')
                : `<p style="margin:4px 0;color:var(--muted)">${tx(ctx.lang, '零浪费记录。', 'Zero wasted items logged.')}</p>`
            }
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">💰 ${tx(ctx.lang, '自己做饭 vs 点外卖对比', 'Home Cooking vs Takeout')}</h3>
            <p class="panel-sub">${tx(ctx.lang, '按真实超市小票单价折算的每顿花费', 'Calculated from real home-ledger-harness grocery prices')}</p>
          </div>
        </div>
        ${renderCostDeltaSvg(avgHomeCost, takeoutBase, ctx.lang)}
        <div style="margin-top:14px;padding:10px 12px;background:var(--surface-2);border-radius:8px;font-size:12.5px;">
          <strong>${tx(ctx.lang, '省钱小结：', 'Savings note:')}</strong>
          ${
            homeLogs.length
              ? tx(
                  ctx.lang,
                  `每自己做一顿平均省 <span class="mono" style="color:var(--green);font-weight:700">${fmtUsd(Math.max(0, takeoutBase - avgHomeCost))}</span>，目前一共约省下 <span class="mono" style="font-weight:700">${fmtUsd(totalSaved)}</span>。`,
                  `Each home meal saves <span class="mono" style="color:var(--green);font-weight:700">${fmtUsd(Math.max(0, takeoutBase - avgHomeCost))}</span> (~<span class="mono" style="font-weight:700">${fmtUsd(totalSaved)}</span> saved so far).`
                )
              : tx(ctx.lang, '做好第一顿饭后，这里会自动对比你每顿省下多少钱。', 'After logging your first home meal, savings vs takeout appear here automatically.')
          }
        </div>
      </section>
    </div>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h3 class="panel-title">📖 ${tx(ctx.lang, '最近试做流水账', 'Recent Cooking Journal')}</h3>
          <p class="panel-sub">${tx(ctx.lang, '按时间倒序展示最近 14 顿记录', 'Latest 14 meals in reverse chronological order')}</p>
        </div>
      </div>
      <div class="journal-list">${
        journalEntries || `<p style="margin:4px 0;color:var(--muted);font-size:13px;">${tx(ctx.lang, '空白厨房还没有做饭流水账，上面随时可以手记一笔。', 'No journal entries yet — add a quick note above anytime.')}</p>`
      }</div>
    </section>
  `;

  container.innerHTML = quickNoteForm + retroSummaryHtml;

  container.querySelector<HTMLFormElement>('#quickJournalForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const dish = (container.querySelector<HTMLInputElement>('#journalDishInput')?.value || '').trim();
    const note = (container.querySelector<HTMLInputElement>('#journalNoteInput')?.value || '').trim();
    const pans = Number(container.querySelector<HTMLSelectElement>('#journalPansSelect')?.value || 1);
    if (!dish) return;
    ctx.logs.push({
      log_id: `log_journal_${ctx.logs.length + 1}`,
      date: ctx.state.as_of_date,
      meal_slot: 'dinner',
      block_id: 'custom_journal',
      block_name_en: dish,
      block_name_zh: dish,
      archetype: 'journal',
      energy_level: 'normal_15m',
      pans_used: pans,
      consumed_items: [],
      wasted_items: [],
      friction_note: note || tx(ctx.lang, '顺手记了一笔家常菜。', 'Logged home meal.'),
      prep_chain_created: null,
      is_low_spec_mode: false,
      est_meal_cost_usd: 3.5,
      total_minutes: 15,
    });
    ctx.onStateMutated(tx(ctx.lang, `已记入复盘本：「${dish}」`, `Added "${dish}" to cooking log`));
  });
}
