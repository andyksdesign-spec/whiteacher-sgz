import { store, factionDisplay, ADMIN_EMAIL } from './store.js';

export function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function cropImgStyle(general) {
  const c = general?.crop;
  if (!c) return 'object-position: 50% 15%;';
  const x = c.x ?? 50;
  const y = c.y ?? 15;
  const s = c.scale ?? 1;
  return `object-position: ${x}% ${y}%; transform: scale(${s}); transform-origin: ${x}% ${y}%;`;
}

export function renderPortrait(general, sizeClass = '') {
  if (!general) return '';
  if (general.portrait) {
    return `<img src="${esc(general.portrait)}" alt="${esc(general.name)}" style="${cropImgStyle(general)}" loading="lazy" draggable="false" />`;
  }
  const char = esc(general.name.slice(0, 1));
  return `
    <div class="portrait-monogram mono-${esc(general.faction)} ${sizeClass}">
      <span class="monogram-char">${char}</span>
      <span class="monogram-sub">${esc(factionDisplay(general))}・${esc(general.troop)}</span>
    </div>
  `;
}

export function renderTierToken(g, editable = false) {
  const picInner = g.portrait
    ? `<img src="${esc(g.portrait)}" alt="${esc(g.name)}" style="${cropImgStyle(g)}" loading="lazy" draggable="false" />`
    : `<span>${esc(g.name.slice(0, 1))}</span>`;

  const facBadge = g.faction === '異'
    ? `<span class="tok-badge-tl tok-badge-fft">FFT・${esc(g.coopFaction || '異')}</span>`
    : `<span class="tok-badge-tl">${esc(g.faction)}</span>`;

  const troopShort = g.troop ? g.troop.slice(0, 1) : '';

  if (editable) {
    return `
      <div class="tier-tok is-draggable" draggable="true" data-drag-gen="${esc(g.id)}" data-drop-gen="${esc(g.id)}">
        <div role="button" tabindex="0" class="tier-tok" style="width:100%;" data-open-general="${esc(g.id)}" title="拖曳調整階級／位置（拖到目標格上即可移動到該格），或點擊微調頭像">
          <div class="tok-pic facbg-${esc(g.faction)}">
            ${picInner}
            ${facBadge}
            <span class="tok-badge-bl">${esc(troopShort)}</span>
          </div>
          <span class="tok-name">${esc(g.name)}</span>
        </div>
        <div class="admin-tok-controls" draggable="false">
          <button type="button" class="admin-mini-btn" draggable="false" data-step-gen="${esc(g.id)}:-1" title="往前移一格">◀</button>
          <button type="button" class="admin-mini-btn" draggable="false" data-step-gen="${esc(g.id)}:1" title="往後移一格">▶</button>
        </div>
      </div>
    `;
  }

  return `
    <button type="button" class="tier-tok" data-open-general="${esc(g.id)}" title="${esc(g.name)}｜${esc(factionDisplay(g))}・${esc(g.troop)}｜${esc(g.role)}">
      <div class="tok-pic facbg-${esc(g.faction)}">
        ${picInner}
        ${facBadge}
        <span class="tok-badge-bl">${esc(troopShort)}</span>
      </div>
      <span class="tok-name">${esc(g.name)}</span>
    </button>
  `;
}

export function renderTierBoard(generals, mode = 'pvp', tiers = ['T0', 'T0.5', 'T1', 'T2'], editable = false) {
  const field = mode === 'pve' ? 'pveTier' : 'pvpTier';

  const rowsHtml = tiers.map(tier => {
    const rowItems = generals.filter(g => g[field] === tier);
    const tokensHtml = rowItems.length
      ? rowItems.map(g => renderTierToken(g, editable)).join('')
      : `<span class="tier-empty">${editable ? `拖曳武將到此加入 ${esc(tier)}` : `此篩選條件下暫無 ${esc(tier)} 武將`}</span>`;

    return `
      <div class="tier-row" ${editable ? `data-drop-tier="${esc(tier)}"` : ''}>
        <div class="tier-rank-col rank-${esc(tier)}">
          <span class="tier-rank-label">${esc(tier)}</span>
          <span class="tier-rank-count">${rowItems.length}</span>
        </div>
        <div class="tier-tokens-col">${tokensHtml}</div>
      </div>
    `;
  }).join('');

  return `<div class="tier-board">${rowsHtml}</div>`;
}

