// ---------------------- БРОНЕПОЕЗД, КНИГИ И СМАРТФОН ----------------------
// Отдельная механика сюжетного шва во времени. Она не меняет базовые
// правила run'n'gun: поезд движется фоном, крыши и люки остаются частью
// уровня, а телефон позволяет услышать БРОцкого в самой гуще событий.
const TrainFX = {
  distance() { return Level.trainDistance || 0; },
  // Параллакс считается не только от камеры: даже когда Югатн стоит,
  // столбы, дома и шпалы продолжают уходить назад — поезд едет.
  drawBackground(m, camX, camY) {
    const travel = this.distance();
    // bgSky() уже вызывается внутри translate(-camX, -camY). Поэтому
    // вертикаль уровня остаётся в мировых координатах: в портретном
    // Telegram рельсы не уезжают ниже поезда. Горизонталь раскладывается
    // по параллаксу: дальний лес почти стоит, шпалы летят навстречу.
    const horizon = 158, base = 176;
    const wrap = (v, n) => ((v % n) + n) % n;
    const layer = (p, speed, period) => wrap(camX * (1 - p) - travel * speed, period);
    // Далёкие холмы.
    let off = layer(0.12, 0.16, 176);
    let seg = Math.floor((camX * 0.12 + travel * 0.16) / 176);
    for (let i = -1; i < W / 176 + 2; i++) {
      const x = i * 176 + off;
      const h = 28 + Math.floor(hash(i + seg, 4) * 30);
      rr(x, horizon - h, 128, h, m ? '#071a0d' : '#15121d');
      rr(x + 18, horizon - h - 8, 62, 8, m ? '#0a2e14' : '#1c1726');
    }
    // Средний план: лес и редкие станции.
    off = layer(0.26, 0.42, 112);
    seg = Math.floor((camX * 0.26 + travel * 0.42) / 112);
    for (let i = -1; i < W / 112 + 2; i++) {
      const x = i * 112 + off, n = i + seg;
      if (hash(n, 8) < 0.44) {
        const hh = 20 + Math.floor(hash(n, 9) * 22);
        rr(x + 12, horizon - hh, 3, hh, m ? '#0a3a18' : '#24202b');
        pcircle(DC, x + 13, horizon - hh, 10, m ? '#0a3a18' : '#292331');
        pcircle(DC, x + 5, horizon - hh + 7, 7, m ? '#0a3a18' : '#241f2b');
      } else {
        rr(x + 12, horizon - 22, 38, 22, m ? '#071a0d' : '#211a24');
        rr(x + 8, horizon - 26, 46, 5, m ? '#0a2e14' : '#362432');
        rr(x + 18, horizon - 14, 7, 8, m ? '#178a3c' : '#b07062');
        rr(x + 34, horizon - 15, 6, 6, m ? '#178a3c' : '#8b6050');
      }
    }
    // Телеграфные столбы пролетают быстрее домов.
    off = layer(0.72, 1.02, 92);
    for (let i = -1; i < W / 92 + 2; i++) {
      const x = i * 92 + off;
      rr(x, 48, 3, base - 48, m ? '#0a3a18' : '#33222e');
      rr(x - 10, 58, 24, 2, m ? '#0f5c28' : '#684052');
      rr(x - 7, 64, 18, 1, m ? '#0f5c28' : '#4d3040');
    }
    // Полотно и шпалы: самый быстрый слой, заметный даже на месте.
    rr(0, base - 3, W, 34, m ? '#06130a' : '#160e16');
    rr(0, base - 2, W, 1, m ? '#178a3c' : '#9b5264');
    const tieOff = layer(1.15, 1.45, 18);
    for (let i = -1; i < W / 18 + 2; i++) rr(i * 18 + tieOff, base + 6, 11, 3, m ? '#0a3a18' : '#442334');
    rr(0, base + 15, W, 2, m ? '#178a3c' : '#a44c64');
    rr(0, base + 23, W, 1, m ? '#0a3a18' : '#5a2a3c');
    // Ветер и дым паровоза.
    DC.globalAlpha = 0.25;
    const smoke = -((travel * 0.8) % 140);
    for (let i = 0; i < 5; i++) {
      const x = ((i * 83 + smoke) % (W + 100) + W + 100) % (W + 100) - 50;
      rr(x, 28 + i * 9, 24 + i * 3, 2, m ? '#3dff7a' : '#a3a3b8');
    }
    DC.globalAlpha = 1;
  },
  drawStructures() {
    const m = G.matrix;
    for (const b of Level.blocks || []) {
      if (b.kind === 'fire') {
        rr(b.x, b.y, b.w, b.h, m ? '#0a3a18' : '#2b1520');
        for (let y = b.y + 3; y < b.y + b.h; y += 7) {
          const flick = Math.floor(Math.sin(G.tick * 15 + y) * 3);
          rr(b.x - 2 + flick, y, b.w + 4 - flick, 2, m ? '#3dff7a' : '#ff7a3a');
          rr(b.x + 3 - flick, y + 2, Math.max(2, b.w - 6), 2, m ? '#7dff8e' : '#ffd84a');
        }
        Font.draw('ОГОНЬ', b.x + b.w / 2, b.y - 9, m ? '#7dff8e' : '#ff9a7a', { align: 'center', scale: 1 });
      } else {
        rr(b.x, b.y, b.w, b.h, m ? '#0a2e14' : '#273043');
        rr(b.x, b.y, b.w, 2, m ? '#178a3c' : '#7a8aa8');
      }
    }
    for (const l of Level.ladders || []) {
      const top = l.top * 16, bottom = l.bottom * 16;
      rr(l.x - 6, top, 2, bottom - top, m ? '#178a3c' : '#78809a');
      rr(l.x + 5, top, 2, bottom - top, m ? '#178a3c' : '#78809a');
      for (let y = top + 4; y < bottom; y += 7) rr(l.x - 5, y, 11, 2, m ? '#3dff7a' : '#b0b8cc');
      rr(l.x - 8, top - 2, 17, 3, m ? '#3dff7a' : '#d8deed');
      Font.draw('ЛЮК', l.x, top - 12, m ? '#7dff8e' : '#c9c9e0', { align: 'center', scale: 1 });
    }
  },
  drawRescue() {
    const r = Level.rescue;
    if (!r) return;
    const gy = r.y || Level.groundTopAt(r.x);
    if (gy < 0) return;
    const open = G.bossDefeated || r.done;
    if (!open) {
      rr(r.x - 17, gy - 52, 34, 52, 'rgba(16,10,16,0.42)');
      for (let x = r.x - 16; x <= r.x + 16; x += 8) rr(x, gy - 52, 2, 52, '#8a8fa3');
      rr(r.x - 18, gy - 52, 36, 3, '#d0a06a');
      rr(r.x - 18, gy - 4, 36, 4, '#d0a06a');
      Font.draw('ТРОЦКИЙ · ПОД ЗАМКОМ', r.x, gy - 64, '#ffd84a', { align: 'center', scale: 1 });
      return;
    }
    // Троцкий — отдельный персонаж, а не выбранный игрок.
    const fr = Sprites.heroFrame('Z', '0');
    const img = fr.f['aim:f'] || fr.f['wk:0'];
    spDraw(img, r.x, gy, true);
    rr(r.x - 9, gy - 28, 18, 3, '#d8362a');
    rr(r.x - 11, gy - 27, 4, 8, '#d8362a');
    const c = r.done ? '#7dff8e' : '#ffd84a';
    Font.draw(r.done ? 'ТРОЦКИЙ СВОБОДЕН' : 'ТРОЦКИЙ', r.x, gy - 62, c, { align: 'center', scale: 1 });
    if (!r.done) {
      DC.globalAlpha = 0.25 + Math.sin(G.tick * 5) * 0.1;
      pcircle(DC, r.x, gy - 22, 25, c);
      DC.globalAlpha = 1;
      if (Level.interaction && Level.interaction.rescue) {
        Font.draw('↑: ОСВОБОДИТЬ ТРОЦКОГО', r.x, gy - 78, '#fff3c4', { align: 'center', scale: 1 });
      }
    }
  },
};

