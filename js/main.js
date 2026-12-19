// ============================================================
// main.js — 应用编排：UI 绑定 / 世界生成流程 / 统计
// ============================================================
import * as THREE from 'three';
import { B } from './blocks.js';
import { buildAtlas, buildWaterTexture } from './atlas.js';
import { generateTerrain } from './generator.js';
import { decorateWorld } from './structures.js';
import { meshChunk, CHUNK } from './mesher.js';
import { Viewer } from './scene.js';
import { seededRandom } from './noise.js';
import { t, getLang, onLangChange } from './i18n.js';
import { CHECKPOINT_KEY, VALID_ATMOSPHERES, encodeCheckpoint, decodeCheckpoint } from './checkpoint.js';

const WORLD_PRESETS = {
  alpine:      { seedStr: 'alpine-2026',   mountainAmp: 1.9, waterDelta: -1, vegetation: 0.9, villageCount: 1, atmosphere: 'day' },
  cherry:      { seedStr: 'sakura-2026',   mountainAmp: 0.9, waterDelta: 0,  vegetation: 1.8, villageCount: 2, atmosphere: 'dawn' },
  archipelago: { seedStr: 'azure-isles',   mountainAmp: 1.1, waterDelta: 3,  vegetation: 1.2, villageCount: 1, atmosphere: 'day' },
  village:     { seedStr: 'harvest-haven', mountainAmp: 0.6, waterDelta: -1, vegetation: 1.1, villageCount: 3, atmosphere: 'dusk' },
  ruins:       { seedStr: 'mist-ruins',    mountainAmp: 1.4, waterDelta: 1,  vegetation: 1.4, villageCount: 1, atmosphere: 'overcast' },
  starlight:   { seedStr: 'cosmos-12',     mountainAmp: 1.8, waterDelta: 0,  vegetation: 1.0, villageCount: 2, atmosphere: 'night' },
};

const SCULPT_TOOLS = {
  view:   { mode: 'view' },
  break:  { mode: 'break' },
  stone:  { mode: 'place', block: B.STONE },
  wood:   { mode: 'place', block: B.PLANK },
  cherry: { mode: 'place', block: B.LEAVES_CHERRY },
  glow:   { mode: 'place', block: B.GLOW },
};
const SCULPT_ORDER = ['view', 'break', 'stone', 'wood', 'cherry', 'glow'];

