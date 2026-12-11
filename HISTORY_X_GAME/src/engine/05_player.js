// ---------------------- СОСТОЯНИЕ ИГРЫ ----------------------
let RENDER_ONLY = false;
const G = {
  mode: 'boot', tick: 0, time: 0, score: 0, stage: 0, cycle: 1,
  matrix: false, portalUsed: false, slow: 0, freeze: 0, shake: 0, shakeX: 0, shakeY: 0,
  flash: 0, wipeR: 0, wipeX: 0, wipeY: 0, camX: 0, camY: 0, camLock: 0,
  wave: 100, waveAnim: 0, timeCd: 0, kills: 0, bossDefeated: false, pauseSel: 0, titleSel: 0,
  toast: [], pops: [], trans: null, transmission: null, transQueue: [], rebornPending: false,
  nukeTimer: 0, rebirthReason: '', endingType: 'peace', choiceSel: 0,
  checkpoint: null, timeFlow: 1, playerAction: false, identity: 'yugatn', hero: 'yugatn',
  lawReady: false, lawInstalled: false, matrixCured: false, warsEnded: false,
  virusIntegrity: 100, lawT: 0, lawPhase: 0,
};

// ---------------------- ТРАНСПЕРСОНАЛЬНОЕ ПОЛЕ ----------------------
// Югатн — главный герой. Сознание союзников связано с ним через поле Икс.
const ALLIES = {
  mira: { name: 'МИРА', letter: 'М', color: '#ff8ad8', desc: 'ИСЦЕЛЯЕТ ПОЛЕ' },
  zelenin: { name: 'ЗЕЛЕНИН', letter: 'З', color: '#a9c8ff', desc: 'УДЕРЖИВАЕТ ВРЕМЯ' },
  brotsky: { name: 'БРОЦКИЙ', letter: 'Б', color: '#ffd84a', desc: 'УСИЛИВАЕТ ОГОНЬ' },
};
function activeAllies() {
  const a = [];
  if (G.stage > 0 || (G.stage === 0 && G.matrix)) a.push('mira');
  if (G.stage > 1 || (G.stage === 1 && G.matrix)) a.push('zelenin');
  if (G.stage > 2 || (G.stage === 2 && G.matrix)) a.push('brotsky');
  return a;
}
function hasAlly(id) { return activeAllies().includes(id); }
function addScore(n, x, y) {
  const mult = G.matrix ? 2 : 1;
  G.score += n * mult;
  if (x !== undefined) G.pops.push({ x, y: y - 8, t: 0, txt: '+' + n * mult });
}
function toast(text, dur = 2, color = '#fff') { G.toast.push({ text, t: 0, dur, color }); if (G.toast.length > 3) G.toast.shift(); }
// Реплики не затирают друг друга: обычные встают в короткую очередь,
// память показывается следующей, а аргумент босса может прервать реплику.
function say(who, text, color = '#a9c8ff', dur = 5, priority = 0) {
  const msg = { who, text, color, t: 0, dur };
  if (!G.transmission) { G.transmission = msg; return; }
  if (priority >= 2) { G.transmission = msg; return; }
  if (G.transmission.who === who && G.transmission.text === text) return;
  if (priority === 1) { G.transQueue.unshift(msg); return; }
  if (G.transQueue.length < 4) G.transQueue.push(msg);
}

