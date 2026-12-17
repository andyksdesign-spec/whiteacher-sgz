import {
  store,
  isAdminEmail,
  loadAllData,
  tierValue,
  signIn,
  signOut,
  moveGeneralInTier,
  stepGeneralOrder,
  setGeneralCrop,
  resetAdminOverrides,
  saveAdminOverrides,
  updateSkillData,
  resetSingleSkill,
  exportGeneralsJsonString,
  exportSkillsJsonString,
  loadTeamIntoBuilder,
  addGeneralToBuilder,
  swapBuilderSlots,
  clearBuilder,
  encodeBuilderToQuery,
  decodeBuilderFromQuery
} from './store.js';
import {
  esc,
  cropImgStyle,
  renderGeneralCard,
  renderTierBoard,
  renderSkillCard,
  renderTeamCard,
  renderVideoCard,
  renderGeneralDetailModal,
  renderSkillDetailModal,
  renderVideoModal,
  renderLoginModal
} from './ui.js';
import {
  renderBuilderPage,
  renderGeneralPickerModal,
  renderSkillPickerModal,
  buildTeamTextSummary
} from './builder.js';

const state = {
  route: 'home',
  homeTierMode: 'pvp',
  genFilter: { view: 'board', mode: 'pvp', faction: '全部', troop: '全部', tier: '全部', sort: 'pvp', search: '' },
  skillFilter: { category: '全部', type: '全部', damageType: '全部', search: '' },
  teamFilter: { faction: '全部' },
  pickerCtx: { type: null, slotIdx: 0, skillSlotIdx: 0, faction: '全部', search: '' },
  isComposing: false,
  dragGeneralId: null
};

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { el.hidden = true; }, 2400);
}

function syncAuthUI() {
  const btn = document.getElementById('authBtn');
  const bar = document.getElementById('adminBar');
  const lbl = document.getElementById('adminEmailLabel');
  if (store.user.isAdmin) {
    btn.textContent = '管理員';
    btn.classList.add('btn-gold');
    btn.classList.remove('btn-ghost');
    bar.hidden = false;
    lbl.textContent = store.user.email;
  } else if (store.user.email) {
    btn.textContent = store.user.email.split('@')[0];
    btn.classList.remove('btn-gold');
    btn.classList.add('btn-ghost');
    bar.hidden = true;
  } else {
    btn.textContent = '登入';
    btn.classList.remove('btn-gold');
    btn.classList.add('btn-ghost');
    bar.hidden = true;
  }
}

function openModal(id, html = null) {
  const backdrop = document.getElementById(id);
  if (html !== null && id === 'detailModal') {
    document.getElementById('detailModalBody').innerHTML = html;
  }
  backdrop.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  document.getElementById(id).hidden = true;
  if (document.getElementById('searchModal').hidden && document.getElementById('detailModal').hidden) {
    document.body.style.overflow = '';
  }
}

function parseHash() {
  const raw = window.location.hash.replace(/^#/, '') || 'home';
  const [path, queryStr] = raw.split('?');
  const route = ['home', 'generals', 'skills', 'teams', 'builder', 'videos'].includes(path) ? path : 'home';
  if (route === 'builder' && queryStr) {
    const params = new URLSearchParams(queryStr);
    const teamParam = params.get('team');
    if (teamParam) decodeBuilderFromQuery(teamParam);
  }
  return route;
}

function navigate(route) {
  window.location.hash = `#${route}`;
}

function updateNavActive(route) {
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.classList.toggle('active', el.dataset.nav === route);
  });
  document.getElementById('mobileNav').hidden = true;
}