async function boot() {

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const panel = $('panel');
const seedInput = $('seedInput');
const btnGenerate = $('btnGenerate');
const btnRandom = $('btnRandom');
const btnCopySeed = $('btnCopySeed');
const btnShareLink = $('btnShareLink');
const btnFly = $('btnFly');
const btnSave = $('btnSaveWorld');
const btnLoad = $('btnLoadWorld');
const btnLandmark = $('btnLandmark');
const btnSnapshot = $('btnSnapshot');
const btnCollapsePanel = $('btnCollapsePanel');
const btnShowPanel = $('btnShowPanel');
const btnHelp = $('btnHelp');
const btnCloseHelp = $('btnCloseHelp');
const shortcutsPopover = $('shortcutsPopover');
const presetGrid = $('presetGrid');
const sculptBar = $('sculptBar');
const chkRotate = $('chkRotate');
const chkLightweight = $('chkLightweight');
const selAtmo = $('paramAtmo');
const overlay = $('overlay');
const overlayText = $('overlayText');
const overlayBar = $('overlayBar');

const sliderBindings = [
  { input: $('paramAmp'), label: $('valAmp'), fmt: v => v.toFixed(1) },
  { input: $('paramWater'), label: $('valWater'), fmt: v => (v > 0 ? '+' + v : '' + v) },
  { input: $('paramVeg'), label: $('valVeg'), fmt: v => v.toFixed(1) },
  { input: $('paramVillage'), label: $('valVillage'), fmt: v => '' + v },
  { input: $('paramSize'), label: $('valSize'), fmt: v => '' + v },
];

// ---------- 纹理（与种子无关，固定视觉风格） ----------
const atlasTex = buildAtlas('block-world-v1');
const waterTex = buildWaterTexture('block-water-v1');

// ---------- 场景 ----------
chkLightweight.checked = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
try {
  const preference = localStorage.getItem('block-world.lightweight');
  if (preference !== null) chkLightweight.checked = preference === 'true';
} catch { /* 隐私模式下仍允许本次切换 */ }
const viewer = new Viewer(canvas, atlasTex, waterTex, chkLightweight.checked);
chkLightweight.addEventListener('change', () => {
  viewer.setLightweight(chkLightweight.checked);
  try { localStorage.setItem('block-world.lightweight', String(chkLightweight.checked)); } catch { /* ignore */ }
});
viewer.onStats = ({ fps, calls, tris }) => {
  $('statFps').textContent = fps;
  $('statCalls').textContent = calls;
  $('statTris').textContent = tris >= 1000 ? (tris / 1000).toFixed(0) + 'k' : tris;
};
viewer.onFlyChange = (on) => {
  btnFly.classList.toggle('active', on);
  btnFly.textContent = on ? t('btn.fly.exit') : t('btn.fly');
  if (on) viewer.setHoverBox(null);
};

btnFly.addEventListener('click', () => viewer.toggleFly(!viewer.fly.on));
chkRotate.addEventListener('change', () => viewer.setAutoRotate(chkRotate.checked));

// 天空氛围（默认「清爽白昼」与初始状态完全一致）
const applyAtmo = (syncUrl = false) => {
  viewer.setAtmosphere(selAtmo.value);
  // 去掉选项里的「（默认）/(default)」括注，仅保留氛围名
  $('valAtmo').textContent = selAtmo.options[selAtmo.selectedIndex].text.replace(/\s*[（(].*?[）)]\s*/, '');
  syncActivePreset();
  if (syncUrl && _lastParams) {
    try { history.replaceState(null, '', '#' + encodeShareHash(_lastParams, selAtmo.value)); } catch { /* ignore */ }
  }
};
selAtmo.addEventListener('change', () => applyAtmo(true));

// 面板收起 / 展开 & 快捷键提示浮层
let panelCollapsed = false;
function setPanelCollapsed(collapsed) {
  panelCollapsed = !!collapsed;
  panel.classList.toggle('collapsed', panelCollapsed);
  document.body.classList.toggle('panel-collapsed', panelCollapsed);
  btnShowPanel.classList.toggle('hidden', !panelCollapsed);
}
btnCollapsePanel.addEventListener('click', () => setPanelCollapsed(true));
btnShowPanel.addEventListener('click', () => setPanelCollapsed(false));

function setHelpOpen(open) {
  shortcutsPopover.classList.toggle('hidden', !open);
  btnHelp.classList.toggle('active', open);
  btnHelp.setAttribute('aria-expanded', String(open));
}
btnHelp.addEventListener('click', (e) => {
  e.stopPropagation();
  setHelpOpen(shortcutsPopover.classList.contains('hidden'));
});
btnCloseHelp.addEventListener('click', () => setHelpOpen(false));
document.addEventListener('click', (e) => {
  if (!shortcutsPopover.classList.contains('hidden') &&
      !shortcutsPopover.contains(e.target) && e.target !== btnHelp) {
    setHelpOpen(false);
  }
});

// 语言切换：刷新所有运行时拼装的文案
onLangChange(() => {
  btnFly.textContent = viewer.fly.on ? t('btn.fly.exit') : t('btn.fly');
  applyAtmo();
  if (_lastSeedUsed) $('worldName').textContent = worldName(_lastSeedUsed);
  refreshWorldActions();
  if (!overlay.classList.contains('hidden') && _lastProgressKey) {
    overlayText.textContent = t(_lastProgressKey);
  }
});

// ---------- 世界名称（由种子派生，小彩蛋） ----------
const SYL = ['lo', 'ri', 'an', 'tha', 'mel', 'dor', 'win', 'gal', 'fen', 'bel', 'nor', 'sil', 'ar', 'eth'];

function worldName(seedStr) {
  const r = seededRandom(seedStr, 'name');
  const pick = (arr) => arr[(r() * arr.length) | 0];
  const syl = pick(SYL) + pick(SYL) + (r() < 0.5 ? pick(SYL) : '');
  const a = t('name.a');
  const b = t('name.b');
  const land = getLang() === 'en'
    ? `${pick(a)} ${pick(b)}`
    : `${pick(a)}${pick(b)}`;
  return `${land} · ${syl[0].toUpperCase() + syl.slice(1)}`;
}

// ---------- 参数 ----------
function readParams() {
  return {
    seedStr: seedInput.value.trim() || String((Math.random() * 1e9) | 0),
    size: parseInt($('paramSize').value, 10),
    mountainAmp: parseFloat($('paramAmp').value),
    waterDelta: parseInt($('paramWater').value, 10),
    vegetation: parseFloat($('paramVeg').value),
    villageCount: parseInt($('paramVillage').value, 10),
  };
}

// 滑块填充色与数值联动
function refreshSliders() {
  for (const { input, label, fmt } of sliderBindings) {
    const min = parseFloat(input.min), max = parseFloat(input.max);
    const v = parseFloat(input.value);
    input.style.setProperty('--fill', `${((v - min) / (max - min)) * 100}%`);
    label.textContent = fmt(v);
  }
}
function applyWorldParams(params) {
  seedInput.value = params.seedStr;
  $('paramAmp').value = params.mountainAmp;
  $('paramWater').value = params.waterDelta;
  $('paramVeg').value = params.vegetation;
  $('paramVillage').value = params.villageCount;
  $('paramSize').value = params.size;
  refreshSliders();
  syncActivePreset();
}

function syncActivePreset() {
  if (!presetGrid) return;
  const seed = seedInput.value.trim();
  const amp = parseFloat($('paramAmp').value);
  const water = parseInt($('paramWater').value, 10);
  const veg = parseFloat($('paramVeg').value);
  const vill = parseInt($('paramVillage').value, 10);
  const atmo = selAtmo.value;
  presetGrid.querySelectorAll('.preset-chip').forEach((btn) => {
    const p = WORLD_PRESETS[btn.dataset.preset];
    const match = !!p && p.seedStr === seed &&
      Math.abs(p.mountainAmp - amp) < 1e-6 &&
      p.waterDelta === water &&
      Math.abs(p.vegetation - veg) < 1e-6 &&
      p.villageCount === vill &&
      p.atmosphere === atmo;
    btn.classList.toggle('active', match);
  });
}

presetGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('.preset-chip');
  if (!btn || generating) return;
  const preset = WORLD_PRESETS[btn.dataset.preset];
  if (!preset) return;
  const size = parseInt($('paramSize').value, 10);
  applyWorldParams({ ...preset, size });
  selAtmo.value = preset.atmosphere;
  applyAtmo(false);
  regenerate();
});

