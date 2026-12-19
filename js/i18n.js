// ============================================================
// i18n.js — 界面多语言（中文 / English）
// 默认跟随浏览器语言，选择持久化到 localStorage。
// 静态文本：DOM 节点带 data-i18n / data-i18n-title / data-i18n-placeholder
// 动态文本：模块消费方调用 t(key)，并在 onLangChange 回调里刷新
// ============================================================

const LS_KEY = 'block-world.lang';

const DICT = {
  zh: {
    'app.title': '方块世界生成器',

    'label.seed': '世界种子（Seed）',
    'ph.seed': '输入任意种子…',
    'tip.copySeed': '复制种子',
    'tip.share': '分享原始世界和生成参数，不含手动建造',
    'tip.random': '随机种子',
    'label.presets': '精选预设',
    'preset.alpine': '雪岭群峰',
    'preset.cherry': '樱花溪谷',
    'preset.archipelago': '碧海群岛',
    'preset.village': '金穗村落',
    'preset.ruins': '烟雨古迹',
    'preset.starlight': '星夜雪巅',
    'btn.generate': '✦ 生成世界',

    'label.amp': '地形起伏',
    'label.water': '水位',
    'label.veg': '植被密度',
    'label.village': '村庄数量',
    'label.size': '世界大小',
    'label.atmo': '天空氛围',

    'atmo.day': '清爽白昼（默认）',
    'atmo.dawn': '金辉破晓',
    'atmo.dusk': '暖阳黄昏',
    'atmo.overcast': '烟雨迷蒙',
    'atmo.night': '星河静夜',

    'chk.rotate': '自动环绕 (O)',
    'chk.lightweight': '轻量渲染',
    'tip.lightweight': '关闭阴影、降低分辨率，保留全部方块和建造成果',
    'btn.fly': '✈ 飞行模式（F）',
    'btn.fly.exit': '✈ 退出飞行（F / ESC）',
    'btn.snapshot': '📷 截图 (P)',
    'tip.snapshot': '导出当前画面 PNG 明信片 (P)',
    'btn.save': '保存世界',
    'btn.load': '恢复存档',
    'btn.landmark': '下一处地标 (N)',
    'save.ok': '已在本机保存世界、建造成果和观察位置。',
    'save.fail': '无法写入本地存档。',
    'load.ok': '已恢复世界和观察位置。',
    'load.empty': '还没有本地存档。',
    'load.fail': '无法读取这个世界存档。',
    'snap.ok': '已导出 PNG 明信片。',
    'snap.fail': '截图导出失败。',
    'landmark.village': '村庄',
    'landmark.tower': '了望塔',
    'landmark.ruin': '遗迹',
    'landmark.empty': '这个世界没有可巡览的地标。',

    'tip.collapse': '收起控制面板 (H)',
    'btn.showPanel': '☰ 控制面板 (H)',
    'tip.shortcuts': '快捷键说明 (?)',
    'shortcuts.title': '快捷键',
    'sc.panel': '收起 / 展开面板',
    'sc.snap': '导出 PNG 明信片',
    'sc.landmark': '平滑巡览下一地标',
    'sc.orbit': '切换自动环绕',
    'sc.fly': '切换飞行模式',
    'sc.sculpt': '切换微缩建造模式',
    'sc.tools': '切换工具（观察/挖掘/方块）',

    'sculpt.toolbar': '体素建造工具栏',
    'sculpt.view': '观察',
    'sculpt.break': '挖掘',
    'sculpt.stone': '石头',
    'sculpt.wood': '木板',
    'sculpt.cherry': '樱叶',
    'sculpt.glow': '萤石',
    'tip.sculpt.view': '仅观察世界 (1)',
    'tip.sculpt.break': '点击移除方块 (2)',
    'tip.sculpt.stone': '点击放置石头 (3)',
    'tip.sculpt.wood': '点击放置木板 (4)',
    'tip.sculpt.cherry': '点击放置樱花叶 (5)',
    'tip.sculpt.glow': '点击放置萤石灯 (6)',

    'stat.fps': 'FPS',
    'stat.tris': '三角面',
    'stat.calls': 'Draw Call',
    'stat.blocks': '方块数',
    'stat.time': '生成耗时',
    'stat.hash': '校验和',

    'help.orbit': '左键旋转 · 右键平移 · 滚轮缩放',
    'help.fly': '飞行模式：WASD 移动 · 空格/Shift 升降 · ESC 退出',

    'overlay.init': '正在塑造大陆…',
    'overlay.seed': '正在读取种子…',
    'overlay.terrain': '正在塑造大陆与海洋…',
    'overlay.structures': '正在种植森林、规划村庄…',
    'overlay.mesh': '正在构建区块网格…',
    'overlay.plants': '正在栽种花草…',

    'error.generate': '生成失败：',
    'copy.ok': '已复制',
    'copy.fail': '复制失败，请手动复制',
    'tip.lang': '切换语言',

    // 世界名彩蛋（顺序与 zh 数组一一对应，保证同种子同名）
    'name.a': ['苍翠', '微风', '晨雾', '远山', '碧波', '金穗', '星落', '松涛', '白桦', '云影', '鹿鸣', '湖光', '赤霞', '青苔'],
    'name.b': ['平原', '山谷', '林地', '湖畔', '丘陵', '河湾', '高地', '草甸', '群峰', '半岛', '溪谷', '海岸'],
  },

  en: {
    'app.title': 'Block World Generator',

    'label.seed': 'World Seed',
    'ph.seed': 'Enter any seed…',
    'tip.copySeed': 'Copy seed',
    'tip.share': 'Share the original world and settings without your edits',
    'tip.random': 'Random seed',
    'label.presets': 'Featured Worlds',
    'preset.alpine': 'Alpine Peaks',
    'preset.cherry': 'Cherry Valley',
    'preset.archipelago': 'Archipelago',
    'preset.village': 'Golden Village',
    'preset.ruins': 'Misty Ruins',
    'preset.starlight': 'Starlight Summit',
    'btn.generate': '✦ Generate World',

    'label.amp': 'Terrain Relief',
    'label.water': 'Water Level',
    'label.veg': 'Vegetation Density',
    'label.village': 'Villages',
    'label.size': 'World Size',
    'label.atmo': 'Atmosphere',

    'atmo.day': 'Crisp Day (default)',
    'atmo.dawn': 'Golden Dawn',
    'atmo.dusk': 'Golden Dusk',
    'atmo.overcast': 'Misty Rain',
    'atmo.night': 'Starry Night',

    'chk.rotate': 'Auto-orbit (O)',
    'chk.lightweight': 'Lightweight mode',
    'tip.lightweight': 'Lower resolution and turn off shadows. All blocks and edits stay intact.',
    'btn.fly': '✈ Fly Mode (F)',
    'btn.fly.exit': '✈ Exit Fly (F / ESC)',
    'btn.snapshot': '📷 Snapshot (P)',
    'tip.snapshot': 'Download PNG postcard (P)',
    'btn.save': 'Save World',
    'btn.load': 'Restore Save',
    'btn.landmark': 'Next Landmark (N)',
    'save.ok': 'World, edits and viewpoint saved on this device.',
    'save.fail': 'Could not write the local save.',
    'load.ok': 'World and viewpoint restored.',
    'load.empty': 'There is no local save yet.',
    'load.fail': 'Could not read this world save.',
    'snap.ok': 'PNG postcard downloaded.',
    'snap.fail': 'Could not export snapshot.',
    'landmark.village': 'Village',
    'landmark.tower': 'Watchtower',
    'landmark.ruin': 'Ruin',
    'landmark.empty': 'This world has no landmarks to visit.',

    'tip.collapse': 'Hide Panel (H)',
    'btn.showPanel': '☰ Controls (H)',
    'tip.shortcuts': 'Keyboard Shortcuts (?)',
    'shortcuts.title': 'Shortcuts',
    'sc.panel': 'Toggle Panel',
    'sc.snap': 'Save PNG Postcard',
    'sc.landmark': 'Smooth Landmark Tour',
    'sc.orbit': 'Toggle Auto-orbit',
    'sc.fly': 'Toggle Fly Mode',
    'sc.sculpt': 'Toggle Sculpt Mode',
    'sc.tools': 'Select Sculpt Tool',

    'sculpt.toolbar': 'Voxel Sculpt Toolbar',
    'sculpt.view': 'View',
    'sculpt.break': 'Break',
    'sculpt.stone': 'Stone',
    'sculpt.wood': 'Wood',
    'sculpt.cherry': 'Cherry',
    'sculpt.glow': 'Glow',
    'tip.sculpt.view': 'Orbit & view only (1)',
    'tip.sculpt.break': 'Click to break voxel (2)',
    'tip.sculpt.stone': 'Click to place stone (3)',
    'tip.sculpt.wood': 'Click to place wood planks (4)',
    'tip.sculpt.cherry': 'Click to place cherry leaves (5)',
    'tip.sculpt.glow': 'Click to place glowstone (6)',

    'stat.fps': 'FPS',
    'stat.tris': 'Tris',
    'stat.calls': 'Draw Calls',
    'stat.blocks': 'Blocks',
    'stat.time': 'Gen Time',
    'stat.hash': 'Checksum',

    'help.orbit': 'Left-drag rotate · Right-drag pan · Scroll to zoom',
    'help.fly': 'Fly mode: WASD to move · Space/Shift up & down · ESC to exit',

    'overlay.init': 'Shaping the continent…',
    'overlay.seed': 'Reading the seed…',
    'overlay.terrain': 'Shaping continents and oceans…',
    'overlay.structures': 'Growing forests, laying out villages…',
    'overlay.mesh': 'Building chunk meshes…',
    'overlay.plants': 'Planting flowers and grass…',

    'error.generate': 'Generation failed: ',
    'copy.ok': 'Copied',
    'copy.fail': 'Copy failed — please copy manually',
    'tip.lang': 'Switch language',

    // World-name easter egg (same order/length as zh so a seed picks the same slot)
    'name.a': ['Verdant', 'Breeze', 'Mistveil', 'Farpeak', 'Azure', 'Golden', 'Starfall', 'Pinecrest', 'Birch', 'Cloudshadow', 'Elkhollow', 'Lakelight', 'Emberfall', 'Moss'],
    'name.b': ['Plains', 'Vale', 'Woods', 'Lakeside', 'Downs', 'Riverbend', 'Highlands', 'Meadow', 'Peaks', 'Peninsula', 'Glen', 'Coast'],
  },
};