function renderHomePage() {
  const featuredTeams = store.teams.slice(0, 2);
  const latestVideos = store.videos.slice(0, 3);
  const hm = state.homeTierMode;

  return `
    <div class="container">
      <section class="hero-banner">
        <div class="hero-top">
          <div class="hero-copy">
            <div class="hero-badges">
              <span class="pill-badge">台服 S1・含 FFT 聯動實機全角色</span>
              <span class="pill-badge pill-badge-subtle">小白老師 @WHITEACHER 官方攻略站</span>
            </div>
            <h1 class="hero-title">《三國志・戰棋版》<span>實戰攻略與配隊中心</span></h1>
            <p class="hero-subtitle">
              集結傳統橫列強度榜（開荒 PVE × 打架 PVP 雙評級）、100% 實機核對戰法圖鑑、六大陣型國家隊推薦與 5 人互動配隊模擬器。
            </p>
            <form class="hero-search-bar" id="heroSearchForm">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffc83d" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <input type="text" id="heroSearchInput" placeholder="直接搜尋武將、戰法或陣容（例如：孫權、固若金湯、奧蘭多）" />
              <button type="submit" class="btn btn-sm btn-gold">搜尋</button>
            </form>
          </div>
          <div class="hero-logo-wrap">
            <img src="assets/brand/sgz-logo.png" alt="三國志戰棋版 Logo" class="hero-game-logo" />
            <a href="https://sangokushi-senkiban.sialiagamesinc.com.tw/" target="_blank" rel="noopener" class="btn btn-sm btn-ghost">前往台服官網 ↗</a>
          </div>
        </div>
      </section>

      <section class="module-grid">
        <a href="#generals" class="module-card" data-nav="generals">
          <div class="module-card-head">
            <div class="module-icon">榜</div>
            <span class="module-count">${store.generals.length} 位</span>
          </div>
          <h3>強度榜 &amp; 武將圖鑑</h3>
          <p>傳統 Tier List 橫列排行，支援打架 PVP / 開荒 PVE 一鍵切換。</p>
        </a>
        <a href="#skills" class="module-card" data-nav="skills">
          <div class="module-card-head">
            <div class="module-icon">法</div>
            <span class="module-count">${store.skills.length} 個</span>
          </div>
          <h3>戰法資料庫</h3>
          <p>100% 對應遊戲內實機戰法數值、冷卻回合與適用武將。</p>
        </a>
        <a href="#builder" class="module-card" data-nav="builder">
          <div class="module-card-head">
            <div class="module-icon">陣</div>
            <span class="module-count">${store.formations.length} 陣型</span>
          </div>
          <h3>陣容推薦 &amp; 模擬器</h3>
          <p>實裝六大實戰陣型布陣與國家隊推薦，支援分享連結。</p>
        </a>
        <a href="#videos" class="module-card" data-nav="videos">
          <div class="module-card-head">
            <div class="module-icon">▶</div>
            <span class="module-count">${store.videos.length} 集</span>
          </div>
          <h3>小白老師實戰影片</h3>
          <p>赤壁烽火、FFT 聯動開局抽卡與國家隊取捨實況紀錄。</p>
        </a>
      </section>

      <section style="margin-bottom:38px;">
        <div class="section-head">
          <div>
            <h2 class="section-title">S1 核心強度榜（T0 / T0.5 速覽）</h2>
            <p class="section-desc">點擊任意武將頭像即可查看詳細屬性、推薦戰法與實戰影片。</p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <button type="button" class="tier-mode-btn ${hm === 'pvp' ? 'active' : ''}" data-home-tier-mode="pvp">打架 PVP</button>
            <button type="button" class="tier-mode-btn ${hm === 'pve' ? 'active' : ''}" data-home-tier-mode="pve">開荒 PVE</button>
            <a href="#generals" class="btn btn-sm" data-nav="generals">展開完整強度榜（T0～T2）→</a>
          </div>
        </div>
        ${renderTierBoard(store.generals, hm, ['T0', 'T0.5'], false)}
      </section>

      <section style="margin-bottom:38px;">
        <div class="section-head">
          <div>
            <h2 class="section-title">熱門推薦陣容</h2>
            <p class="section-desc">台服 S1 實戰驗證主流配隊，可直接一鍵帶入配隊模擬器調整戰法與陣型。</p>
          </div>
          <a href="#teams" class="btn btn-sm" data-nav="teams">瀏覽全部 ${store.teams.length} 套陣容 →</a>
        </div>
        <div class="teams-list">
          ${featuredTeams.map(renderTeamCard).join('')}
        </div>
      </section>

      <section>
        <div class="section-head">
          <div>
            <h2 class="section-title">小白老師頻道最新《三國志・戰棋版》影片</h2>
            <p class="section-desc">歡迎訂閱 <a href="https://www.youtube.com/@little.whiteacher" target="_blank" rel="noopener" style="color:var(--gold);text-decoration:underline;">@little.whiteacher</a>，一起享受策略戰棋的第二人生。</p>
          </div>
          <a href="#videos" class="btn btn-sm" data-nav="videos">進入影片專區 →</a>
        </div>
        <div class="videos-grid">
          ${latestVideos.map(renderVideoCard).join('')}
        </div>
      </section>
    </div>
  `;
}

