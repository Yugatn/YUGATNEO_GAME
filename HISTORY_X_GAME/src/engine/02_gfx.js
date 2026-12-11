// ---------------------- ЭКРАН И ПРИМИТИВЫ ----------------------
const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d', { alpha: false });
ctx.imageSmoothingEnabled = false;
let DC = ctx;   // текущий контекст рисования спрайтов

function rr(x, y, w, h, c) { DC.fillStyle = c; DC.fillRect(x, y, w, h); }
function pcircle(c2, cx, cy, r, col) {   // «пиксельный» круг
  c2.fillStyle = col; if (r <= 0.3) return;
  const ri = Math.round(r);
  for (let dy = -ri; dy <= ri; dy++) {
    const dx = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)));
    c2.fillRect(Math.round(cx - dx), Math.round(cy + dy), dx * 2 + 1, 1);
  }
}
function pline(x0, y0, x1, y1, col, skip) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
  DC.fillStyle = col;
  for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; if (skip && skip(t)) continue; DC.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), 1, 1); }
}
const scratch = document.createElement('canvas');

// ---------------------- ПИКСЕЛЬНЫЙ ШРИФТ 5×7 (кириллица + латиница) ----------------------
const Font = (() => {
  const SRC = {
    '№': '.#.#.|.#.#.|.##.#|#.##.|#..#.|#....|#....',
    'A': '.###.|#...#|#...#|#####|#...#|#...#|#...#', 'B': '####.|#...#|#...#|####.|#...#|#...#|####.',
    'C': '.###.|#...#|#....|#....|#....|#...#|.###.', 'D': '###..|#..#.|#...#|#...#|#...#|#..#.|###..',
    'E': '#####|#....|#....|####.|#....|#....|#####', 'F': '#####|#....|#....|####.|#....|#....|#....',
    'G': '.###.|#...#|#....|#.###|#...#|#...#|.####', 'H': '#...#|#...#|#...#|#####|#...#|#...#|#...#',
    'I': '.###.|..#..|..#..|..#..|..#..|..#..|.###.', 'J': '..###|...#.|...#.|...#.|...#.|#..#.|.##..',
    'K': '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', 'L': '#....|#....|#....|#....|#....|#....|#####',
    'M': '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', 'N': '#...#|#...#|##..#|#.#.#|#..##|#...#|#...#',
    'O': '.###.|#...#|#...#|#...#|#...#|#...#|.###.', 'P': '####.|#...#|#...#|####.|#....|#....|#....',
    'Q': '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#', 'R': '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
    'S': '.####|#....|#....|.###.|....#|....#|####.', 'T': '#####|..#..|..#..|..#..|..#..|..#..|..#..',
    'U': '#...#|#...#|#...#|#...#|#...#|#...#|.###.', 'V': '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
    'W': '#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.', 'X': '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
    'Y': '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..', 'Z': '#####|....#|...#.|..#..|.#...|#....|#####',
    '0': '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.', '1': '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
    '2': '.###.|#...#|....#|...#.|..#..|.#...|#####', '3': '#####|...#.|..#..|...#.|....#|#...#|.###.',
    '4': '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.', '5': '#####|#....|####.|....#|....#|#...#|.###.',
    '6': '..##.|.#...|#....|####.|#...#|#...#|.###.', '7': '#####|....#|...#.|..#..|.#...|.#...|.#...',
    '8': '.###.|#...#|#...#|.###.|#...#|#...#|.###.', '9': '.###.|#...#|#...#|.####|....#|...#.|.##..',
    'Б': '#####|#....|#....|####.|#...#|#...#|####.', 'Г': '#####|#....|#....|#....|#....|#....|#....',
    'Д': '.###.|.#.#.|.#.#.|.#.#.|.#.#.|#####|#...#', 'Ё': '.#.#.|#####|#....|####.|#....|#....|#####',
    'Ж': '#.#.#|#.#.#|.###.|..#..|.###.|#.#.#|#.#.#', 'З': '.###.|#...#|....#|..##.|....#|#...#|.###.',
    'И': '#...#|#...#|#..##|#.#.#|##..#|#...#|#...#', 'Й': '.###.|#...#|#..##|#.#.#|##..#|#...#|#...#',
    'Л': '..###|.#..#|.#..#|.#..#|.#..#|.#..#|#...#', 'П': '#####|#...#|#...#|#...#|#...#|#...#|#...#',
    'У': '#...#|#...#|#...#|.####|....#|#...#|.###.', 'Ф': '..#..|.###.|#.#.#|#.#.#|#.#.#|.###.|..#..',
    'Ц': '#..#.|#..#.|#..#.|#..#.|#..#.|#####|....#', 'Ч': '#...#|#...#|#...#|.####|....#|....#|....#',
    'Ш': '#.#.#|#.#.#|#.#.#|#.#.#|#.#.#|#.#.#|#####', 'Щ': '#.#.#|#.#.#|#.#.#|#.#.#|#.#.#|#####|....#',
    'Ъ': '##...|.#...|.#...|.###.|.#..#|.#..#|.###.', 'Ы': '#...#|#...#|#...#|##..#|#.#.#|#.#.#|##..#',
    'Ь': '#....|#....|#....|####.|#...#|#...#|####.', 'Э': '.###.|#...#|....#|.####|....#|#...#|.###.',
    'Ю': '#..#.|#.#.#|#.#.#|###.#|#.#.#|#.#.#|#..#.', 'Я': '.####|#...#|#...#|.####|..#.#|.#..#|#...#',
    '.': '.....|.....|.....|.....|.....|.....|..#..', ',': '.....|.....|.....|.....|.....|..#..|.#...',
    '!': '..#..|..#..|..#..|..#..|..#..|.....|..#..', '?': '.###.|#...#|....#|...#.|..#..|.....|..#..',
    ':': '.....|..#..|.....|.....|.....|..#..|.....', ';': '.....|..#..|.....|.....|..#..|.#...|.....',
    '-': '.....|.....|.....|.###.|.....|.....|.....', '+': '.....|..#..|..#..|#####|..#..|..#..|.....',
    '(': '...#.|..#..|.#...|.#...|.#...|..#..|...#.', ')': '.#...|..#..|...#.|...#.|...#.|..#..|.#...',
    '/': '....#|....#|...#.|..#..|.#...|#....|#....', "'": '..#..|..#..|.....|.....|.....|.....|.....',
    '"': '.#.#.|.#.#.|.....|.....|.....|.....|.....', '%': '##..#|##..#|...#.|..#..|.#...|#..##|#..##',
    '×': '.....|#...#|.#.#.|..#..|.#.#.|#...#|.....', '♥': '.....|.#.#.|#####|#####|.###.|..#..|.....',
    '→': '.....|..#..|...#.|#####|...#.|..#..|.....', '←': '.....|..#..|.#...|#####|.#...|..#..|.....',
    '↑': '..#..|.###.|#.#.#|..#..|..#..|..#..|.....', '↓': '.....|..#..|..#..|..#..|#.#.#|.###.|..#..',
    '«': '.....|..#.#|.#.#.|#.#..|.#.#.|..#.#|.....', '»': '.....|#.#..|.#.#.|..#.#|.#.#.|#.#..|.....',
    '—': '.....|.....|.....|#####|.....|.....|.....', '·': '.....|.....|.....|..#..|.....|.....|.....',
    '…': '.....|.....|.....|.....|.....|.....|#.#.#', '#': '.#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.',
    '=': '.....|.....|#####|.....|#####|.....|.....', '*': '.....|#.#.#|.###.|#####|.###.|#.#.#|.....',
    '⏱': '.###.|#.#.#|#.#.#|#..##|#...#|.###.|.....', '✦': '..#..|..#..|.###.|#####|.###.|..#..|..#..',
    '∞': '.....|.....|.#.#.|#.#.#|.#.#.|.....|.....', '↺': '.##.#|#..##|#.###|#....|#...#|.###.|.....',
    '_': '.....|.....|.....|.....|.....|.....|#####', '>': '.#...|..#..|...#.|....#|...#.|..#..|.#...',
    '<': '...#.|..#..|.#...|#....|.#...|..#..|...#.', '▶': '.#...|.##..|.###.|.####|.###.|.##..|.#...',
    '[': '.###.|.#...|.#...|.#...|.#...|.#...|.###.', ']': '.###.|...#.|...#.|...#.|...#.|...#.|.###.',
  };
  const ALIAS = { 'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'Х': 'X' };
  const chars = Object.keys(SRC), idx = {};
  const atlas = document.createElement('canvas'); atlas.width = chars.length * 5; atlas.height = 7;
  const a = atlas.getContext('2d'); a.fillStyle = '#fff';
  chars.forEach((ch, i) => {
    idx[ch] = i; const rows = SRC[ch].split('|');
    for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if (rows[y][x] === '#') a.fillRect(i * 5 + x, y, 1, 1);
  });
  const cache = {};
  function tinted(col) {
    let c = cache[col]; if (c) return c;
    c = document.createElement('canvas'); c.width = atlas.width; c.height = 7;
    const g = c.getContext('2d'); g.drawImage(atlas, 0, 0);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, 7);
    return (cache[col] = c);
  }
  const norm = s => String(s).toUpperCase().replace(/\uFE0F/g, '');
  function width(s, sc = 1) { s = norm(s); let w = 0; for (const ch of s) w += ch === ' ' ? 4 : 6; return Math.max(0, w - 1) * sc; }
  function raw(s, x, y, col, sc) {
    const img = tinted(col); let cx = x;
    for (const ch of s) {
      if (ch === ' ') { cx += 4 * sc; continue; }
      let i = idx[ALIAS[ch] || ch]; if (i === undefined) i = idx['?'];
      DC.drawImage(img, i * 5, 0, 5, 7, cx, y, 5 * sc, 7 * sc); cx += 6 * sc;
    }
  }
  function draw(s, x, y, col = '#fff', o = {}) {
    s = norm(s); const sc = o.scale || 1, w = width(s, sc);
    if (o.align === 'center') x -= Math.floor(w / 2); else if (o.align === 'right') x -= w;
    x = Math.round(x); y = Math.round(y);
    if (o.shadow) raw(s, x + sc, y + sc, o.shadow, sc);
    raw(s, x, y, col, sc);
    return w;
  }
  function wrap(s, maxW, sc = 1) {
    const words = norm(s).split(' '), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (width(t, sc) > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    return lines;
  }
  function has(ch) { return idx[ALIAS[ch] || ch] !== undefined || ch === ' '; }
  return { draw, width, wrap, has, norm };
})();

// текст с «полосатым» NES-градиентом
function drawTextBands(s, x, y, sc, colors, shadow, align) {
  const w = Font.width(s, sc), h = 7 * sc;
  if (align === 'center') x = Math.round(x - w / 2);
  if (shadow) { Font.draw(s, x + sc, y + sc, shadow, { scale: sc }); }
  scratch.width = w + 2; scratch.height = h + 2;
  const g = scratch.getContext('2d'); g.clearRect(0, 0, scratch.width, scratch.height);
  const prev = DC; DC = g; Font.draw(s, 0, 0, '#fff', { scale: sc }); DC = prev;
  g.globalCompositeOperation = 'source-in';
  const n = colors.length;
  for (let i = 0; i < n; i++) { g.fillStyle = colors[i]; const y0 = Math.floor(h * i / n), y1 = Math.floor(h * (i + 1) / n); g.fillRect(0, y0, w, y1 - y0); }
  g.globalCompositeOperation = 'source-over';
  DC.drawImage(scratch, 0, 0, w, h, x, y, w, h);
  return w;
}

// ---------------------- ПАЛИТРЫ ----------------------
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function toMatrix(hex, boost = 0) {
  const [r, g, b] = hexRgb(hex);
  let l = Math.sqrt((0.299 * r + 0.587 * g + 0.114 * b) / 255); l = clamp(l + boost, 0, 1);
  const g2 = Math.round(28 + 227 * l), r2 = Math.round(g2 * 0.5 * l * l), b2 = Math.round(g2 * 0.42 * l * l);
  return 'rgb(' + r2 + ',' + g2 + ',' + b2 + ')';
}
function mixHex(hex, to, k) { const a = hexRgb(hex), b = hexRgb(to); return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',') + ')'; }

