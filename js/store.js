// Central data store, auth/admin overrides, and Team Builder URL serialization

const TIER_RANK = { 'T0': 0, 'T0.5': 1, 'T1': 2, 'T2': 3 };
export const ADMIN_EMAIL = 'andyks.design@gmail.com';
const ADMIN_EMAILS = new Set(['andyks.design@gmail.com', 'andyks.desgin@gmail.com']);

export function isAdminEmail(email) {
  return Boolean(email && ADMIN_EMAILS.has(email.trim().toLowerCase()));
}
const STORAGE_USER_KEY = 'sgz_wt_user_v1';
const STORAGE_OVERRIDE_KEY = 'sgz_wt_admin_overrides_v1';

export const store = {
  generals: [],
  skills: [],
  teams: [],
  formations: [],
  videos: [],
  channel: {},
  meta: {},
  generalMap: new Map(),
  skillMap: new Map(),
  teamMap: new Map(),
  formationMap: new Map(),
  videoMap: new Map(),

  user: {
    email: null,
    isAdmin: false
  },

  // Base copy for reset & clean export
  baseGenerals: [],
  baseSkills: [],

  builder: {
    formationId: 'long-xiang',
    slots: [
      { generalId: null, skillIds: [null, null] },
      { generalId: null, skillIds: [null, null] },
      { generalId: null, skillIds: [null, null] },
      { generalId: null, skillIds: [null, null] },
      { generalId: null, skillIds: [null, null] }
    ]
  }
};

export function loadSavedAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_USER_KEY);
    if (!raw) return;
    const u = JSON.parse(raw);
    if (u?.email) {
      store.user.email = u.email;
      store.user.isAdmin = isAdminEmail(u.email);
    }
  } catch { /* ignore */ }
}

export function signIn(email) {
  const clean = email.trim().toLowerCase();
  store.user.email = clean;
  store.user.isAdmin = isAdminEmail(clean);
  localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(store.user));
  return store.user.isAdmin;
}

export function signOut() {
  store.user.email = null;
  store.user.isAdmin = false;
  localStorage.removeItem(STORAGE_USER_KEY);
}

export function saveAdminOverrides() {
  const baseSkillMap = new Map(store.baseSkills.map(s => [s.id, s]));
  const overrides = {
    order: store.generals.map(g => g.id),
    generals: {},
    skills: {}
  };
  store.generals.forEach(g => {
    overrides.generals[g.id] = {
      pvpTier: g.pvpTier,
      pveTier: g.pveTier,
      crop: g.crop || null
    };
  });
  store.skills.forEach(s => {
    const base = baseSkillMap.get(s.id);
    if (!base || JSON.stringify(s) !== JSON.stringify(base)) {
      overrides.skills[s.id] = s;
    }
  });
  localStorage.setItem(STORAGE_OVERRIDE_KEY, JSON.stringify(overrides));
}

export function applyAdminOverrides() {
  try {
    const raw = localStorage.getItem(STORAGE_OVERRIDE_KEY);
    if (!raw) return;
    const ov = JSON.parse(raw);
    if (ov.generals) {
      store.generals.forEach(g => {
        const patch = ov.generals[g.id];
        if (patch) {
          if (patch.pvpTier) g.pvpTier = patch.pvpTier;
          if (patch.pveTier) g.pveTier = patch.pveTier;
          if (patch.crop) g.crop = patch.crop;
        }
      });
    }
    if (ov.skills) {
      store.skills.forEach(s => {
        const patch = ov.skills[s.id];
        if (patch) Object.assign(s, patch);
      });
    }
    if (Array.isArray(ov.order)) {
      const rank = new Map(ov.order.map((id, i) => [id, i]));
      store.generals.sort((a, b) => (rank.get(a.id) ?? 9999) - (rank.get(b.id) ?? 9999));
    }
  } catch { /* ignore */ }
}

