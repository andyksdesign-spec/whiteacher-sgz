import { store, effectiveFaction, factionDisplay, encodeBuilderToQuery } from './store.js';
import { esc, renderFormationGrid, cropImgStyle } from './ui.js';

export function renderBuilderPage() {
  const { slots, formationId } = store.builder;
  const formation = store.formationMap.get(formationId) || store.formations[0];

  const activeGenerals = slots.map(sl => store.generalMap.get(sl.generalId)).filter(Boolean);

  // Faction & Troop counts
  const factionCounts = {};
  const troopCounts = {};
  activeGenerals.forEach(g => {
    const f = effectiveFaction(g);
    factionCounts[f] = (factionCounts[f] || 0) + 1;
    troopCounts[g.troop] = (troopCounts[g.troop] || 0) + 1;
  });

  const topFaction = Object.entries(factionCounts).sort((a, b) => b[1] - a[1])[0];
  const topTroop = Object.entries(troopCounts).sort((a, b) => b[1] - a[1])[0];

  let factionBonusText = '未觸發（需同陣營 ≥ 3 人）';
  if (topFaction && topFaction[1] >= 5) factionBonusText = `${topFaction[0]}國 5 人滿編（最高陣營加成）`;
  else if (topFaction && topFaction[1] === 4) factionBonusText = `${topFaction[0]}國 4 人（進階陣營加成）`;
  else if (topFaction && topFaction[1] === 3) factionBonusText = `${topFaction[0]}國 3 人（基礎陣營加成）`;

  let troopBonusText = '無同兵種加成（需同兵種 ≥ 3 人）';
  if (topTroop && topTroop[1] >= 3) troopBonusText = `${topTroop[0]} × ${topTroop[1]}（觸發兵營加成）`;

  // Formation Activation check (matches game rules in 陣營.MP4)
  const reqCount = formation?.id === 'feng-shi' ? 1 : 3;
  const hasEnoughPos = activeGenerals.length >= reqCount;
  const mismatchGens = formation?.factionReq
    ? activeGenerals.filter(g => effectiveFaction(g) !== formation.factionReq)
    : [];
  const formationActive = hasEnoughPos && mismatchGens.length === 0;

  let formationStatusMsg = '';
  if (!hasEnoughPos) {
    formationStatusMsg = `需至少編入 ${reqCount} 名武將（目前 ${activeGenerals.length}/${reqCount}）`;
  } else if (mismatchGens.length > 0) {
    formationStatusMsg = `需全隊均為「${formation.factionReq}」（目前 ${mismatchGens.map(g => g.name).join('、')} 不符）`;
  } else {
    formationStatusMsg = formation?.factionReq
      ? `已滿足「全隊均為${formation.factionReq}（含聯動掛靠）」條件`
      : `已滿足 ${activeGenerals.length}/${reqCount} 陣位條件`;
  }

  const hasHealer = activeGenerals.some(g => g.role.includes('奶') || g.role.includes('治療') || g.role.includes('分擔'));
  const hasTank = activeGenerals.some(g => g.troop === '盾兵' || g.role.includes('坦') || g.role.includes('護盾') || g.role.includes('嘲諷') || g.role.includes('反擊'));

  const teamPresetOptions = store.teams.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');

  const formationTabsHtml = store.formations.map(fm => {
    const badge = fm.factionReq ? `<span class="faction-badge fac-${esc(fm.factionReq)}" style="font-size:0.65rem;padding:1px 5px;">${esc(fm.factionReq)}</span>` : '';
    return `
      <button type="button" class="tier-mode-btn ${fm.id === formation.id ? 'active' : ''}" data-select-formation="${esc(fm.id)}">
        ${esc(fm.name)} ${badge}
      </button>
    `;
  }).join('');

  const slotsHtml = slots.map((sl, idx) => {
    const posEffect = formation?.effects?.[idx] || `陣位 ${idx + 1}`;
    const posRole = formation?.positions?.[idx]?.role || '';
    const g = sl.generalId ? store.generalMap.get(sl.generalId) : null;

    if (!g) {
      return `
        <div class="builder-slot-card is-empty">
          <div class="slot-general-pick" data-pick-general="${idx}">
            <div class="slot-pick-avatar">${idx + 1}</div>
            <div>
              <div style="font-weight:800;color:var(--cream);">陣位 ${idx + 1}（${esc(posRole)}）</div>
              <div style="font-size:0.78rem;color:var(--gold);">${esc(posEffect)}</div>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;align-items:center;gap:8px;">
            <button type="button" class="btn btn-sm btn-gold" data-pick-general="${idx}">＋ 選擇武將</button>
          </div>
        </div>
      `;
    }

    const innate = store.skillMap.get(g.innateSkillId);
    const s1 = sl.skillIds[0] ? store.skillMap.get(sl.skillIds[0]) : null;
    const s2 = sl.skillIds[1] ? store.skillMap.get(sl.skillIds[1]) : null;
    const avatarHtml = g.portrait
      ? `<img src="${esc(g.portrait)}" alt="${esc(g.name)}" style="${cropImgStyle(g)}" />`
      : `<span>${esc(g.name.slice(0, 1))}</span>`;

    return `
      <div class="builder-slot-card">
        <div style="display:flex;flex-direction:column;gap:8px;">
          <div class="slot-general-pick" data-pick-general="${idx}" title="點擊更換武將">
            <div class="slot-pick-avatar">${avatarHtml}</div>
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:3px;">
                <span class="pill-badge" style="padding:1px 6px;font-size:0.68rem;">陣位 ${idx + 1}</span>
                <span class="faction-badge fac-${esc(g.faction)}">${esc(factionDisplay(g))}</span>
              </div>
              <div style="font-weight:900;font-size:1.05rem;">${esc(g.name)} <span style="font-size:0.75rem;color:var(--text-muted);font-weight:600;">${esc(g.troop)}</span></div>
              <div style="font-size:0.72rem;color:var(--gold);margin-top:2px;">${esc(posEffect)}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            ${idx > 0 ? `<button type="button" class="btn btn-sm btn-ghost" data-swap-slot="${idx}:${idx-1}" title="與陣位 ${idx} 交換位置">↑ 換位</button>` : ''}
            ${idx < 4 ? `<button type="button" class="btn btn-sm btn-ghost" data-swap-slot="${idx}:${idx+1}" title="與陣位 ${idx+2} 交換位置">↓ 換位</button>` : ''}
            <button type="button" class="btn btn-sm btn-ghost" data-clear-slot="${idx}" title="移除武將">移除</button>
          </div>
        </div>

        <div class="slot-skills-row">
          <div class="slot-skill-box clickable" data-open-skill="${esc(innate?.id || '')}">
            <span class="slot-skill-label">自帶戰法（固定）</span>
            <span class="slot-skill-name">${esc(innate ? innate.name : '—')}</span>
          </div>
          <button type="button" class="slot-skill-box clickable" data-pick-skill="${idx}:0">
            <span class="slot-skill-label">戰法格 2（點擊選配）</span>
            <span class="slot-skill-name" style="color:${s1 ? 'var(--gold)' : 'var(--text-dim)'};">${esc(s1 ? s1.name : '＋ 選擇戰法')}</span>
          </button>
          <button type="button" class="slot-skill-box clickable" data-pick-skill="${idx}:1">
            <span class="slot-skill-label">戰法格 3（點擊選配）</span>
            <span class="slot-skill-name" style="color:${s2 ? 'var(--gold)' : 'var(--text-dim)'};">${esc(s2 ? s2.name : '＋ 選擇戰法')}</span>
          </button>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="container">
      <div class="section-head">
        <div>
          <h1 class="section-title">5 人互動配隊與陣型模擬器</h1>
          <p class="section-desc">選擇六大實戰陣型（鋒矢／鷹揚／龍驤／鶴翼／魚鱗／方圓），配置 5 位武將站位與每人 2 格戰法，即時檢核陣型啟用條件與陣營加成。</p>
        </div>
      </div>

      <div class="builder-toolbar">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <label style="font-size:0.84rem;color:var(--text-muted);font-weight:700;">快速載入範本：</label>
          <select class="select-control" id="builderPresetSelect">
            <option value="">-- 選擇實戰推薦陣容套用 --</option>
            ${teamPresetOptions}
          </select>
        </div>
        <button type="button" class="btn btn-sm btn-ghost" id="builderClearBtn">清空重置</button>
      </div>

      <!-- Formation Picker Bar -->
      <div class="filter-panel" style="margin-bottom:18px;">
        <div class="filter-row" style="justify-content:space-between;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span class="filter-label">選擇陣型</span>
            <div class="tier-mode-tabs">${formationTabsHtml}</div>
          </div>
          <span class="pill-badge">${esc(formation.tag)}｜${esc(formation.condition)}</span>
        </div>
      </div>

      <div class="builder-layout">
        <div style="display:flex;flex-direction:column;gap:16px;">
          <!-- Visual Hex/Diamond Formation Board -->
          <div class="builder-formation-panel">
            <div class="builder-formation-grid-col">
              ${renderFormationGrid(formation, slots, false)}
            </div>
            <div class="builder-formation-info-col">
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                <h3 style="margin:0;font-family:var(--font-serif);font-size:1.25rem;">${esc(formation.name)}</h3>
                <span class="pill-badge ${formationActive ? '' : 'pill-badge-subtle'}" style="${formationActive ? 'background:rgba(34,197,94,0.2);color:#86efac;border-color:rgba(34,197,94,0.45);' : 'color:#fca5a5;border-color:rgba(239,68,68,0.45);'}">
                  ${formationActive ? '✅ 已啟用' : '⚠ 未啟用'}
                </span>
              </div>
              <p style="margin:0 0 10px;font-size:0.84rem;color:var(--text-muted);">${esc(formation.summary)}</p>
              <div class="synergy-box">
                <div style="font-size:0.76rem;color:var(--gold);font-weight:800;">各陣位加成效果（點擊左側棋盤 ①～⑤ 可換將）</div>
                <div class="formation-effects-list">
                  ${formation.effects.map((ef, i) => {
                    const g = slots[i]?.generalId ? store.generalMap.get(slots[i].generalId) : null;
                    return `<div><span>${esc(ef)}</span>${g ? `<strong style="color:var(--cream);"> → ${esc(g.name)}</strong>` : ''}</div>`;
                  }).join('')}
                </div>
              </div>
            </div>
          </div>

          <div class="builder-slots">${slotsHtml}</div>
        </div>

        <aside class="builder-sidebar">
          <div class="synergy-box">
            <div style="font-size:0.78rem;color:var(--gold);font-weight:800;">陣型啟用條件檢核</div>
            <div style="font-size:0.84rem;color:${formationActive ? '#86efac' : '#fca5a5'};font-weight:700;">
              ${formationActive ? '✅ ' : '⚠️ '}${esc(formationStatusMsg)}
            </div>
          </div>

          <div class="synergy-box">
            <div style="font-size:0.78rem;color:var(--gold);font-weight:800;">陣營與兵種加成</div>
            <div class="synergy-item">
              <span style="color:var(--text-muted);">已編入人數</span>
              <strong style="font-family:var(--font-mono);">${activeGenerals.length} / 5 人</strong>
            </div>
            <div class="synergy-item">
              <span style="color:var(--text-muted);">陣營連動</span>
              <strong style="color:${topFaction && topFaction[1] >= 3 ? '#86efac' : 'var(--text-dim)'};text-align:right;">${esc(factionBonusText)}</strong>
            </div>
            <div class="synergy-item">
              <span style="color:var(--text-muted);">兵營連動</span>
              <strong style="color:${topTroop && topTroop[1] >= 3 ? '#7dd3fc' : 'var(--text-dim)'};text-align:right;">${esc(troopBonusText)}</strong>
            </div>
          </div>

          <div class="synergy-box">
            <div style="font-size:0.78rem;color:var(--gold);font-weight:800;">戰術健檢提示</div>
            <div style="font-size:0.82rem;color:var(--text-muted);display:flex;flex-direction:column;gap:5px;">
              <span>${hasTank ? '✅ 具備前排坦護／嘲諷承傷位' : '⚠️ 建議補入盾坦或援護位保護後排'}</span>
              <span>${hasHealer ? '✅ 具備治療續航／分傷能力' : '⚠️ 缺少穩定治療，打高級地戰損可能偏高'}</span>
              ${Object.entries(troopCounts).length ? `<span>兵種分佈：${Object.entries(troopCounts).map(([k, v]) => `${k}×${v}`).join('、')}</span>` : ''}
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;">
            <button type="button" class="btn btn-gold" id="builderCopyLinkBtn">🔗 複製分享連結</button>
            <button type="button" class="btn" id="builderCopyTextBtn">📋 複製純文字配隊清單</button>
          </div>
        </aside>
      </div>
    </div>
  `;
}

export function renderGeneralPickerModal(slotIdx, search = '', faction = '全部') {
  const list = store.generals.filter(g => {
    const matchFac = faction === '全部' || g.faction === faction || g.coopFaction === faction;
    const q = search.trim().toLowerCase();
    const matchQ = !q || g.name.toLowerCase().includes(q) || g.role.toLowerCase().includes(q) || g.troop.includes(q);
    return matchFac && matchQ;
  });

  const usedIds = new Set(store.builder.slots.map(s => s.generalId).filter(Boolean));

  return `
    <div>
      <h3 style="margin:0 0 12px;font-family:var(--font-serif);">選擇陣位 ${slotIdx + 1} 武將</h3>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <input type="text" class="input-search" id="pickerGeneralSearch" value="${esc(search)}" placeholder="輸入武將姓名、定位或兵種..." />
        <div class="chip-group">
          ${['全部', '吳', '蜀', '魏', '群', '異'].map(f =>
            `<button type="button" class="chip ${faction === f ? 'active' : ''}" data-picker-fac="${f}">${f}</button>`
          ).join('')}
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:8px;max-height:52vh;overflow-y:auto;padding-right:4px;" id="pickerGeneralList">
        ${list.map(g => {
          const isUsed = usedIds.has(g.id);
          return `
            <button type="button" class="search-result-item" style="flex-direction:column;align-items:flex-start;gap:4px;opacity:${isUsed ? '0.55' : '1'};" data-select-general="${slotIdx}:${esc(g.id)}">
              <div style="display:flex;justify-content:space-between;width:100%;align-items:center;">
                <span class="faction-badge fac-${esc(g.faction)}">${esc(factionDisplay(g))}</span>
                <span style="font-size:0.74rem;color:var(--text-muted);">${esc(g.troop)}</span>
              </div>
              <strong style="font-size:0.98rem;color:var(--cream);">${esc(g.name)} ${isUsed ? '(已在隊中)' : ''}</strong>
              <span style="font-size:0.75rem;color:var(--text-muted);">開荒${esc(g.pveTier)} / 打架${esc(g.pvpTier)}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

export function renderSkillPickerModal(slotIdx, skillSlotIdx, search = '') {
  const sl = store.builder.slots[slotIdx];
  const g = sl?.generalId ? store.generalMap.get(sl.generalId) : null;
  const recSet = new Set(g?.recommendedSkillIds || []);

  const equippable = store.skills
    .filter(s => s.category !== '自帶')
    .filter(s => {
      const q = search.trim().toLowerCase();
      return !q || s.name.toLowerCase().includes(q) || s.damageType.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
    })
    .sort((a, b) => (recSet.has(b.id) ? 1 : 0) - (recSet.has(a.id) ? 1 : 0));

  return `
    <div>
      <h3 style="margin:0 0 6px;font-family:var(--font-serif);">為 ${esc(g ? g.name : '武將')} 選配第 ${skillSlotIdx + 2} 格戰法</h3>
      <p style="margin:0 0 12px;font-size:0.82rem;color:var(--text-muted);">優先置頂顯示該武將的系統推薦戰法（★ 推薦）。</p>
      <div style="display:flex;gap:8px;margin-bottom:12px;">
        <input type="text" class="input-search" id="pickerSkillSearch" value="${esc(search)}" placeholder="搜尋戰法名稱、效果（例如：援護、治療、灼燒）..." />
        <button type="button" class="btn btn-sm btn-ghost" data-select-skill="${slotIdx}:${skillSlotIdx}:">清空此格</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;max-height:52vh;overflow-y:auto;padding-right:4px;" id="pickerSkillList">
        ${equippable.map(s => {
          const isRec = recSet.has(s.id);
          return `
            <button type="button" class="search-result-item" style="flex-direction:column;align-items:flex-start;gap:4px;text-align:left;" data-select-skill="${slotIdx}:${skillSlotIdx}:${esc(s.id)}">
              <div style="display:flex;align-items:center;gap:6px;width:100%;justify-content:space-between;">
                <div style="display:flex;align-items:center;gap:6px;">
                  <span class="grade-badge grade-${esc(s.grade)}">${esc(s.type)}</span>
                  <strong style="color:var(--cream);">${esc(s.name)}</strong>
                  ${isRec ? `<span class="pill-badge">★ 推薦搭配</span>` : ''}
                </div>
                <span style="font-size:0.75rem;color:var(--text-muted);">${esc(s.type)}・${esc(s.damageType)}</span>
              </div>
              <span style="font-size:0.8rem;color:var(--text-muted);">${esc(s.description)}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

export function buildTeamTextSummary() {
  const formation = store.formationMap.get(store.builder.formationId);
  const lines = [`【小白老師 @WHITEACHER｜三國志・戰棋版 配隊清單】`, `陣型：${formation ? formation.name : '未指定'}`];
  store.builder.slots.forEach((sl, idx) => {
    const g = sl.generalId ? store.generalMap.get(sl.generalId) : null;
    if (!g) return;
    const innate = store.skillMap.get(g.innateSkillId)?.name || '—';
    const s1 = sl.skillIds[0] ? store.skillMap.get(sl.skillIds[0])?.name : '未設定';
    const s2 = sl.skillIds[1] ? store.skillMap.get(sl.skillIds[1])?.name : '未設定';
    lines.push(`陣位${idx + 1}. ${g.name}（${factionDisplay(g)}・${g.troop}）｜戰法：${innate} / ${s1} / ${s2}`);
  });
  const shareUrl = `${window.location.origin}${window.location.pathname}#builder?team=${encodeBuilderToQuery()}`;
  lines.push(`配隊連結：${shareUrl}`);
  return lines.join('\n');
}