const PN = {
  // герой: чёрный пиджак, светлая рубашка, борода, круглые тёмные очки
  hair: '#1b130e', hairHi: '#4a382b', skin: '#eba87b', skinSh: '#b8774f', beard: '#2d1f16',
  lens: '#05060b', glint: '#a9c8ff', shirt: '#f0f2f8', shirtSh: '#b9bdcc',
  jacket: '#1f1f2b', jacketHi: '#4a4a66', pants: '#272738', pantsHi: '#3e3e58', shoe: '#0b0b10',
  gun: '#9aa3b5', gunDk: '#525a6b', flash: '#fff3a0',
  // статисты системы
  sUni: '#80869a', sUniDk: '#505669', sHelm: '#3b4152', sVisor: '#0e0e14', sVisorHi: '#ff4a3a', sBoot: '#1d1d24', sSkin: '#c98b62',
  // агенты
  agSuit: '#17171d', agShirt: '#e8e8e8', agTie: '#08080a', agSkin: '#ddb08a', agHair: '#141414', agGlass: '#000000',
  // техника
  metal: '#8a93a5', metalDk: '#4a5163', metalHi: '#cdd5e2', metalDk2: '#2b303c',
  red: '#ea3f2c', redDk: '#8a1a12', yellow: '#ffd84a', orange: '#ff8b2b', white: '#ffffff', black: '#000000',
  gold: '#f5c542', goldDk: '#a8741c', cat: '#07070a', catEye: '#e8f05a',
  eb: '#ff5a3a', ebHi: '#ffe9b0', pb: '#ffffff', pbHi: '#fff6b0',
  smoke: '#5a5a66', fire1: '#fff7c2', fire2: '#ffcf3a', fire3: '#ff7a1a', fire4: '#c2321a',
  heart: '#ff3b4a', heartDk: '#5a1a22',
};
const PM = {}, PH = {}, PA = {}, PF = {}, PB = {}, PZ = {};
for (const k in PN) {
  PM[k] = toMatrix(PN[k]);          // мир-код
  PH[k] = toMatrix(PN[k], 0.18);    // герой в матрице — ярче
  PA[k] = toMatrix(PN[k], 0.32);    // агенты — почти белые
  PF[k] = '#ffffff';                // вспышка попадания
  PB[k] = mixHex(PN[k], '#7ae8ff', 0.55);  // барьер
  PZ[k] = mixHex(PN[k], '#7a9aff', 0.52);  // тело Зеленина во временном шве
}
Object.assign(PM, { lens: '#001a06', glint: '#e8ffe8', eb: '#d8ffd8', ebHi: '#ffffff', pb: '#9dffb0', fire1: '#eaffea', fire2: '#7dff8e', fire3: '#2fd156', fire4: '#0f7a2c', smoke: '#0d4a1f', heart: '#7dff8e', heartDk: '#0b3a17', cat: '#0c3a18' });
Object.assign(PH, { lens: '#000a02', glint: '#ffffff' });
Object.assign(PA, { agGlass: '#001505' });
Object.assign(PZ, { hair: '#17243f', hairHi: '#36528a', beard: '#1a2742', jacket: '#202d52', jacketHi: '#425a96', pants: '#1a2442', pantsHi: '#334a7c', glint: '#e8f2ff' });
// БРОцкий: те же круглые солнцезащитные очки, но без бороды.
// Отдельные наборы кадров нужны, чтобы внешность не менялась в Матрице,
// при попадании и под барьером.
const PBR = {}, PBM = {}, PBF = {}, PBB = {};
for (const k in PN) {
  PBR[k] = PN[k];
  PBM[k] = toMatrix(PN[k]);
  PBF[k] = '#ffffff';
  PBB[k] = mixHex(PN[k], '#7ae8ff', 0.55);
}
Object.assign(PBR, {
  hair: '#101014', hairHi: '#363642', skin: '#e0a176', skinSh: '#ad6c4b', beard: '#15100f',
  shirt: '#e7dcc4', shirtSh: '#b7aa90', jacket: '#423524', jacketHi: '#76603d',
  pants: '#22252b', pantsHi: '#41454e', shoe: '#0b0b0d', lens: '#030306', glint: '#ffe7a3',
});
Object.assign(PBM, { lens: '#001a06', glint: '#f2ffe8' });

