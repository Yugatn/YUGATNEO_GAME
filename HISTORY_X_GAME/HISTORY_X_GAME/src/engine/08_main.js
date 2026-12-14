// ---------------------- РАСКЛАДКА, ЦИКЛ, СБОРКА ----------------------
const ui = {};
let _touchReserve = 0;
// Считаем реальный верх сенсорных контролов: крестовина и кнопки справа
// выше нижней панели, поэтому фиксированного отступа недостаточно.
function updateTouchReserve() {
  if (!document.body.classList.contains('touch')) { _touchReserve = 0; return; }
  const cr = canvas.getBoundingClientRect();
  if (!cr.height || !G.viewH) { _touchReserve = 0; return; }
  let top = Infinity;
  for (const id of ['dpad', 'bA', 'bB', 'bX', 'bT']) {
    const e = document.getElementById(id);
    if (!e) continue;
    const r = e.getBoundingClientRect();
    if (r.width && r.height) top = Math.min(top, r.top);
  }
  if (!isFinite(top)) { _touchReserve = 0; return; }
  const scale = cr.height / G.viewH;
  const topCanvas = (top - cr.top) / scale;
  _touchReserve = clamp(Math.ceil(G.viewH - topCanvas + 30), 0, Math.max(0, G.viewH - 80));
}
function refreshButtons() {
  const h = Input.held;
  if (ui.sxMap) {
    const showMap = G.mode === 'title' || G.mode === 'pause' || G.mode === 'ending' || G.mode === 'episodeComplete';
    ui.sxMap.style.display = showMap ? 'block' : 'none';
  }
  for (const [id, key] of [['bA', 'jump'], ['bB', 'fire'], ['bX', 'x']]) {
    const e = ui[id]; if (!e) continue;
    e.classList.toggle('on', !!h[key] || (key === 'x' && h.time));
  }
  const map = { u: 'up', d: 'down', l: 'left', r: 'right' };
  for (const k in map) { const e = ui.dpad.querySelector('.' + k); if (e) e.classList.toggle('on', !!h[map[k]]); }
  if (ui.bX) { ui.bX.classList.toggle('ready', G.matrix && G.wave >= 100); ui.bX.classList.toggle('cool', G.matrix && G.wave < 100); }
  if (ui.bT) { ui.bT.classList.toggle('ready', G.matrix && G.timeCd <= 0); ui.bT.classList.toggle('cool', G.matrix && G.timeCd > 0); }
  if (ui.bW) { ui.bW.classList.toggle('on', !Player.holstered && !Player.stealth); }
  if (ui.bH) { ui.bH.classList.toggle('on', !!Player.stealth); }
  if (ui.bU) { ui.bU.classList.toggle('on', !!Player.holstered); }
  if (ui.bK) { ui.bK.classList.toggle('ready', G.mode === 'hack' || (G.mode === 'play' && !!Hack.findTarget())); }
  if (ui.bP) {
    const phoneLevel = !!(Level.def && Level.def.phone);
    const phoneVisible = phoneLevel && (G.mode === 'play' || G.mode === 'phone');
    ui.bP.style.display = phoneVisible ? 'flex' : 'none';
    ui.bP.classList.toggle('on', G.mode === 'phone');
    ui.bP.textContent = G.mode === 'phone' ? 'УБРАТЬ' : 'ТЕЛЕФОН';
  }
}

