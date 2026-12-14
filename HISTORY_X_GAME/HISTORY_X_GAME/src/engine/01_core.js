'use strict';
/* =====================================================================
   «СЮЖЕТ ИКС» — Telegram Mini App
   2D run'n'gun в духе «Контры» (NES / Dendy).
   Модульная multi-HTML кампания: графика рисуется кодом,
   музыка и звуки синтезируются через WebAudio.
   По мотивам романа «Сюжет Икс» и концепции «Амбивалентный Солипсизм» (Югатн).
   ===================================================================== */

// ---------------------- НАСТРОЙКИ ----------------------
const CONFIG = {
  HERO_NAME: 'ЮГАТН',  // имя главного героя (тот самый, в круглых тёмных очках)
  BOT_LINK: '',         // ссылка на мини-апп, например https://t.me/my_bot/play — включает кнопку «Поделиться»
  MAX_HP: 4,            // запас здоровья на одну жизнь
};
const AMBIVALENT_LAW = (window.SX && SX.STORY && SX.STORY.law) || null;
const MATRIX_VIRUS = (window.SX && SX.STORY && SX.STORY.virus) || null;
const DEBUG = /[?&]debug\b/.test(location.search);
const H = 224, TS = 16, ROWS = 14;   // внутренняя высота экрана (как у NES), размер тайла, рядов в уровне
let W = 256;                          // внутренняя ширина — подстраивается под пропорции экрана

// ---------------------- УТИЛИТЫ ----------------------
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }

// ---------------------- TELEGRAM ----------------------
const TG = (window.Telegram && window.Telegram.WebApp) || null;
const inTG = !!(TG && TG.platform && TG.platform !== 'unknown');
function tgv(v) { try { return !!(inTG && TG.isVersionAtLeast(v)); } catch (e) { return false; } }
function tgTry(f) { try { return f(); } catch (e) { return undefined; } }

const Tele = {
  init() {
    if (!inTG) return;
    tgTry(() => TG.ready());
    tgTry(() => TG.expand());
    if (tgv('7.7')) tgTry(() => TG.disableVerticalSwipes());       // свайп вниз не сворачивает игру
    if (tgv('6.1')) { tgTry(() => TG.setHeaderColor('#000000')); tgTry(() => TG.setBackgroundColor('#000000')); }
    if (tgv('7.10')) tgTry(() => TG.setBottomBarColor('#000000'));
    ['viewportChanged', 'safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged']
      .forEach(ev => tgTry(() => TG.onEvent(ev, () => { layout(); setTimeout(layout, 120); })));
    if (tgv('6.1')) tgTry(() => TG.BackButton.onClick(() => onBackButton()));
  },
  backButton(show) { if (tgv('6.1')) tgTry(() => show ? TG.BackButton.show() : TG.BackButton.hide()); },
  closingConfirm(on) { if (tgv('6.2')) tgTry(() => on ? TG.enableClosingConfirmation() : TG.disableClosingConfirmation()); },
  canFullscreen() { return inTG ? tgv('8.0') : !!document.documentElement.requestFullscreen; },
  isFullscreen() { return inTG ? !!TG.isFullscreen : !!document.fullscreenElement; },
  toggleFullscreen() {
    if (inTG) { if (tgv('8.0')) tgTry(() => TG.isFullscreen ? TG.exitFullscreen() : TG.requestFullscreen()); return; }
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
    const el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen().then(() => {
      try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* не поддерживается */ }
    }).catch(() => {});
  },
  userName() {
    const u = inTG && TG.initDataUnsafe && TG.initDataUnsafe.user;
    return u ? (u.first_name || u.username || '') : '';
  },
  insets() {
    const r = { t: 0, b: 0, l: 0, r: 0 };
    if (inTG) {
      const s = TG.safeAreaInset || {}, c = TG.contentSafeAreaInset || {};
      r.t = (s.top || 0) + (c.top || 0); r.b = (s.bottom || 0) + (c.bottom || 0);
      r.l = (s.left || 0) + (c.left || 0); r.r = (s.right || 0) + (c.right || 0);
    }
    return r;
  },
  share(text) {
    if (!CONFIG.BOT_LINK) return;
    const url = 'https://t.me/share/url?url=' + encodeURIComponent(CONFIG.BOT_LINK) + '&text=' + encodeURIComponent(text);
    if (inTG && tgv('6.1')) tgTry(() => TG.openTelegramLink(url)); else window.open(url, '_blank');
  },
};