function palFor(x, y) {
  if (G.matrix) return PM;
  if (G.wipeR > 0) { const dx = x - G.wipeX, dy = y - G.wipeY; if (dx * dx + dy * dy < G.wipeR * G.wipeR) return PM; }
  return PN;
}

// ---------------------- СИМВОЛЫ «КОДА» ----------------------
const GLYPH_N = 72;
const Glyphs = (() => {
  let seed = 20251;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const set = [];
  for (let i = 0; i < GLYPH_N; i++) {
    const g = [0, 0, 0, 0, 0, 0];
    const strokes = 2 + Math.floor(r() * 2);
    for (let s = 0; s < strokes; s++) {
      const k = Math.floor(r() * 7);
      if (k === 0) g[0] |= 15;
      else if (k === 1) g[2 + Math.floor(r() * 2)] |= 15;
      else if (k === 2) g[5] |= 15;
      else if (k === 3) { const c = Math.floor(r() * 4); for (let y = 0; y < 6; y++) g[y] |= 1 << c; }
      else if (k === 4) { for (let y = 0; y < 6; y++) g[y] |= 1 << Math.min(3, Math.floor((5 - y) * 4 / 6)); }
      else if (k === 5) { for (let y = 1; y < 6; y++) g[y] |= 1 << Math.min(3, Math.floor(y * 4 / 6)); }
      else { const y = Math.floor(r() * 5); g[y] |= 6; g[y + 1] |= 9; }
    }
    if (r() < 0.5) for (let y = 0; y < 6; y++) { let m = 0; for (let x = 0; x < 4; x++) if (g[y] & (1 << x)) m |= 1 << (3 - x); g[y] = m; }
    set.push(g);
  }
  const LV = { head: '#eaffea', bright: '#6dff8a', mid: '#22c04a', dim: '#0e6b28', dark: '#073f17' };
  const atl = {};
  for (const lv in LV) {
    const c = document.createElement('canvas'); c.width = GLYPH_N * 5; c.height = 6;
    const g = c.getContext('2d'); g.fillStyle = LV[lv];
    set.forEach((b, i) => { for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) if (b[y] & (1 << x)) g.fillRect(i * 5 + x, y, 1, 1); });
    atl[lv] = c;
  }
  return { draw(c2, i, lv, x, y) { c2.drawImage(atl[lv], (((i | 0) % GLYPH_N) + GLYPH_N) % GLYPH_N * 5, 0, 4, 6, x | 0, y | 0, 4, 6); }, LV };
})();