// ---------------------- ВВОД ----------------------
const Input = {
  held: { left: 0, right: 0, up: 0, down: 0, jump: 0, fire: 0, x: 0, hack: 0, stealth: 0, holster: 0, weapon: 0, wprev: 0, wnext: 0, phone: 0 },
  pressed: { left: 0, right: 0, up: 0, down: 0, jump: 0, fire: 0, x: 0, time: 0, hack: 0, stealth: 0, holster: 0, weapon: 0, wprev: 0, wnext: 0, phone: 0 },
  startPressed: false, selectPressed: false, pausePressed: false, screenPressed: false, screenPoint: null,
  touchUsed: false,
  keyMap: {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    KeyZ: 'jump', Space: 'jump', KeyX: 'fire', KeyJ: 'fire', KeyB: 'fire', KeyC: 'x', KeyK: 'x', KeyL: 'x', KeyT: 'time',
    KeyQ: 'wprev', KeyE: 'wnext', KeyH: 'stealth', KeyU: 'holster', KeyV: 'hack', KeyO: 'phone',
    Digit1: 'w1', Digit2: 'w2', Digit3: 'w3', Digit4: 'w4', Digit5: 'w5', Digit6: 'w6',
  },
  init() {
    addEventListener('keydown', e => {
      if (e.code === 'Enter') { if (!e.repeat) this.startPressed = true; e.preventDefault(); Sound.init(); return; }
      if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) this.pausePressed = true; e.preventDefault(); return; }
      if (e.code === 'KeyM') { if (!e.repeat) toggleMute(); e.preventDefault(); return; }
      if (e.code === 'KeyF') { if (!e.repeat) Tele.toggleFullscreen(); e.preventDefault(); return; }
      const k = this.keyMap[e.code];
      if (k) { e.preventDefault(); Sound.init(); if (!this.held[k]) this.pressed[k] = 1; this.held[k] = 1; }
    }, { passive: false });
    addEventListener('keyup', e => { const k = this.keyMap[e.code]; if (k) { this.held[k] = 0; e.preventDefault(); } }, { passive: false });
    addEventListener('blur', () => { this.reset(); if (G.mode === 'play') pauseGame(true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { Sound.suspend(); if (G.mode === 'play') pauseGame(true); } else Sound.resume(); });
    this.initTouch();
  },
  reset() { for (const k in this.held) this.held[k] = 0; for (const k in this.pressed) this.pressed[k] = 0; this.screenPressed = false; },
  initTouch() {
    const app = document.getElementById('app');
    const map = {
      left: ['dleft', 'left'], right: ['dright', 'right'], up: ['dup', 'up'], down: ['ddown', 'down'],
      jump: ['bA', 'jump'], fire: ['bB', 'fire'], x: ['bX', 'x'],
    };
    const el = {};
    for (const id of ['dpad', 'bA', 'bB', 'bX', 'bT', 'bSel', 'bSt', 'bW', 'bH', 'bU', 'bK', 'bP']) el[id] = document.getElementById(id);
    const find = (clientX, clientY) => {
      const r = el.dpad.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        const dx = clientX - (r.left + r.width / 2), dy = clientY - (r.top + r.height / 2);
        const ax = Math.abs(dx), ay = Math.abs(dy);
        if (ax < r.width * 0.16 && ay < r.height * 0.16) return [];
        // Диагональ — это две одновременные команды: бег + прицел вверх/вниз.
        // Так на телефоне работают все восемь направлений стрельбы.
        const keys = [];
        if (ax > r.width * 0.20) keys.push(dx < 0 ? 'left' : 'right');
        if (ay > r.height * 0.20) keys.push(dy < 0 ? 'up' : 'down');
        if (!keys.length) keys.push(ax > ay ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
        return keys;
      }
      for (const [pid, pname] of [['bSel', 'select'], ['bSt', 'start'], ['bW', 'weapon'], ['bH', 'stealth'], ['bU', 'holster'], ['bK', 'hack'], ['bP', 'phone']]) {
        const b = el[pid].getBoundingClientRect();
        if (clientX >= b.left && clientX <= b.right && clientY >= b.top && clientY <= b.bottom) return [pname];
      }
      for (const id of ['bA', 'bB', 'bX', 'bT']) {
        const b = el[id].getBoundingClientRect();
        const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
        if ((clientX - cx) ** 2 + (clientY - cy) ** 2 <= (b.width * 0.72) ** 2) return [id === 'bA' ? 'jump' : id === 'bB' ? 'fire' : id === 'bX' ? 'x' : 'time'];
      }
      return [];
    };
    const touches = new Map();
    // Освобождает все команды, которые держал конкретный палец.
    const releaseTouch = id => {
      const old = touches.get(id);
      if (!old) return false;
      touches.delete(id);
      let changed = false;
      for (const k of old) {
        let still = false;
        for (const v of touches.values()) if (v.includes(k)) { still = true; break; }
        if (!still && this.held[k]) { this.held[k] = 0; changed = true; }
      }
      return changed;
    };
    const on = e => {
      let changed = false;
      for (const t of e.changedTouches) {
        const prev = touches.get(t.identifier) || [];
        const keys = find(t.clientX, t.clientY);
        changed = releaseTouch(t.identifier) || changed;
        if (!keys.length) {
          if (t.target && t.target.dataset && t.target.dataset.btn) this.pressButton(t.target.dataset.btn);
          else { this.screenPressed = true; this.screenPoint = { x: t.clientX, y: t.clientY }; this.touchUsed = true; Sound.init(); changed = true; }
          continue;
        }
        if (keys.length === 1 && (keys[0] === 'time' || keys[0] === 'start' || keys[0] === 'select' || keys[0] === 'weapon' || keys[0] === 'stealth' || keys[0] === 'holster' || keys[0] === 'hack' || keys[0] === 'phone')) {
          this.pressButton(keys[0]); changed = true; continue;
        }
        touches.set(t.identifier, keys);
        this.touchUsed = true; Sound.init();
        for (const k of keys) {
          if (!prev.includes(k) && !this.held[k]) this.pressed[k] = 1;
          this.held[k] = 1;
        }
        changed = true;
      }
      if (changed) { e.preventDefault(); refreshButtons(); }
    };
    const off = e => {
      for (const t of e.changedTouches) releaseTouch(t.identifier);
      e.preventDefault(); refreshButtons();
    };
    app.addEventListener('touchstart', on, { passive: false });
    app.addEventListener('touchmove', on, { passive: false });
    app.addEventListener('touchend', off, { passive: false });
    app.addEventListener('touchcancel', off, { passive: false });
    // кнопки-пилюли
    for (const [id, name] of [['bSel', 'select'], ['bSt', 'start'], ['bW', 'weapon'], ['bH', 'stealth'], ['bU', 'holster'], ['bK', 'hack'], ['bP', 'phone']]) {
      el[id].addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); this.pressButton(name); }, { passive: false });
    }
    el.bT.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); this.pressButton('time'); }, { passive: false });
    el.bX.dataset.btn = '';
    // мышь для десктопа: кнопки кликаются, клик по экрану — как касание.
    app.addEventListener('mousedown', e => {
      if (e.target.dataset && e.target.dataset.btn) this.pressButton(e.target.dataset.btn);
      else { this.screenPressed = true; this.screenPoint = { x: e.clientX, y: e.clientY }; }
    });
  },
  pressButton(name) {
    Sound.init();
    if (name === 'start') { this.startPressed = true; }
    else if (name === 'select') { this.selectPressed = true; toggleMute(); }
    else if (name === 'time') { this.pressed.time = 1; refreshButtons(); }
    else if (name === 'weapon') { this.pressed.weapon = 1; refreshButtons(); }
    else if (name === 'stealth') { this.pressed.stealth = 1; refreshButtons(); }
    else if (name === 'holster') { this.pressed.holster = 1; refreshButtons(); }
    else if (name === 'hack') { this.pressed.hack = 1; refreshButtons(); }
    else if (name === 'phone') { this.pressed.phone = 1; refreshButtons(); }
  },
  clearPressed() { for (const k in this.pressed) this.pressed[k] = 0; this.startPressed = false; this.selectPressed = false; this.pausePressed = false; this.screenPressed = false; this.screenPoint = null; },
};