export function resetAdminOverrides() {
  localStorage.removeItem(STORAGE_OVERRIDE_KEY);
  store.generals = JSON.parse(JSON.stringify(store.baseGenerals));
  store.generalMap = new Map(store.generals.map(g => [g.id, g]));
  store.skills = JSON.parse(JSON.stringify(store.baseSkills));
  store.skillMap = new Map(store.skills.map(s => [s.id, s]));
}

export function updateSkillData(skillId, patch) {
  const s = store.skillMap.get(skillId);
  if (!s) return null;
  Object.assign(s, patch);
  saveAdminOverrides();
  return s;
}

export function resetSingleSkill(skillId) {
  const cur = store.skillMap.get(skillId);
  const base = store.baseSkills.find(s => s.id === skillId);
  if (!cur || !base) return null;
  Object.keys(cur).forEach(k => delete cur[k]);
  Object.assign(cur, JSON.parse(JSON.stringify(base)));
  saveAdminOverrides();
  return cur;
}

export function exportSkillsJsonString() {
  return JSON.stringify({ skills: store.skills }, null, 2) + '\n';
}

export function moveGeneralInTier(generalId, mode, targetTier, targetGeneralId = null, placeAfter = false) {
  const field = mode === 'pve' ? 'pveTier' : 'pvpTier';
  const gen = store.generalMap.get(generalId);
  if (!gen) return;

  const wasSameTier = gen[field] === targetTier;
  const oldIdx = store.generals.findIndex(g => g.id === generalId);
  const oldTargetIdx = targetGeneralId ? store.generals.findIndex(g => g.id === targetGeneralId) : -1;

  gen[field] = targetTier;

  // Reorder inside store.generals array
  if (oldIdx !== -1) store.generals.splice(oldIdx, 1);

  if (targetGeneralId && targetGeneralId !== generalId) {
    const targetIdx = store.generals.findIndex(g => g.id === targetGeneralId);
    if (targetIdx !== -1) {
      const shouldPlaceAfter = placeAfter || (wasSameTier && oldIdx !== -1 && oldTargetIdx !== -1 && oldIdx < oldTargetIdx);
      store.generals.splice(shouldPlaceAfter ? targetIdx + 1 : targetIdx, 0, gen);
    } else {
      store.generals.push(gen);
    }
  } else {
    store.generals.push(gen);
  }
  saveAdminOverrides();
}

export function stepGeneralOrder(generalId, mode, direction) {
  const field = mode === 'pve' ? 'pveTier' : 'pvpTier';
  const gen = store.generalMap.get(generalId);
  if (!gen) return;
  const sameTier = store.generals.filter(g => g[field] === gen[field]);
  const posInTier = sameTier.findIndex(g => g.id === generalId);
  const swapTarget = sameTier[posInTier + direction];
  if (!swapTarget) return;

  const idxA = store.generals.findIndex(g => g.id === generalId);
  const idxB = store.generals.findIndex(g => g.id === swapTarget.id);
  const tmp = store.generals[idxA];
  store.generals[idxA] = store.generals[idxB];
  store.generals[idxB] = tmp;
  saveAdminOverrides();
}

export function setGeneralCrop(generalId, crop) {
  const gen = store.generalMap.get(generalId);
  if (!gen) return;
  if (!crop) delete gen.crop;
  else gen.crop = crop;
  saveAdminOverrides();
}

export function exportGeneralsJsonString() {
  return JSON.stringify({ meta: store.meta, generals: store.generals }, null, 2) + '\n';
}