function layout() {
  const cssW = Math.max(160, window.innerWidth), cssH = Math.max(160, window.innerHeight);
  const env = envInsets(), tg = Tele.insets();
  const safe = { t: Math.max(env.t, tg.t), b: Math.max(env.b, tg.b), l: Math.max(env.l, tg.l), r: Math.max(env.r, tg.r) };
  let scale, vw, vh;
  if (cssW / cssH < 256 / 224) { vw = 256; scale = cssW / vw; vh = Math.ceil(cssH / scale); }
  else { vh = 224; scale = cssH / vh; vw = Math.round(cssW / scale); if (vw > 560) vw = 560; }
  W = vw; G.viewH = vh;
  canvas.width = W; canvas.height = vh;
  canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
  const crt = document.getElementById('crt');
  crt.style.width = cssW + 'px'; crt.style.height = cssH + 'px';
  ctx.imageSmoothingEnabled = false;
  const land = cssW > cssH;
  document.body.classList.toggle('land', land);
  const touch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
  document.body.classList.toggle('touch', touch);
  if (!touch) { G.camY = -(G.viewH - H) / 2; Rain.init(); return; }

  const dp = Math.round(land ? clamp(Math.min(cssW, cssH) * 0.26, 82, 112) : clamp(cssW * 0.29, 100, 134));
  ui.dpad.style.width = dp + 'px'; ui.dpad.style.height = dp + 'px';
  ui.dpad.style.left = (safe.l + (land ? 14 : 16)) + 'px';
  ui.dpad.style.bottom = (safe.b + (land ? 12 : 30)) + 'px';

  const A = land ? 56 : 66, B = land ? 50 : 58, X = land ? 42 : 48, T = land ? 38 : 42;
  const base = safe.r + (land ? 16 : 20), bottomA = safe.b + (land ? 24 : 44);
  const place = (e, size, right, bottom) => {
    e.style.width = size + 'px'; e.style.height = size + 'px';
    e.style.right = right + 'px'; e.style.bottom = bottom + 'px'; e.style.left = 'auto'; e.style.top = 'auto';
  };
  place(ui.bA, A, base, bottomA);
  place(ui.bB, B, base + A + 10, bottomA + A * 0.55);
  place(ui.bX, X, base + A + 18, bottomA + A * 0.55 + B + 2);
  place(ui.bT, T, base + A * 0.55, bottomA + A + 2);
  const body = document.getElementById('body');
  body.style.left = '0'; body.style.right = '0'; body.style.bottom = '0'; body.style.top = 'auto';
  body.style.height = (land ? 118 : 192) + 'px';
  body.style.opacity = land ? '0.45' : '0.9';
  body.querySelector('.grille').style.top = (land ? 38 : 58) + 'px';
  const pw = 54, ph = 20;
  const pbottom = safe.b + 4;
  const toolY = pbottom + ph + 6;
  const toolGap = 4;
  const toolW = land ? 50 : clamp(Math.floor((cssW - 24 - toolGap * 3) / 4), 32, 56);
  const toolTotal = toolW * 4 + toolGap * 3;
  let toolX = cssW / 2 - toolTotal / 2;
  for (const id of ['bW', 'bH', 'bU', 'bK']) {
    ui[id].style.width = toolW + 'px'; ui[id].style.height = ph + 'px';
    ui[id].style.left = (safe.l + toolX - safe.l) + 'px'; ui[id].style.bottom = toolY + 'px';
    toolX += toolW + toolGap;
  }
  if (ui.bP) {
    ui.bP.style.width = toolW + 'px'; ui.bP.style.height = ph + 'px';
    ui.bP.style.left = (cssW / 2 - toolW / 2) + 'px';
    ui.bP.style.bottom = (toolY + ph + 6) + 'px';
    ui.bP.style.display = 'none';
  }
  ui.bSel.style.width = pw + 'px'; ui.bSel.style.height = ph + 'px';
  ui.bSel.style.left = (cssW / 2 - pw - 8) + 'px'; ui.bSel.style.bottom = pbottom + 'px';
  ui.bSt.style.width = pw + 'px'; ui.bSt.style.height = ph + 'px';
  ui.bSt.style.left = (cssW / 2 + 8) + 'px'; ui.bSt.style.bottom = pbottom + 'px';
  G.camY = -(G.viewH - H) / 2;
  Rain.init();
  updateTouchReserve();
}

function initUI() {
  for (const id of ['dpad', 'bA', 'bB', 'bX', 'bT', 'bSel', 'bSt', 'bW', 'bH', 'bU', 'bK', 'bP', 'sxMap']) ui[id] = document.getElementById(id);
  if (ui.sxMap) ui.sxMap.href = SX.hubUrl().href;
  ui.bA.dataset.btn = 'jump'; ui.bB.dataset.btn = 'fire';
  for (const ev of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
  let rzT = null;
  addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(layout, 60); });
  addEventListener('orientationchange', () => setTimeout(layout, 250));
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(layout, 60); });
}

