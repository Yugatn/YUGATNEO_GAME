// ---------------------- «ДВОР-96»: СОЦИАЛЬНЫЕ СЦЕНЫ «ТЫ ОТКУДА?» ----------------------
// Режим G.mode === 'talk'. Логика (резолвер, репутация, конфликт, раннер глав) — в
// src/runtime/street.js (SX.street); здесь только рисование и ввод. Графика кодом, как везде.
const Street = {
  runner: null, st: null, level: null, chapterIdx: 0,
  t: 0, shown: 0, sel: 0, page: 0, menu: null, menuSel: 0, ref: 0, msg: '', msgT: 0, hit: [], _latch: 0, sceneH: 90,
  ok() { return !!(window.SX && SX.street && SX.street.data && SX.street.data.order.length); },
  heroName() { return heroName((typeof G !== 'undefined' && G.hero) || save.hero); },
  titleLabel() {
    const s = save.street;
    if (s && s.ch > 0 && !s.ending && s.ch < LEVELS.length) return 'ПРОДОЛЖИТЬ · ГЛАВА ' + (s.ch + 1);
    return 'НАЧАТЬ';
  },
  // Вход из startLevel(i): с титула — продолжить сохранённую главу; i>0 — прямая глава.
  begin(i) {
    if (!this.ok()) { toast('НЕТ ДАННЫХ ДВОРА', 2, '#ff8b7a'); G.mode = 'title'; return; }
    const S = SX.street;
    const saved = save.street ? S.normalize(save.street) : S.newState();
    if (i === 0 && saved.ch > 0 && !saved.ending && saved.ch < LEVELS.length) return this.open(saved.ch, saved);
    if (i === 0) return this.open(0, S.newState());
    return this.open(i, saved);
  },
  // Рабочая копия состояния; в сохранение она попадает только по завершении главы.
  open(idx, base) {
    const S = SX.street;
    base = S.clone(base);
    if (!base.run) base.run = 1 + Math.floor(Math.random() * 999999);
    base.ch = idx;
    this.base = base;
    this.st = S.clone(base);
    this.level = LEVELS[idx];
    this.chapterIdx = idx;
    G.stage = idx;
    G.hero = (window.SX && SX.normalizeHeroId) ? SX.normalizeHeroId(save.hero) : save.hero;
    this.runner = S.createRunner(this.st, this.level.chapter, { seed: this.level.chapter + ':' + this.st.run });
    this.menu = null; this.sel = 0; this.page = 0; this.t = 0; this.shown = 0; this.msg = '';
    this.cur = null;
    G.mode = 'talk'; G.matrix = false; G.camX = 0; G.camY = -(G.viewH - H) / 2;
    G.toast.length = 0; G.transmission = null; G.transQueue.length = 0;
    bullets.length = 0; ebullets.length = 0; items.length = 0; particles.length = 0;
    Sound.stop(); Sound.play('yard');
    Tele.backButton(true); Tele.closingConfirm(true);
  },
  heroText(s) { return String(s || '').replace(/\{hero\}/g, this.heroName()); },
  finishChapter() {
    const S = SX.street;
    const ch = this.runner.ch, idx = this.chapterIdx, st = this.st;
    st.ch = idx + 1;
    st.done[ch.id] = st.done[ch.id] || 'done';
    save.street = S.normalize(st);
    const last = !!st.ending || idx + 1 >= LEVELS.length;
    if (last) {
      save.street.ch = LEVELS.length;
      SX.setBranch('yard96', st.ending || 'loner');
      writeSave();
      Tele.closingConfirm(false);
      completeEpisode();
      SX.markEpisodeComplete('yard96', { ending: st.ending || 'loner' });
      return;
    }
    writeSave();
    this.open(idx + 1, save.street);
  },
  restartChapter() { this.open(this.chapterIdx, this.base); },
  restartAll() { save.street = SX.street.newState(); writeSave(); this.open(0, save.street); },
  say(text) { this.msg = text; this.msgT = 2.2; },
  // ---------------- кадр сцены ----------------
  frame() { return this.runner && this.runner.frame; },
  isChoice(f) { return !!(f && f.options); },
  scene(dt) {
    const vh = G.viewH;
    if (!this.runner) { rr(0, 0, W, vh, '#000'); return; }
    const f = this.frame();
    if (!RENDER_ONLY) {
      this.t += dt; this.ref += dt; if (this.msgT > 0) this.msgT -= dt;
      if (f !== this.cur) { this.cur = f; this.shown = 0; this.sel = this.firstEnabled(f); this.page = 0; this.t = 0; this.onFrame(f); }
      this.shown += dt * 70;
    }
    this.hit.length = 0;
    this.draw(f);
    if (this.menu) { this.drawMenu(); }
    if (RENDER_ONLY) return;
    this.input(f);
  },
  firstEnabled(f) { if (!f || !f.options) return 0; const i = f.options.findIndex(o => o.enabled); return i < 0 ? 0 : i; },
  onFrame(f) {
    // Музыка: напряжение растёт с эскалацией.
    const tense = f && f.stage && f.stage >= 4;
    const want = tense ? 'yardTense' : 'yard';
    if (Sound.song !== want) Sound.play(want);
    if (f && f.type === 'ask') Sound.sfx.select();
  },
  // ---------------- ввод ----------------
  nav(len) {
    const up = menuHeld('up') || menuHeld('left'), dn = menuHeld('down') || menuHeld('right');
    if (up && !this._latch) { this._latch = 1; return -1; }
    if (dn && !this._latch) { this._latch = 1; return 1; }
    if (!up && !dn) this._latch = 0;
    return 0;
  },
  confirmPressed() { return Input.startPressed || Input.pressed.jump || Input.pressed.fire; },
  input(f) {
    if (Input.pausePressed) { this.menu = this.menu ? null : 'main'; this.menuSel = 0; Sound.sfx.pause(); Input.pausePressed = false; return; }
    if (this.menu) { this.menuInput(); return; }
    if (this.t < 0.18 || !f) return;
    let tap = null;
    if (Input.screenPressed && Input.screenPoint) {
      const r = canvas.getBoundingClientRect();
      if (r.width && r.height) tap = { x: (Input.screenPoint.x - r.left) * W / r.width, y: (Input.screenPoint.y - r.top) * G.viewH / r.height };
    }
    if (this.isChoice(f) && this.shown < this.fullLen(f) && (this.confirmPressed() || tap)) { this.shown = this.fullLen(f); return; }
    if (this.isChoice(f)) {
      const d = this.nav(f.options.length);
      if (d) { this.sel = (this.sel + d + f.options.length) % f.options.length; Sound.sfx.select(); }
      let go = this.confirmPressed();
      if (tap) {
        const h = this.hit.find(h => tap.x >= h.x && tap.x <= h.x + h.w && tap.y >= h.y && tap.y <= h.y + h.h);
        if (h) { if (h.i === this.sel) go = true; else { this.sel = h.i; Sound.sfx.select(); } }
      }
      if (go) {
        const o = f.options[this.sel];
        if (!o.enabled) { this.say('НЕДОСТУПНО: ' + (o.reason || '—')); Sound.sfx.select(); return; }
        Sound.sfx.confirm();
        f.pick(this.sel);
      }
      return;
    }
    const adv = this.confirmPressed() || tap;
    if (!adv) return;
    const full = this.fullLen(f);
    if (this.shown < full) { this.shown = full; return; }
    Sound.sfx.select();
    if (f.type === 'end') { this.endAdvance(f); return; }
    f.next();
  },
  fullLen(f) { return this.heroText(f.text || '').length; },
  endPages(f) { return 2 + (f.archive || []).length; },
  endAdvance(f) {
    this.page++;
    this.shown = 0;
    if (this.page >= this.endPages(f)) this.finishChapter();
  },
  // ---------------- пауза/справка ----------------
  menuItems() { return ['ПРОДОЛЖИТЬ', 'СПРАВКА: ЧТО НАСТОЯЩЕЕ, ЧТО ВЫМЫСЕЛ', 'ГЛАВА ЗАНОВО', 'ВСЯ ИГРА ЗАНОВО', 'ЗВУК: ' + (save.muted ? 'ВЫКЛ' : 'ВКЛ'), 'К КАРТЕ РЕАЛЬНОСТЕЙ']; },
  menuInput() {
    if (this.menu === 'archive') {
      const n = SX.street.data.archive ? Object.keys(SX.street.data.archive).length : 0;
      const d = this.nav(n);
      if (d) { this.menuSel = (this.menuSel + d + n) % n; Sound.sfx.select(); }
      if (this.confirmPressed() || Input.pressed.fire) { this.menu = 'main'; this.menuSel = 1; Sound.sfx.select(); }
      return;
    }
    const items = this.menuItems();
    const d = this.nav(items.length);
    if (d) { this.menuSel = (this.menuSel + d + items.length) % items.length; Sound.sfx.select(); }
    let go = this.confirmPressed();
    if (Input.screenPressed && Input.screenPoint) {
      const r = canvas.getBoundingClientRect();
      const x = (Input.screenPoint.x - r.left) * W / r.width, y = (Input.screenPoint.y - r.top) * G.viewH / r.height;
      const h = this.hit.find(h => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
      if (h) { if (h.i === this.menuSel) go = true; else { this.menuSel = h.i; Sound.sfx.select(); } }
    }
    if (!go) return;
    Sound.sfx.confirm();
    const i = this.menuSel;
    if (i === 0) this.menu = null;
    else if (i === 1) { this.menu = 'archive'; this.menuSel = 0; }
    else if (i === 2) { this.menu = null; this.restartChapter(); }
    else if (i === 3) { this.menu = null; this.restartAll(); }
    else if (i === 4) toggleMute();
    else if (i === 5) { SX.goToHub(); }
  },
  drawMenu() {
    const vh = G.viewH;
    DC.globalAlpha = 0.86; rr(0, 0, W, vh, '#02030a'); DC.globalAlpha = 1;
    if (this.menu === 'archive') {
      const list = Object.values(SX.street.data.archive);
      const e = list[this.menuSel % list.length];
      Font.draw('СПРАВКА', W / 2, 10, '#a9c8ff', { align: 'center', scale: 2 });
      const col = { 'Д': '#7dff8e', 'В': '#ffd84a', 'Р': '#7ae8ff', 'ВЫМЫСЕЛ': '#ff8ad8' }[e.cred] || '#fff';
      const lab = { 'Д': 'ДОКУМЕНТИРОВАНО', 'В': 'ПО ВОСПОМИНАНИЯМ', 'Р': 'РЕКОНСТРУКЦИЯ', 'ВЫМЫСЕЛ': 'ВЫМЫСЕЛ ИГРЫ' }[e.cred];
      Font.draw(e.title, W / 2, 32, '#fff', { align: 'center', scale: 1 });
      Font.draw('[' + e.cred + '] ' + lab, W / 2, 44, col, { align: 'center', scale: 1 });
      let y = 60;
      for (const ln of Font.wrap(e.text, W - 24, 1)) { Font.draw(ln, 12, y, '#c9c9e0', { scale: 1 }); y += 10; }
      Font.draw((this.menuSel + 1) + '/' + list.length + ' · ↑↓ ЛИСТАТЬ · A НАЗАД', W / 2, vh - Math.max(12, touchBottomReserve() || 12), '#7dff8e', { align: 'center', scale: 1 });
      return;
    }
    Font.draw('ДВОР-96', W / 2, 20, '#a9c8ff', { align: 'center', scale: 2 });
    const items = this.menuItems();
    for (let i = 0; i < items.length; i++) {
      const y = 50 + i * 15, sel = i === this.menuSel;
      this.hit.push({ x: 20, y: y - 3, w: W - 40, h: 13, i });
      if (sel) { rr(W / 2 - 100, y - 3, 200, 12, 'rgba(125,255,142,0.12)'); Font.draw('▶', W / 2 - 96, y, '#7dff8e', { scale: 1 }); }
      Font.draw(items[i], W / 2, y, sel ? '#fff' : '#7a7a98', { align: 'center', scale: 1 });
    }
  },
  // ---------------- рисование ----------------
  timeOf() { const f = this.runner; return (this.st && this.st.time) || 'evening'; },
  draw(f) {
    const vh = G.viewH, r = this.runner;
    const panel = this.layout(f);
    const sceneH = panel.sceneH;
    DC.save();
    DC.beginPath(); DC.rect(0, 0, W, sceneH); DC.clip();
    this.drawBg(r.bg || 'stop', this.timeOf(), sceneH);
    this.drawFigures(f, sceneH);
    DC.restore();
    this.drawHud(f);
    this.drawPanel(f, panel);
    if (this.msgT > 0 && this.msg) {
      const w = Font.width(this.msg, 1) + 10;
      rr(W / 2 - w / 2, sceneH - 14, w, 11, 'rgba(0,0,0,0.78)');
      Font.draw(this.msg, W / 2, sceneH - 11, '#ff8b7a', { align: 'center', scale: 1 });
    }
  },
  drawHud(f) {
    const ch = this.runner.ch;
    Font.draw('ГЛАВА ' + ch.n + ' · ' + ch.title, 4, 3, '#e8e0ce', { scale: 1, shadow: '#000' });
    const tm = { day: 'ДЕНЬ', evening: 'ВЕЧЕР', night: 'НОЧЬ' }[this.st.time] || '';
    const place = 'ДЕНЬ ' + this.st.day + ' · ' + tm;
    Font.draw(place, W - 4, 3, '#a9c8ff', { align: 'right', scale: 1, shadow: '#000' });
    if (f && f.stage) {
      // шкала эскалации: 8 стадий
      const x0 = W - 4 - 8 * 7;
      for (let i = 1; i <= 8; i++) {
        const on = i <= f.stage;
        rr(x0 + (i - 1) * 7, 14, 6, 4, on ? (i >= 7 ? '#ff5a4a' : i >= 4 ? '#ffb84a' : '#7dff8e') : 'rgba(255,255,255,0.18)');
      }
      Font.draw(f.stageLabel || '', W - 4, 20, '#fff3c4', { align: 'right', scale: 1, shadow: '#000' });
    }
  },
  layout(f) {
    const vh = G.viewH;
    const bottom = Math.max(4, touchBottomReserve() ? touchBottomReserve() + 2 : 4);
    const textW = W - 20;
    let text = f ? this.heroText(f.text || '') : '';
    if (f && f.type === 'end') text = '';
    const full = Font.wrap(text, textW, 1);
    const maxText = 5;
    const textLines = Math.min(full.length, maxText);
    const opts = [];
    if (f && f.options) {
      f.options.forEach((o, i) => {
        const lab = o.label + (o.chance != null && o.enabled ? ' · ' + o.chance + '%' : '');
        const lines = Font.wrap(lab, W - 40, 1);
        opts.push({ i, lines, o });
      });
    }
    const tagH = 11;
    const deltaH = f && f.deltas && f.deltas.length ? 10 : 0;
    const optH = opts.reduce((a, o) => a + o.lines.length * 9 + 2, 0);
    const hint = 11;
    const need = tagH + textLines * 9 + 3 + deltaH + optH + hint;
    const avail = vh - bottom;
    let sceneH = clamp(avail - need - 4, 40, Math.max(112, Math.min(150, Math.floor(vh * 0.42))));
    let panelTop = sceneH + 2;
    // если не помещается — прокручиваем список вариантов вокруг выбранного
    let windowStart = 0, windowEnd = opts.length;
    const free = avail - panelTop - tagH - textLines * 9 - 3 - deltaH - hint;
    if (optH > free && opts.length) {
      let used = 0; windowStart = this.sel; windowEnd = this.sel;
      const fit = (i) => opts[i].lines.length * 9 + 2;
      used = fit(this.sel); windowEnd = this.sel + 1;
      let grow = true;
      while (grow) {
        grow = false;
        if (windowStart > 0 && used + fit(windowStart - 1) <= free) { windowStart--; used += fit(windowStart); grow = true; }
        if (windowEnd < opts.length && used + fit(windowEnd) <= free) { used += fit(windowEnd); windowEnd++; grow = true; }
      }
    }
    return { sceneH, panelTop, textLines: full.slice(0, textLines), more: full.length > maxText, opts, tagH, deltaH, windowStart, windowEnd, bottom, avail };
  },
  drawPanel(f, p) {
    const vh = G.viewH;
    rr(0, p.sceneH, W, vh - p.sceneH, '#0a0c1a');
    rr(0, p.sceneH, W, 1, '#3a4a7a');
    if (!f) return;
    let y = p.panelTop + 2;
    if (f.type === 'end') return this.drawEnd(f, p);
    // имя говорящего
    if (f.who) {
      const w = Font.width(f.who, 1) + 8;
      rr(6, y - 1, w, 10, f.color || '#a9c8ff');
      Font.draw(f.who, 10, y + 1, '#050510', { scale: 1 });
      if (f.heroSaid) Font.draw('ТЫ: «' + f.heroSaid + '»', 6 + w + 6, y + 1, '#a9c8ff', { scale: 1 });
    } else if (f.heroSaid) Font.draw('ТЫ: «' + f.heroSaid + '»', 8, y + 1, '#a9c8ff', { scale: 1 });
    y += p.tagH;
    // текст с эффектом печати
    const total = this.heroText(f.text || '').length;
    let left = Math.floor(this.shown);
    for (const ln of p.textLines) {
      const part = ln.slice(0, Math.max(0, left));
      Font.draw(part, 10, y, f.type === 'say' && !f.who ? '#d8d8ec' : '#fff', { scale: 1 });
      left -= ln.length + 1; y += 9;
    }
    y += 3;
    if (f.deltas && f.deltas.length && this.shown >= total) {
      Font.draw(f.deltas.slice(0, 2).join(' · '), 10, y, '#ffd84a', { scale: 1 }); y += 10;
    } else if (p.deltaH) y += 10;
    if (f.options) {
      if (f.type === 'fight') {
        Font.draw('ЗДОРОВЬЕ ' + f.hp + ' · ПРОТИВНИКОВ ' + f.foes + ' · РАУНД ' + f.round + '/3', 10, 32, '#ff8b7a', { scale: 1, shadow: '#000' });
      }
      for (let k = p.windowStart; k < p.windowEnd; k++) {
        const o = p.opts[k], sel = k === this.sel, on = o.o.enabled;
        const h = o.lines.length * 9 + 2;
        this.hit.push({ x: 4, y: y - 1, w: W - 8, h: h, i: k });
        if (sel) { rr(4, y - 1, W - 8, h, 'rgba(125,255,142,0.14)'); Font.draw('▶', 7, y, '#7dff8e', { scale: 1 }); }
        const col = !on ? '#4a4a5c' : sel ? '#fff' : '#9a9ab8';
        o.lines.forEach((ln, j) => Font.draw(ln, 18, y + j * 9, col, { scale: 1 }));
        y += h;
      }
      if (p.windowStart > 0) Font.draw('↑', W - 10, p.panelTop + 14, '#7dff8e', { scale: 1 });
      if (p.windowEnd < p.opts.length) Font.draw('↓', W - 10, p.avail - 12, '#7dff8e', { scale: 1 });
      const cur = p.opts[this.sel];
      if (cur && !cur.o.enabled && cur.o.reason) Font.draw('НЕЛЬЗЯ: ' + cur.o.reason, 8, p.avail - 10, '#ff8b7a', { scale: 1 });
      else Font.draw(Input.touchUsed ? 'КАСАНИЕ / A: ВЫБРАТЬ' : '↑↓ ВЫБОР · A / ENTER', W - 6, p.avail - 10, '#3a6a48', { align: 'right', scale: 1 });
    } else if (this.shown >= total && (this.ref % 1.1) < 0.7) {
      Font.draw('▼', W - 12, p.avail - 10, '#7dff8e', { scale: 1 });
    }
  },
  drawEnd(f, p) {
    const vh = G.viewH, pg = this.page;
    let y = p.panelTop + 4;
    const pages = this.endPages(f);
    const typed = n => Math.floor(this.shown) >= n;
    if (pg === 0) {
      Font.draw(f.title, W / 2, y, '#7dff8e', { align: 'center', scale: Font.width(f.title, 2) <= W - 16 ? 2 : 1 }); y += 20;
      let left = Math.floor(this.shown);
      for (const ln of Font.wrap(this.heroText(f.text), W - 20, 1).slice(0, 7)) {
        Font.draw(ln.slice(0, Math.max(0, left)), 10, y, '#c9c9e0', { scale: 1 }); left -= ln.length + 1; y += 9;
      }
    } else if (pg === 1) {
      Font.draw('ЧТО ПОМНИТ ДВОР', W / 2, y, '#a9c8ff', { align: 'center', scale: 1 }); y += 12;
      const sum = f.summary.length ? f.summary : [];
      if (!sum.length) Font.draw('ТЕБЯ ПОКА НИКТО НЕ ЗАПОМНИЛ.', W / 2, y + 4, '#7a7a98', { align: 'center', scale: 1 });
      for (const s of sum.slice(0, 5)) {
        const f2 = SX.street.faction(s.id);
        rr(8, y, 4, 8, f2.color);
        Font.draw(s.name, 16, y, '#fff', { scale: 1 });
        Font.draw(SX.street.REL_LABEL[s.rel].toUpperCase(), W - 8, y, s.rel === 'friendly' || s.rel === 'acquainted' ? '#7dff8e' : s.rel === 'neutral' ? '#c9c9e0' : '#ff8b7a', { align: 'right', scale: 1 });
        Font.draw('УВАЖ ' + s.rep.r + ' · СТРАХ ' + s.rep.f + ' · ДОВЕРИЕ ' + s.rep.t, 16, y + 9, '#7a7a98', { scale: 1 });
        y += 21;
      }
      if (this.st.hero.member) Font.draw('ТЫ СОСТОИШЬ В: ' + (SX.street.faction(this.st.hero.member).short), 10, y + 2, '#ffd84a', { scale: 1 });
      else Font.draw('ТЫ НИ В КАКОЙ КОМПАНИИ НЕ СОСТОИШЬ.', 10, y + 2, '#ffd84a', { scale: 1 });
    } else {
      const a = SX.street.data.archive[f.archive[pg - 2]];
      if (a) {
        const col = { 'Д': '#7dff8e', 'В': '#ffd84a', 'Р': '#7ae8ff', 'ВЫМЫСЕЛ': '#ff8ad8' }[a.cred] || '#fff';
        Font.draw('СПРАВКА · [' + a.cred + ']', W / 2, y, col, { align: 'center', scale: 1 }); y += 11;
        Font.draw(a.title, W / 2, y, '#fff', { align: 'center', scale: 1 }); y += 12;
        for (const ln of Font.wrap(a.text, W - 20, 1)) { Font.draw(ln, 10, y, '#c9c9e0', { scale: 1 }); y += 9; }
      }
    }
    Font.draw((pg + 1) + '/' + pages + (pg + 1 >= pages ? ' · ДАЛЬШЕ' : ' · A'), W - 6, p.avail - 10, '#3a6a48', { align: 'right', scale: 1 });
  },
  // ---------------- фигуры ----------------
  npcOf(id) { return SX.street.npc(id); },
  drawFigures(f, sh) {
    const gy = sh - 6;
    const r = this.runner;
    const speaker = f && f.npc ? f.npc : null;
    // толпа за спиной (компания спрашивающего)
    const crowd = (r.crowd || []).filter(id => id !== speaker).slice(0, 3);
    const bob = (id) => (speaker === id ? Math.round(Math.sin(this.ref * 9) * 1) : 0);
    const nx = W - 52;
    crowd.forEach((id, k) => { const n = this.npcOf(id); if (n) this.person(nx + 24 + k * 22 - (crowd.length - 1) * 8, gy - 2 - (k % 2) * 3, n, 0); });
    if (speaker) { const n = this.npcOf(speaker); if (n) this.person(nx, gy, n, bob(speaker)); }
    // герой
    this.hero(54, gy);
    // тень/подсветка
  },
  hero(x, gy) {
    try {
      const fr = Sprites.heroFrame(heroPalKeyFor(G.hero, 'normal'), '0');
      const img = fr.f['aim:f'];
      DC.imageSmoothingEnabled = false;
      DC.drawImage(img, Math.round(x - img.width / 2), Math.round(gy - img.height + 2));
    } catch (e) { this.person(x, gy, { color: '#a9c8ff', profile: 'peaceful', age: 16 }, 0); }
  },
  person(x, gy, n, bob) {
    x = Math.round(x); gy = Math.round(gy);
    const old = n.age >= 60, kid = n.age <= 14, adult = n.age >= 24 && !old;
    const jacket = n.color || '#7a7a98';
    const sk = '#e0b090', pants = '#2a2a3c', dark = '#14141e';
    const h = kid ? 30 : adult ? 38 : old ? 32 : 36;
    const legH = kid ? 11 : 14, torH = kid ? 11 : 14, headH = 7;
    const w = kid ? 9 : 11;
    // тень
    rr(x - 9, gy, 18, 2, 'rgba(0,0,0,0.35)');
    // ноги
    rr(x - w / 2 + 1, gy - legH, 4, legH, old ? '#5a4a5a' : pants);
    rr(x + 1, gy - legH, 4, legH, old ? '#5a4a5a' : pants);
    rr(x - w / 2, gy - 2, 5, 2, dark); rr(x, gy - 2, 5, 2, dark);
    if (old) rr(x - w / 2 - 1, gy - legH - 4, w + 3, 7, jacket); // юбка/пальто
    // торс
    const ty = gy - legH - torH + bob;
    rr(x - w / 2 - 1, ty, w + 2, torH, jacket);
    rr(x - w / 2 - 1, ty, w + 2, 2, 'rgba(255,255,255,0.18)');
    rr(x, ty + 2, 1, torH - 2, 'rgba(0,0,0,0.25)');
    // руки
    rr(x - w / 2 - 3, ty + 1, 3, torH - 3, jacket); rr(x + w / 2 + 1, ty + 1, 3, torH - 3, jacket);
    rr(x - w / 2 - 3, ty + torH - 3, 3, 2, sk); rr(x + w / 2 + 1, ty + torH - 3, 3, 2, sk);
    // голова
    const hy = ty - headH - 1;
    rr(x - 3, hy, 7, headH, sk);
    rr(x - 2, hy + 3, 1, 1, '#1a1a24'); rr(x + 2, hy + 3, 1, 1, '#1a1a24');
    if (old) { rr(x - 4, hy - 1, 9, 4, '#a0a0b8'); rr(x - 4, hy + 2, 2, 4, '#a0a0b8'); }
    else if (n.profile === 'elder' || n.profile === 'former') { rr(x - 4, hy - 1, 9, 3, '#1a1a1a'); }
    else { rr(x - 3, hy - 1, 7, 3, '#2a2018'); rr(x - 4, hy + 1, 9, 2, '#14141e'); rr(x + 2, hy + 2, 4, 1, '#14141e'); } // вязаная шапка
    DC.fillStyle = 'rgba(0,0,0,0)';
  },
  // ---------------- фоны ----------------
  hashn(a, b) { return hash(a, b); },
  sky(sh, time) {
    const pal = { day: ['#6d9ccc', '#a8c8e0', '#d8e6ee'], evening: ['#2e2a58', '#8a5a78', '#e89a5a'], night: ['#050816', '#0b1030', '#1a2048'] }[time] || ['#2e2a58', '#8a5a78', '#e89a5a'];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), c = t < 0.5 ? this.mix(pal[0], pal[1], t * 2) : this.mix(pal[1], pal[2], (t - 0.5) * 2);
      rr(0, Math.floor(sh * i / n), W, Math.ceil(sh / n) + 1, c);
    }
  },
  mix(a, b, t) {
    const A = hexRgb(a), B = hexRgb(b);
    const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
    return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  },
  panelBlock(x, base, w, h, body, time, seed, floors) {
    rr(x, base - h, w, h, body);
    rr(x, base - h, w, 2, 'rgba(255,255,255,0.12)');
    for (let wy = base - h + 5; wy < base - 6; wy += 8) {
      for (let wx = x + 3; wx < x + w - 4; wx += 7) {
        const lit = time === 'day' ? 0.12 : time === 'evening' ? 0.5 : 0.35;
        const on = this.hashn(wx * 3 + seed, wy) < lit;
        rr(wx, wy, 4, 5, on ? (time === 'day' ? '#bcd0e0' : '#ffd070') : (time === 'day' ? '#4a5a70' : '#1a1e32'));
      }
    }
    if (floors) for (let wy = base - h + 12; wy < base; wy += 8) rr(x, wy, w, 1, 'rgba(0,0,0,0.15)');
  },
  lamp(x, base, time) {
    rr(x, base - 38, 2, 38, '#2a2a34');
    rr(x - 5, base - 40, 12, 3, '#3a3a46');
    if (time !== 'day') {
      DC.globalAlpha = 0.22 + Math.sin(this.ref * 3 + x) * 0.03; pcircle(DC, x + 1, base - 36, 20, '#ffd070'); DC.globalAlpha = 1;
      rr(x - 3, base - 38, 8, 2, '#fff3c4');
    }
  },
  drawBg(key, time, sh) {
    this.sky(sh, time);
    const base = sh - 6;
    const dark = time === 'night', day = time === 'day';
    const body = day ? '#8a96a8' : dark ? '#1a2038' : '#5a4a68';
    const body2 = day ? '#a89080' : dark ? '#20243a' : '#6a4a58';
    const ground = day ? '#6a6a72' : dark ? '#0e1020' : '#2e2838';
    if (key === 'cellar') {
      rr(0, 0, W, sh, '#1a1620'); rr(0, 0, W, 20, '#14101a');
      for (let y = 6; y < sh; y += 8) for (let x = (y / 8) % 2 ? 0 : 8; x < W; x += 16) rr(x, y, 15, 7, '#2a2030');
      rr(0, base, W, 8, '#2a2630');
      rr(W / 2 - 22, 10, 44, 40, '#6a7a8a'); rr(W / 2 - 20, 12, 40, 36, '#8a9aaa'); rr(W / 2 - 20, 12, 40, 3, '#c8d8e8'); // зеркало
      rr(24, base - 14, 60, 3, '#4a4a54'); rr(20, base - 22, 4, 22, '#5a5a64'); rr(84, base - 22, 4, 22, '#5a5a64'); // штанга
      rr(20, base - 6, 20, 4, '#3a3a44');
      DC.globalAlpha = 0.18; pcircle(DC, W / 2, 6, 60, '#ffd070'); DC.globalAlpha = 1; rr(W / 2 - 1, 0, 2, 6, '#8a7a5a'); rr(W / 2 - 3, 6, 6, 4, '#ffe9a8');
      return;
    }
    // дальний план: панельки
    const nBlocks = Math.ceil(W / 60) + 1;
    for (let i = 0; i < nBlocks; i++) {
      const hh = 46 + Math.floor(this.hashn(i, 5) * 34);
      this.panelBlock(i * 60 - 10, base - 6, 54, hh, this.mix(body, '#000000', 0.15), time, i * 11, true);
    }
    // ландшафт по ключам
    if (key === 'stop' || key === 'home' || key === 'novye') {
      const tall = key === 'novye';
      this.panelBlock(W - 86, base, 78, tall ? 92 : 62, body2, time, 7, true);
      this.panelBlock(-6, base, 72, tall ? 80 : 54, body2, time, 3, true);
      rr(0, base, W, 6, ground);
      rr(0, base, W, 1, 'rgba(255,255,255,0.18)');
      if (key === 'home') {
        rr(W / 2 - 16, base - 30, 32, 30, '#2a2a34'); rr(W / 2 - 13, base - 28, 26, 28, '#4a3a2a'); rr(W / 2 - 14, base - 33, 28, 4, '#3a3a46');
        Font.draw('2', W / 2, base - 24, '#e8e0ce', { align: 'center', scale: 1 });
        this.lamp(W / 2 + 28, base, time);
      } else {
        // остановка: навес, скамья, трамвайный провод
        const sx = 100;
        rr(sx, base - 28, 52, 3, '#3a4a6a'); rr(sx + 1, base - 25, 2, 25, '#4a4a54'); rr(sx + 49, base - 25, 2, 25, '#4a4a54');
        rr(sx + 3, base - 24, 46, 14, day ? 'rgba(200,220,240,0.35)' : 'rgba(255,208,112,0.18)');
        rr(sx + 6, base - 8, 40, 2, '#6a4a2a'); rr(sx + 6, base - 6, 3, 6, '#3a2a1a'); rr(sx + 40, base - 6, 3, 6, '#3a2a1a');
        rr(sx + 18, base - 38, 16, 8, '#e8d040'); Font.draw('A', sx + 26, base - 37, '#1a1a1a', { align: 'center', scale: 1 });
        rr(0, 16, W, 1, '#2a2a34'); for (let x = 20; x < W; x += 70) rr(x, 16, 1, 6, '#2a2a34'); // провод
        this.lamp(sx - 14, base, time);
      }
    } else if (key === 'market') {
      rr(0, base, W, 6, ground);
      const names = ['КАССЕТЫ', 'ХЛЕБ', 'ПРОДУКТЫ', 'ОВОЩИ'];
      const cols = ['#c0504d', '#4c7c6c', '#d8a040', '#5b6ea8'];
      for (let i = 0; i < 4; i++) {
        const x = 8 + i * 62;
        rr(x, base - 30, 52, 30, day ? '#8a7a6a' : '#3a3040');
        rr(x - 2, base - 34, 56, 7, cols[i]);
        for (let s = 0; s < 56; s += 8) rr(x - 2 + s, base - 34, 4, 7, 'rgba(255,255,255,0.25)');
        rr(x + 4, base - 22, 44, 14, day ? '#bca890' : '#6a5a50');
        Font.draw(names[i], x + 26, base - 31, '#fff', { align: 'center', scale: 1 });
        rr(x + 6, base - 6, 10, 6, '#6a4a2a'); rr(x + 32, base - 6, 12, 6, '#7a5a3a');
        if (time !== 'day') { DC.globalAlpha = 0.2; pcircle(DC, x + 26, base - 20, 22, '#ffd070'); DC.globalAlpha = 1; }
      }
    } else if (key === 'school') {
      rr(0, base, W, 6, ground);
      rr(10, base - 60, W - 20, 60, day ? '#b89a80' : '#4a3a48');
      rr(10, base - 62, W - 20, 3, '#6a4a3a');
      for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) {
        const on = time !== 'day' && this.hashn(c * 7 + r, 9) < 0.35;
        rr(18 + c * 19, base - 54 + r * 18, 11, 11, on ? '#ffd070' : (day ? '#7a9ab8' : '#1a2038'));
      }
      rr(W / 2 - 14, base - 22, 28, 22, '#3a2a2a'); rr(W / 2 - 18, base - 66, 36, 6, '#e8e0ce');
      Font.draw('ШКОЛА', W / 2, base - 65, '#3a2a2a', { align: 'center', scale: 1 });
      for (let x = 0; x < W; x += 5) rr(x, base - 18, 2, 18, '#2a2a34'); rr(0, base - 18, W, 2, '#3a3a46'); rr(0, base - 6, W, 1, '#3a3a46');
      for (const tx of [28, 214]) { rr(tx, base - 40, 3, 40, '#3a2a1a'); pcircle(DC, tx + 1, base - 44, 12, day ? '#c88a30' : '#5a3a20'); }
    } else if (key === 'garages') {
      rr(0, base, W, 6, '#3a3630');
      for (let i = 0; i < 6; i++) {
        const x = 6 + i * 42;
        rr(x, base - 28, 38, 28, day ? '#7a7a6a' : '#3a3a40');
        rr(x + 3, base - 24, 32, 24, day ? '#9a8a6a' : '#4a4038');
        for (let l = 0; l < 24; l += 3) rr(x + 3, base - 24 + l, 32, 1, 'rgba(0,0,0,0.25)');
        rr(x + 14, base - 14, 10, 2, '#1a1a1a');
        Font.draw(String(10 + i + 4), x + 19, base - 22, '#e8e0ce', { align: 'center', scale: 1 });
      }
      rr(0, base - 33, W, 2, '#4a3a2a');
      this.lamp(W - 22, base, time);
    } else if (key === 'path') {
      rr(0, base - 2, W, 8, '#4a443c');
      for (let x = 0; x < W; x += 10) rr(x, base - 2, 6, 2, '#2a2420');
      rr(0, base - 6, W, 2, '#8a8a94'); rr(0, base - 12, W, 2, '#8a8a94');
      for (let x = 4; x < W; x += 12) rr(x, base - 14, 3, 14, '#3a2a1a');
      rr(190, base - 56, 3, 56, '#3a3a44'); rr(184, base - 62, 15, 9, '#1a1a22');
      const green = Math.floor(this.ref * 0.5) % 2 === 0;
      pcircle(DC, 188, base - 58, 3, green ? '#40ff70' : '#702020'); pcircle(DC, 195, base - 58, 3, green ? '#203a20' : '#ff4040');
      for (let x = 12; x < W; x += 74) { rr(x, 24, 3, base - 24, '#2a2a34'); rr(x - 8, 28, 19, 2, '#2a2a34'); }
    }
    // морось
    if (time !== 'day') {
      DC.globalAlpha = 0.28;
      for (let i = 0; i < 26; i++) {
        const rx = (this.hashn(i, 3) * W + this.ref * 20) % W, ry = (this.hashn(i, 4) * sh + this.ref * 90) % sh;
        rr(rx, ry, 1, 4, '#b8c8e8');
      }
      DC.globalAlpha = 1;
    }
  },
};