export function renderGeneralCard(g) {
  const innate = store.skillMap.get(g.innateSkillId);
  return `
    <article class="general-card" data-open-general="${esc(g.id)}">
      <div class="general-media">
        ${renderPortrait(g)}
        <div class="media-top-badges">
          <span class="faction-badge fac-${esc(g.faction)}">${esc(factionDisplay(g))}</span>
          <span class="troop-tag">${esc(g.troop)}</span>
        </div>
        <div class="media-bottom-bar">
          <div>
            <h3 class="general-name">${esc(g.name)}</h3>
            <span class="general-title-sub">${esc(g.title)}</span>
          </div>
          <span class="pill-badge pill-badge-subtle">${esc(g.rarity)}將</span>
        </div>
      </div>
      <div class="general-body">
        <div class="tier-dual-row">
          <span class="tier-badge tier-${esc(g.pveTier)}">開荒 ${esc(g.pveTier)}</span>
          <span class="tier-badge tier-${esc(g.pvpTier)}">打架 ${esc(g.pvpTier)}</span>
          <span class="general-role">${esc(g.role)}</span>
        </div>
        <p class="general-summary">${esc(g.summary)}</p>
        <div class="innate-pill">
          <span>自帶戰法：<strong>${esc(innate ? innate.name : g.innateSkillId)}</strong></span>
          <span>查看詳情 →</span>
        </div>
      </div>
    </article>
  `;
}

export function renderSkillCard(s) {
  const iconHtml = s.icon
    ? `<img src="${esc(s.icon)}" alt="${esc(s.name)}" loading="lazy" />`
    : `<span>${esc(s.name.slice(0, 1))}</span>`;

  return `
    <article class="skill-card" data-open-skill="${esc(s.id)}">
      <div class="skill-card-top">
        <div class="skill-icon-box">${iconHtml}</div>
        <div>
          <h3 style="margin:0 0 5px;font-size:1.05rem;">${esc(s.name)}</h3>
          <div class="skill-meta-badges">
            <span class="grade-badge grade-${esc(s.grade)}">${esc(s.category)}</span>
            <span class="pill-badge pill-badge-subtle">${esc(s.type)}</span>
            <span class="pill-badge pill-badge-subtle">冷卻：${esc(s.cooldown)}</span>
            ${store.user.isAdmin ? `<span class="pill-badge" style="border-color:rgba(74,222,128,0.45);color:#86efac;background:rgba(34,197,94,0.12);">✎ 編輯</span>` : ''}
          </div>
        </div>
      </div>
      <p class="skill-desc">${esc(s.description)}</p>
      <div class="skill-footer">
        <span>定位：${esc(s.damageType)}</span>
        <span>${esc(s.troopLimit)}</span>
      </div>
    </article>
  `;
}

// Exact 3x5 isometric diamond grid matching the in-game screenshots (u=0..2, v=0..4)
export function renderFormationGrid(formation, slots = [], compact = false) {
  if (!formation) return '';
  const posMap = new Map();
  (formation.positions || []).forEach(p => {
    posMap.set(`${p.u},${p.v}`, p);
  });

  const ox = compact ? 126 : 181;
  const oy = compact ? 27 : 38;
  const sx = compact ? 23 : 33;
  const sy = compact ? 14 : 20;

  const tiles = [];
  for (let u = 0; u < 3; u++) {
    for (let v = 0; v < 5; v++) {
      const x = ox + (u - v) * sx;
      const y = oy + (u + v) * sy;
      const pos = posMap.get(`${u},${v}`);
      if (!pos) {
        tiles.push(`<div class="iso-tile" style="left:${x}px;top:${y}px;"><div class="iso-diamond"></div></div>`);
      } else {
        const slotObj = slots[pos.slot - 1];
        const g = slotObj?.generalId ? store.generalMap.get(slotObj.generalId) : null;
        const avatarInner = g
          ? (g.portrait
              ? `<img src="${esc(g.portrait)}" alt="${esc(g.name)}" style="${cropImgStyle(g)}" />`
              : `<span>${esc(g.name.slice(0, 1))}</span>`)
          : '';
        const clickAttr = !compact ? `data-pick-general="${pos.slot - 1}"` : (g ? `data-open-general="${esc(g.id)}"` : '');
        tiles.push(`
          <button type="button" class="iso-tile is-slot" style="left:${x}px;top:${y}px;" ${clickAttr} title="陣位 ${pos.slot}｜${esc(pos.role)}${g ? `（${esc(g.name)}）` : ''}">
            <div class="iso-diamond">${!g ? `<span class="iso-slot-num-empty">${pos.slot}</span>` : ''}</div>
            ${g ? `<div class="iso-avatar">${avatarInner}</div>` : ''}
            <span class="iso-slot-badge">${pos.slot}</span>
          </button>
        `);
      }
    }
  }

  return `
    <div class="formation-board-wrap ${compact ? 'is-compact' : ''}">
      <div class="formation-dir-tag dir-front">⚔️ 敵方方向</div>
      <div class="iso-stage">${tiles.join('')}</div>
      <div class="formation-dir-tag dir-back">🛡️ 我方後方</div>
    </div>
  `;
}