export async function loadAllData() {
  loadSavedAuth();
  const [gData, sData, tData, fData, vData] = await Promise.all([
    fetch('data/generals.json').then(r => r.json()),
    fetch('data/skills.json').then(r => r.json()),
    fetch('data/teams.json').then(r => r.json()),
    fetch('data/formations.json').then(r => r.json()),
    fetch('data/videos.json').then(r => r.json())
  ]);

  store.meta = gData.meta || {};
  store.baseGenerals = gData.generals || [];
  store.generals = JSON.parse(JSON.stringify(store.baseGenerals));
  store.baseSkills = sData.skills || [];
  store.skills = JSON.parse(JSON.stringify(store.baseSkills));
  store.teams = tData.teams || [];
  store.formations = fData.formations || [];
  store.videos = vData.videos || [];
  store.channel = vData.channel || {};

  applyAdminOverrides();

  store.generalMap = new Map(store.generals.map(g => [g.id, g]));
  store.skillMap = new Map(store.skills.map(s => [s.id, s]));
  store.teamMap = new Map(store.teams.map(t => [t.id, t]));
  store.formationMap = new Map(store.formations.map(f => [f.id, f]));
  store.videoMap = new Map(store.videos.map(v => [v.id, v]));
}

export function tierValue(tier) {
  return TIER_RANK[tier] ?? 9;
}

export function effectiveFaction(general) {
  if (!general) return null;
  return general.coopFaction || general.faction;
}

export function factionDisplay(general) {
  if (!general) return '';
  return general.coopFaction ? `${general.faction}・${general.coopFaction}` : general.faction;
}

export function loadTeamIntoBuilder(teamId) {
  const team = store.teamMap.get(teamId);
  if (!team) return false;
  store.builder.formationId = store.formationMap.has(team.formationId) ? team.formationId : 'feng-shi';
  const nextSlots = Array.from({ length: 5 }, () => ({ generalId: null, skillIds: [null, null] }));
  team.slots.forEach((sl, idx) => {
    const posIdx = (sl.formationSlot ? sl.formationSlot - 1 : idx);
    if (posIdx >= 0 && posIdx < 5) {
      nextSlots[posIdx] = {
        generalId: sl.generalId || null,
        skillIds: [sl.skillIds?.[0] || null, sl.skillIds?.[1] || null]
      };
    }
  });
  store.builder.slots = nextSlots;
  return true;
}

export function addGeneralToBuilder(generalId) {
  if (!store.generalMap.has(generalId)) return false;
  const existsIdx = store.builder.slots.findIndex(s => s.generalId === generalId);
  if (existsIdx !== -1) return 'exists';
  const emptyIdx = store.builder.slots.findIndex(s => !s.generalId);
  const targetIdx = emptyIdx !== -1 ? emptyIdx : 0;
  const gen = store.generalMap.get(generalId);
  store.builder.slots[targetIdx] = {
    generalId,
    skillIds: [
      gen.recommendedSkillIds?.[0] || null,
      gen.recommendedSkillIds?.[1] || null
    ]
  };
  return true;
}

export function swapBuilderSlots(idxA, idxB) {
  if (idxA === idxB || idxA < 0 || idxB < 0 || idxA > 4 || idxB > 4) return;
  const tmp = store.builder.slots[idxA];
  store.builder.slots[idxA] = store.builder.slots[idxB];
  store.builder.slots[idxB] = tmp;
}

export function clearBuilder() {
  store.builder.formationId = 'feng-shi';
  store.builder.slots = Array.from({ length: 5 }, () => ({ generalId: null, skillIds: [null, null] }));
}

export function encodeBuilderToQuery() {
  const payload = {
    f: store.builder.formationId,
    s: store.builder.slots.map(sl => [sl.generalId || '', sl.skillIds[0] || '', sl.skillIds[1] || ''])
  };
  const json = JSON.stringify(payload);
  return btoa(unescape(encodeURIComponent(json)));
}

export function decodeBuilderFromQuery(encoded) {
  try {
    const json = decodeURIComponent(escape(atob(encoded)));
    const payload = JSON.parse(json);
    if (payload.f && store.formationMap.has(payload.f)) {
      store.builder.formationId = payload.f;
    }
    if (Array.isArray(payload.s) && payload.s.length === 5) {
      store.builder.slots = payload.s.map(item => ({
        generalId: store.generalMap.has(item[0]) ? item[0] : null,
        skillIds: [
          store.skillMap.has(item[1]) ? item[1] : null,
          store.skillMap.has(item[2]) ? item[2] : null
        ]
      }));
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