// ---------------------- ИГРОК ----------------------
const Player = {
  x: 40, y: 176, vx: 0, vy: 0, h: 24, half: 5, facing: 1, onGround: false, jumps: 0,
  hp: CONFIG.MAX_HP, maxHp: CONFIG.MAX_HP, invuln: 0, weapon: 'N', ammo: 0, fireCd: 0,
  aim: 'f', angle: 0, crouch: false, animT: 0, muzzle: null, muzzleT: 0, dead: false, deadT: 0, jumpBuf: 0,
  kills: 0, barrier: 0, swim: false, hintCd: 0, recoilT: 0,
  holstered: false, stealth: false, stealthRestore: false, ammoStock: {}, lastWeapon: 'N',

  reset(x, y) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.h = 24; this.half = 5;
    this.hp = this.maxHp; this.invuln = 1.5; this.weapon = 'N'; this.ammo = 0; this.fireCd = 0;
    this.facing = 1; this.dead = false; this.deadT = 0; this.onGround = false; this.jumps = 0;
    this.barrier = 0; this.kills = 0; this.swim = false; this.animT = 0; this.crouch = false; this.jumpBuf = 0;
    this.dropLock = 0; this.recoilT = 0;
    this.holstered = false; this.stealth = false; this.stealthRestore = false; this.lastWeapon = 'N';
    this.ammoStock = {};
    for (const w of WEAPON_ORDER) if (w !== 'N') this.ammoStock[w] = weaponUnlocked(w) ? 30 : 0;
  },
  visualWeapon() { return (this.holstered || this.stealth) ? '0' : this.weapon; },
  weaponLabel() {
    if (this.holstered || this.stealth) return 'БЕЗ ОРУЖИЯ';
    const w = WEAPONS[this.weapon] || WEAPONS.N;
    return w.name.toUpperCase() + (this.weapon === 'N' ? '' : ' · ' + this.ammo);
  },
  selectWeapon(w) {
    if (!WEAPONS[w]) return false;
    if (!weaponUnlocked(w)) { toast('ОРУЖИЕ ЕЩЁ НЕ НАЙДЕНО', 1.2, '#5a5a70'); return false; }
    if (w !== 'N' && (this.ammoStock[w] || 0) <= 0) { toast('НЕТ ПАТРОНОВ: ' + WEAPONS[w].name.toUpperCase(), 1.2, '#5a5a70'); return false; }
    if (this.weapon !== 'N') this.ammoStock[this.weapon] = this.ammo;
    this.weapon = w; this.lastWeapon = w;
    this.ammo = w === 'N' ? 0 : (this.ammoStock[w] || 0);
    this.holstered = false; this.stealth = false; this.stealthRestore = false;
    toast('ОРУЖИЕ: ' + WEAPONS[w].name.toUpperCase(), 1.1, '#7ae8ff');
    Sound.sfx.select();
    return true;
  },
  cycleWeapon(dir = 1) {
    const avail = WEAPON_ORDER.filter(w => weaponUnlocked(w) && (w === 'N' || (this.ammoStock[w] || 0) > 0));
    if (!avail.length) return false;
    let i = avail.indexOf(this.weapon);
    if (i < 0) i = 0;
    i = (i + dir + avail.length) % avail.length;
    return this.selectWeapon(avail[i]);
  },
  collectWeapon(w) {
    if (!WEAPONS[w] || w === 'N') return;
    // Сначала фиксируем текущий магазин: подбор того же ствола должен
    // добавлять патроны, а не затирать только что выданный запас.
    if (this.weapon !== 'N') this.ammoStock[this.weapon] = this.ammo;
    unlockWeapon(w, 90, true);
    this.weapon = w; this.lastWeapon = w;
    this.ammo = this.ammoStock[w] || 0;
    this.holstered = false; this.stealth = false; this.stealthRestore = false;
    toast(WEAPONS[w].name.toUpperCase() + (Input.touchUsed ? ' · ОРУЖИЕ: СМЕНА · УБРАТЬ: РУКИ' : ' · Q/E — СМЕНА · U — УБРАТЬ'), 2.6, '#7ae8ff');
    Sound.sfx.power();
  },
  setStealth(on) {
    if (on === this.stealth) return;
    if (on) {
      this.stealthRestore = this.holstered;
      this.stealth = true; this.holstered = true; Stealth.used = true;
      // Вход в тень — не мгновенная невидимость: поднявший тревогу враг
      // запоминает последнюю точку и ещё некоторое время ищет героя.
      let remembered = false;
      for (const e of Enemies.list) {
        if (e.dead || e.hacked) continue;
        if ((e.alert || 0) >= 100) { e.searchT = Math.max(e.searchT || 0, 2.5); remembered = true; }
        else { e.alert = Math.min(e.alert || 0, 35); e.searchT = 0; e.alarmCounted = false; }
      }
      toast(remembered ? 'ТЕНЬ · ВРАГ ПОМНИТ ПОСЛЕДНЮЮ ТОЧКУ' : 'ТЕНЬ · БЕЗ ОРУЖИЯ · H — ВЫЙТИ', 2.2, '#a9c8ff');
      Sound.sfx.select();
    } else {
      this.stealth = false;
      this.holstered = this.stealthRestore;
      this.stealthRestore = false;
      toast(this.holstered ? 'ТЕНЬ СНЯТА · РУКИ СВОБОДНЫ' : 'ТЕНЬ СНЯТА · ОРУЖИЕ В РУКАХ', 1.3, '#c9c9e0');
    }
  },
  toggleHolster() {
    if (this.stealth) { this.setStealth(false); return; }
    this.holstered = !this.holstered;
    toast(this.holstered ? 'ОРУЖИЕ УБРАНО · ОГОНЬ: ТИХОЕ ОСВОБОЖДЕНИЕ' : 'ОРУЖИЕ В РУКАХ', 1.8, '#a9c8ff');
    Sound.sfx.select();
  },
  setCrouch(on) {
    if (on === this.crouch) return;
    this.crouch = on; this.h = on ? 16 : 24; this.half = on ? 6 : 5;
    if (on) this.y -= 0; // приседание визуально
  },
  hurt(dmg, fromX, pit = false) {
    if (this.invuln > 0 || this.dead || G.mode !== 'play') return;
    if (pit) { this.hp = 0; killPlayer(true); return; }
    if (this.barrier > 0) { this.invuln = 0.2; Sound.sfx.stop(); spawnSparks(this.x, this.y - 12, true); return; }
    if (G.cycle > 1) dmg = Math.min(2, dmg + (G.cycle > 2 ? 1 : 0));
    this.hp -= dmg;
    this.invuln = 1.3;
    G.shake = Math.max(G.shake, 2);
    Sound.sfx.hurt(); Haptic.notify('error');
    this.vy = -100; this.vx = (this.x < fromX ? -1 : 1) * 45; this.recoilT = 0.18;
    spawnSparks(this.x, this.y - 12, false);
    if (this.hp <= 0) killPlayer(false);
    else if (this.hp === 1) toast('ЕЩЁ ОДИН УДАР — И НОВЫЙ КРУГ', 1.6, '#ff5a4a');
  },
  update(dt) {
    if (this.dead) { this.deadT += dt; this.vy += 240 * dt; this.y += this.vy * dt; return; }
    const wasGround = this.onGround;
    this.invuln = Math.max(0, this.invuln - dt);
    this.fireCd -= dt; this.muzzleT = Math.max(0, this.muzzleT - dt);
    this.barrier = Math.max(0, this.barrier - dt);
    this.dropLock = Math.max(0, (this.dropLock || 0) - dt);
    this.hintCd = Math.max(0, this.hintCd - dt);
    this.recoilT = Math.max(0, (this.recoilT || 0) - dt);
    this.jumpBuf = Math.max(0, (this.jumpBuf || 0) - dt);
    if (Input.pressed.jump) this.jumpBuf = 0.14;
    if (Input.pressed.up && G.mode === 'play') Level.tryInteract();
    if (Input.pressed.phone && G.mode === 'play') Phone.open();
    if (G.mode === 'play') {
      if (Input.pressed.wprev) this.cycleWeapon(-1);
      if (Input.pressed.wnext || Input.pressed.weapon) this.cycleWeapon(1);
      for (let i = 1; i <= 6; i++) if (Input.pressed['w' + i]) this.selectWeapon(WEAPON_ORDER[i - 1]);
      if (Input.pressed.stealth) this.setStealth(!this.stealth);
      if (Input.pressed.holster) this.toggleHolster();
      if (Input.pressed.hack) Hack.tryStart();
    }
    const h = Input.held;
    let speed = G.matrix ? 74 : 60;
    if (this.stealth) speed *= 0.62;
    if (this.crouch) speed *= 0.55;
    let ax = 0;
    if (h.left) ax -= 1;
    if (h.right) ax += 1;
    // Пока длится отдача, вход не гасит и не ускоряет отбрасывание.
    // Раньше это проверялось через invuln, из-за чего защита при появлении
    // ошибочно замедляла прыжок в начале уровня.
    if (this.recoilT > 0) { if (ax) this.facing = ax; }
    else if (ax) { this.vx = ax * speed; this.facing = ax; this.animT += dt * (G.matrix ? 11 : 9); }
    else this.vx = 0;

    const wantCrouch = h.down && this.onGround && this.vy >= 0;
    if (wantCrouch) this.setCrouch(true);
    else if (!h.down || !this.onGround) { if (this.crouch) { const y = this.y; this.setCrouch(false); if (Level.rectSolid({ x: this.x - 5, y: y - 24, w: 10, h: 23 })) { this.setCrouch(true); } } }

    // прыжок: обычный + двойной в Матрице
    // Буфер на 140 мс прощает нажатие чуть раньше касания земли.
    if (this.jumpBuf > 0) {
      if (Level.tryKick()) { this.jumpBuf = 0; }
      else if (h.down && this.onGround && !wantCrouch) {
        const pl = Level.platUnder(this.x, this.y + 2, this.y, 5);
        if (pl) { this.y += 4; this.onGround = false; this.dropLock = 0.25; this.vy = 20; this.jumpBuf = 0; }
        else if (this.jumps < (G.matrix ? 2 : 1)) { this.doJump(); this.jumpBuf = 0; }
      } else if (this.onGround || this.jumps === 0) { this.doJump(); this.jumpBuf = 0; }
      else if (G.matrix && this.jumps < 2) { this.doJump(); Sound.sfx.djump(); spawnRing(this.x, this.y, true); this.jumpBuf = 0; }
    }
    if (!h.jump && this.vy < -60) this.vy += 360 * dt;  // переменная высота прыжка
    const grav = Level.gravity();
    this.vy = Math.min(170 * Math.max(0.6, grav), this.vy + 300 * grav * dt);
    if (this.dropLock > 0) this.dropLock = Math.max(0, this.dropLock - dt);

    const res = moveBody(this, dt);
    if (this.dropLock > 0 && !res.wall) { /* проходим сквозь платформу */ }
    if (this.onGround) this.jumps = 0;
    if (this.onGround && !wasGround) { spawnDust(this.x, this.y, 4); if (this.vy > 120) Sound.sfx.splash(); }

    // прицеливание
    const hAim = ax !== 0 || (this.onGround && Math.abs(this.vx) > 1);
    if (!this.onGround) {
      if (h.down) this.aim = hAim ? 'dd' : 'ddown';
      else if (h.up) this.aim = hAim ? 'du' : 'u';
      else this.aim = 'f';
    } else if (this.crouch) this.aim = 'f';
    else if (h.up) this.aim = hAim ? 'du' : 'u';
    else this.aim = 'f';
    this.angle = this.aimAngle();

    // огонь: с убранным оружием кнопка B становится тихим освобождением.
    const fireHeld = h.fire || (this.fireCd > 0 && h.fire);
    if ((h.fire || Input.pressed.fire) && this.fireCd <= 0 && G.mode === 'play') this.shoot();
    // Икс-волна
    if (Input.pressed.x && G.mode === 'play') this.useWave();
    if (Input.pressed.time && G.mode === 'play') this.useTime();

    // границы
    if (this.x < G.camX + 8) this.x = G.camX + 8;
    if (G.camLock > 0 && this.x > G.camLock - 8) this.x = G.camLock - 8;
    if (this.y > H + 60) { killPlayer(true); }
    if (this.y > 196 && !this.onGround) { this.swim = true; if (!this._splashed) { Sound.sfx.splash(); spawnSplash(this.x, 200, G.matrix); this._splashed = true; } }
    else this._splashed = false;
  },
  aimAngle() {
    const a = AIM_ANG[this.aim] || 0;
    if (this.aim === 'ddown') return a;   // вниз одинаково в обе стороны
    return this.facing === 1 ? a : Math.PI - a;
  },
  // Единственный источник имени кадра для отрисовки героя и дула.
  // Благодаря этому ствол на спрайте, вспышка и пуля всегда совпадают.
  frameName() {
    if (this.dead) return 'die';
    if (!this.onGround) return 'jmp:' + this.aim;
    if (this.crouch) return 'crouch';
    if (this.aim === 'u' || this.aim === 'du' || this.aim === 'dd' || this.aim === 'ddown') return 'aim:' + this.aim;
    if (Math.abs(this.vx) > 1 && this.aim === 'f') return 'wk:' + (Math.floor(this.animT) % 4);
    return 'aim:f';
  },
  muzzleLocal(frameName) {
    const vw = this.visualWeapon();
    const key = (G.identity === 'zelenin' ? 'Z' : heroPalKey(G.matrix ? 'matrix' : 'normal')) + ':' + vw;
    const fr = Sprites.hero[key] || Sprites.hero['N:N'];
    let name = frameName || this.frameName();
    if (!fr.m[name]) name = 'aim:' + this.aim;
    if (!fr.m[name]) name = 'aim:f';
    const m = fr.m[name] || { x: SW / 2 + 10, y: -14 };
    // координаты дула в кадре -> смещение от центра героя (кадр центрируется в spDraw)
    return { x: m.x - SW / 2, y: m.y, frame: name };
  },
  // Общая геометрия выстрела: дуло и направление.
  // Пуля, вспышка и ствол используют одну и ту же прямую.
  aimSolution() {
    const frame = this.frameName();
    const m = this.muzzleLocal(frame);
    const x = this.x + m.x * this.facing, y = this.y + m.y;
    const angle = this.aimAngle();
    const dist = 42;
    return {
      frame, muzzleX: m.x, muzzleY: m.y, x, y, angle,
      tx: x + Math.cos(angle) * dist,
      ty: y + Math.sin(angle) * dist,
      dist,
    };
  },
  shoot() {
    if (this.holstered || this.stealth) {
      this.fireCd = 0.3;
      if (!Stealth.tryTakedown()) {
        if (this.hintCd <= 0) { toast('РУКИ СВОБОДНЫ · ПОДОЙДИ СЗАДИ К ТОМУ, КТО НЕ ВИДИТ', 1.8, '#a9c8ff'); this.hintCd = 3; }
      }
      return;
    }
    // Последний патрон всё ещё принадлежит выбранному стволу: сначала
    // фиксируем геометрию и тип выстрела, и только потом переключаемся
    // на бесконечный пистолет.
    const firedWeapon = this.weapon;
    const w = WEAPONS[firedWeapon];
    const rate = w.rate * (G.matrix ? 0.62 : 1);
    this.fireCd = rate;
    Stealth.onGunshot(this.x, this.y);
    const m = this.aimSolution();
    const mx = m.x, my = m.y;
    this.angle = m.angle;
    this.muzzle = { x: mx, y: my, ang: m.angle, frame: m.frame }; this.muzzleT = 0.05;
    if (firedWeapon !== 'N') {
      this.ammo--;
      this.ammoStock[firedWeapon] = this.ammo;
      if (this.ammo <= 0) { this.weapon = 'N'; this.ammo = 0; this.lastWeapon = 'N'; toast('ПАТРОНЫ КОНЧИЛИСЬ · ПИСТОЛЕТ', 1.2, '#c9c9e0'); }
    }
    let ang = m.angle;
    if (w.spread) ang += rnd(-w.spread, w.spread) * Math.PI / 180;
    const spd = w.speed * (G.matrix ? 1.15 : 1);
    this.fireBullet(mx, my, ang, spd, w.dmg, firedWeapon);
    if (G.matrix) {
      // сила Матрицы: тройной поток
      this.fireBullet(mx, my, ang - 0.1 * this.facing, spd, w.dmg, firedWeapon, true);
      this.fireBullet(mx, my, ang + 0.1 * this.facing, spd, w.dmg, firedWeapon, true);
    }
    Sound.sfx.shoot(firedWeapon);
  },
  fireBullet(x, y, ang, spd, dmg, kind, soft) {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    if (hasAlly('brotsky')) dmg *= 1.5;
    const mul = G.matrix ? 2 : 1;
    const b = {
      x, y, vx: dx * spd, vy: dy * spd, dmg: dmg * mul * (soft ? 0.5 : 1),
      kind, life: kind === 'F' ? 0.42 : 1.6, pierce: kind === 'L' || kind === 'F' || kind === 'X' ? 99 : 0,
      r: kind === 'X' ? 4 : kind === 'F' ? 4 : 2, dead: false, hit: new Set(),
    };
    if (kind === 'M') { b.dmg = dmg * mul; b.homing = true; }
    bullets.push(b);
    spawnCasing(x - dx * 2, y + 2, this.facing);
  },
  useTime() {
    if (!G.matrix) { if (this.hintCd <= 0) { toast('ВРЕМЯ ПОДЧИНЯЕТСЯ ТОЛЬКО В МАТРИЦЕ', 1.6, '#7d8aa8'); this.hintCd = 3; } return; }
    if (G.timeCd > 0) { toast('ВРЕМЯ ВОССТАНАВЛИВАЕТСЯ: ' + Math.ceil(G.timeCd) + ' С', 1, '#a9c8ff'); return; }
    G.timeCd = hasAlly('zelenin') ? 8 : 12;
    G.slow = hasAlly('zelenin') ? 4 : 2.5;
    Sound.sfx.slowIn(); Haptic.impact('medium');
    toast('МЕЖДУ ДВУМЯ ТИКАМИ', 1.4, '#a9c8ff');
  },
  useWave() {
    if (!G.matrix) {
      if (this.hintCd <= 0) { toast('СИЛА СПИТ — НАЙДИ ПОРТАЛ', 1.6, '#7d8aa8'); this.hintCd = 3; }
      return;
    }
    if (G.wave < 100) { toast('ВОЛНА НЕ ЗАРЯЖЕНА: ' + Math.floor(G.wave) + '%', 1.2, '#7dff8e'); return; }
    G.wave = 0; G.waveAnim = 0.9; G.shake = 5; G.slow = 1.1;
    Sound.sfx.wave(); Haptic.impact('heavy');
    for (const b of ebullets) if (!b.dead) { b.dead = true; spawnSparks(b.x, b.y, true); }
    const wd = hasAlly('brotsky') ? 12 : 8;
    for (const e of Enemies.list) if (!e.dead && e.x > G.camX - 20 && e.x < G.camX + W + 20) killEnemy(e, wd, true);
    if (Boss.active && !Boss.dying) { const dmg = hasAlly('brotsky') ? 20 : 12; Boss.hit(dmg); Boss.flash = 0.3; spawnSparks(Boss.x, Boss.y - 20, true); }
    if (hasAlly('mira')) Player.hp = Math.min(Player.maxHp, Player.hp + 1);
    if (hasAlly('zelenin')) G.timeCd = 0;
    toast(activeAllies().length >= 3 ? 'ТРАНСПЕРСОНАЛЬНАЯ ВОЛНА' : 'ВОЛНА ИКС', 1.2, '#7dff8e');
  },
  draw() {
    if (this.dead && this.deadT > 1.2) return;
    let img, key = G.identity === 'zelenin' ? 'Z' : heroPalKey(G.matrix ? 'matrix' : 'normal');
    if (this.invuln > 0 && Math.floor(this.invuln * 16) % 2 === 0 && !this.dead) key = G.identity === 'zelenin' ? 'F' : heroPalKey('flash');
    if (this.barrier > 0 && Math.floor(this.barrier * 12) % 2 === 0) key = G.identity === 'zelenin' ? 'B' : heroPalKey('barrier');
    const fr = Sprites.heroFrame(key, this.visualWeapon());
    let name = this.frameName();
    if (!fr.f[name]) name = this.onGround ? 'aim:f' : 'jmp:f';
    if (!fr.f[name]) name = 'aim:f';
    const img2 = fr.f[name];
    spDraw(img2, this.x, this.y + (this.crouch ? 0 : 0), this.facing < 0);
    if (this.muzzleT > 0 && this.muzzle) {
      const m = this.muzzle, c = Math.cos(m.ang), s = Math.sin(m.ang);
      const fc = G.matrix ? PM.flash : PN.flash;
      pline(m.x - c * 2, m.y - s * 2, m.x + c * 6, m.y + s * 6, fc);
      pline(m.x, m.y - 2, m.x + c * 3, m.y + s * 3 - 1, fc);
      DC.fillStyle = PN.white;
      DC.fillRect(Math.round(m.x - 1), Math.round(m.y - 1), 2, 2);
    }
    if (this.barrier > 0) {
      DC.strokeStyle = '#7ae8ff'; DC.globalAlpha = 0.6 + Math.sin(G.tick * 20) * 0.2;
      DC.beginPath(); DC.arc(this.x, this.y - 11, 16, 0, Math.PI * 2); DC.stroke();
      DC.globalAlpha = 1;
    }
    if (G.matrix && !this.dead) {
      const allies = activeAllies();
      for (let i = 0; i < allies.length; i++) {
        const a = ALLIES[allies[i]];
        const ang = G.tick * (1.3 + i * 0.17) + i * 2.1;
        const ax = this.x + Math.cos(ang) * (14 + i * 3);
        const ay = this.y - 13 + Math.sin(ang) * (8 + i * 2);
        DC.globalAlpha = 0.35;
        pline(this.x, this.y - 12, ax, ay, a.color);
        DC.globalAlpha = 1;
        DC.fillStyle = a.color; DC.fillRect(Math.round(ax - 2), Math.round(ay - 3), 5, 7);
        Font.draw(a.letter, Math.round(ax), Math.round(ay - 3), '#001008', { align: 'center', scale: 1 });
      }
      if (Math.random() < 0.3) {
        DC.fillStyle = '#3dff7a'; DC.fillRect(Math.round(this.x + rnd(-8, 8)), Math.round(this.y - rnd(0, 24)), 1, 2);
      }
    }
  },
};
Player.doJump = function () { this.vy = -150; this.onGround = false; this.jumps = Math.max(1, this.jumps + 1); Sound.sfx.jump(); spawnDust(this.x, this.y, 3); };