export function renderTeamCard(team) {
  const formation = store.formationMap.get(team.formationId);
  const orderedSlots = [...team.slots].sort((a, b) => (a.formationSlot || 0) - (b.formationSlot || 0));

  const slotsHtml = orderedSlots.map((sl, idx) => {
    const g = store.generalMap.get(sl.generalId);
    if (!g) return '';
    const s1 = store.skillMap.get(sl.skillIds?.[0]);
    const s2 = store.skillMap.get(sl.skillIds?.[1]);
    const avatarHtml = g.portrait
      ? `<img src="${esc(g.portrait)}" alt="${esc(g.name)}" style="${cropImgStyle(g)}" loading="lazy" />`
      : `<span>${esc(g.name.slice(0, 1))}</span>`;
    const slotNo = sl.formationSlot || idx + 1;

    return `
      <div class="team-slot-mini" data-open-general="${esc(g.id)}" title="點擊查看 ${esc(g.name)} 詳情">
        <div class="slot-mini-avatar">${avatarHtml}</div>
        <div class="slot-mini-name">${esc(g.name)}</div>
        <div style="font-size:0.68rem;color:var(--gold);">陣位 ${slotNo}・${esc(g.troop)}</div>
        <div class="slot-mini-skills">${esc(s1 ? s1.name : '—')}<br/>${esc(s2 ? s2.name : '—')}</div>
      </div>
    `;
  }).join('');

  return `
    <article class="team-card">
      <div class="team-card-head">
        <div>
          <h3>${esc(team.name)}</h3>
          <div class="tier-dual-row">
            <span class="faction-badge fac-${esc(team.factionFocus)}">${esc(team.factionFocus)}體系</span>
            ${formation ? `<span class="pill-badge">陣型：${esc(formation.name)}</span>` : ''}
            <span class="pill-badge pill-badge-subtle">${esc(team.difficulty)}</span>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0;">
          <span class="tier-badge tier-${esc(team.pveRating)}">開荒 ${esc(team.pveRating)}</span>
          <span class="tier-badge tier-${esc(team.pvpRating)}">打架 ${esc(team.pvpRating)}</span>
        </div>
      </div>
      <p style="margin:0;font-size:0.86rem;color:var(--text-muted);">${esc(team.summary)}</p>
      <div class="team-slots-mini">${slotsHtml}</div>
      ${formation ? `
        <div class="team-formation-preview">
          ${renderFormationGrid(formation, orderedSlots, true)}
          <div class="team-formation-effects">
            <div style="font-size:0.76rem;color:var(--gold);font-weight:800;margin-bottom:4px;">${esc(formation.name)}陣位效果</div>
            ${formation.effects.map(ef => `<div>${esc(ef)}</div>`).join('')}
          </div>
        </div>
      ` : ''}
      <div class="team-tactics-box">
        <strong style="color:var(--gold);">實戰思路：</strong>${esc(team.tactics)}
      </div>
      <div class="team-card-actions">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${(team.videoIds || []).map(vid => {
            const v = store.videoMap.get(vid);
            return v ? `<button type="button" class="btn btn-sm btn-ghost" data-open-video="${esc(v.id)}">▶ 觀看實戰影片</button>` : '';
          }).join('')}
        </div>
        <button type="button" class="btn btn-sm btn-gold" data-load-team="${esc(team.id)}">帶入模擬器微調 →</button>
      </div>
    </article>
  `;
}