function envInsets() {
  let p = document.getElementById('safeprobe');
  if (!p) {
    p = document.createElement('div'); p.id = 'safeprobe';
    p.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
      'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.appendChild(p);
  }
  const cs = getComputedStyle(p);
  return { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
}

const Haptic = {
  last: 0,
  impact(style = 'light') {
    const n = performance.now(); if (n - this.last < 70) return; this.last = n;
    if (tgv('6.1')) tgTry(() => TG.HapticFeedback.impactOccurred(style));
  },
  notify(type = 'success') {
    if (tgv('6.1')) tgTry(() => TG.HapticFeedback.notificationOccurred(type));
    else if (navigator.vibrate) tgTry(() => navigator.vibrate(type === 'error' ? [60, 40, 90] : 25));
  },
};

// ---------------------- СОХРАНЕНИЕ (CloudStorage Telegram + localStorage) ----------------------
const SAVE_KEY = (window.SX && SX.SAVE_KEY) || 'syuzhet_x_v1';
const SAVE_SCHEMA = (window.SX && SX.SAVE_SCHEMA) || 2;
function normalizeSaveSchema(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.max(SAVE_SCHEMA, Math.floor(n)) : SAVE_SCHEMA;
}
// Исцеление — причинная цепочка, а не три независимых флага:
// Закон в архитектуре → Матрица исцелена → войны прекращены.
// Старые/повреждённые сохранения не должны показывать мир без лекарства.
function normalizeCureState(s) {
  if (!s.branches || typeof s.branches !== 'object' || Array.isArray(s.branches)) s.branches = {};
  const healed = (window.SX && typeof SX.isCuredSave === 'function')
    ? SX.isCuredSave(s)
    : (s.lawInstalled === true || s.matrixCured === true || s.warsEnded === true ||
       s.peace === true || s.trueEnding === true || s.liberated === true);
  s.lawInstalled = healed;
  s.matrixCured = healed;
  s.warsEnded = healed;
  if (healed) {
    s.law = s.law || 'ambivalent-development';
    s.branches.law = 'installed';
    s.branches.matrix = 'cured';
    s.branches.wars = 'ended';
  }
  return s;
}
function normalizeHeroState(s) {
  s.hero = (window.SX && SX.normalizeHeroId) ? SX.normalizeHeroId(s.hero) : (s.hero === 'brotsky' ? 'brotsky' : 'yugatn');
  s.heroChosen = s.heroChosen === true;
  return s;
}
const save = { schema: SAVE_SCHEMA, best: 0, rebirths: 0, portal: {}, muted: false, stage: 0, cycle: 1, intro: false, introVersion: 0, wins: 0, memories: {}, trueEnding: false, weapons: {}, freed: 0, hacks: 0, episodes: {}, branches: {}, lastEpisode: 'main', street: null, city: null, hero: 'yugatn', heroChosen: false, lawInstalled: false, matrixCured: false, warsEnded: false, cures: 0, law: null };
// Выбор героя влияет на набор спрайтов, но не меняет канонический сюжет.
function heroPalKeyFor(hero, mode) {
  const bro = hero === 'brotsky';
  if (mode === 'matrix') return bro ? 'S' : 'M';
  if (mode === 'flash') return bro ? 'T' : 'F';
  if (mode === 'barrier') return bro ? 'U' : 'B';
  return bro ? 'R' : 'N';
}
function heroPalKey(mode) {
  return heroPalKeyFor((typeof G !== 'undefined' && G && G.hero) || save.hero, mode);
}
function heroDef(id) {
  const hid = (window.SX && SX.normalizeHeroId) ? SX.normalizeHeroId(id) : (id === 'brotsky' ? 'brotsky' : 'yugatn');
  return (window.SX && SX.HEROES && SX.HEROES[hid]) || { id: hid, name: hid === 'brotsky' ? 'БРОЦКИЙ' : 'ЮГАТН', look: hid === 'brotsky' ? 'КРУГЛЫЕ ОЧКИ · БЕЗ БОРОДЫ' : 'КРУГЛЫЕ ОЧКИ · БОРОДА', role: '', description: '' };
}
function heroName(id) { return heroDef(id).name; }
// «Двор-96»: сложное состояние лежит в отдельном поле и нормализуется самим модулем.
function normalizeStreetState(s) {
  if (!s.street || typeof s.street !== 'object' || Array.isArray(s.street)) { s.street = null; return s; }
  if (window.SX && SX.street && SX.street.normalize) s.street = SX.street.normalize(s.street);
  return s;
}
// Город (P3): состояние лежит в save.city и нормализуется модулем SX.city (по образцу street).
function normalizeCityState(s) {
  if (!s.city || typeof s.city !== 'object' || Array.isArray(s.city)) { s.city = null; return s; }
  if (window.SX && SX.city && SX.city.normalize) s.city = SX.city.normalize(s.city);
  return s;
}
function loadSave(cb) {
  let done = false;
  const apply = str => {
    if (!str) return;
    try {
      const o = JSON.parse(str);
      if (o && typeof o === 'object') {
        const best = save.best;
        Object.assign(save, o);
        save.best = Math.max(best, save.best || 0);
        if (!save.memories || typeof save.memories !== 'object' || Array.isArray(save.memories)) save.memories = {};
        if (!save.weapons || typeof save.weapons !== 'object' || Array.isArray(save.weapons)) save.weapons = {};
        if (!save.episodes || typeof save.episodes !== 'object' || Array.isArray(save.episodes)) save.episodes = {};
        if (!save.branches || typeof save.branches !== 'object' || Array.isArray(save.branches)) save.branches = {};
        if (!save.lastEpisode) save.lastEpisode = 'main';
        // Схема 1 (один HTML) остаётся совместимой: новые поля добавляются,
        // а не заменяют прогресс. Неизвестная будущая схема не затирается.
        save.schema = normalizeSaveSchema(save.schema);
        save.freed = Math.max(0, save.freed || 0); save.hacks = Math.max(0, save.hacks || 0);
        save.cures = Math.max(0, Math.floor(Number(save.cures) || 0));
        normalizeHeroState(save);
        normalizeCureState(save);
        normalizeStreetState(save);
        normalizeCityState(save);
      }
    } catch (e) { /* битое сохранение */ }
  };
  try { apply(localStorage.getItem(SAVE_KEY)); } catch (e) { /* нет доступа */ }
  const finish = () => { if (done) return; done = true; cb(); };
  if (tgv('6.9')) {
    tgTry(() => TG.CloudStorage.getItem(SAVE_KEY, (err, val) => { if (!err && val) apply(val); finish(); }));
    setTimeout(finish, 1500);
  } else finish();
}
function writeSave() {
  save.schema = normalizeSaveSchema(save.schema);
  normalizeHeroState(save);
  normalizeCureState(save);
  const s = JSON.stringify(save);
  try { localStorage.setItem(SAVE_KEY, s); } catch (e) { /* приватный режим */ }
  if (tgv('6.9')) tgTry(() => TG.CloudStorage.setItem(SAVE_KEY, s, () => {}));
}

// ---------------------- ЗВУК: синтез «как на Денди» ----------------------
const Sound = (() => {
  let ac = null, master = null, sfxBus = null, musBus = null, noiseBuf = null, p25 = null, p12 = null;
  let muted = false, pendingSong = null;
  const last = {};

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch (e) { ac = null; return; }
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ac.destination);
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(master);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(comp);
    musBus = ac.createGain(); musBus.gain.value = 0.32; musBus.connect(comp);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    p25 = pulse(0.25); p12 = pulse(0.125);
    if (pendingSong) { const s = pendingSong; pendingSong = null; play(s); }
  }
  function pulse(duty) { // прямоугольная волна со скважностью как у NES
    const n = 40, re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 1; i < n; i++) re[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
    return ac.createPeriodicWave(re, im);
  }
  function mkOsc(w) { const o = ac.createOscillator(); if (w === 'p25') o.setPeriodicWave(p25); else if (w === 'p12') o.setPeriodicWave(p12); else o.type = w; return o; }
  function tone(o) {
    if (!ac || muted) return;
    const t0 = ac.currentTime + (o.delay || 0) + 0.01, d = o.d || 0.1, v = o.v || 0.2;
    const os = mkOsc(o.w || 'square'), g = ac.createGain();
    os.frequency.setValueAtTime(o.f, t0);
    if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + (o.at || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    os.connect(g); g.connect(o.bus || sfxBus); os.start(t0); os.stop(t0 + d + 0.05);
  }
  function noise(o) {
    if (!ac || muted) return;
    const t0 = ac.currentTime + (o.delay || 0) + 0.01, d = o.d || 0.2;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.setValueAtTime(o.f || 2000, t0);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t0 + d);
    f.Q.value = o.q || 0.7;
    const g = ac.createGain(); g.gain.setValueAtTime(o.v || 0.3, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    s.connect(f); f.connect(g); g.connect(o.bus || sfxBus); s.start(t0, Math.random() * 0.5); s.stop(t0 + d + 0.05);
  }
  function lim(name, ms) { const n = performance.now(); if (last[name] && n - last[name] < ms) return false; last[name] = n; return true; }

  const sfx = {
    shoot(w) {
      if (!lim('shoot', 45)) return;
      if (w === 'S') { tone({ w: 'p25', f: 520, f2: 240, d: 0.08, v: 0.12 }); noise({ d: 0.05, v: 0.07, f: 3000 }); }
      else if (w === 'L') tone({ w: 'sawtooth', f: 1500, f2: 300, d: 0.16, v: 0.07 });
      else if (w === 'F') { noise({ d: 0.12, v: 0.14, f: 1300, f2: 300 }); tone({ w: 'triangle', f: 220, f2: 90, d: 0.1, v: 0.15 }); }
      else if (w === 'M') tone({ w: 'p25', f: 950, f2: 500, d: 0.04, v: 0.09 });
      else if (w === 'X') { tone({ w: 'square', f: 1200, f2: 2400, d: 0.05, v: 0.05 }); tone({ w: 'p12', f: 600, f2: 1300, d: 0.06, v: 0.06 }); }
      else tone({ w: 'p25', f: 880, f2: 430, d: 0.05, v: 0.1 });
    },
    eshoot() { if (lim('es', 70)) tone({ w: 'triangle', f: 520, f2: 240, d: 0.08, v: 0.12 }); },
    hit() { if (lim('hit', 40)) noise({ d: 0.05, v: 0.16, f: 4000, type: 'highpass' }); },
    tink() { if (lim('tink', 60)) tone({ w: 'square', f: 2300, d: 0.03, v: 0.05 }); },
    boom(sz = 1) { if (!lim('boom' + sz, sz > 1 ? 90 : 50)) return; noise({ d: 0.25 + 0.2 * sz, v: 0.22 + 0.1 * sz, f: 1800, f2: 60 }); tone({ w: 'triangle', f: 120, f2: 30, d: 0.2 + 0.15 * sz, v: 0.25 }); },
    jump() { tone({ w: 'p25', f: 260, f2: 540, d: 0.09, v: 0.07 }); },
    djump() { tone({ w: 'p12', f: 420, f2: 1300, d: 0.13, v: 0.08 }); noise({ d: 0.1, v: 0.05, f: 6000, type: 'highpass' }); },
    hurt() { tone({ w: 'square', f: 620, f2: 90, d: 0.25, v: 0.14 }); noise({ d: 0.15, v: 0.14, f: 2500 }); },
    die() { [523, 392, 330, 262, 196, 147].forEach((f, i) => tone({ w: 'p25', f, d: 0.14, v: 0.12, delay: i * 0.11 })); },
    power() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ w: 'p25', f, d: 0.08, v: 0.09, delay: i * 0.05 })); },
    heal() { [784, 988, 1175, 1568].forEach((f, i) => tone({ w: 'triangle', f, d: 0.12, v: 0.14, delay: i * 0.06 })); },
    portal() { tone({ w: 'sine', f: 110, f2: 1760, d: 1.6, v: 0.2, at: 0.3 }); noise({ d: 1.6, v: 0.12, f: 200, f2: 8000, type: 'bandpass', q: 4 }); },
    glitch() { if (lim('gl', 70)) tone({ w: 'square', f: rnd(80, 1600), d: 0.04, v: 0.05 }); },
    wave() { tone({ w: 'sine', f: 90, f2: 30, d: 0.6, v: 0.35 }); tone({ w: 'sawtooth', f: 200, f2: 2200, d: 0.35, v: 0.07 }); noise({ d: 0.5, v: 0.2, f: 700, f2: 100 }); },
    slowIn() { tone({ w: 'sine', f: 620, f2: 110, d: 0.5, v: 0.2 }); noise({ d: 0.4, v: 0.08, f: 3000, f2: 200 }); },
    slowOut() { tone({ w: 'sine', f: 120, f2: 620, d: 0.3, v: 0.14 }); },
    stop() { if (lim('stp', 50)) tone({ w: 'sine', f: 1800, f2: 900, d: 0.08, v: 0.06 }); },
    select() { tone({ w: 'p25', f: 660, d: 0.05, v: 0.08 }); },
    confirm() { tone({ w: 'p25', f: 660, d: 0.06, v: 0.09 }); tone({ w: 'p25', f: 990, d: 0.08, v: 0.09, delay: 0.06 }); },
    pause() { tone({ w: 'p25', f: 1046, d: 0.07, v: 0.08 }); tone({ w: 'p25', f: 784, d: 0.07, v: 0.08, delay: 0.08 }); },
    rebirth() { [220, 330, 440, 523, 659, 880].forEach((f, i) => tone({ w: 'sine', f, d: 1.4, v: 0.08, at: 0.2, delay: i * 0.18 })); },
    type() { if (lim('type', 40)) tone({ w: 'p12', f: 1800, d: 0.015, v: 0.025 }); },
    splash() { if (lim('spl', 80)) noise({ d: 0.25, v: 0.14, f: 1500, f2: 300 }); },
    meow() { tone({ w: 'triangle', f: 700, f2: 1150, d: 0.12, v: 0.06 }); tone({ w: 'triangle', f: 1150, f2: 600, d: 0.2, v: 0.06, delay: 0.12 }); },
  };

  // --------- музыка: маленький трекер (оригинальные мелодии) ---------
  const NI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const midi = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return m ? NI[m[1]] + (+m[2] + 1) * 12 : null; };
  const nm = m => NAMES[m % 12] + (Math.floor(m / 12) - 1);
  const freq = m => 440 * Math.pow(2, (m - 69) / 12);
  const rep = (s, n) => Array(n).fill(s).join(' ');
  function bass(roots, pat) {
    const out = [];
    for (const r of roots) { const m = midi(r); for (const ch of pat) out.push(ch === 'x' ? r : ch === 'o' ? nm(m + 12) : ch === 'f' ? nm(m + 7) : ch); }
    return out.join(' ');
  }
  function arp(chords, order) {
    const out = [];
    for (const ch of chords) { const ms = ch.map(midi); for (const k of order) out.push(nm(k < ms.length ? ms[k] : ms[0] + 12)); }
    return out.join(' ');
  }
  function parse(str) {
    const tk = str.trim().split(/\s+/), out = new Array(tk.length).fill(null);
    for (let i = 0; i < tk.length; i++) {
      const t = tk[i]; if (t === '.' || t === '-') continue;
      if (/^[KSho]$/.test(t)) { out[i] = t; continue; }
      let len = 1; while (i + len < tk.length && tk[i + len] === '-') len++;
      const m = midi(t); if (m !== null) out[i] = { f: freq(m), len };
    }
    return out;
  }
  const UPDN = [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 2, 3, 2];
  const SONGS = {
    title: { bpm: 92, tracks: [
      { w: 'triangle', v: 0.16, notes: arp([['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['C4', 'E4', 'G4'], ['G3', 'B3', 'D4']], UPDN) },
      { w: 'p12', v: 0.05, vib: 1, notes: 'E5 - - - - - - - D5 - - - C5 - - - C5 - - - - - - - A4 - - - C5 - - - G4 - - - - - - - C5 - - - E5 - - - D5 - - - - - - - B4 - - - G4 - - -' },
      { w: 'sine', v: 0.2, notes: bass(['A2', 'F2', 'C3', 'G2'], 'x-------x-------') },
    ] },
    stage: { bpm: 150, tracks: [
      { w: 'p25', v: 0.085, vib: 1, notes:
        'E5 - - E5 D5 - C5 - D5 - E5 - A4 - - - ' +
        'F5 - - E5 D5 - C5 - A4 - C5 - F5 - - - ' +
        'G5 - - F5 E5 - D5 - B4 - D5 - G5 - F5 - ' +
        'E5 - - - G#5 - - - B5 - A5 - G#5 - E5 - ' +
        'A5 - - G5 E5 - - C5 D5 - E5 - C5 - A4 - ' +
        'G5 - - E5 C5 - - E5 G5 - C6 - B5 - G5 - ' +
        'F5 - - E5 D5 - F5 - A5 - G5 - F5 - D5 - ' +
        'E5 - D5 - C5 - B4 - G#4 - B4 - E5 - - -' },
      { w: 'p12', v: 0.035, notes: arp([['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4'], ['E3', 'G#3', 'B3'], ['A3', 'C4', 'E4'], ['C4', 'E4', 'G4'], ['D4', 'F4', 'A4'], ['E3', 'G#3', 'B3']], [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1]) },
      { w: 'triangle', v: 0.26, notes: bass(['A2', 'F2', 'G2', 'E2', 'A2', 'C3', 'D3', 'E2'], 'x.o.x.oxx.o.x.ox') },
      { drum: 1, notes: rep('K . h . S . h . K . h K S . h h', 8) },
    ] },
    matrix: { bpm: 128, tracks: [
      { w: 'sawtooth', v: 0.05, lp: 1700, notes: arp([['E4', 'G4', 'B4'], ['F4', 'A4', 'C5'], ['E4', 'G4', 'B4'], ['D4', 'F#4', 'A4'], ['E4', 'G4', 'B4'], ['C4', 'E4', 'G4'], ['D4', 'F#4', 'A4'], ['B3', 'D#4', 'F#4']], UPDN) },
      { w: 'triangle', v: 0.1, vib: 1, notes: 'E5 ' + rep('-', 15) + ' F5 ' + rep('-', 15) + ' E5 ' + rep('-', 15) + ' D5 ' + rep('-', 15) + ' G5 ' + rep('-', 15) + ' E5 ' + rep('-', 15) + ' F#5 ' + rep('-', 15) + ' D#5 ' + rep('-', 15) },
      { w: 'p25', v: 0.1, notes: bass(['E2', 'F2', 'E2', 'D2', 'E2', 'C2', 'D2', 'B1'], 'x.x.o.x.x.x.o.xo') },
      { drum: 1, notes: rep('K . h h S . h . K . h h S . h K', 8) },
    ] },
    boss: { bpm: 170, tracks: [
      { w: 'sawtooth', v: 0.12, lp: 900, notes: rep('E2 E2 E3 E2 F2 F2 F3 F2 E2 E2 E3 E2 G2 G2 F#2 F2', 4) },
      { w: 'p25', v: 0.07, notes:
        'B4 . . B4 . . C5 . B4 . . A#4 . . B4 . E5 . . E5 . . F5 . E5 . . D#5 . . E5 . ' +
        'B4 . . B4 . . C5 . B4 . . A#4 . . G4 . F#4 . G4 . G#4 . A4 . A#4 . B4 . C5 . B4 .' },
      { drum: 1, notes: rep('K . h K S . h h K . h K S . S S', 4) },
    ] },
    // «Двор-96»: оригинальные темы шва (не цитируют существующие песни).
    yard: { bpm: 84, tracks: [
      { w: 'p12', v: 0.04, notes: arp([['E3', 'G3', 'B3'], ['C3', 'E3', 'G3'], ['G3', 'B3', 'D4'], ['D3', 'F#3', 'A3']], [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 2, 1, 2, 1]) },
      { w: 'triangle', v: 0.09, vib: 1, notes: 'B4 - - - - - A4 - G4 - - - E4 - - - E4 - - - G4 - - - C5 - - - B4 - - - D5 - - - - - B4 - G4 - - - B4 - - - A4 - - - F#4 - - - D4 - - - - - - -' },
      { w: 'sine', v: 0.18, notes: bass(['E2', 'C2', 'G2', 'D2'], 'x-------x-------') },
      { drum: 1, notes: rep('h . . . h . . . h . . . h . . .', 4) },
    ] },
    yardTense: { bpm: 104, tracks: [
      { w: 'p12', v: 0.04, notes: arp([['E3', 'G3', 'B3'], ['E3', 'G3', 'C4'], ['E3', 'G#3', 'B3'], ['E3', 'G3', 'B3']], [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 2, 1, 2, 1]) },
      { w: 'p25', v: 0.05, notes: 'B4 . . . C5 . . . B4 . . . A#4 . . . B4 . . . E5 . . . D#5 . . . D5 . . . B4 . . . C5 . . . B4 . . . G4 . . . F#4 . . . - - - - - - - -' },
      { w: 'triangle', v: 0.22, notes: bass(['E2', 'E2', 'F2', 'E2'], 'x.x.x.x.x.x.x.xo') },
      { drum: 1, notes: rep('K . . . S . . . K . K . S . . .', 4) },
    ] },
    clear: { bpm: 150, once: 1, tracks: [
      { w: 'p25', v: 0.1, notes: 'C5 E5 G5 C6 - - G5 C6 - - - - - - - - E5 G5 B5 D6 - - B5 E6 - - - - - - - -' },
      { w: 'triangle', v: 0.25, notes: 'C3 . . . G2 . . . C3 - - - - - - - E3 . . . B2 . . . E3 - - - - - - -' },
    ] },
  };
  const cache = {};
  function getSong(name) {
    if (cache[name]) return cache[name];
    const s = SONGS[name]; if (!s) return null;
    const c = { bpm: s.bpm, once: !!s.once, tracks: s.tracks.map(t => Object.assign({}, t, { seq: parse(t.notes) })) };
    c.len = Math.max(...c.tracks.map(t => t.seq.length));
    return (cache[name] = c);
  }
  let song = null, songName = '', step = 0, nextT = 0, timer = null;
  function play(name) {
    if (!ac) { pendingSong = name; return; }
    if (songName === name && song) return;
    stop();
    const s = getSong(name); if (!s) return;
    song = s; songName = name; step = 0; nextT = ac.currentTime + 0.08;
    timer = setInterval(tick, 25); tick();
  }
  function stop() { if (timer) clearInterval(timer); timer = null; song = null; songName = ''; pendingSong = null; }
  function tick() {
    if (!song || !ac) return;
    const sd = 60 / song.bpm / 4;
    if (nextT < ac.currentTime - 0.1) nextT = ac.currentTime + 0.05;   // вкладка «спала» — не догоняем
    while (nextT < ac.currentTime + 0.15) {
      if (!muted) for (const tr of song.tracks) {
        const n = tr.seq[step % tr.seq.length]; if (!n) continue;
        if (typeof n === 'string') drum(n, nextT); else note(tr, n, nextT, sd);
      }
      nextT += sd; step++;
      if (song.once && step >= song.len) { stop(); return; }
    }
  }
  function note(tr, n, t, sd) {
    const d = n.len * sd * 0.92;
    const o = mkOsc(tr.w), g = ac.createGain();
    o.frequency.setValueAtTime(n.f, t);
    let out = o;
    if (tr.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = tr.lp; o.connect(f); out = f; }
    if (tr.vib && d > 0.25) {
      const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6; lg.gain.value = n.f * 0.01;
      l.connect(lg); lg.connect(o.frequency); l.start(t + 0.12); l.stop(t + d + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(tr.v, t + 0.006);
    g.gain.linearRampToValueAtTime(tr.v * 0.7, t + Math.max(0.012, Math.min(d * 0.5, 0.15)));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    out.connect(g); g.connect(musBus); o.start(t); o.stop(t + d + 0.05);
  }
  function drum(k, t) {
    if (k === 'K') {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      o.connect(g); g.connect(musBus); o.start(t); o.stop(t + 0.17);
      return;
    }
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(), g = ac.createGain();
    let d, v;
    if (k === 'S') { f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8; d = 0.12; v = 0.33; }
    else if (k === 'o') { f.type = 'highpass'; f.frequency.value = 6000; d = 0.15; v = 0.1; }
    else { f.type = 'highpass'; f.frequency.value = 7000; d = 0.035; v = 0.1; }
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(musBus); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }
  function setMuted(m) { muted = !!m; if (master) master.gain.value = muted ? 0 : 0.9; }
  function duck(on) { if (musBus) musBus.gain.value = on ? 0.1 : 0.32; }
  function suspend() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); }
  function resume() { if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); }
  return { init, sfx, play, stop, setMuted, duck, suspend, resume, get muted() { return muted; }, get song() { return songName; } };
})();