// ---------------------- ПУЛИ ----------------------
const bullets = [], ebullets = [], items = [], particles = [];
function spawnSparks(x, y, green) {
  for (let i = 0; i < 8; i++) {
    const a = rnd(Math.PI * 2), s = rnd(25, 110);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.12, 0.35), max: 0.35, g: 60, c: green ? (Math.random() < 0.5 ? '#eaffea' : '#3dff7a') : (Math.random() < 0.5 ? '#fff' : '#ffd84a'), sz: rnd(1, 2) });
  }
}
function spawnDust(x, y, n) {
  for (let i = 0; i < n; i++) particles.push({ x: x + rnd(-4, 4), y: y - 1, vx: rnd(-22, 22), vy: rnd(-28, -6), life: rnd(0.15, 0.3), max: 0.3, g: -10, c: G.matrix ? '#0f5c28' : '#5a5a66', sz: 1 });
}
function spawnSplash(x, y, m) {
  for (let i = 0; i < 14; i++) particles.push({ x, y, vx: rnd(-70, 70), vy: rnd(-160, -40), life: rnd(0.3, 0.6), max: 0.6, g: 300, c: m ? '#3dff7a' : '#7aa0ff', sz: rnd(1, 2) });
}
function spawnRing(x, y, green) { particles.push({ x, y, vx: 0, vy: 0, life: 0.3, max: 0.3, g: 0, c: green ? '#7dff8e' : '#fff', sz: 0, ring: 4 }); }
function spawnCasing(x, y, dir) { particles.push({ x, y, vx: -dir * rnd(20, 50), vy: rnd(-90, -60), life: 0.5, max: 0.5, g: 300, c: '#ffd84a', sz: 1 }); }
function explosion(x, y, big = 1, green) {
  Sound.sfx.boom(big);
  G.shake = Math.max(G.shake, big * 1.2);
  const n = Math.floor(8 + big * 8);
  for (let i = 0; i < n; i++) {
    const a = rnd(Math.PI * 2), s = rnd(20, 60 + big * 40), life = rnd(0.25, 0.55 + big * 0.15);
    const cs = green ? ['#eaffea', '#7dff8e', '#2fd156', '#0f7a2c'] : ['#fff7c2', '#ffcf3a', '#ff7a1a', '#c2321a'];
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, g: 30, c: pick(cs), sz: rnd(1, 2 + big) });
  }
  for (let i = 0; i < 3 * big; i++) particles.push({ x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: rnd(-14, 14), vy: rnd(-30, -10), life: rnd(0.5, 1), max: 1, g: -10, c: green ? '#0a3a18' : '#3a3a44', sz: 3, smoke: 1 });
  particles.push({ x, y, vx: 0, vy: 0, life: 0.18, max: 0.18, g: 0, c: '#fff', sz: 0, ring: 6 + big * 8 });
}
function updateBullets(dt) {
  const slow = G.slow > 0 ? 0.35 : 1;
  for (const b of bullets) {
    if (b.dead) continue;
    if (b.homing) {
      let tgt = null, bd = 1e9;
      for (const e of Enemies.list) if (!e.dead && !e.hacked && !e.freed) { const d = (e.x - b.x) ** 2 + (e.y - 10 - b.y) ** 2; if (d < bd) { bd = d; tgt = e; } }
      if (Boss.active && !Boss.dying) {
        for (const n of Boss.nodes) if (!n.dead) { const d = (n.x - b.x) ** 2 + (n.y - b.y) ** 2; if (d < bd) { bd = d; tgt = n; } }
        if (!Boss.aliveNodes()) { const d = (Boss.x - b.x) ** 2 + (Boss.y - 20 - b.y) ** 2; if (d < bd) { bd = d; tgt = { x: Boss.x, y: Boss.y - 20 }; } }
      }
      if (tgt) { const a = Math.atan2(tgt.y - 10 - b.y, tgt.x - b.x); const cur = Math.atan2(b.vy, b.vx); const na = cur + clamp(angDiff(a, cur), -4 * dt, 4 * dt); const sp = Math.hypot(b.vx, b.vy); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; }
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0) { b.dead = true; if (b.kind === 'F') spawnSparks(b.x, b.y, false); continue; }
    if (b.kind !== 'F' && b.kind !== 'X' && b.kind !== 'L') {
      // пули бьются о землю
      if (Level.rectSolid({ x: b.x - 1, y: b.y - 1, w: 2, h: 2 })) { b.dead = true; spawnSparks(b.x, b.y, G.matrix); Sound.sfx.tink(); continue; }
    }
    for (const e of Enemies.list) {
      if (e.dead || b.dead || e.hacked > 0 || e.freed) continue;
      if (b.hit.has(e)) continue;
      if (Math.abs(b.x - e.x) < e.hw + b.r && b.y > e.y - e.h - b.r && b.y < e.y + b.r) {
        b.hit.add(e);
        const dmg = b.dmg;
        e.hp -= dmg;
        e.flash = 0.08;
        if (b.pierce > 0) { b.pierce--; } else b.dead = true;
        if (e.hp <= 0) killEnemy(e, dmg, false); else { Sound.sfx.hit(); G.pops.push({ x: e.x, y: e.y - e.h, t: 0, txt: String(Math.round(dmg * 10)) }); }
        if (b.kind === 'F') spawnSparks(b.x, b.y, false);
      }
    }
    if (!b.dead && Boss.active && !Boss.dying) {
      let hitNode = false;
      for (const n of Boss.nodes) {
        if (n.dead || b.hit.has(n)) continue;
        if (Math.abs(b.x - n.x) < 8 + b.r && Math.abs(b.y - n.y) < 8 + b.r) {
          b.hit.add(n); hitNode = true;
          Boss.hitNode(n, b.dmg);
          if (b.pierce > 0) b.pierce--; else b.dead = true;
          spawnSparks(b.x, b.y, G.matrix);
          break;
        }
      }
      if (!hitNode && Math.abs(b.x - Boss.x) < Boss.w / 2 + b.r && b.y > Boss.y - Boss.h && b.y < Boss.y + b.r) {
        if (Boss.aliveNodes() || Boss.shielded()) {
          // Броня аргумента держится на узлах; Хор дополнительно защищён
          // голосами, которые ещё не освобождены в Саду согласия.
          if (b.pierce > 0) b.pierce--; else b.dead = true;
          spawnSparks(b.x, b.y, G.matrix); Sound.sfx.tink();
        } else if (!b.hit.has('boss') || b.pierce > 0) {
          b.hit.add('boss'); Boss.hp -= b.dmg; Boss.flash = 0.08; Sound.sfx.hit();
          if (b.pierce > 0) b.pierce--; else b.dead = true;
          spawnSparks(b.x, b.y, G.matrix);
          if (Boss.hp <= 0) bossDie();
        }
      }
    }
    if (b.x < G.camX - 80 || b.x > G.camX + W + 160 || b.y < -80 || b.y > H + 80) b.dead = true;
  }
  for (let i = bullets.length - 1; i >= 0; i--) if (bullets[i].dead) bullets.splice(i, 1);

  for (const b of ebullets) {
    if (b.dead) continue;
    b.vy += (b.g || 0) * dt * slow;
    b.x += b.vx * dt * slow; b.y += b.vy * dt * slow; b.life -= dt;
    if (b.life <= 0) { b.dead = true; continue; }
    if (b.type === 'shell' && Level.rectSolid({ x: b.x - 2, y: b.y - 2, w: 4, h: 4 })) { b.dead = true; explosion(b.x, b.y, 1, G.matrix); continue; }
    if (b.x < G.camX - 120 || b.x > G.camX + W + 200 || b.y > H + 120 || b.y < -160) { b.dead = true; continue; }
    if (!Player.dead && Player.invuln <= 0) {
      const px = Player.x, py = Player.y - Player.h / 2;
      if (Math.abs(b.x - px) < Player.half + b.r && Math.abs(b.y - py) < Player.h / 2 + b.r) {
        b.dead = true;
        if (b.type === 'shell' || b.type === 'boom') { explosion(b.x, b.y, 1, G.matrix); }
        Player.hurt(b.dmg, b.x);
      }
    }
  }
  for (let i = ebullets.length - 1; i >= 0; i--) if (ebullets[i].dead) ebullets.splice(i, 1);
}
function drawBullets() {
  for (const b of bullets) {
    if (b.kind === 'N' || b.kind === 'S') { pline(b.x - b.vx * 0.02, b.y - b.vy * 0.02, b.x, b.y, G.matrix ? PM.ebHi : PN.pb, null); pline(b.x, b.y, b.x + b.vx * 0.005, b.y + b.vy * 0.005, G.matrix ? PM.eb : PN.pbHi, null); }
    else if (b.kind === 'L') { pline(b.x - b.vx * 0.04, b.y - b.vy * 0.04, b.x, b.y, G.matrix ? '#eaffea' : '#7dff8e', null); pline(b.x - b.vx * 0.02, b.y - b.vy * 0.02, b.x, b.y, '#fff', null); }
    else if (b.kind === 'F') { pcircle(DC, b.x, b.y, 3.5, G.matrix ? '#2fd156' : '#ff7a1a'); pcircle(DC, b.x, b.y, 1.8, G.matrix ? '#eaffea' : '#fff7c2'); }
    else if (b.kind === 'M') { drawAt(Sprites.misc.boom[Math.floor(G.tick * 12) % 3], b.x, b.y); }
    else if (b.kind === 'H') {
      pcircle(DC, b.x, b.y, 3, '#7dff8e'); pcircle(DC, b.x, b.y, 1.4, '#fff');
      pline(b.x - b.vx * 0.025, b.y - b.vy * 0.025, b.x, b.y, '#a9c8ff', null);
    }
    else if (b.kind === 'X') {
      const a = Math.atan2(b.vy, b.vx), c = Math.cos(a), sn = Math.sin(a);
      pcircle(DC, b.x, b.y, 4, G.matrix ? '#7dff8e' : '#7ae8ff');
      segPx(b.x - c * 6, b.y - sn * 6, b.x + c * 6, b.y + sn * 6, 2, G.matrix ? '#eaffea' : '#d8f6ff');
      pcircle(DC, b.x, b.y, 2, '#fff');
    }
  }
  for (const b of ebullets) {
    if (b.type === 'shell') { DC.save(); DC.translate(Math.round(b.x), Math.round(b.y)); DC.rotate(Math.atan2(b.vy, b.vx)); rr(-4, -2, 8, 4, G.matrix ? PM.metal : PN.metal); rr(-5, -1, 2, 2, G.matrix ? PM.red : PN.red); DC.restore(); pcircle(DC, b.x, b.y, 1, G.matrix ? '#3dff7a' : '#ff8b2b'); }
    else if (b.type === 'boom') { pcircle(DC, b.x, b.y, 3, G.matrix ? '#0f7a2c' : '#c2321a'); pcircle(DC, b.x, b.y, 1.5, G.matrix ? '#7dff8e' : '#ffcf3a'); }
    else { pcircle(DC, b.x, b.y, b.r || 1.5, G.matrix ? PM.eb : PN.eb); rr(b.x, b.y, 1, 1, G.matrix ? '#eaffea' : '#ffe9b0'); }
  }
}