let current = detect();
const listeners = [];

function detect() {
  try {
    const saved = localStorage.getItem(LS_KEY);
    if (saved === 'zh' || saved === 'en') return saved;
  } catch { /* 隐私模式等场景下 localStorage 不可用，忽略 */ }
  const list = (navigator.languages && navigator.languages.length)
    ? navigator.languages
    : [navigator.language || 'en'];
  for (const tag of list) {
    if (/^zh/i.test(tag)) return 'zh';
  }
  return 'en';
}

/** 取当前语言的文案；缺失时回退到中文，再回退到 key 本身 */
export function t(key) {
  const v = DICT[current][key];
  if (v !== undefined) return v;
  const fb = DICT.zh[key];
  return fb !== undefined ? fb : key;
}

export function getLang() {
  return current;
}

export function onLangChange(fn) {
  listeners.push(fn);
}

/** 应用到带 data-i18n* 属性的静态 DOM 节点 */
export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.getAttribute('data-i18n'));
  });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => {
    el.title = t(el.getAttribute('data-i18n-title'));
    if (el.tagName === 'BUTTON') el.setAttribute('aria-label', el.title);
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.getAttribute('data-i18n-placeholder'));
  });
}

function updateLangButton() {
  const btn = document.getElementById('btnLang');
  if (!btn) return;
  // 按钮展示「可切换到的语言」
  btn.textContent = current === 'zh' ? '🌐 EN' : '🌐 中文';
}

export function setLang(lang) {
  if (!DICT[lang] || lang === current) return;
  current = lang;
  try { localStorage.setItem(LS_KEY, lang); } catch { /* 忽略 */ }
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  updateLangButton();
  applyStatic();
  for (const fn of listeners) {
    try { fn(current); } catch (e) { console.error(e); }
  }
}

// ---------- 模块初始化 ----------
document.documentElement.lang = current === 'zh' ? 'zh-CN' : 'en';
updateLangButton();
applyStatic();

const btnLang = document.getElementById('btnLang');
if (btnLang) {
  btnLang.addEventListener('click', () => {
    setLang(current === 'zh' ? 'en' : 'zh');
  });
}

// 调试句柄（自动化测试 / 控制台调试用）
window.__i18n = { t, setLang, getLang };