function debugAPI() {
  const api = {
    G, Player, Level, Enemies, Boss, Portal, Input, Sound, bullets, ebullets, items, LEVELS, save, Tele, SX, Phone, TrainFX, Street, City, HEROES: SX.HEROES,
    episode: () => SX.currentEpisode(),
    hero(id) { if (!SX.HEROES || !SX.HEROES[id]) return false; save.hero = id; save.heroChosen = true; G.hero = id; writeSave(); return id; },
    Stealth, Hack, WEAPONS, WEAPON_ORDER, weaponUnlocked, unlockWeapon, collectWeapon: w => Player.collectWeapon(w),
    startNewGame, startLevel, killPlayer, startPortal, levelClear, layout,
    state() { return { mode: G.mode, hero: G.hero, stage: G.stage, x: Math.round(Player.x), y: Math.round(Player.y), hp: Player.hp, matrix: G.matrix, score: G.score, camX: Math.round(G.camX), enemies: Enemies.list.filter(e => !e.dead).length, boss: Boss.active ? Boss.hp : null, wave: G.wave, weapon: Player.weapon, holstered: Player.holstered, stealth: Player.stealth, alert: Stealth.globalAlert(), freed: G.freed || 0, hacks: G.hacks || 0, w: W, h: G.viewH, portal: Portal.active ? { x: Portal.x, y: Portal.y } : null }; },
    aim() { const a = Player.aimSolution(); return { frame: a.frame, x: a.x, y: a.y, angle: a.angle, tx: a.tx, ty: a.ty, muzzleX: a.muzzleX, muzzleY: a.muzzleY }; },
    goto(x) { Player.x = x; Player.y = 80; },
    matrix() { G.matrix = true; G.wipeR = 0; Player.hp = Player.maxHp; G.wave = 100; Sound.play('matrix'); },
    spawn(t) { Enemies.spawn({ x: Player.x + 90, t: t || 'soldier' }); },
    boss() { Boss.spawn(); },
    die() { killPlayer(false); },
    win() { if (!Boss.active) Boss.spawn(); Boss.hp = 1; bossDie(); },
    hurt(n) { Player.invuln = 0; Player.hurt(n || 1, Player.x + 10); },
    god() { Player.maxHp = 99; Player.hp = 99; },
  };
  window.__SX = api;
  return api;
}

let _errCount = 0, _lastErr = '';
function frame(now) {
  const dt = Math.min(0.1, (now - _last) / 1000 || 0); _last = now;
  _acc += dt;
  let steps = 0;
  try {
    while (_acc >= 1 / 60 && steps < 5) { updateGame(1 / 60); _acc -= 1 / 60; steps++; }
    if (steps === 5) _acc = 0;
    render();
  } catch (e) {
    _errCount++; _lastErr = (e && e.stack) || String(e);
    if (_errCount < 6) console.error(_lastErr);
    try {
      DC.fillStyle = '#000'; DC.fillRect(0, 0, W, G.viewH);
      DC.fillStyle = '#ff5a4a'; DC.font = '8px monospace'; DC.fillText('Ошибка: ' + e.message, 6, 16);
      DC.fillStyle = '#fff'; DC.fillText('Нажми СТАРТ, чтобы попробовать снова', 6, 28);
    } catch (e2) { /* ignore */ }
    if (_errCount > 30) { _acc = 0; return requestAnimationFrame(frame); }
  }
  requestAnimationFrame(frame);
}
let _last = performance.now(), _acc = 0;

function boot() {
  initUI();
  Tele.init();
  Sprites.buildAll();
  Rain.init();
  Input.init();
  debugAPI();
  layout();
  Sound.play('title');
  loadSave(() => {
    Sound.setMuted(save.muted);
    if (SX.currentEpisode()) save.lastEpisode = SX.currentEpisode().id;
    if (DEBUG) {
      const q = new URLSearchParams(location.search);
      if (q.has('play')) {
        save.intro = true;
        if (q.get('god')) debugAPI().god();
        startNewGame();
        const st = parseInt(q.get('stage') || '0', 10);
        if (st > 0) startLevel(st);
        if (q.has('matrix')) debugAPI().matrix();
        if (q.has('x')) debugAPI().goto(parseFloat(q.get('x')));
        if (q.has('boss')) { Player.x = Level.bossDef.x - 260; Boss.spawn(); }
      } else G.mode = 'title';
    } else G.mode = 'title';
    G.camY = -(G.viewH - H) / 2;
    requestAnimationFrame(frame);
  });
  // telegram: игра на паузе, если приложение свёрнуто
  if (inTG) tgTry(() => TG.onEvent('deactivated', () => { if (G.mode === 'play') pauseGame(true); }));
}

boot();

// консольный помощник в отладке
if (DEBUG) {
  console.log('СЮЖЕТ ИКС · debug. Доступны команды через window.__SX');
  window.addEventListener('keydown', e => {
    if (e.code === 'KeyG') { debugAPI().matrix(); console.log('MATRIX ON'); }
    if (e.code === 'KeyB') { Boss.spawn(); }
    if (e.code === 'KeyN') { G.score += 10000; }
    if (e.code === 'KeyR') { startLevel(G.stage); }
  });
}