// ---------------------- ПРЕДМЕТЫ ----------------------
function dropItem(x, y, force) {
  const r = Math.random();
  let kind = null, w = null;
  if (force) { kind = force.kind; w = force.w; }
  else if (r < 0.13) { kind = 'w'; w = pick(DROP_W); }
  else if (r < 0.21 && Player.hp < Player.maxHp) kind = 'h';
  else if (r < 0.28) kind = 'k';
  else if (r < 0.33) kind = 'g';
  if (!kind) return;
  items.push({ x, y: y - 8, vy: -70, vx: rnd(-20, 20), kind, w, t: 0, onGround: false });
}
function collectMemory(mem) {
  if (!mem || save.memories[mem.id]) return;
  save.memories[mem.id] = true;
  writeSave();
  addScore(500, mem.x, mem.y || Player.y - 20);
  say(mem.who + ' // ПАМЯТЬ ПОЛЯ', mem.short, mem.color, 7, 1);
  if (allMemories()) toast('ПОЛЕ ПОМНИТ ВСЕ ГОЛОСА. ПРЕДЕЛЬНЫЙ ПУТЬ ОТКРЫТ', 4, '#7dff8e');
  else toast('ПАМЯТЬ ПОЛЯ ' + memoryCount() + '/' + MEMORIES.length + ': ' + mem.title, 2.8, mem.color);
  Sound.sfx.power(); Haptic.notify('success');
  spawnRing(mem.x, mem.y || Player.y - 12, true);
  spawnSparks(mem.x, mem.y || Player.y - 12, true);
}
function memoryCount() {
  return MEMORIES.filter(m => save.memories && save.memories[m.id]).length;
}
function allMemories() { return memoryCount() === MEMORIES.length; }
function updateItems(dt) {
  for (const it of items) {
    it.t += dt;
    if (!it.onGround) {
      it.vy += 220 * dt; it.x += it.vx * dt; it.y += it.vy * dt;
      const gy = Level.groundTopAt(it.x);
      if (gy >= 0 && it.y >= gy - 2) { it.y = gy - 2; it.onGround = true; it.vy = 0; it.vx = 0; }
      else { const pl = Level.platUnder(it.x, it.y, it.y - it.vy * dt, 4); if (pl && it.vy > 0) { it.y = pl.y; it.onGround = true; it.vy = 0; } }
      if (it.y > H + 80) it.dead = true;
    } else it.y -= Math.sin(it.t * 3) * 0.15;
    if (!it.dead && !Player.dead && Math.abs(it.x - Player.x) < 10 && Math.abs((it.y - 6) - (Player.y - Player.h / 2)) < Player.h / 2 + 8) {
      it.dead = true;
      if (it.kind === 'w') { Player.collectWeapon(it.w); }
      else if (it.kind === 'h') { Player.hp = Math.min(Player.maxHp, Player.hp + 2); toast('+2 ЗДОРОВЬЯ', 1.2, '#ff7a8a'); Sound.sfx.heal(); }
      else if (it.kind === 'k') { addScore(750, it.x, it.y); G.wave = Math.min(100, G.wave + 45); toast('КЛЮЧ ИКС: +750', 1.2, '#ffd84a'); Sound.sfx.power(); }
      else if (it.kind === 'memory') collectMemory(it.mem);
      else if (it.kind === 'book') collectBook(it.book);
      else if (it.kind === 'g') { toast('ГРАНАТА', 1, '#ff8b2b'); for (const e of Enemies.list) if (!e.dead && Math.abs(e.x - G.camX - W / 2) < W / 2 + 20) killEnemy(e, 6, true); if (Boss.active && !Boss.dying) Boss.hit(15); Sound.sfx.boom(2); G.flash = 0.5; }
      Haptic.impact('light');
    }
  }
  for (let i = items.length - 1; i >= 0; i--) if (items[i].dead) items.splice(i, 1);
}
function drawItems() {
  for (const it of items) {
    if (it.kind === 'memory') {
      const mem = it.mem;
      const yy = it.y + Math.sin(it.t * 3) * 2;
      const col = mem ? mem.color : '#7dff8e';
      DC.globalAlpha = 0.22;
      pcircle(DC, it.x, yy - 7, 10 + Math.sin(it.t * 4), col);
      DC.globalAlpha = 1;
      // светящийся ромб — осколок общей памяти
      DC.fillStyle = '#02040c';
      DC.fillRect(Math.round(it.x - 4), Math.round(yy - 11), 8, 8);
      DC.fillStyle = col;
      DC.fillRect(Math.round(it.x - 2), Math.round(yy - 13), 4, 2);
      DC.fillRect(Math.round(it.x - 4), Math.round(yy - 11), 8, 4);
      DC.fillRect(Math.round(it.x - 2), Math.round(yy - 7), 4, 2);
      DC.fillStyle = '#fff';
      DC.fillRect(Math.round(it.x), Math.round(yy - 10), 1, 2);
      Font.draw('ПАМЯТЬ', Math.round(it.x), Math.round(yy - 23), col, { align: 'center', scale: 1 });
    } else if (it.kind === 'book') {
      const yy = it.y + Math.sin(it.t * 3) * 1.5;
      DC.globalAlpha = 0.2;
      pcircle(DC, it.x, yy - 7, 10, '#ffd84a');
      DC.globalAlpha = 1;
      rr(it.x - 7, yy - 12, 14, 11, '#3a1f2a');
      rr(it.x - 6, yy - 11, 12, 9, '#d7bd7a');
      rr(it.x - 1, yy - 11, 1, 9, '#7a4a3a');
      rr(it.x - 5, yy - 9, 4, 1, '#7a4a3a');
      rr(it.x + 1, yy - 9, 4, 1, '#7a4a3a');
      Font.draw('КНИГА', it.x, yy - 25, '#ffd84a', { align: 'center', scale: 1 });
    } else if (it.kind === 'w') {
      rr(it.x - 7, it.y - 10, 14, 10, G.matrix ? '#0a3a18' : '#1a1a2e');
      rr(it.x - 7, it.y - 10, 14, 1, G.matrix ? '#178a3c' : '#7a7a98');
      Font.draw(it.w, it.x, it.y - 9, G.matrix ? '#3dff7a' : '#7ae8ff', { align: 'center', scale: 1 });
      if (it.cache) Font.draw('ТАЙНИК', it.x, it.y - 24, '#7dff8e', { align: 'center', scale: 1 });
    } else {
      const set = Sprites.item[it.kind][G.matrix ? 'M' : 'N'];
      drawAt(set[Math.floor(it.t * 5) % 2], it.x, it.y);
    }
    if (G.matrix) { DC.fillStyle = '#3dff7a'; DC.fillRect(Math.round(it.x + Math.sin(it.t * 4) * 8), Math.round(it.y - 14), 1, 2); }
  }
}
function updateParticles(dt) {
  for (const p of particles) { p.life -= dt; if (p.life <= 0) continue; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.ring) p.ring += 80 * dt; }
  for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);
  for (const p of G.pops) p.t += dt;
  for (let i = G.pops.length - 1; i >= 0; i--) if (G.pops[i].t > 0.9) G.pops.splice(i, 1);
}
function drawParticles() {
  for (const p of particles) {
    const a = clamp(p.life / p.max, 0, 1);
    if (p.ring) { DC.globalAlpha = a; DC.strokeStyle = p.c; DC.beginPath(); DC.arc(p.x, p.y, p.ring, 0, Math.PI * 2); DC.stroke(); DC.globalAlpha = 1; continue; }
    DC.globalAlpha = p.smoke ? a * 0.5 : a;
    DC.fillStyle = p.c; const s = p.sz || 1;
    DC.fillRect(Math.round(p.x), Math.round(p.y), Math.max(1, s | 0), Math.max(1, s | 0));
  }
  DC.globalAlpha = 1;
  for (const p of G.pops) { DC.globalAlpha = clamp(1 - p.t / 0.9, 0, 1); Font.draw(p.txt, p.x, p.y - p.t * 20, G.matrix ? '#7dff8e' : '#ffd84a', { align: 'center', scale: 1 }); }
  DC.globalAlpha = 1;
}