function getFilteredGenerals() {
  const { view, mode, faction, troop, tier, sort, search } = state.genFilter;
  const q = search.trim().toLowerCase();

  let list = store.generals.filter(g => {
    if (faction !== '全部' && g.faction !== faction && g.coopFaction !== faction) return false;
    if (troop !== '全部' && g.troop !== troop) return false;
    if (view === 'cards' && tier !== '全部' && g.pvpTier !== tier && g.pveTier !== tier) return false;
    if (q) {
      const innateName = store.skillMap.get(g.innateSkillId)?.name || '';
      const hay = `${g.name} ${g.title} ${g.role} ${g.summary} ${innateName} ${(g.tags || []).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // Preserve manual admin order within same tier when in board mode
  if (view === 'cards') {
    list.sort((a, b) => {
      if (sort === 'pve') return tierValue(a.pveTier) - tierValue(b.pveTier) || tierValue(a.pvpTier) - tierValue(b.pvpTier);
      return tierValue(a.pvpTier) - tierValue(b.pvpTier) || tierValue(a.pveTier) - tierValue(b.pveTier);
    });
  }
  return list;
}

function renderGeneralsResultsHtml() {
  const { view, mode, tier } = state.genFilter;
  const list = getFilteredGenerals();
  const tiersToShow = tier === '全部' ? ['T0', 'T0.5', 'T1', 'T2'] : [tier];
  const editable = store.user.isAdmin && view === 'board';

  const countEl = document.getElementById('genCountText');
  if (countEl) countEl.textContent = String(list.length);

  if (view === 'board') {
    return `
      ${editable ? `<p style="margin:0 0 10px;font-size:0.82rem;color:#86efac;">🛡 管理員編輯中：可直接拖曳頭像至其他階級或插隊排序，也能按頭像下的 ◀ ▶ 微調順序。</p>` : ''}
      ${renderTierBoard(list, mode, tiersToShow, editable)}
      <div class="tier-legend">
        <div class="tier-legend-item"><strong style="color:#f87171;">T0 版本人權</strong>：陣營不可替代核心，抽到可直接圍繞建隊。</div>
        <div class="tier-legend-item"><strong style="color:#fb923c;">T0.5 頂級主力</strong>：國家隊關鍵拼圖或強力聯動角，實戰表現極穩。</div>
        <div class="tier-legend-item"><strong style="color:#ffc83d;">T1 實用好卡</strong>：主流陣容常見補位，或具備明確機能價值。</div>
        <div class="tier-legend-item"><strong style="color:#60a5fa;">T2 前期過渡</strong>：易滿紅紫將或前期開荒備用選擇。</div>
      </div>
    `;
  }
  return list.length
    ? `<div class="generals-grid">${list.map(renderGeneralCard).join('')}</div>`
    : `<div class="synergy-box" style="text-align:center;padding:32px;">找不到符合條件的武將，試試放寬篩選條件。</div>`;
}

function renderGeneralsPage() {
  const { view, mode, faction, troop, tier, sort, search } = state.genFilter;
  const list = getFilteredGenerals();

  return `
    <div class="container">
      <div class="section-head">
        <div>
          <h1 class="section-title">S1 強度榜 &amp; 武將圖鑑</h1>
          <p class="section-desc">收錄 ${store.generals.length} 位台服實機已實裝武將與 FFT 聯動角色，採用傳統 Tier List 橫列展示。</p>
        </div>
      </div>

      <div class="tier-tabs-bar">
        <div class="tier-mode-tabs">
          <button type="button" class="tier-mode-btn ${view === 'board' && mode === 'pvp' ? 'active' : ''}" data-gen-board="pvp">打架 PVP 強度榜</button>
          <button type="button" class="tier-mode-btn ${view === 'board' && mode === 'pve' ? 'active' : ''}" data-gen-board="pve">開荒 PVE 強度榜</button>
          <button type="button" class="tier-mode-btn ${view === 'cards' ? 'active' : ''}" data-gen-view="cards">詳細卡片圖鑑</button>
        </div>
        <span style="font-size:0.84rem;color:var(--text-muted);">目前顯示 <strong style="color:var(--gold);" id="genCountText">${list.length}</strong> 位武將</span>
      </div>

      <div class="filter-panel">
        <div class="filter-row">
          <span class="filter-label">搜尋</span>
          <input type="text" class="input-search" id="genSearchInput" value="${esc(search)}" placeholder="搜尋武將名、自帶戰法、定位或標籤（例如：火燒、免控、FFT）..." />
          ${view === 'cards' ? `
            <select class="select-control" id="genSortSelect">
              <option value="pvp" ${sort === 'pvp' ? 'selected' : ''}>排序：打架 PVP 強度優先</option>
              <option value="pve" ${sort === 'pve' ? 'selected' : ''}>排序：開荒 PVE 強度優先</option>
            </select>
          ` : ''}
        </div>
        <div class="filter-row">
          <span class="filter-label">陣營</span>
          <div class="chip-group">
            ${['全部', '吳', '蜀', '魏', '群', '異'].map(f =>
              `<button type="button" class="chip ${faction === f ? 'active' : ''}" data-gen-fac="${f}">${f === '異' ? '異 (FFT聯動)' : f}</button>`
            ).join('')}
          </div>
        </div>
        <div class="filter-row">
          <span class="filter-label">兵種</span>
          <div class="chip-group">
            ${['全部', '騎兵', '盾兵', '弓兵', '槍兵'].map(t =>
              `<button type="button" class="chip ${troop === t ? 'active' : ''}" data-gen-troop="${t}">${t}</button>`
            ).join('')}
          </div>
          <span class="filter-label" style="margin-left:12px;">評級</span>
          <div class="chip-group">
            ${['全部', 'T0', 'T0.5', 'T1', 'T2'].map(tr =>
              `<button type="button" class="chip ${tier === tr ? 'active' : ''}" data-gen-tier="${tr}">${tr}</button>`
            ).join('')}
          </div>
        </div>
      </div>

      <div id="generalsResultsContainer">
        ${renderGeneralsResultsHtml()}
      </div>
    </div>
  `;
}

function getFilteredSkills() {
  const { category, type, damageType, search } = state.skillFilter;
  const q = search.trim().toLowerCase();

  return store.skills.filter(s => {
    if (category !== '全部' && s.category !== category) return false;
    if (type !== '全部' && s.type !== type) return false;
    if (damageType !== '全部' && s.damageType !== damageType) return false;
    if (q) {
      const hay = `${s.name} ${s.damageType} ${s.sourceGeneral} ${s.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderSkillsResultsHtml() {
  const list = getFilteredSkills();
  const countEl = document.getElementById('skillCountText');
  if (countEl) countEl.textContent = String(list.length);

  return list.length
    ? `<div class="skills-grid">${list.map(renderSkillCard).join('')}</div>`
    : `<div class="synergy-box" style="text-align:center;padding:32px;">找不到符合條件的戰法。</div>`;
}

function renderSkillsPage() {
  const { category, type, damageType, search } = state.skillFilter;
  const list = getFilteredSkills();

  return `
    <div class="container">
      <div class="section-head">
        <div>
          <h1 class="section-title">戰法資料庫（台服實機收錄）</h1>
          <p class="section-desc">共收錄 ${store.skills.length} 個實機核對戰法（含 123 個招募預覽戰鬥戰法與武將自帶戰法），點擊卡片查看詳細數值與適用武將。</p>
        </div>
      </div>

      <div class="filter-panel">
        <div class="filter-row">
          <span class="filter-label">搜尋</span>
          <input type="text" class="input-search" id="skillSearchInput" value="${esc(search)}" placeholder="搜尋戰法名或效果關鍵字（支援速成／倉頡／注音輸入法，例如：灼燒、援護、治療）..." />
        </div>
        <div class="filter-row">
          <span class="filter-label">分類</span>
          <div class="chip-group">
            ${['全部', '戰鬥戰法', '自帶'].map(c =>
              `<button type="button" class="chip ${category === c ? 'active' : ''}" data-skill-cat="${c}">${c}</button>`
            ).join('')}
          </div>
          <span class="filter-label" style="margin-left:12px;">類型</span>
          <div class="chip-group">
            ${['全部', '主動', '被動', '突擊', '啟動'].map(tp =>
              `<button type="button" class="chip ${type === tp ? 'active' : ''}" data-skill-type="${tp}">${tp}</button>`
            ).join('')}
          </div>
        </div>
        <div class="filter-row">
          <span class="filter-label">定位</span>
          <div class="chip-group">
            ${['全部', '兵刃', '謀略', '治療・輔助', '防禦・輔助', '文武混傷', '控制・增益'].map(dt =>
              `<button type="button" class="chip ${damageType === dt ? 'active' : ''}" data-skill-dt="${dt}">${dt}</button>`
            ).join('')}
          </div>
        </div>
      </div>

      <p style="margin:0 0 14px;font-size:0.84rem;color:var(--text-muted);">符合條件共 <strong style="color:var(--gold);" id="skillCountText">${list.length}</strong> 個戰法</p>
      <div id="skillsResultsContainer">${renderSkillsResultsHtml()}</div>
    </div>
  `;
}

function renderTeamsPage() {
  const { faction } = state.teamFilter;
  const list = store.teams.filter(t => faction === '全部' || t.factionFocus === faction);

  return `
    <div class="container">
      <div class="section-head">
        <div>
          <h1 class="section-title">S1 推薦陣容庫</h1>
          <p class="section-desc">整理台服 S1 實戰主流國家隊與小白老師實戰陣容，包含六大陣型站位圖與戰法配置，皆可一鍵帶入模擬器。</p>
        </div>
        <a href="#builder" class="btn btn-gold" data-nav="builder">開啟配隊模擬器 →</a>
      </div>

      <div class="filter-panel">
        <div class="filter-row">
          <span class="filter-label">體系</span>
          <div class="chip-group">
            ${['全部', '吳', '蜀', '魏', '群', '混搭'].map(f =>
              `<button type="button" class="chip ${faction === f ? 'active' : ''}" data-team-fac="${f}">${f}</button>`
            ).join('')}
          </div>
        </div>
      </div>

      <div class="teams-list">${list.map(renderTeamCard).join('')}</div>
    </div>
  `;
}

function renderVideosPage() {
  return `
    <div class="container">
      <div class="section-head">
        <div>
          <h1 class="section-title">小白老師 YouTube 影片專區</h1>
          <p class="section-desc">整合 <a href="https://www.youtube.com/@little.whiteacher" target="_blank" rel="noopener" style="color:var(--gold);text-decoration:underline;">@little.whiteacher</a> 已發布之《三國志・戰棋版》實況影片，點擊即可站內播放並速查影片內提及的武將。</p>
        </div>
        <a href="https://www.youtube.com/@little.whiteacher" target="_blank" rel="noopener" class="btn btn-gold">訂閱小白老師頻道 ↗</a>
      </div>

      <div class="videos-grid">
        ${store.videos.map(renderVideoCard).join('')}
      </div>
    </div>
  `;
}

function renderCurrentRoute() {
  const root = document.getElementById('appRoot');
  const route = state.route;
  updateNavActive(route);

  if (route === 'home') root.innerHTML = renderHomePage();
  else if (route === 'generals') root.innerHTML = renderGeneralsPage();
  else if (route === 'skills') root.innerHTML = renderSkillsPage();
  else if (route === 'teams') root.innerHTML = renderTeamsPage();
  else if (route === 'builder') root.innerHTML = renderBuilderPage();
  else if (route === 'videos') root.innerHTML = renderVideosPage();
}

function renderGlobalSearch(query) {
  const q = query.trim().toLowerCase();
  const container = document.getElementById('globalSearchResults');
  if (!q) {
    container.innerHTML = `
      <div style="font-size:0.84rem;color:var(--text-muted);padding:8px 0;">
        輸入關鍵字即時搜尋 <strong style="color:var(--gold);">${store.generals.length}</strong> 位武將、<strong style="color:var(--gold);">${store.skills.length}</strong> 個戰法、<strong style="color:var(--gold);">${store.teams.length}</strong> 套陣容與頻道影片。
      </div>
    `;
    return;
  }

  const gHits = store.generals.filter(g => `${g.name} ${g.title} ${g.role} ${(g.tags || []).join(' ')}`.toLowerCase().includes(q)).slice(0, 5);
  const sHits = store.skills.filter(s => `${s.name} ${s.damageType} ${s.description}`.toLowerCase().includes(q)).slice(0, 5);
  const tHits = store.teams.filter(t => `${t.name} ${t.archetype} ${t.summary}`.toLowerCase().includes(q)).slice(0, 4);

  const items = [
    ...gHits.map(g => `
      <button type="button" class="search-result-item" data-open-general="${esc(g.id)}">
        <span><span class="faction-badge fac-${esc(g.faction)}">${esc(g.faction)}</span> <strong>${esc(g.name)}</strong> · ${esc(g.role)}</span>
        <span class="tier-badge tier-${esc(g.pvpTier)}">打架 ${esc(g.pvpTier)}</span>
      </button>
    `),
    ...sHits.map(s => `
      <button type="button" class="search-result-item" data-open-skill="${esc(s.id)}">
        <span><span class="grade-badge grade-${esc(s.grade)}">${esc(s.type)}</span> <strong>${esc(s.name)}</strong> · ${esc(s.category)}</span>
        <span style="font-size:0.78rem;color:var(--text-muted);">${esc(s.damageType)}</span>
      </button>
    `),
    ...tHits.map(t => `
      <button type="button" class="search-result-item" data-load-team="${esc(t.id)}">
        <span><span class="faction-badge fac-${esc(t.factionFocus)}">${esc(t.factionFocus)}</span> <strong>${esc(t.name)}</strong></span>
        <span style="font-size:0.78rem;color:var(--gold);">帶入模擬器 →</span>
      </button>
    `)
  ];

  container.innerHTML = items.length
    ? items.join('')
    : `<p style="color:var(--text-muted);font-size:0.88rem;">找不到「${esc(query)}」的相關攻略資料。</p>`;
}

function updateLiveCropPreview() {
  const rx = document.getElementById('cropRangeX');
  const ry = document.getElementById('cropRangeY');
  const rs = document.getElementById('cropRangeScale');
  const img = document.getElementById('tunerPreviewImg');
  const detailImg = document.querySelector('.detail-portrait img');
  if (!rx || !ry || !rs) return;
  const x = Number(rx.value);
  const y = Number(ry.value);
  const s = Number(rs.value) / 100;
  document.getElementById('cropValX').textContent = `${x}%`;
  document.getElementById('cropValY').textContent = `${y}%`;
  document.getElementById('cropValScale').textContent = `${s.toFixed(2)}x`;
  const styleVal = `object-position: ${x}% ${y}%; transform: scale(${s}); transform-origin: ${x}% ${y}%;`;
  if (img) img.setAttribute('style', styleVal);
  if (detailImg) detailImg.setAttribute('style', styleVal);
}

function updateGeneralsContainerOnly() {
  const box = document.getElementById('generalsResultsContainer');
  if (box) box.innerHTML = renderGeneralsResultsHtml();
  else renderCurrentRoute();
}

function updateSkillsContainerOnly() {
  const box = document.getElementById('skillsResultsContainer');
  if (box) box.innerHTML = renderSkillsResultsHtml();
  else renderCurrentRoute();
}

function updatePickerListOnly(kind) {
  if (kind === 'general') {
    const tmp = document.createElement('div');
    tmp.innerHTML = renderGeneralPickerModal(state.pickerCtx.slotIdx, state.pickerCtx.search, state.pickerCtx.faction);
    const newList = tmp.querySelector('#pickerGeneralList');
    const curList = document.getElementById('pickerGeneralList');
    if (newList && curList) curList.innerHTML = newList.innerHTML;
  } else if (kind === 'skill') {
    const tmp = document.createElement('div');
    tmp.innerHTML = renderSkillPickerModal(state.pickerCtx.slotIdx, state.pickerCtx.skillSlotIdx, state.pickerCtx.search);
    const newList = tmp.querySelector('#pickerSkillList');
    const curList = document.getElementById('pickerSkillList');
    if (newList && curList) curList.innerHTML = newList.innerHTML;
  }
}

function handleSearchInputEvent(el, fromCompositionEnd = false) {
  if (state.isComposing && !fromCompositionEnd) return;
  if (el.id === 'globalSearchInput') {
    renderGlobalSearch(el.value);
  } else if (el.id === 'genSearchInput') {
    state.genFilter.search = el.value;
    updateGeneralsContainerOnly();
  } else if (el.id === 'skillSearchInput') {
    state.skillFilter.search = el.value;
    updateSkillsContainerOnly();
  } else if (el.id === 'pickerGeneralSearch') {
    state.pickerCtx.search = el.value;
    updatePickerListOnly('general');
  } else if (el.id === 'pickerSkillSearch') {
    state.pickerCtx.search = el.value;
    updatePickerListOnly('skill');
  }
}

function bindEvents() {
  window.addEventListener('hashchange', () => {
    state.route = parseHash();
    renderCurrentRoute();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.getElementById('mobileMenuBtn').addEventListener('click', () => {
    const mob = document.getElementById('mobileNav');
    mob.hidden = !mob.hidden;
  });

  document.getElementById('authBtn').addEventListener('click', () => {
    openModal('detailModal', renderLoginModal());
  });

  document.getElementById('adminLogoutBtn').addEventListener('click', () => {
    signOut();
    syncAuthUI();
    renderCurrentRoute();
    showToast('已登出管理員帳號');
  });

  document.getElementById('adminResetBtn').addEventListener('click', () => {
    resetAdminOverrides();
    renderCurrentRoute();
    showToast('已還原為預設 generals.json / skills.json 資料');
  });

  document.getElementById('adminExportBtn').addEventListener('click', () => {
    const blob = new Blob([exportGeneralsJsonString()], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'generals.json';
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('已下載 generals.json，覆蓋 data/generals.json 即可永久生效！');
  });

  document.getElementById('adminExportSkillsBtn').addEventListener('click', () => {
    const blob = new Blob([exportSkillsJsonString()], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'skills.json';
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('已下載 skills.json，覆蓋 data/skills.json 即可永久生效！');
  });

  const openSearch = (initial = '') => {
    openModal('searchModal');
    const inp = document.getElementById('globalSearchInput');
    inp.value = initial;
    renderGlobalSearch(initial);
    setTimeout(() => inp.focus(), 30);
  };

  document.getElementById('openSearchBtn').addEventListener('click', () => openSearch(''));

  // IME-safe composition listeners (fixes 速成 / 倉頡 / 注音 raw keystroke issue!)
  document.addEventListener('compositionstart', () => { state.isComposing = true; });
  document.addEventListener('compositionend', e => {
    state.isComposing = false;
    if (e.target && e.target.tagName === 'INPUT') {
      handleSearchInputEvent(e.target, true);
    }
  });

  document.addEventListener('input', e => {
    if (e.target.id === 'cropRangeX' || e.target.id === 'cropRangeY' || e.target.id === 'cropRangeScale') {
      updateLiveCropPreview();
      return;
    }
    if (e.isComposing || state.isComposing) return;
    handleSearchInputEvent(e.target, false);
  });

  document.addEventListener('keydown', e => {
    if ((e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      openSearch('');
    } else if (e.key === 'Escape') {
      closeModal('searchModal');
      closeModal('detailModal');
    }
  });

  // Admin Drag & Drop on Tier Board
  const clearDragClasses = () => {
    document.querySelectorAll('.drag-over-row').forEach(el => el.classList.remove('drag-over-row'));
    document.querySelectorAll('.drag-over, .drag-over-before, .drag-over-after').forEach(el => {
      el.classList.remove('drag-over', 'drag-over-before', 'drag-over-after');
    });
  };

  document.addEventListener('dragstart', e => {
    const tok = e.target.closest('[data-drag-gen]');
    if (!tok || !store.user.isAdmin) return;
    state.dragGeneralId = tok.dataset.dragGen;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', state.dragGeneralId);
  });

  document.addEventListener('dragover', e => {
    if (!store.user.isAdmin || !state.dragGeneralId) return;
    const row = e.target.closest('[data-drop-tier]');
    if (!row) return;
    e.preventDefault();
    clearDragClasses();
    row.classList.add('drag-over-row');
    const targetTok = e.target.closest('[data-drop-gen]');
    if (targetTok && targetTok.dataset.dropGen !== state.dragGeneralId) {
      targetTok.classList.add('drag-over');
      const field = state.genFilter.mode === 'pve' ? 'pveTier' : 'pvpTier';
      const dragGen = store.generalMap.get(state.dragGeneralId);
      const sameTier = dragGen && dragGen[field] === row.dataset.dropTier;
      const fromIdx = store.generals.findIndex(g => g.id === state.dragGeneralId);
      const toIdx = store.generals.findIndex(g => g.id === targetTok.dataset.dropGen);
      targetTok.classList.add(sameTier && fromIdx !== -1 && toIdx !== -1 && fromIdx < toIdx ? 'drag-over-after' : 'drag-over-before');
    }
  });

  document.addEventListener('drop', e => {
    if (!store.user.isAdmin || !state.dragGeneralId) return;
    const row = e.target.closest('[data-drop-tier]');
    clearDragClasses();
    if (!row) return;
    e.preventDefault();
    const targetTier = row.dataset.dropTier;
    const targetTok = e.target.closest('[data-drop-gen]');
    const targetId = targetTok ? targetTok.dataset.dropGen : null;
    moveGeneralInTier(state.dragGeneralId, state.genFilter.mode, targetTier, targetId);
    state.dragGeneralId = null;
    updateGeneralsContainerOnly();
    showToast('已更新強度榜排序（可於上方管理列匯出 JSON）');
  });

  document.addEventListener('dragend', () => {
    state.dragGeneralId = null;
    clearDragClasses();
  });

  // Global Click Delegation
  document.addEventListener('click', async e => {
    const closeTarget = e.target.closest('[data-close-modal]');
    if (closeTarget) { closeModal(closeTarget.dataset.closeModal); return; }
    if (e.target.classList.contains('modal-backdrop')) { closeModal(e.target.id); return; }

    if (e.target.id === 'modalLogoutBtn') {
      signOut();
      syncAuthUI();
      closeModal('detailModal');
      renderCurrentRoute();
      showToast('已登出帳號');
      return;
    }

    const stepGen = e.target.closest('[data-step-gen]');
    if (stepGen && store.user.isAdmin) {
      e.stopPropagation();
      const [gid, dirStr] = stepGen.dataset.stepGen.split(':');
      stepGeneralOrder(gid, state.genFilter.mode, Number(dirStr));
      updateGeneralsContainerOnly();
      return;
    }

    const saveCrop = e.target.closest('[data-save-crop]');
    if (saveCrop && store.user.isAdmin) {
      const gid = saveCrop.dataset.saveCrop;
      const x = Number(document.getElementById('cropRangeX').value);
      const y = Number(document.getElementById('cropRangeY').value);
      const scale = Number(document.getElementById('cropRangeScale').value) / 100;
      setGeneralCrop(gid, { x, y, scale });
      renderCurrentRoute();
      showToast('已儲存頭像微調位置！');
      return;
    }

    const resetCrop = e.target.closest('[data-reset-crop]');
    if (resetCrop && store.user.isAdmin) {
      const gid = resetCrop.dataset.resetCrop;
      setGeneralCrop(gid, null);
      openModal('detailModal', renderGeneralDetailModal(gid));
      renderCurrentRoute();
      showToast('已還原該武將預設頭像位置');
      return;
    }

    const openGen = e.target.closest('[data-open-general]');
    if (openGen) {
      closeModal('searchModal');
      openModal('detailModal', renderGeneralDetailModal(openGen.dataset.openGeneral));
      return;
    }

    const openSkill = e.target.closest('[data-open-skill]');
    if (openSkill && openSkill.dataset.openSkill) {
      closeModal('searchModal');
      openModal('detailModal', renderSkillDetailModal(openSkill.dataset.openSkill));
      return;
    }

    const toggleRecGen = e.target.closest('[data-toggle-rec-gen]');
    if (toggleRecGen && store.user.isAdmin) {
      toggleRecGen.classList.toggle('active');
      return;
    }

    const editRangeCell = e.target.closest('[data-edit-range]');
    if (editRangeCell && store.user.isAdmin) {
      const [kind] = editRangeCell.dataset.editRange.split(':');
      const cur = editRangeCell.dataset.val || '.';
      const cycle = kind === 'cast' ? ['.', 'R', 'W'] : ['.', 'B', 'W'];
      const next = cycle[(cycle.indexOf(cur) + 1) % cycle.length];
      editRangeCell.dataset.val = next;
      editRangeCell.className = next === '.' ? 'rg-cell' : `rg-cell rg-${next}`;
      return;
    }

    const resetSkillBtn = e.target.closest('[data-reset-skill]');
    if (resetSkillBtn && store.user.isAdmin) {
      const sid = resetSkillBtn.dataset.resetSkill;
      resetSingleSkill(sid);
      openModal('detailModal', renderSkillDetailModal(sid));
      if (state.route === 'skills') updateSkillsContainerOnly();
      else renderCurrentRoute();
      showToast('已還原該戰法為預設資料');
      return;
    }

    const openVid = e.target.closest('[data-open-video]');
    if (openVid) {
      closeModal('searchModal');
      openModal('detailModal', renderVideoModal(openVid.dataset.openVideo));
      return;
    }

    const loadTeam = e.target.closest('[data-load-team]');
    if (loadTeam) {
      loadTeamIntoBuilder(loadTeam.dataset.loadTeam);
      closeModal('searchModal');
      closeModal('detailModal');
      navigate('builder');
      showToast('已載入陣容與陣型至配隊模擬器！');
      return;
    }

    const addBuilder = e.target.closest('[data-add-builder]');
    if (addBuilder) {
      const res = addGeneralToBuilder(addBuilder.dataset.addBuilder);
      closeModal('detailModal');
      navigate('builder');
      showToast(res === 'exists' ? '該武將已在配隊模擬器中' : '已加入配隊模擬器！');
      return;
    }

    // Home & Generals Page Tier Modes / Filters
    const homeTierMode = e.target.closest('[data-home-tier-mode]');
    if (homeTierMode) { state.homeTierMode = homeTierMode.dataset.homeTierMode; renderCurrentRoute(); return; }
    const genBoard = e.target.closest('[data-gen-board]');
    if (genBoard) { state.genFilter.view = 'board'; state.genFilter.mode = genBoard.dataset.genBoard; renderCurrentRoute(); return; }
    const genView = e.target.closest('[data-gen-view]');
    if (genView) { state.genFilter.view = genView.dataset.genView; renderCurrentRoute(); return; }
    const gFac = e.target.closest('[data-gen-fac]');
    if (gFac) { state.genFilter.faction = gFac.dataset.genFac; renderCurrentRoute(); return; }
    const gTroop = e.target.closest('[data-gen-troop]');
    if (gTroop) { state.genFilter.troop = gTroop.dataset.genTroop; renderCurrentRoute(); return; }
    const gTier = e.target.closest('[data-gen-tier]');
    if (gTier) { state.genFilter.tier = gTier.dataset.genTier; renderCurrentRoute(); return; }

    // Skills Page Filters
    const sCat = e.target.closest('[data-skill-cat]');
    if (sCat) { state.skillFilter.category = sCat.dataset.skillCat; renderCurrentRoute(); return; }
    const sType = e.target.closest('[data-skill-type]');
    if (sType) { state.skillFilter.type = sType.dataset.skillType; renderCurrentRoute(); return; }
    const sDt = e.target.closest('[data-skill-dt]');
    if (sDt) { state.skillFilter.damageType = sDt.dataset.skillDt; renderCurrentRoute(); return; }

    // Teams Page Filters
    const tFac = e.target.closest('[data-team-fac]');
    if (tFac) { state.teamFilter.faction = tFac.dataset.teamFac; renderCurrentRoute(); return; }

    // Builder Actions
    const selFormation = e.target.closest('[data-select-formation]');
    if (selFormation) {
      store.builder.formationId = selFormation.dataset.selectFormation;
      renderCurrentRoute();
      return;
    }

    const swapSlot = e.target.closest('[data-swap-slot]');
    if (swapSlot) {
      const [a, b] = swapSlot.dataset.swapSlot.split(':').map(Number);
      swapBuilderSlots(a, b);
      renderCurrentRoute();
      return;
    }

    const pickGen = e.target.closest('[data-pick-general]');
    if (pickGen) {
      const slotIdx = Number(pickGen.dataset.pickGeneral);
      state.pickerCtx = { type: 'general', slotIdx, faction: '全部', search: '' };
      openModal('detailModal', renderGeneralPickerModal(slotIdx));
      return;
    }

    const pickerFac = e.target.closest('[data-picker-fac]');
    if (pickerFac) {
      state.pickerCtx.faction = pickerFac.dataset.pickerFac;
      document.getElementById('detailModalBody').innerHTML = renderGeneralPickerModal(
        state.pickerCtx.slotIdx, state.pickerCtx.search, state.pickerCtx.faction
      );
      return;
    }

    const selectGen = e.target.closest('[data-select-general]');
    if (selectGen) {
      const [idxStr, gid] = selectGen.dataset.selectGeneral.split(':');
      const idx = Number(idxStr);
      const gen = store.generalMap.get(gid);
      if (gen) {
        store.builder.slots[idx] = {
          generalId: gid,
          skillIds: [gen.recommendedSkillIds?.[0] || null, gen.recommendedSkillIds?.[1] || null]
        };
      }
      closeModal('detailModal');
      renderCurrentRoute();
      return;
    }

    const pickSkill = e.target.closest('[data-pick-skill]');
    if (pickSkill) {
      const [idxStr, skStr] = pickSkill.dataset.pickSkill.split(':');
      state.pickerCtx = { type: 'skill', slotIdx: Number(idxStr), skillSlotIdx: Number(skStr), search: '' };
      openModal('detailModal', renderSkillPickerModal(Number(idxStr), Number(skStr)));
      return;
    }

    const selectSkill = e.target.closest('[data-select-skill]');
    if (selectSkill) {
      const [idxStr, skStr, sid] = selectSkill.dataset.selectSkill.split(':');
      store.builder.slots[Number(idxStr)].skillIds[Number(skStr)] = sid || null;
      closeModal('detailModal');
      renderCurrentRoute();
      return;
    }

    const clearSlot = e.target.closest('[data-clear-slot]');
    if (clearSlot) {
      const idx = Number(clearSlot.dataset.clearSlot);
      store.builder.slots[idx] = { generalId: null, skillIds: [null, null] };
      renderCurrentRoute();
      return;
    }

    if (e.target.id === 'builderClearBtn') {
      clearBuilder();
      renderCurrentRoute();
      showToast('已清空模擬器陣容');
      return;
    }

    if (e.target.id === 'builderCopyLinkBtn') {
      const url = `${window.location.origin}${window.location.pathname}#builder?team=${encodeBuilderToQuery()}`;
      try {
        await navigator.clipboard.writeText(url);
        showToast('分享連結已複製到剪貼簿！');
      } catch {
        prompt('複製下方連結分享給盟友：', url);
      }
      return;
    }

    if (e.target.id === 'builderCopyTextBtn') {
      const text = buildTeamTextSummary();
      try {
        await navigator.clipboard.writeText(text);
        showToast('純文字配隊清單已複製！');
      } catch {
        prompt('複製下方配隊清單：', text);
      }
    }
  });

  document.addEventListener('change', e => {
    if (e.target.id === 'genSortSelect') {
      state.genFilter.sort = e.target.value;
      updateGeneralsContainerOnly();
    } else if (e.target.id === 'builderPresetSelect' && e.target.value) {
      loadTeamIntoBuilder(e.target.value);
      renderCurrentRoute();
      showToast('已套用推薦陣容與陣型！');
    } else if (e.target.dataset.adminTier && store.user.isAdmin) {
      const [gid, field] = e.target.dataset.adminTier.split(':');
      const gen = store.generalMap.get(gid);
      if (gen) {
        gen[field] = e.target.value;
        saveAdminOverrides();
        renderCurrentRoute();
        showToast(`已更新 ${gen.name} 的階級為 ${e.target.value}`);
      }
    }
  });

const ADMIN_PASS_HASH = '7406e68a2dbe0ba19c1c70e1fe355787850e33432abecc18761ca16b81c609c5';

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

  document.addEventListener('submit', async e => {
    if (e.target.id === 'heroSearchForm') {
      e.preventDefault();
      const q = document.getElementById('heroSearchInput').value;
      openSearch(q);
    } else if (e.target.id === 'adminSkillEditForm' && store.user.isAdmin) {
      e.preventDefault();
      const form = e.target;
      const sid = form.dataset.skillId;
      const fd = new FormData(form);
      const readGrid = kind => {
        const gridEl = form.querySelector(`[data-edit-grid="${kind}"]`);
        if (!gridEl) return undefined;
        const cells = Array.from(gridEl.querySelectorAll('.rg-cell')).map(el => el.dataset.val || '.');
        if (cells.length !== 81) return undefined;
        const rows = [];
        for (let r = 0; r < 9; r++) rows.push(cells.slice(r * 9, (r + 1) * 9).join(''));
        return rows;
      };
      const recommendedFor = Array.from(form.querySelectorAll('[data-toggle-rec-gen].active')).map(el => el.dataset.toggleRecGen);
      const patch = {
        name: String(fd.get('name') || '').trim(),
        grade: String(fd.get('grade') || 'S'),
        category: String(fd.get('category') || '戰鬥戰法'),
        type: String(fd.get('type') || '主動'),
        cooldown: String(fd.get('cooldown') || '').trim(),
        target: String(fd.get('target') || '').trim(),
        counter: String(fd.get('counter') || '—'),
        damageType: String(fd.get('damageType') || '').trim(),
        troopLimit: String(fd.get('troopLimit') || '').trim(),
        sourceGeneral: String(fd.get('sourceGeneral') || '').trim(),
        description: String(fd.get('description') || '').trim(),
        recommendedFor
      };
      const castRange = readGrid('cast');
      const aoeRange = readGrid('aoe');
      if (castRange) patch.castRange = castRange;
      if (aoeRange) patch.aoeRange = aoeRange;
      updateSkillData(sid, patch);
      openModal('detailModal', renderSkillDetailModal(sid));
      if (state.route === 'skills') updateSkillsContainerOnly();
      else renderCurrentRoute();
      showToast(`已儲存「${patch.name}」修改（可於上方管理列匯出 skills.json）`);
    } else if (e.target.id === 'loginForm') {
      e.preventDefault();
      const email = document.getElementById('loginEmailInput').value.trim().toLowerCase();
      const pass = document.getElementById('loginPassInput').value;
      if (isAdminEmail(email)) {
        const hash = await sha256Hex(pass);
        if (hash !== ADMIN_PASS_HASH) {
          showToast('管理員密碼錯誤，請再試一次');
          return;
        }
      }
      const isAdm = signIn(email);
      syncAuthUI();
      closeModal('detailModal');
      renderCurrentRoute();
      showToast(isAdm ? `歡迎管理員 ${email}！已啟用編輯工具` : `已登入：${email}`);
    }
  });
}

async function init() {
  try {
    await loadAllData();
    syncAuthUI();
    state.route = parseHash();
    const hasLoadedFromUrl = store.builder.slots.some(s => s.generalId);
    if (!hasLoadedFromUrl && store.teams.length) {
      loadTeamIntoBuilder(store.teams[0].id);
    }
    bindEvents();
    renderCurrentRoute();
  } catch (err) {
    document.getElementById('appRoot').innerHTML = `
      <div class="container">
        <div class="synergy-box" style="padding:28px;text-align:center;">
          <h2 style="color:#fca5a5;">資料載入失敗</h2>
          <p style="color:var(--text-muted);">請確認透過本機伺服器開啟（例如 <code>python3 -m http.server 8080</code>），而非直接用 <code>file://</code> 雙擊開啟。</p>
          <pre style="text-align:left;font-size:0.8rem;color:var(--text-dim);">${esc(err.message)}</pre>
        </div>
      </div>
    `;
  }
}

init();