// ---------------------- ЦИФРОВОЙ ДОЖДЬ ----------------------
const Rain = {
  cols: [], n: 0,
  init() { this.n = Math.ceil(W / 6) + 2; this.cols = []; for (let i = 0; i < this.n; i++) this.cols.push(this.mk(true)); },
  mk(first) { const rh = (typeof G !== 'undefined' && G.viewH) || H; return { y: first ? rnd(-rh, rh) : rnd(-90, -10), sp: rnd(0.7, 2.4), len: rndi(5, 20), g: Array.from({ length: 48 }, () => rndi(0, GLYPH_N - 1)) }; },
  update(ts) {
    const rh = (typeof G !== 'undefined' && G.viewH) || H;
    for (let i = 0; i < this.n; i++) {
      const c = this.cols[i]; c.y += c.sp * ts;
      if (c.y - c.len * 7 > rh) this.cols[i] = this.mk(false);
      if (Math.random() < 0.08) c.g[rndi(0, 47)] = rndi(0, GLYPH_N - 1);
    }
  },
  draw(c2, camX, fade) {
    const shift = Math.floor(camX * 0.25), off = shift % 6, base = Math.floor(shift / 6);
    for (let i = 0; i < this.n; i++) {
      const x = i * 6 - off; if (x > W) break;
      const c = this.cols[((i + base) % this.n + this.n) % this.n];
      const head = Math.floor(c.y / 7);
      for (let k = 0; k < c.len; k++) {
        const row = head - k, y = row * 7; if (y < -7 || y >= ((typeof G !== 'undefined' && G.viewH) || H)) continue;
        let lv = k === 0 ? 'head' : k < 3 ? 'bright' : k < c.len * 0.5 ? 'mid' : k < c.len * 0.8 ? 'dim' : 'dark';
        if (fade) lv = k === 0 ? 'mid' : k < 4 ? 'dim' : 'dark';
        Glyphs.draw(c2, c.g[((row % 48) + 48) % 48], lv, x, y);
      }
    }
  },
};