// ---------------------- СМАРТФОН ----------------------
const Phone = {
  openFlag: false, calling: false, callDone: false, t: 0,
  script: [
    { at: 0.0, who: 'ЮГАТН', color: '#a9c8ff', text: 'БРОЦКИЙ? ЭТО Я. КАК У ТЕБЯ ДЕЛА?' },
    { at: 1.8, who: 'БРОЦКИЙ', color: '#ffd84a', text: 'ЮГАТН? ТЫ В ТЕЛЕ ЗЕЛЕНИНА… ЗНАЧИТ, ШОВ ВО ВРЕМЯ ДЕРЖИТСЯ. У МЕНЯ ПЛОХО: БРОНЕПОЕЗД БРОЦКОГО ЗАХВАЧЕН.' },
    { at: 6.2, who: 'ЮГАТН', color: '#a9c8ff', text: 'КТО ЭТО СДЕЛАЛ? И ГДЕ ТРОЦКИЙ?' },
    { at: 8.0, who: 'БРОЦКИЙ', color: '#ffd84a', text: 'КОМИССАР ЕДИНОГО СУБЪЕКТА. ЕГО ЛЮДИ ПРОТИВ ТРАНСПЕРСОНАЛЬНОЙ РЕВОЛЮЦИИ: ОНИ ХОТЯТ ОДНУ ВОЛЮ ВМЕСТО МИЛЛИОНОВ. ТРОЦКИЙ ЗАПЕРТ В ГОЛОВНОМ ПОЕЗДЕ.' },
    { at: 13.0, who: 'БРОЦКИЙ', color: '#ffd84a', text: 'ПРОБЕРИСЬ ПО ВАГОНАМ И КРЫШАМ. СПАСИ ЕГО — И ВОЗВРАЩАЙСЯ. ПРОШЛОЕ НЕ ДОЛЖНО СТАТЬ ЕЩЁ ОДНОЙ КЛЕТКОЙ.' },
  ],
  reset() {
    this.openFlag = false; this.calling = false; this.callDone = false; this.t = 0;
  },
  open() {
    if (G.mode !== 'play') return false;
    if (!Level.def || !Level.def.phone) {
      toast('НЕТ СЕТИ ШВА: ТЕЛЕФОН МОЛЧИТ', 1.4, '#a9c8ff');
      return false;
    }
    this.openFlag = true;
    G.mode = 'phone';
    Sound.sfx.select();
    return true;
  },
  close() {
    if (G.mode !== 'phone') return false;
    this.openFlag = false;
    G.mode = 'play';
    Input.pausePressed = false;
    Sound.sfx.select();
    return true;
  },
  call() {
    if (this.calling) return false;
    this.calling = true; this.callDone = true; this.t = 0;
    SX.setBranch('trainCall', 'done');
    Sound.sfx.confirm(); Haptic.notify('success');
    return true;
  },
  update(dt) {
    if (this.calling) this.t += dt;
    if (Input.pressed.phone || Input.pausePressed) { this.close(); Input.pausePressed = false; return; }
    if (Input.startPressed || Input.pressed.jump) {
      if (!this.calling) this.call();
      else if (this.t > this.script[this.script.length - 1].at + 4) this.close();
    }
  },
  draw() {
    const vh = G.viewH;
    rr(0, 0, W, vh, 'rgba(0,0,0,0.66)');
    const w = Math.min(228, W - 16), h = Math.min(202, vh - 12), x = Math.floor((W - w) / 2), y = Math.floor((vh - h) / 2);
    rr(x - 4, y - 4, w + 8, h + 8, '#0a0b12');
    rr(x - 3, y - 3, w + 6, h + 6, '#4a526c');
    rr(x, y, w, h, '#111522');
    rr(x, y, w, 17, '#202941');
    Font.draw('ТЕЛЕФОН · ШОВ 1918', x + 7, y + 5, '#a9c8ff', { scale: 1 });
    Font.draw('БРОЦКИЙ', x + 8, y + 23, '#ffd84a', { scale: 1 });
    Font.draw(this.calling ? 'СВЯЗЬ ЕСТЬ' : 'КОНТАКТ В СЕТИ', x + w - 8, y + 23, this.calling ? '#7dff8e' : '#7dff8e', { align: 'right', scale: 1 });
    rr(x + 7, y + 33, w - 14, 1, '#35405c');
    let yy = y + 40;
    if (!this.calling) {
      for (const ln of Font.wrap('Единственный контакт, который отвечает сквозь время.', w - 20, 1)) { Font.draw(ln, x + 10, yy, '#c9c9e0', { scale: 1 }); yy += 10; }
      yy += 7;
      rr(x + 9, yy - 3, w - 18, 26, '#0a1a2a');
      Font.draw('СКАЗАТЬ:', x + 13, yy, '#7dff8e', { scale: 1 });
      for (const ln of Font.wrap('«БРОЦКИЙ, КАК У ТЕБЯ ДЕЛА?»', w - 26, 1)) { Font.draw(ln, x + 13, yy + 11, '#eaffea', { scale: 1 }); yy += 10; }
      yy += 23;
      if (G.tick % 1 < 0.7) Font.draw(Input.touchUsed ? 'A: ПОЗВОНИТЬ' : 'ENTER / A: ПОЗВОНИТЬ', x + w / 2, yy, '#7dff8e', { align: 'center', scale: 1 });
    } else {
      // Лента автоматически прокручивается к последним репликам: на
      // landscape-экране весь разговор физически не поместился бы.
      const rows = [];
      for (const line of this.script) {
        if (line.at > this.t) continue;
        rows.push({ who: line.who, color: line.color, text: null });
        for (const ln of Font.wrap(line.text, w - 22, 1)) rows.push({ who: '', color: line.color, text: ln });
        rows.push({ who: '', color: line.color, text: '', gap: true });
      }
      const available = Math.max(3, Math.floor((h - (yy - y) - 20) / 9));
      const visible = rows.slice(-available);
      for (const row of visible) {
        if (row.gap) { yy += 3; continue; }
        if (row.who) Font.draw(row.who, x + 9, yy, row.color, { scale: 1 });
        else Font.draw(row.text, x + 10, yy, '#e8e8f0', { scale: 1 });
        yy += 9;
      }
      const last = this.script[this.script.length - 1].at;
      if (this.t > last + 4 && G.tick % 1 < 0.7) Font.draw(Input.touchUsed ? 'A: ЗАВЕРШИТЬ' : 'ENTER: ЗАВЕРШИТЬ', x + w / 2, y + h - 14, '#7dff8e', { align: 'center', scale: 1 });
    }
    Font.draw(Input.touchUsed ? 'ТЕЛЕФОН: УБРАТЬ' : 'O / ESC: УБРАТЬ', x + w / 2, y + h - 4, '#5a647e', { align: 'center', scale: 1 });
  },
};

function collectBook(book) {
  if (!book || book.read) return;
  book.read = true;
  Level.booksRead = (Level.booksRead || 0) + 1;
  addScore(250, book.x, book.y || Player.y - 20);
  G.wave = Math.min(100, G.wave + 20);
  Player.hp = Math.min(Player.maxHp, Player.hp + 1);
  say('КНИГА · ' + book.title, book.quote, '#ffd84a', 8, 1);
  toast('КНИГА ' + Level.booksRead + '/' + (Level.def.books || []).length + ' · +250 · +1 ЗДОРОВЬЕ', 2.4, '#ffd84a');
  Sound.sfx.power(); Haptic.notify('success');
  spawnRing(book.x, book.y || Player.y - 12, true);
}
