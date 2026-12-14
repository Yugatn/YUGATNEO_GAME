// ---------------------- ГОРОД (P3): ХОДЬБА ПО УЛИЦЕ, СМЕНА ЛОКАЦИЙ, ВРЕМЯ СУТОК ----------------------
// Режим G.mode === 'city'. Логика (реестр, переходы, часы, save.city) — в src/runtime/city/* (SX.city);
// здесь только ввод и рисование. Графика — КОДОВЫЕ ЗАГЛУШКИ: финальный арт появится после утверждения
// визуальной библии (P4). Это тонкий модуль: он есть в каждом HTML, но работает только в эпизодах kind:'city'.
const City = {
  st: null, loc: null, level: null, levelIdx: 0,
  x: 0, ly: 0, face: 1, moving: 0, walkT: 0, camX: 0,
  armed: false, near: null, msg: '', msgT: 0, menu: false, menuSel: 0, fade: null, t: 0, _latch: 0, _saveT: 0,
  ok() { return !!(window.SX && SX.city && SX.city.world && SX.city.ids('location').length); },
  titleLabel() { const s = save.city; return s && s.pos && s.pos.loc ? 'ПРОДОЛЖИТЬ' : 'ВОЙТИ В ГОРОД'; },

  // ---- вход из startLevel(i)
  begin(i) {
    if (!this.ok()) { toast('НЕТ ДАННЫХ ГОРОДА', 2, '#ff8b7a'); G.mode = 'title'; return; }
    const C = SX.city;
    this.levelIdx = i; this.level = LEVELS[i];
    this.st = C.normalize(save.city);
    let loc = this.st.pos.loc && C.location(this.st.pos.loc) ? this.st.pos.loc : null;
    if (!loc) { C.world.go(this.st, this.level.location, this.level.entry); loc = this.st.pos.loc; }
    this.place(loc, this.st.pos.x, this.st.pos.lane);
    G.mode = 'city'; G.matrix = false; G.stage = i; G.camX = 0; G.camY = 0;
    G.hero = (window.SX && SX.normalizeHeroId) ? SX.normalizeHeroId(save.hero) : save.hero;
    G.toast.length = 0; G.transmission = null; G.transQueue.length = 0;
    bullets.length = 0; ebullets.length = 0; items.length = 0; particles.length = 0;
    this.menu = false; this.msg = ''; this.msgT = 0; this.fade = { t: 0, dur: 0.35, dir: -1 };
    Sound.stop(); Sound.play((C.location(loc) || {}).music || 'yard');
    this.camX = this.camTarget();
    this.persist();
  },
  place(locId, x, lane) {
    this.loc = SX.city.location(locId);
    this.x = x; this.ly = lane; this.near = null;
    this.armed = !SX.city.world.exitAt(locId, x, Math.round(lane), this.st);   // не срабатывать сразу на входе
  },
  persist() {
    if (!this.st) return;
    this.st.pos.x = Math.round(this.x); this.st.pos.lane = Math.round(this.ly);
    save.city = SX.city.clone(this.st);
    writeSave();
  },
  restart() { save.city = null; this.begin(this.levelIdx); },
  say(text) { this.msg = String(text || ''); this.msgT = 4; },
  debug() { const K = SX.city.clock, c = this.st.clock; return { mode: G.mode, loc: this.loc.id, x: Math.round(this.x), lane: Math.round(this.ly), min: Math.round(c.min), day: c.day, phase: K.phaseOf(c.min), daylight: +K.daylight(c.min).toFixed(2), near: this.near && this.near.id, menu: this.menu, msg: this.msg, visited: Object.keys(this.st.visited), fade: !!this.fade }; },

  // ---- геометрия
  laneCount() { return this.loc.size.lanes; },
  laneStep() { const n = this.laneCount(); return n > 1 ? Math.min(16, 46 / (n - 1)) : 0; },
  oy() { const vh = G.viewH; return Math.max(0, Math.floor((vh - H) * 0.75 - touchBottomReserve() * 0.5)); },
  laneY(l) { return this.oy() + 158 + l * this.laneStep(); },
  baseY() { return this.oy() + 150; },
  camTarget() { return clamp(this.x - W * 0.42, 0, Math.max(0, this.loc.size.w - W)); },

  // ---- кадр
  update(dt) {
    const C = SX.city, S = this.st;
    this.t += dt;
    if (this.msgT > 0) this.msgT -= dt;
    if (this.fade) {
      this.fade.t += dt;
      if (this.fade.t >= this.fade.dur) { const f = this.fade; this.fade = null; if (f.dir > 0 && f.then) { f.then(); this.fade = { t: 0, dur: 0.25, dir: -1 }; } }
      if (this.fade && this.fade.dir > 0) return;
    }
    if (Input.pausePressed || Input.startPressed) {
      Input.pausePressed = false; Input.startPressed = false;
      this.menu = !this.menu; this.menuSel = 0; Sound.sfx.pause(); if (this.menu) this.persist();
      return;
    }
    if (this.menu) { this.menuInput(); return; }
    // время суток
    C.clock.tick(S, dt);
    if (Input.pressed.time) { C.clock.advance(S, 60); toast('+1 ЧАС · ' + C.clock.fmt(S.clock.min), 1.2, '#ffd27a'); }
    // ходьба (по длине x и «дорожкам» ly — как в beat'em up)
    const h = Input.held;
    const vx = (h.right ? 1 : 0) - (h.left ? 1 : 0), vy = (h.down ? 1 : 0) - (h.up ? 1 : 0);
    const L = this.loc, sp = 66;
    this.moving = (vx || vy) ? 1 : 0;
    if (vx) this.face = vx;
    this.x = clamp(this.x + vx * sp * dt * (vy ? 0.85 : 1), 6, L.size.w - 6);
    this.ly = clamp(this.ly + vy * 2.4 * dt, 0, this.laneCount() - 1);
    if (this.moving) this.walkT += dt;
    // ближайший объект и действие
    const lane = Math.round(this.ly);
    this.near = C.world.nearObject(L.id, this.x, lane, S, 22);
    if (Input.pressed.jump || Input.pressed.fire) {
      if (this.msgT > 0) this.msgT = 0;
      else if (this.near && this.near.action && this.near.action.say) { this.say(this.near.action.say); Sound.sfx.select(); }
    }
    // выходы: срабатывают при входе в зону (после того, как игрок из неё вышел)
    const ex = C.world.exitAt(L.id, this.x, lane, S);
    if (!ex) this.armed = true;
    else if (this.armed && !this.fade) this.travel(ex);
    // камера
    this.camX = lerp(this.camX, this.camTarget(), Math.min(1, dt * 6));
    this.camX = clamp(this.camX, 0, Math.max(0, L.size.w - W));
    this._saveT += dt;
  },
  travel(ex) {
    const C = SX.city;
    this.fade = { t: 0, dur: 0.22, dir: 1, then: () => {
      C.world.go(this.st, ex.to.loc, ex.to.entry);
      this.place(this.st.pos.loc, this.st.pos.x, this.st.pos.lane);
      this.camX = this.camTarget();
      const m = this.loc.music; if (m && Sound.song !== m) Sound.play(m);
      this.say(this.loc.name);
      this.persist();
    } };
    Sound.sfx.select();
  },

  // ---- меню
  menuItems() { return ['ПРОДОЛЖИТЬ', 'ПРОПУСТИТЬ ЧАС (' + SX.city.clock.fmt(this.st.clock.min) + ')', 'НАЧАТЬ ЗАНОВО', 'ЗВУК: ' + (save.muted ? 'ВЫКЛ' : 'ВКЛ'), 'К КАРТЕ РЕАЛЬНОСТЕЙ']; },
  menuInput() {
    const items = this.menuItems(), n = items.length;
    const up = menuHeld('up') || menuHeld('left'), dn = menuHeld('down') || menuHeld('right');
    if (up && !this._latch) { this._latch = 1; this.menuSel = (this.menuSel + n - 1) % n; Sound.sfx.select(); }
    else if (dn && !this._latch) { this._latch = 1; this.menuSel = (this.menuSel + 1) % n; Sound.sfx.select(); }
    else if (!up && !dn) this._latch = 0;
    if (!(Input.pressed.jump || Input.pressed.fire)) return;
    Sound.sfx.confirm();
    const i = this.menuSel;
    if (i === 0) this.menu = false;
    else if (i === 1) SX.city.clock.advance(this.st, 60);
    else if (i === 2) { this.menu = false; this.restart(); }
    else if (i === 3) toggleMute();
    else if (i === 4) { this.persist(); SX.goToHub(); }
  },

  // ---- рисование (кодовые заглушки)
  mix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t), g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t), bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  },
  h2(a, b) { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); },
  draw() {
    if (!this.loc || !this.st) { rr(0, 0, W, G.viewH, '#000'); return; }
    const K = SX.city.clock, L = this.loc, vh = G.viewH, cam = Math.round(this.camX), dl = K.daylight(this.st.clock.min);
    const warm = clamp(1 - Math.abs(dl - 0.42) * 2.6, 0, 1);
    DC.imageSmoothingEnabled = false;
    this.drawSky(vh, dl, warm);
    this.drawSkyline(L, cam, dl, warm);
    this.drawFacades(L, cam, dl, false);
    this.drawGround(L, cam, vh);
    this.drawActors(L, cam, dl);
    // ночь/вечер: затемнение, затем свет (окна, фонари) поверх
    const dark = (1 - dl) * 0.62;
    if (dark > 0.01) { DC.globalAlpha = dark; rr(0, 0, W, vh, '#060a24'); DC.globalAlpha = 1; }
    if (warm > 0.05) { DC.globalAlpha = warm * 0.14; rr(0, 0, W, vh, '#ff8a3c'); DC.globalAlpha = 1; }
    if (dl < 0.72) { this.drawFacades(L, cam, dl, true); this.drawLamps(L, cam, dl); }
    this.drawHud(L, vh, dl);
    if (this.msgT > 0 && this.msg) this.drawMsg(vh);
    if (this.fade) { const f = this.fade, a = f.dir > 0 ? clamp(f.t / f.dur, 0, 1) : 1 - clamp(f.t / f.dur, 0, 1); DC.globalAlpha = a; rr(0, 0, W, vh, '#000'); DC.globalAlpha = 1; }
    if (this.menu) this.drawMenu(vh);
  },
  drawSky(vh, dl, warm) {
    const top = this.mix('#04061a', '#4f9be0', dl), bot = this.mix(this.mix('#141c4a', '#bfe0f2', dl), '#ff9a58', warm * 0.75);
    const hz = this.baseY() + 6, bands = 14;
    for (let i = 0; i < bands; i++) { rr(0, Math.floor(i * hz / bands), W, Math.ceil(hz / bands) + 1, this.mix(top, bot, i / (bands - 1))); }
    rr(0, hz, W, vh - hz, '#000');
    if (dl < 0.4) {   // звёзды
      DC.globalAlpha = clamp((0.4 - dl) * 2.5, 0, 1);
      for (let i = 0; i < 38; i++) { const sx = Math.floor(this.h2(i, 3) * W), sy = Math.floor(this.h2(i, 9) * (hz * 0.6)); rr(sx, sy, 1, 1, '#dfe8ff'); }
      DC.globalAlpha = 1;
    }
  },
  winLit(seed, dl) { // горит ли окно: чем темнее, тем чаще
    const p = clamp((0.78 - dl) * 0.9, 0, 0.62);
    return this.h2(seed, 17) < p;
  },
  drawSkyline(L, cam, dl, warm) {
    const sc = L.scene || {}, by = this.baseY() + 4;
    const col = this.mix(this.mix('#1a2140', '#8fa4c0', dl), '#b4785a', warm * 0.35);
    for (const b of sc.skyline || []) {
      const k = b.k || 0.25, x = Math.round(b.x - cam * k), h = b.floors * 9 + (b.type === 'tower' ? 18 : 0), w = b.w;
      if (x + w < 0 || x > W) continue;
      rr(x, by - h, w, h, col);
      if (b.type === 'tower') { rr(x + Math.floor(w / 2) - 1, by - h - 8, 2, 8, col); rr(x + 4, by - h - 2, w - 8, 2, col); }
      DC.globalAlpha = dl < 0.7 ? 0.9 : 0.35;
      for (let fy = 0; fy < b.floors; fy++) for (let fx = 0; fx < Math.floor(w / 8) - 1; fx++) {
        const lit = dl < 0.7 && this.winLit(b.x + fx * 7 + fy * 131, dl);
        if (lit) rr(x + 5 + fx * 8, by - h + 6 + fy * 9, 3, 4, '#ffd27a');
        else if (dl >= 0.7) rr(x + 5 + fx * 8, by - h + 6 + fy * 9, 3, 4, this.mix(col, '#ffffff', 0.12));
      }
      DC.globalAlpha = 1;
    }
  },
  // pass=false — стены и тёмные окна; pass=true — только светящиеся окна (поверх затемнения)
  drawFacades(L, cam, dl, lightPass) {
    const sc = L.scene || {}, by = this.baseY();
    for (const f of sc.facades || []) {
      const x = Math.round(f.x - cam), h = f.floors * 22 + 6, w = f.w;
      if (x + w < 0 || x > W) continue;
      const wall = f.tone === 'brick' ? '#a65a40' : '#9a9cae', wallDk = f.tone === 'brick' ? '#7e4230' : '#767a90';
      if (!lightPass) {
        rr(x, by - h, w, h, wall); rr(x, by - h, w, 3, wallDk); rr(x, by - 3, w, 3, wallDk);
        if (f.tone !== 'brick') for (let sx = 40; sx < w; sx += 40) rr(x + sx, by - h + 3, 1, h - 6, wallDk);  // панельные швы
      }
      for (let fy = 0; fy < f.floors; fy++) for (let fx = 0; fx < Math.floor((w - 10) / 20); fx++) {
        const wx = x + 10 + fx * 20, wy = by - h + 14 + fy * 22, seed = f.x * 3 + fx * 11 + fy * 97;
        const lit = this.winLit(seed, dl);
        if (lightPass) { if (lit) { rr(wx, wy, 8, 12, '#ffd27a'); rr(wx, wy + 5, 8, 1, '#c98d3a'); } }
        else { rr(wx - 1, wy - 1, 10, 14, wallDk); rr(wx, wy, 8, 12, lit ? '#2a2f4a' : this.mix('#3a4660', '#a8c4dc', dl * 0.8)); }
      }
    }
    if (lightPass) return;
    for (const o of this.loc.objects || []) if (o.type === 'door' || o.type === 'arch') {
      const x = Math.round(o.x - cam);
      if (x < -30 || x > W + 30) continue;
      if (o.type === 'door') { rr(x - 7, by - 22, 14, 22, '#3a2a22'); rr(x - 6, by - 21, 12, 20, '#5a4030'); rr(x + 3, by - 11, 2, 2, '#d8c070'); rr(x - 9, by - 24, 18, 2, '#555'); }
      else { rr(x - 14, by - 30, 28, 30, '#0b0d18'); rr(x - 16, by - 32, 32, 3, '#6e7186'); }
    }
  },
  drawGround(L, cam, vh) {
    const n = this.laneCount(), st = this.laneStep(), by = this.baseY(), street = L.ambient === 'street';
    const cols = street ? ['#8d8f9a', '#4a4c58', '#4a4c58', '#8d8f9a'] : ['#7c7f88', '#6a6552', '#5d5a4c', '#5d5a4c'];
    const dl = SX.city.clock.daylight(this.st.clock.min);
    rr(0, by, W, vh - by, this.mix('#222', cols[0], 0.6));
    for (let l = 0; l < n; l++) {
      const y0 = l === 0 ? by : Math.round(this.laneY(l) - st / 2), y1 = l === n - 1 ? vh : Math.round(this.laneY(l + 1) - st / 2);
      rr(0, y0, W, y1 - y0, cols[Math.min(l, cols.length - 1)]);
    }
    // бордюр между тротуаром и проездом
    if (street && n >= 3) {
      rr(0, Math.round(this.laneY(0) + st / 2) - 1, W, 2, '#b8bac4');
      rr(0, Math.round(this.laneY(n - 1) - st / 2) - 1, W, 2, '#b8bac4');
      // трамвайные пути на дорожке 2: рельсы и шпалы
      const ry = Math.round(this.laneY(2));
      for (let x = -((cam) % 12); x < W; x += 12) rr(x, ry - 2, 3, 5, '#2e2a28');
      rr(0, ry - 2, W, 1, '#9aa0b0'); rr(0, ry + 2, W, 1, '#9aa0b0');
      // разметка
      for (let x = -((cam) % 40); x < W; x += 40) rr(x, Math.round(this.laneY(1)) + 2, 18, 1, '#c8c8a8');
    } else {
      for (let i = 0; i < 24; i++) { const gx = Math.round(this.h2(i, 5) * L.size.w - cam), gy = by + 6 + Math.floor(this.h2(i, 8) * (vh - by - 10)); if (gx > -10 && gx < W) rr(gx, gy, 6 + (i % 5), 2, '#555044'); }
    }
    // деревья (ближе к тротуару, у стены)
    for (const tx of (L.scene && L.scene.trees) || []) {
      const x = Math.round(tx - cam); if (x < -20 || x > W + 20) continue;
      rr(x - 1, by - 12, 3, 14, '#3e2c20');
      pcircle(DC, x, by - 22, 10, '#2a5a32'); pcircle(DC, x - 4, by - 18, 7, '#357040'); pcircle(DC, x + 5, by - 19, 6, '#1f4a2a');
    }
  },
  drawActors(L, cam, dl) {
    const list = [];
    for (const o of L.objects || []) if (o.type !== 'door' && o.type !== 'arch') list.push({ y: this.laneY(o.lane), o });
    for (const l of L.lights || []) list.push({ y: this.laneY(l.lane == null ? 0 : l.lane) + 1, lamp: l });
    list.push({ y: this.laneY(this.ly), hero: true });
    list.sort((a, b) => a.y - b.y);
    for (const it of list) {
      if (it.hero) this.drawHero(cam);
      else if (it.lamp) this.drawLampPost(it.lamp, cam, it.y);
      else this.drawObject(it.o, cam, it.y);
    }
  },
  drawHero(cam) {
    const gy = Math.round(this.laneY(this.ly)), x = Math.round(this.x - cam);
    rr(x - 8, gy - 1, 16, 3, 'rgba(0,0,0,0.35)');
    try {
      const fr = Sprites.heroFrame(heroPalKeyFor(G.hero, 'normal'), '0');
      const name = this.moving ? 'wk:' + (Math.floor(this.walkT * 8) % 4) : 'aim:f';
      spDraw(fr.f[name] || fr.f['aim:f'], x, gy + 2, this.face < 0);
    } catch (e) { rr(x - 4, gy - 28, 8, 28, '#a9c8ff'); }
  },
  drawLampPost(l, cam, gy) {
    const x = Math.round(l.x - cam); if (x < -10 || x > W + 10) return;
    gy = Math.round(gy); const top = this.oy() + l.y;
    rr(x - 1, top, 2, gy - top, '#2a2c36'); rr(x - 1, top, 8, 2, '#2a2c36'); rr(x + 5, top + 2, 4, 2, '#5a5c68');
  },
  drawObject(o, cam, gy) {
    const x = Math.round(o.x - cam); if (x < -50 || x > W + 50) return;
    gy = Math.round(gy);
    const near = this.near && this.near.id === o.id;
    switch (o.type) {
      case 'kiosk':
        rr(x - 22, gy - 34, 44, 34, '#3d6a8a'); rr(x - 24, gy - 38, 48, 5, '#c04a3a');
        rr(x - 16, gy - 26, 32, 14, '#1c2a3a'); rr(x - 15, gy - 25, 30, 12, '#b8d8e8'); rr(x - 16, gy - 12, 32, 2, '#26384a');
        rr(x - 12, gy - 22, 6, 6, '#e8b04a'); rr(x - 3, gy - 22, 6, 6, '#7ac0a8'); rr(x + 6, gy - 22, 6, 6, '#d86a6a');
        break;
      case 'stop':
        rr(x - 24, gy - 40, 48, 4, '#d8a830'); rr(x - 22, gy - 36, 3, 36, '#4a4c58'); rr(x + 19, gy - 36, 3, 36, '#4a4c58');
        rr(x - 19, gy - 34, 38, 22, 'rgba(120,170,200,0.35)'); rr(x - 14, gy - 10, 28, 3, '#6a4a30');
        rr(x + 26, gy - 44, 2, 44, '#3a3c48'); rr(x + 22, gy - 50, 10, 8, '#2a6fb0'); rr(x + 25, gy - 48, 4, 4, '#fff');
        break;
      case 'bench': rr(x - 12, gy - 10, 24, 3, '#7a5430'); rr(x - 12, gy - 16, 24, 3, '#7a5430'); rr(x - 11, gy - 8, 2, 8, '#333'); rr(x + 9, gy - 8, 2, 8, '#333'); break;
      case 'swing': rr(x - 18, gy - 30, 36, 3, '#6a4a30'); rr(x - 18, gy - 30, 3, 30, '#6a4a30'); rr(x + 15, gy - 30, 3, 30, '#6a4a30'); rr(x - 8, gy - 28, 1, 20, '#999'); rr(x + 7, gy - 28, 1, 20, '#999'); rr(x - 11, gy - 9, 8, 2, '#b04a3a'); rr(x + 4, gy - 9, 8, 2, '#b04a3a'); break;
      case 'sandbox': rr(x - 20, gy - 6, 40, 6, '#7a5a30'); rr(x - 18, gy - 5, 36, 4, '#d4b878'); rr(x + 6, gy - 10, 5, 5, '#c04a3a'); break;
      case 'garages': for (let i = 0; i < 3; i++) { rr(x - 30 + i * 21, gy - 26, 19, 26, '#6a6c70'); rr(x - 28 + i * 21, gy - 24, 15, 22, '#7e5a3c'); rr(x - 20 + i * 21, gy - 12, 3, 2, '#d8c070'); } break;
      default: break;
    }
    if (near && o.label) {
      const w = Font.width(o.label) + 6, lx = clamp(x - Math.floor(w / 2), 2, W - w - 2), ly = gy - 58;
      rr(lx, ly, w, 11, 'rgba(0,0,0,0.65)'); Font.draw(o.label, lx + 3, ly + 2, '#ffd27a', { scale: 1 });
    }
  },
  drawLamps(L, cam, dl) {
    const a = clamp((0.72 - dl) * 1.3, 0, 0.55), oy = this.oy();
    for (const l of L.lights || []) {
      const x = Math.round(l.x - cam) + 6, y = Math.round(oy + l.y) + 3; if (x < -l.r || x > W + l.r) continue;
      for (let k = 3; k >= 1; k--) { DC.globalAlpha = a * (0.16 + (3 - k) * 0.06); pcircle(DC, x, y, l.r * k / 3, l.color || '#ffb35a'); }
      DC.globalAlpha = a * 1.6 > 1 ? 1 : a * 1.6; rr(x - 3, y - 2, 6, 4, '#fff2c0'); DC.globalAlpha = 1;
    }
  },
  drawHud(L, vh, dl) {
    const K = SX.city.clock, c = this.st.clock, ph = K.phaseOf(c.min);
    const t = K.label(ph) + ' ' + K.fmt(c.min);
    const w = Font.width(t) + 8;
    rr(W - w - 4, 4, w, 11, 'rgba(0,0,0,0.55)'); Font.draw(t, W - w, 6, dl < 0.5 ? '#ffd27a' : '#ffffff', { scale: 1 });
    const nm = L.name, nw = Font.width(nm) + 8;
    rr(4, 4, nw, 11, 'rgba(0,0,0,0.55)'); Font.draw(nm, 8, 6, '#a9c8ff', { scale: 1 });
    const hint = Input.touchUsed ? 'A — ДЕЙСТВИЕ' : 'СТРЕЛКИ · Z — ДЕЙСТВИЕ · T — +1 ЧАС';
    Font.draw(hint, 6, 17, 'rgba(255,255,255,0.6)', { scale: 1 });
  },
  drawMsg(vh) {
    const lines = Font.wrap(this.msg, W - 28, 1), h = lines.length * 9 + 8;
    const y = vh - Math.max(touchBottomReserve(), 8) - h - 6;
    DC.globalAlpha = clamp(this.msgT * 4, 0, 0.92); rr(8, y, W - 16, h, '#06081a'); DC.globalAlpha = 1;
    rr(8, y, W - 16, 1, '#a9c8ff'); rr(8, y + h - 1, W - 16, 1, '#a9c8ff');
    lines.forEach((ln, i) => Font.draw(ln, 14, y + 4 + i * 9, '#eaeaf6', { scale: 1 }));
  },
  drawMenu(vh) {
    DC.globalAlpha = 0.86; rr(0, 0, W, vh, '#02030a'); DC.globalAlpha = 1;
    Font.draw('ГОРОД · ПАУЗА', W / 2, vh * 0.2, '#a9c8ff', { align: 'center', scale: 2 });
    const items = this.menuItems(), y0 = vh * 0.2 + 30;
    items.forEach((it, i) => {
      const sel = i === this.menuSel;
      if (sel) { rr(W / 2 - 92, y0 + i * 16 - 2, 184, 12, 'rgba(255,255,255,0.07)'); Font.draw('▶', W / 2 - 88, y0 + i * 16, '#a9c8ff', { scale: 1 }); }
      Font.draw(it, W / 2, y0 + i * 16, sel ? '#ffffff' : '#7a7a98', { align: 'center', scale: 1 });
    });
    Font.draw('ВРЕМЯ СУТОК ИДЁТ ТОЛЬКО В ХОДЕ ИГРЫ', W / 2, vh - 18 - touchBottomReserve() * 0.3, '#5a5a78', { align: 'center', scale: 1 });
  },
};