sliderBindings.forEach(b => b.input.addEventListener('input', () => {
  refreshSliders();
  syncActivePreset();
}));
seedInput.addEventListener('input', syncActivePreset);
refreshSliders();
applyAtmo(false);

// ---------- 生成流程 ----------
let generating = false;
let _lastTerra = null;
let _lastDeco = null;
let _blockCount = 0;
// 仅记录每个手动编辑过的格子的最终值，避免存储整个世界。
let voxelEdits = new Map();
let landmarks = [];
let landmarkIndex = -1;
let worldStatus = null;

function formatBlocks(n) {
  return n >= 1000 ? (n / 1000).toFixed(0) + 'k' : String(n);
}

function isSameWorld(a, b) {
  return !!a && !!b &&
    a.seedStr === b.seedStr &&
    a.size === b.size &&
    a.mountainAmp === b.mountainAmp &&
    a.waterDelta === b.waterDelta &&
    a.vegetation === b.vegetation &&
    a.villageCount === b.villageCount;
}

function refreshWorldActions() {
  btnSave.disabled = generating || !_lastParams;
  btnLoad.disabled = generating;
  btnLandmark.disabled = generating || !landmarks.length;
  btnSnapshot.disabled = generating || !_lastParams;
  $('worldStatus').textContent = worldStatus ? t(worldStatus) : '';
  const landmark = landmarks[landmarkIndex];
  $('landmarkStatus').textContent = landmark
    ? `${t(landmark.label)} · ${landmarkIndex + 1}/${landmarks.length} · ${landmark.x}, ${landmark.z}`
    : _lastParams && !landmarks.length ? t('landmark.empty') : '';
}