export function renderVideoCard(v) {
  return `
    <article class="video-card">
      <div class="video-thumb-wrap" data-open-video="${esc(v.id)}">
        <img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="${esc(v.title)}" loading="lazy" />
        <div class="video-play-btn">
          <div class="play-circle">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="8,5 19,12 8,19"/></svg>
          </div>
        </div>
        <span class="video-duration">${esc(v.duration)}</span>
      </div>
      <div class="video-body">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <span class="pill-badge">${esc(v.type)}</span>
          ${(v.tags || []).slice(0, 2).map(t => `<span class="pill-badge pill-badge-subtle">${esc(t)}</span>`).join('')}
        </div>
        <h3 data-open-video="${esc(v.id)}">${esc(v.title)}</h3>
        <p>${esc(v.summary)}</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;padding-top:8px;">
          ${(v.relatedGeneralIds || []).slice(0, 4).map(gid => {
            const g = store.generalMap.get(gid);
            return g ? `<button type="button" class="chip" data-open-general="${esc(g.id)}">${esc(g.name)}</button>` : '';
          }).join('')}
        </div>
      </div>
    </article>
  `;
}

export function renderGeneralDetailModal(generalId) {
  const g = store.generalMap.get(generalId);
  if (!g) return '<p>找不到該武將資料。</p>';

  const innate = store.skillMap.get(g.innateSkillId);
  const inherit = g.inheritSkillId ? store.skillMap.get(g.inheritSkillId) : null;
  const recSkills = (g.recommendedSkillIds || []).map(id => store.skillMap.get(id)).filter(Boolean);
  const relatedTeams = store.teams.filter(t => t.slots.some(sl => sl.generalId === g.id));
  const relatedVideos = store.videos.filter(v => (v.relatedGeneralIds || []).includes(g.id));

  const cx = g.crop?.x ?? 50;
  const cy = g.crop?.y ?? 15;
  const cs = g.crop?.scale ?? 1;

  const statsHtml = [
    ['武力', g.stats?.war || 0],
    ['智力', g.stats?.int || 0],
    ['統率', g.stats?.cmd || 0],
    ['速度', g.stats?.spd || 0]
  ].map(([label, val]) => `
    <div class="stat-bar-item">
      <div class="stat-bar-label"><span>${label}</span><strong style="font-family:var(--font-mono);color:var(--cream);">${val}</strong></div>
      <div class="stat-track"><div class="stat-fill" style="width:${Math.min(100, val)}%"></div></div>
    </div>
  `).join('');

  return `
    <div class="detail-hero">
      <div class="detail-portrait">${renderPortrait(g)}</div>
      <div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <span class="faction-badge fac-${esc(g.faction)}">${esc(factionDisplay(g))}</span>
          <span class="troop-tag">${esc(g.troop)}</span>
          <span class="tier-badge tier-${esc(g.pveTier)}">開荒 ${esc(g.pveTier)}</span>
          <span class="tier-badge tier-${esc(g.pvpTier)}">打架 ${esc(g.pvpTier)}</span>
        </div>
        <h2 style="margin:0 0 4px;font-family:var(--font-serif);font-size:1.75rem;">${esc(g.name)} <span style="font-size:1rem;color:var(--text-muted);font-weight:600;">· ${esc(g.title)}</span></h2>
        <div style="color:var(--gold);font-weight:700;font-size:0.9rem;margin-bottom:10px;">${esc(g.role)}</div>
        <p style="margin:0 0 12px;color:var(--text-muted);font-size:0.9rem;">${esc(g.summary)}</p>
        <div class="stat-bars">${statsHtml}</div>
      </div>
    </div>

    ${store.user.isAdmin ? `
      <div class="crop-tuner-box" id="adminTunerPanel" data-tuner-gen="${esc(g.id)}">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <strong style="color:#86efac;font-size:0.88rem;">🎛 管理員工具：階級與頭像位置微調</strong>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <label style="font-size:0.78rem;color:var(--text-muted);">打架PVP：
              <select class="select-control" style="padding:3px 7px;font-size:0.78rem;" data-admin-tier="${esc(g.id)}:pvpTier">
                ${['T0', 'T0.5', 'T1', 'T2'].map(t => `<option value="${t}" ${g.pvpTier === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
            </label>
            <label style="font-size:0.78rem;color:var(--text-muted);">開荒PVE：
              <select class="select-control" style="padding:3px 7px;font-size:0.78rem;" data-admin-tier="${esc(g.id)}:pveTier">
                ${['T0', 'T0.5', 'T1', 'T2'].map(t => `<option value="${t}" ${g.pveTier === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
            </label>
          </div>
        </div>
        ${g.portrait ? `
          <div class="crop-tuner-grid">
            <div class="crop-preview-pair">
              <div style="text-align:center;">
                <div class="tok-pic facbg-${esc(g.faction)}">
                  <img id="tunerPreviewImg" src="${esc(g.portrait)}" alt="${esc(g.name)}" style="${cropImgStyle(g)}" />
                </div>
                <span style="font-size:0.68rem;color:var(--text-dim);">方塊預覽</span>
              </div>
            </div>
            <div>
              <div class="crop-slider-row">
                <label>水平 X</label>
                <input type="range" id="cropRangeX" min="0" max="100" value="${cx}" />
                <span id="cropValX" style="font-family:var(--font-mono);width:42px;">${cx}%</span>
              </div>
              <div class="crop-slider-row">
                <label>垂直 Y</label>
                <input type="range" id="cropRangeY" min="0" max="100" value="${cy}" />
                <span id="cropValY" style="font-family:var(--font-mono);width:42px;">${cy}%</span>
              </div>
              <div class="crop-slider-row">
                <label>縮放倍率</label>
                <input type="range" id="cropRangeScale" min="100" max="220" value="${Math.round(cs * 100)}" />
                <span id="cropValScale" style="font-family:var(--font-mono);width:42px;">${cs.toFixed(2)}x</span>
              </div>
              <div style="display:flex;gap:8px;margin-top:8px;">
                <button type="button" class="btn btn-sm btn-gold" id="saveCropBtn" data-save-crop="${esc(g.id)}">儲存頭像位置</button>
                <button type="button" class="btn btn-sm btn-ghost" id="resetCropBtn" data-reset-crop="${esc(g.id)}">還原預設</button>
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    ` : ''}

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-bottom:18px;">
      <div class="synergy-box" style="cursor:pointer;" data-open-skill="${esc(innate?.id || '')}">
        <div style="font-size:0.75rem;color:var(--gold);font-weight:700;">自帶戰法（點擊查看詳情）</div>
        <strong style="font-size:1rem;">${esc(innate ? innate.name : g.innateSkillId)}</strong>
        <p style="margin:0;font-size:0.82rem;color:var(--text-muted);">${esc(innate ? innate.description : '')}</p>
      </div>
      <div class="synergy-box" ${inherit ? `style="cursor:pointer;" data-open-skill="${esc(inherit.id)}"` : ''}>
        <div style="font-size:0.75rem;color:var(--text-muted);font-weight:700;">傳承拆解戰法</div>
        ${inherit
          ? `<strong style="font-size:1rem;color:var(--gold);">${esc(inherit.name)}</strong>
             <p style="margin:0;font-size:0.82rem;color:var(--text-muted);">${esc(inherit.description)}</p>`
          : `<strong style="font-size:0.95rem;color:var(--text-dim);">無拆解／建議保留本體</strong>
             <p style="margin:0;font-size:0.82rem;color:var(--text-dim);">此武將主要作為核心上陣或進階升星使用。</p>`
        }
      </div>
    </div>

    <div style="margin-bottom:18px;">
      <h4 style="margin:0 0 8px;color:var(--cream);">推薦學習戰法</h4>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${recSkills.map(s => `<button type="button" class="chip active" data-open-skill="${esc(s.id)}">${esc(s.name)}</button>`).join('')}
      </div>
    </div>

    ${relatedTeams.length ? `
      <div style="margin-bottom:18px;">
        <h4 style="margin:0 0 8px;color:var(--cream);">登場推薦陣容</h4>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${relatedTeams.map(t => `<button type="button" class="btn btn-sm" data-load-team="${esc(t.id)}">${esc(t.name)}（帶入模擬器）</button>`).join('')}
        </div>
      </div>
    ` : ''}

    ${relatedVideos.length ? `
      <div style="margin-bottom:18px;">
        <h4 style="margin:0 0 8px;color:var(--cream);">小白老師相關實戰／抽卡影片</h4>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${relatedVideos.map(v => `
            <button type="button" class="search-result-item" data-open-video="${esc(v.id)}">
              <span>▶ ${esc(v.title)}</span>
              <span class="pill-badge">${esc(v.duration)}</span>
            </button>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <div style="display:flex;justify-content:flex-end;gap:10px;padding-top:12px;border-top:1px solid var(--border);">
      <button type="button" class="btn btn-gold" data-add-builder="${esc(g.id)}">＋ 加入配隊模擬器</button>
    </div>
  `;
}

function renderRangeGrid(title, matrix, editableKind = null) {
  const rows = Array.isArray(matrix) && matrix.length === 9 ? matrix : Array(9).fill('.........');
  const cells = rows.map((row, r) =>
    row.padEnd(9, '.').slice(0, 9).split('').map((ch, c) => {
      const cls = ch === 'W' || ch === 'R' || ch === 'B' || ch === 'G' || ch === 'Y' ? ` rg-${ch}` : '';
      const attr = editableKind ? ` data-edit-range="${esc(editableKind)}:${r}:${c}" data-val="${esc(ch)}"` : '';
      return `<span class="rg-cell${cls}"${attr}></span>`;
    }).join('')
  ).join('');
  return `
    <div class="skill-range-box">
      <div class="skill-range-title">${esc(title)}</div>
      <div class="range-9x9${editableKind ? ' is-editable' : ''}" ${editableKind ? `data-edit-grid="${esc(editableKind)}"` : ''} aria-label="${esc(title)}">${cells}</div>
    </div>
  `;
}

function renderAdminSkillEditor(s) {
  const recSet = new Set(s.recommendedFor || []);
  return `
    <form class="crop-tuner-box" id="adminSkillEditForm" data-skill-id="${esc(s.id)}" style="margin-top:18px;margin-bottom:0;">
      <div style="font-size:0.86rem;font-weight:700;color:#86efac;margin-bottom:12px;">
        🛡 管理員工具：編輯戰法文字與屬性
      </div>
      <div class="admin-skill-form-grid">
        <div class="admin-field">
          <label for="skEditName">戰法名稱</label>
          <input type="text" id="skEditName" name="name" value="${esc(s.name)}" required />
        </div>
        <div class="admin-field">
          <label for="skEditGrade">戰法評級</label>
          <select id="skEditGrade" name="grade">
            ${['S', 'A', 'B', 'S/A'].map(g => `<option value="${g}" ${s.grade === g ? 'selected' : ''}>${g}</option>`).join('')}
          </select>
        </div>
        <div class="admin-field">
          <label for="skEditCategory">分類</label>
          <select id="skEditCategory" name="category">
            ${['戰鬥戰法', '自帶'].map(c => `<option value="${c}" ${s.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div class="admin-field">
          <label for="skEditType">類型</label>
          <select id="skEditType" name="type">
            ${['主動', '被動', '突擊', '啟動'].map(t => `<option value="${t}" ${s.type === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
        <div class="admin-field">
          <label for="skEditCooldown">冷卻回合</label>
          <input type="text" id="skEditCooldown" name="cooldown" list="skCooldownOpts" value="${esc(s.cooldown || '')}" />
          <datalist id="skCooldownOpts">
            <option value="0回合"></option><option value="1回合"></option><option value="2回合"></option><option value="被動"></option><option value="突擊"></option>
          </datalist>
        </div>
        <div class="admin-field">
          <label for="skEditTarget">目標</label>
          <input type="text" id="skEditTarget" name="target" list="skTargetOpts" value="${esc(s.target || '')}" />
          <datalist id="skTargetOpts">
            <option value="敵方"></option><option value="友方"></option><option value="我方"></option><option value="自己"></option><option value="位置"></option><option value="—"></option>
          </datalist>
        </div>
        <div class="admin-field">
          <label for="skEditCounter">是否反擊</label>
          <select id="skEditCounter" name="counter">
            ${['否', '是', '—'].map(c => `<option value="${c}" ${(s.counter || '—') === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div class="admin-field">
          <label for="skEditDamageType">定位標籤</label>
          <input type="text" id="skEditDamageType" name="damageType" value="${esc(s.damageType || '')}" />
        </div>
        <div class="admin-field">
          <label for="skEditTroopLimit">兵種／專屬限制</label>
          <input type="text" id="skEditTroopLimit" name="troopLimit" value="${esc(s.troopLimit || '')}" />
        </div>
        <div class="admin-field">
          <label for="skEditSource">來源武將／取得</label>
          <input type="text" id="skEditSource" name="sourceGeneral" value="${esc(s.sourceGeneral || '')}" />
        </div>
        <div class="admin-field" style="grid-column:1 / -1;">
          <label for="skEditDesc">戰法描述文字</label>
          <textarea id="skEditDesc" name="description" rows="3">${esc(s.description || '')}</textarea>
        </div>
        <div class="admin-field" style="grid-column:1 / -1;">
          <label>推薦搭配武將（點擊切換）</label>
          <div class="admin-rec-picker">
            ${store.generals.map(g => `<button type="button" class="chip ${recSet.has(g.id) ? 'active' : ''}" data-toggle-rec-gen="${esc(g.id)}">${esc(g.name)}</button>`).join('')}
          </div>
        </div>
      </div>

      <details style="margin-top:10px;">
        <summary style="cursor:pointer;font-size:0.8rem;color:var(--gold);font-weight:700;">進階：點擊調整 9×9 施法範圍／影響範圍</summary>
        <p style="margin:6px 0 10px;font-size:0.76rem;color:var(--text-muted);">點擊格子依序切換：施法範圍（空 → 紅 → 白）；影響範圍（空 → 藍 → 白）。</p>
        <div class="skill-ranges-panel" style="margin-bottom:4px;">
          ${renderRangeGrid('施法範圍（可點擊）', s.castRange, 'cast')}
          ${renderRangeGrid('影響範圍（可點擊）', s.aoeRange, 'aoe')}
        </div>
      </details>

      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">
        <button type="button" class="btn btn-sm btn-ghost" data-reset-skill="${esc(s.id)}">還原此戰法預設</button>
        <button type="submit" class="btn btn-sm btn-gold">儲存戰法修改</button>
      </div>
    </form>
  `;
}

export function renderSkillDetailModal(skillId) {
  const s = store.skillMap.get(skillId);
  if (!s) return '<p>找不到該戰法資料。</p>';
  const recGenerals = (s.recommendedFor || []).map(id => store.generalMap.get(id)).filter(Boolean);
  const hasRanges = Array.isArray(s.castRange) || Array.isArray(s.aoeRange);

  return `
    <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px;">
      <div class="skill-icon-box" style="width:64px;height:64px;font-size:1.5rem;">
        ${s.icon ? `<img src="${esc(s.icon)}" alt="${esc(s.name)}" />` : `<span>${esc(s.name.slice(0, 1))}</span>`}
      </div>
      <div>
        <div class="skill-meta-badges" style="margin-bottom:6px;">
          <span class="grade-badge grade-${esc(s.grade)}">${esc(s.category)}</span>
          <span class="pill-badge pill-badge-subtle">${esc(s.type)}</span>
          <span class="pill-badge pill-badge-subtle">冷卻：${esc(s.cooldown)}</span>
          ${s.target && s.target !== '—' ? `<span class="pill-badge pill-badge-subtle">目標：${esc(s.target)}</span>` : ''}
        </div>
        <h2 style="margin:0;font-family:var(--font-serif);font-size:1.65rem;">${esc(s.name)}</h2>
      </div>
    </div>

    <div class="synergy-box" style="margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:0.84rem;color:var(--text-muted);">
        <span>定位：<strong style="color:var(--cream);">${esc(s.damageType)}</strong></span>
        <span>兵種限制：<strong style="color:var(--cream);">${esc(s.troopLimit)}</strong></span>
        <span>是否反擊：<strong style="color:var(--gold);">${esc(s.counter || '—')}</strong></span>
      </div>
      <p style="margin:6px 0 0;font-size:0.95rem;color:var(--cream);line-height:1.7;">${esc(s.description)}</p>
    </div>

    ${hasRanges ? `
      <div class="skill-ranges-panel">
        ${renderRangeGrid('施法範圍', s.castRange)}
        ${renderRangeGrid('影響範圍', s.aoeRange)}
        <div class="range-legend">
          <span class="range-legend-item"><span class="range-legend-swatch rg-W"></span>自身／中心點</span>
          <span class="range-legend-item"><span class="range-legend-swatch rg-R"></span>可施法位置</span>
          <span class="range-legend-item"><span class="range-legend-swatch rg-B"></span>效果影響範圍</span>
        </div>
      </div>
    ` : ''}

    ${recGenerals.length ? `
      <div>
        <h4 style="margin:0 0 10px;">推薦搭配武將（點擊查看武將）</h4>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${recGenerals.map(g => `<button type="button" class="chip active" data-open-general="${esc(g.id)}">${esc(factionDisplay(g))}・${esc(g.name)}</button>`).join('')}
        </div>
      </div>
    ` : ''}

    ${store.user.isAdmin ? renderAdminSkillEditor(s) : ''}
  `;
}

export function renderVideoModal(videoId) {
  const v = store.videoMap.get(videoId);
  if (!v) return '<p>找不到該影片。</p>';

  return `
    <div class="yt-embed-wrap">
      <iframe
        src="https://www.youtube.com/embed/${esc(v.id)}?autoplay=1"
        title="${esc(v.title)}"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen>
      </iframe>
    </div>
    <h3 style="margin:0 0 8px;font-size:1.18rem;">${esc(v.title)}</h3>
    <p style="margin:0 0 14px;color:var(--text-muted);font-size:0.9rem;">${esc(v.summary)}</p>
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        ${(v.relatedGeneralIds || []).map(gid => {
          const g = store.generalMap.get(gid);
          return g ? `<button type="button" class="chip" data-open-general="${esc(g.id)}">${esc(g.name)}</button>` : '';
        }).join('')}
      </div>
      <a href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener" class="btn btn-sm btn-gold">在 YouTube 開啟原片 ↗</a>
    </div>
  `;
}

export function renderLoginModal() {
  if (store.user.email) {
    return `
      <div style="max-width:440px;margin:0 auto;padding:8px 0;">
        <h3 style="margin:0 0 8px;font-family:var(--font-serif);">帳號狀態</h3>
        <div class="synergy-box" style="margin-bottom:14px;">
          <div>目前登入帳號：<strong style="color:var(--gold);">${esc(store.user.email)}</strong></div>
          <div style="font-size:0.84rem;color:${store.user.isAdmin ? '#86efac' : 'var(--text-muted)'};">
            ${store.user.isAdmin ? '✅ 已啟用管理員權限（可移動強度榜位置與微調頭像）' : '一般訪客帳號（無管理員編輯權限）'}
          </div>
        </div>
        <button type="button" class="btn btn-gold" id="modalLogoutBtn">登出帳號</button>
      </div>
    `;
  }

  return `
    <div style="max-width:460px;margin:0 auto;padding:6px 0;">
      <h3 style="margin:0 0 6px;font-family:var(--font-serif);">會員／管理員登入</h3>
      <p style="margin:0 0 14px;font-size:0.84rem;color:var(--text-muted);">
        使用管理員帳號 <code style="color:var(--gold);">${esc(ADMIN_EMAIL)}</code> 登入後，可啟用「強度榜拖曳排序」與「武將頭像微調」工具。
      </p>
      <form id="loginForm" style="display:flex;flex-direction:column;gap:12px;">
        <div>
          <label style="display:block;font-size:0.82rem;color:var(--text-muted);margin-bottom:4px;">電子郵件 Email</label>
          <input type="email" id="loginEmailInput" class="input-search" style="width:100%;" placeholder="請輸入 Email（管理員：${esc(ADMIN_EMAIL)}）" required />
        </div>
        <div id="loginPasscodeWrap">
          <label style="display:block;font-size:0.82rem;color:var(--text-muted);margin-bottom:4px;">管理員驗證碼（一般訪客可留空；管理員預設：<code style="color:var(--gold);">whiteacher</code>）</label>
          <input type="password" id="loginPassInput" class="input-search" style="width:100%;" placeholder="管理員驗證碼" />
        </div>
        <button type="submit" class="btn btn-gold">登入</button>
      </form>
    </div>
  `;
}