function showWorldStatus(key) {
  worldStatus = key;
  refreshWorldActions();
}

function visitNextLandmark() {
  if (generating || !landmarks.length) return;
  landmarkIndex = (landmarkIndex + 1) % landmarks.length;
  const { x, z, label } = landmarks[landmarkIndex];
  const y = _lastTerra.hmap[x * _lastParams.size + z] + (label === 'landmark.tower' ? 5 : 2);
  viewer.toggleFly(false);
  viewer.focusOn(x + 0.5, y, z + 0.5, label === 'landmark.village' ? 38 : 26, { smooth: true, duration: 620 });
  refreshWorldActions();
}

btnLandmark.addEventListener('click', visitNextLandmark);

function takeSnapshot() {
  if (generating || !_lastParams) return;
  try {
    const dataUrl = viewer.captureDataURL();
    const rawSeed = _lastSeedUsed || seedInput.value.trim() || 'world';
    const safeSeed = (rawSeed.replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]+/g, '-').replace(/^-+|-+$/g, '') || 'world').slice(0, 40);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `block-world-${safeSeed}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showWorldStatus('snap.ok');
  } catch {
    showWorldStatus('snap.fail');
  }
}

btnSnapshot.addEventListener('click', takeSnapshot);

btnSave.addEventListener('click', () => {
  if (generating || !_lastParams) return;
  try {
    const view = {
      atmosphere: selAtmo.value,
      autoRotate: chkRotate.checked,
      position: viewer.camera.position.toArray(),
      target: viewer.fly.on
        ? viewer.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(14).add(viewer.camera.position).toArray()
        : viewer.controls.target.toArray(),
      landmark: landmarkIndex,
    };
    localStorage.setItem(CHECKPOINT_KEY, encodeCheckpoint(_lastParams, view, [...voxelEdits]));
    showWorldStatus('save.ok');
  } catch {
    showWorldStatus('save.fail');
  }
});

btnLoad.addEventListener('click', async () => {
  if (generating) return;
  try {
    const text = localStorage.getItem(CHECKPOINT_KEY);
    if (text === null) { showWorldStatus('load.empty'); return; }
    const { params, view, edits = [] } = decodeCheckpoint(text);
    applyWorldParams(params);
    const sameWorld = isSameWorld(params, _lastParams);
    if ((!sameWorld || voxelEdits.size || edits.length) && !await regenerate(params, edits)) {
      showWorldStatus('load.fail');
      return;
    }
    viewer.restoreOrbit(view.position, view.target);
    chkRotate.checked = view.autoRotate;
    viewer.setAutoRotate(view.autoRotate);
    selAtmo.value = view.atmosphere;
    applyAtmo(true);
    landmarkIndex = view.landmark < landmarks.length ? view.landmark : -1;
    showWorldStatus('load.ok');
  } catch {
    showWorldStatus('load.fail');
  }
});

// MessageChannel 让出主线程：在后台标签页中也不会被节流（rAF 在隐藏页会永久停摆）
const nextFrame = () => new Promise((resolve) => {
  const ch = new MessageChannel();
  ch.port1.onmessage = () => { ch.port1.close(); ch.port2.close(); resolve(); };
  ch.port2.postMessage(0);
});
let _lastProgressKey = 'overlay.init';
function setProgress(key, pct) {
  _lastProgressKey = key;
  overlayText.textContent = t(key);
  overlayBar.style.width = `${Math.round(pct * 100)}%`;
}

async function regenerate(params = readParams(), edits = []) {
  if (generating) return false;
  generating = true;
  btnGenerate.disabled = true;
  showWorldStatus(null);
  overlay.classList.remove('hidden');
  setProgress('overlay.seed', 0.02);
  await nextFrame();
  await nextFrame();

  const t0 = performance.now();
  let succeeded = false;
  try {
    const p = params;
    seedInput.value = p.seedStr;

    // 1) 地形
    setProgress('overlay.terrain', 0.08);
    await nextFrame();
    const terra = generateTerrain(p);

    // 2) 结构
    setProgress('overlay.structures', 0.22);
    await nextFrame();
    const deco = decorateWorld(terra, p);
    for (const [index, block] of edits) terra.world.data[index] = block;

    // 3) 网格
    setProgress('overlay.mesh', 0.3);
    await nextFrame();
    _lastParams = null;
    landmarks = [];
    landmarkIndex = -1;
    viewer.toggleFly(false);
    viewer.clearWorld();
    const center = new THREE.Vector3(p.size / 2, 10, p.size / 2);
    viewer.setWorldSize(p.size, center, terra.world);

    const n = p.size / CHUNK;
    let done = 0;
    let sliceStart = performance.now();
    for (let cx = 0; cx < n; cx++) {
      for (let cz = 0; cz < n; cz++) {
        viewer.addChunk(meshChunk(terra.world, cx, cz, terra.seedHash), cx, cz);
        done++;
        if (performance.now() - sliceStart >= 12) {
          setProgress('overlay.mesh', 0.3 + 0.6 * (done / (n * n)));
          await nextFrame();
          sliceStart = performance.now();
        }
      }
    }

    // 4) 植被实例
    setProgress('overlay.plants', 0.94);
    await nextFrame();
    viewer.addPlants(deco.plants);
    viewer.refreshShadow();

    // 5) 相机聚焦
    const focus = deco.villages[0] || { x: p.size / 2, z: p.size / 2 };
    viewer.focusOn(focus.x, 15, focus.z, p.size);

    // 统计
    let blocks = 0;
    for (let i = 0; i < terra.world.data.length; i++) {
      if (terra.world.data[i] !== 0) blocks++;
    }
    _blockCount = blocks;
    const ms = Math.round(performance.now() - t0);
    $('statBlocks').textContent = formatBlocks(blocks);
    $('statTime').textContent = ms + 'ms';
    const checksum = terra.world.checksum();
    $('statHash').textContent = checksum;
    _lastTerra = terra;
    _lastDeco = deco;
    voxelEdits = new Map(edits);
    _lastParams = p;
    _lastSeedUsed = p.seedStr;
    $('worldName').textContent = worldName(p.seedStr);
    landmarks = [
      ...deco.villages.map(p => ({ ...p, label: 'landmark.village' })),
      ...deco.towers.map(p => ({ ...p, label: 'landmark.tower' })),
      ...deco.ruins.map(p => ({ ...p, label: 'landmark.ruin' })),
    ];
    succeeded = true;
    syncActivePreset();
    try { history.replaceState(null, '', '#' + encodeShareHash(p, selAtmo.value)); } catch { /* file:// 某些环境不允许，忽略 */ }
    console.log(`[世界] seed="${p.seedStr}" size=${p.size} blocks=${blocks} checksum=${checksum} time=${ms}ms villages=${deco.villages.length} towers=${deco.towers.length} ruins=${deco.ruins.length}`);
  } catch (err) {
    console.error('世界生成失败：', err);
    _lastProgressKey = null;
    overlayText.textContent = t('error.generate') + err.message;
    await new Promise(r => setTimeout(r, 1800));
  }

  overlay.classList.add('hidden');
  btnGenerate.disabled = false;
  generating = false;
  refreshWorldActions();
  return succeeded;
}

// ---------- 事件 ----------
btnGenerate.addEventListener('click', () => regenerate());
btnRandom.addEventListener('click', () => {
  seedInput.value = String((Math.random() * 1e9) | 0);
  regenerate();
});
seedInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') regenerate();
});

// 复制文本：优先 Clipboard API，非安全上下文（file:// / http:）退回 execCommand
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand && document.execCommand('copy');
      ta.remove();
      return !!ok;
    } catch { return false; }
  }
}

// 按钮 ✓/✕ 短暂反馈（结束后按当前语言恢复标题）
function flashBtn(btn, ok, origText, titleKey) {
  btn.textContent = ok ? '✓' : '✕';
  btn.title = ok ? t('copy.ok') : t('copy.fail');
  clearTimeout(btn._flashTimer);
  btn._flashTimer = setTimeout(() => {
    btn.textContent = origText;
    btn.title = t(titleKey);
  }, 1200);
}

btnCopySeed.addEventListener('click', async () => {
  const text = seedInput.value.trim();
  if (!text) return;
  flashBtn(btnCopySeed, await copyText(text), '📋', 'tip.copySeed');
});

// ---------- 分享链接（URL hash 编码种子 + 全部生成参数 + 氛围） ----------
let _lastParams = null;
let _lastSeedUsed = null;
function encodeShareHash(p, atmo = selAtmo.value) {
  const q = new URLSearchParams();
  q.set('seed', p.seedStr);
  q.set('amp', String(p.mountainAmp));
  q.set('water', String(p.waterDelta));
  q.set('veg', String(p.vegetation));
  q.set('vill', String(p.villageCount));
  q.set('size', String(p.size));
  q.set('atmo', VALID_ATMOSPHERES.includes(atmo) ? atmo : 'day');
  return q.toString();
}
function decodeShareHash() {
  if (!location.hash || location.hash.length < 2) return null;
  try {
    const q = new URLSearchParams(location.hash.slice(1));
    if (!q.has('seed')) return null;
    const num = (k, def, lo, hi) => {
      const v = parseFloat(q.get(k));
      return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def;
    };
    const sizes = [96, 128, 160, 192];
    const sizeRaw = num('size', 128, 32, 4096);
    const atmoRaw = q.get('atmo');
    return {
      seedStr: q.get('seed').slice(0, 64),
      mountainAmp: num('amp', 1, 0, 2),
      waterDelta: num('water', 0, -3, 4),
      vegetation: num('veg', 1, 0, 2),
      villageCount: Math.round(num('vill', 2, 0, 3)),
      size: sizes.includes(sizeRaw) ? sizeRaw : 128,
      atmosphere: VALID_ATMOSPHERES.includes(atmoRaw) ? atmoRaw : null,
    };
  } catch { return null; }
}

btnShareLink.addEventListener('click', async () => {
  const p = _lastParams || readParams();
  const hash = encodeShareHash(p, selAtmo.value);
  const url = location.origin === 'null' || !location.origin
    ? location.href.split('#')[0] + '#' + hash
    : location.origin + location.pathname + '#' + hash;
  flashBtn(btnShareLink, await copyText(url), '🔗', 'tip.share');
});

// ---------- 微缩体素建造 / 挖掘模式 ----------
let sculptTool = 'view';
let lastSculptTool = 'break';
let sculptDown = null;

function setSculptTool(tool) {
  if (!SCULPT_TOOLS[tool]) return;
  sculptTool = tool;
  if (tool !== 'view') lastSculptTool = tool;
  sculptBar.querySelectorAll('.sculpt-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === tool);
  });
  const sculpting = tool !== 'view';
  canvas.classList.toggle('sculpting', sculpting);
  sculptBar.classList.toggle('view-only', !sculpting);
  if (!sculpting) viewer.setHoverBox(null);
}
setSculptTool('view');

sculptBar.addEventListener('click', (e) => {
  const btn = e.target.closest('.sculpt-btn');
  if (!btn) return;
  setSculptTool(btn.dataset.tool);
});

function remeshAffectedChunks(world, seedHash, x, z) {
  const n = world.sx / CHUNK;
  const cx = Math.floor(x / CHUNK);
  const cz = Math.floor(z / CHUNK);
  const lx = x - cx * CHUNK;
  const lz = z - cz * CHUNK;
  const dxList = lx === 0 ? [-1, 0] : lx === CHUNK - 1 ? [0, 1] : [0];
  const dzList = lz === 0 ? [-1, 0] : lz === CHUNK - 1 ? [0, 1] : [0];
  for (const dx of dxList) {
    const nx = cx + dx;
    if (nx < 0 || nx >= n) continue;
    for (const dz of dzList) {
      const nz = cz + dz;
      if (nz < 0 || nz >= n) continue;
      viewer.setChunk(nx, nz, meshChunk(world, nx, nz, seedHash));
    }
  }
  viewer.refreshShadow();
}

function updateSculptHover(clientX, clientY) {
  if (sculptTool === 'view' || viewer.fly.on || generating || !_lastTerra) {
    viewer.setHoverBox(null);
    return;
  }
  const pick = viewer.pickVoxel(clientX, clientY);
  if (!pick) { viewer.setHoverBox(null); return; }
  const { world } = _lastTerra;
  const cfg = SCULPT_TOOLS[sculptTool];
  if (cfg.mode === 'break') {
    const { x, y, z } = pick.hit;
    if (x >= 0 && x < world.sx && y > 0 && y < world.sy && z >= 0 && z < world.sz && world.get(x, y, z) !== B.AIR) {
      viewer.setHoverBox(pick.hit, 'break');
    } else {
      viewer.setHoverBox(null);
    }
  } else {
    const { x, y, z } = pick.place;
    const cur = (x >= 0 && x < world.sx && y >= 0 && y < world.sy && z >= 0 && z < world.sz) ? world.get(x, y, z) : -1;
    if (cur === B.AIR || cur === B.WATER) {
      viewer.setHoverBox(pick.place, 'place');
    } else {
      viewer.setHoverBox(null);
    }
  }
}

canvas.addEventListener('pointermove', (e) => {
  if (sculptTool === 'view') return;
  updateSculptHover(e.clientX, e.clientY);
});
canvas.addEventListener('pointerleave', () => viewer.setHoverBox(null));
canvas.addEventListener('pointerdown', (e) => {
  if (e.button === 0 && sculptTool !== 'view' && !viewer.fly.on) {
    sculptDown = { x: e.clientX, y: e.clientY };
  }
});
canvas.addEventListener('pointerup', (e) => {
  if (e.button !== 0 || !sculptDown) return;
  const dist = Math.hypot(e.clientX - sculptDown.x, e.clientY - sculptDown.y);
  sculptDown = null;
  if (dist >= 5 || sculptTool === 'view' || viewer.fly.on || generating || !_lastTerra) return;
  const pick = viewer.pickVoxel(e.clientX, e.clientY);
  if (!pick) return;

  const { world, seedHash } = _lastTerra;
  const cfg = SCULPT_TOOLS[sculptTool];
  let changed = null;
  if (cfg.mode === 'break') {
    const { x, y, z } = pick.hit;
    if (x >= 0 && x < world.sx && y > 0 && y < world.sy && z >= 0 && z < world.sz) {
      const prev = world.get(x, y, z);
      if (prev !== B.AIR) {
        world.set(x, y, z, B.AIR);
        _blockCount = Math.max(0, _blockCount - 1);
        changed = { x, y, z };
      }
    }
  } else {
    const { x, y, z } = pick.place;
    if (x >= 0 && x < world.sx && y >= 0 && y < world.sy && z >= 0 && z < world.sz) {
      const prev = world.get(x, y, z);
      if (prev === B.AIR || prev === B.WATER) {
        world.set(x, y, z, cfg.block);
        if (prev === B.AIR) _blockCount++;
        changed = { x, y, z };
      }
    }
  }
  if (changed) {
    const index = world.idx(changed.x, changed.y, changed.z);
    voxelEdits.set(index, world.data[index]);
    remeshAffectedChunks(world, seedHash, changed.x, changed.z);
    $('statBlocks').textContent = formatBlocks(_blockCount);
    $('statHash').textContent = world.checksum();
    updateSculptHover(e.clientX, e.clientY);
  }
});

// ---------- 全局快捷键 ----------
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') {
    if (!shortcutsPopover.classList.contains('hidden')) {
      setHelpOpen(false);
    } else if (!viewer.fly.on && sculptTool !== 'view') {
      setSculptTool('view');
    }
    return;
  }
  const el = document.activeElement;
  if (el && el.closest('input, select, textarea, [contenteditable="true"]')) return;
  if (e.key === '?') {
    e.preventDefault();
    setHelpOpen(shortcutsPopover.classList.contains('hidden'));
    return;
  }
  if (e.code === 'KeyH') {
    setPanelCollapsed(!panelCollapsed);
    return;
  }
  if (e.code === 'KeyP') {
    takeSnapshot();
    return;
  }
  if (viewer.fly.on) return;
  if (e.code === 'KeyN') {
    visitNextLandmark();
  } else if (e.code === 'KeyO') {
    chkRotate.checked = !chkRotate.checked;
    viewer.setAutoRotate(chkRotate.checked);
  } else if (e.code === 'KeyB') {
    setSculptTool(sculptTool === 'view' ? lastSculptTool : 'view');
  } else if (e.code >= 'Digit1' && e.code <= 'Digit6') {
    setSculptTool(SCULPT_ORDER[parseInt(e.code.slice(5), 10) - 1]);
  }
});

// ---------- 启动 ----------
{
  const shared = decodeShareHash();
  if (shared) {
    applyWorldParams(shared);
    if (shared.atmosphere) {
      selAtmo.value = shared.atmosphere;
      applyAtmo(false);
    }
  }
}
refreshSliders();
seedInput.value = seedInput.value.trim() || '2026';
syncActivePreset();
regenerate();

// 调试句柄（自动化测试 / 控制台调试用）
window.__app = {
  viewer, regenerate, readParams, setSculptTool, setPanelCollapsed, takeSnapshot,
  get terra() { return _lastTerra; },
  get deco() { return _lastDeco; },
  get villages() { return _lastDeco ? _lastDeco.villages : []; },
};
}

boot().catch((error) => {
  document.getElementById('overlay').classList.add('hidden');
  const message = document.createElement('p');
  message.className = 'startup-error';
  message.setAttribute('role', 'alert');
  const update = () => { message.textContent = getLang() === 'en'
    ? 'The 3D view could not start. WebGL may be unavailable. Your saved links are unchanged; try reopening in a compatible browser.'
    : '三维视图未能启动，可能是 WebGL 不可用。分享链接未受影响，可使用支持 WebGL 的浏览器重新打开。'; };
  update(); onLangChange(update);
  document.querySelector('.panel-head').after(message);
  document.querySelectorAll('#panel button:not(#btnLang):not(#btnHelp):not(#btnCollapsePanel), #panel input, #panel select, #sculptBar button').forEach(el => { el.disabled = true; });
  console.warn('World view unavailable:', error.message);
});
