// ---------------------- МОСКВА: ДОРОГА И ПРИСУТСТВИЕ В ТОЛПЕ ----------------------
// Новый уровень не сводится к зачистке: электричка действительно едет,
// а после победы над Глашатаем герой должен присоединиться к людям.
const MoscowFX = {
  distance() { return Level.trainDistance || 0; },
  rally() { return Level.rally; },
  drawBackground(m, camX, camY) {
    const travel = this.distance();
    const wrap = (v, n) => ((v % n) + n) % n;
    const horizon = 158 - Math.round(camY * 0.12);
    // Рассвет над городом.
    DC.globalAlpha = 0.22;
    pcircle(DC, W * 0.78, 48 - Math.round(camY * 0.06), 27 + Math.sin(G.tick * 0.5) * 2, m ? '#3dff7a' : '#ffd1a1');
    DC.globalAlpha = 1;
    // Дальний городской силуэт и башни.
    let off = -((camX * 0.12) % 160);
    let seg = Math.floor(camX * 0.12 / 160);
    for (let i = -1; i < W / 160 + 2; i++) {
      const x = i * 160 + off, n = i + seg;
      const h = 30 + Math.floor(hash(n, 21) * 46);
      rr(x, horizon - h, 112, h, m ? '#04140a' : '#1a1724');
      rr(x + 10, horizon - h - 10, 26, 10, m ? '#072412' : '#242031');
      rr(x + 72, horizon - h - 18, 18, 18, m ? '#072412' : '#282135');
      rr(x + 79, horizon - h - 25, 4, 8, m ? '#0a3a18' : '#4a3652');
      for (let wy = horizon - h + 8; wy < horizon - 6; wy += 11) {
        for (let wx = 8; wx < 104; wx += 16) {
          if (hash(n * 13 + wx, wy) < 0.24) rr(x + wx, wy, 4, 3, m ? '#0f5c28' : '#7a5a72');
        }
      }
    }
    // Первый участок — электричка едет: столбы, провода и шпалы движутся
    // даже когда герой стоит на месте.
    if (camX < 1000) {
      const poff = wrap(camX * 0.72 - travel * 1.02, 92);
      for (let i = -1; i < W / 92 + 2; i++) {
        const x = i * 92 + poff;
        rr(x, 46, 3, horizon - 46, m ? '#0a3a18' : '#3a3040');
        rr(x - 12, 57, 27, 2, m ? '#0f5c28' : '#6c5264');
        rr(x - 8, 63, 20, 1, m ? '#0f5c28' : '#513c4c');
      }
      rr(0, horizon + 1, W, 2, m ? '#0f5c28' : '#8c6474');
      const tie = wrap(camX * 1.1 - travel * 1.45, 18);
      for (let i = -1; i < W / 18 + 2; i++) rr(i * 18 + tie, horizon + 10, 11, 3, m ? '#0a3a18' : '#473240');
      rr(0, horizon + 22, W, 2, m ? '#178a3c' : '#a17383');
    } else {
      // Улицы Москвы: витрины, окна и указатели.
      off = -((camX * 0.36) % 112);
      seg = Math.floor(camX * 0.36 / 112);
      for (let i = -1; i < W / 112 + 2; i++) {
        const x = i * 112 + off, n = i + seg;
        const h = 30 + Math.floor(hash(n, 31) * 48);
        rr(x + 5, horizon - h, 88, h, m ? '#05130a' : '#211b29');
        rr(x + 5, horizon - h, 88, 2, m ? '#0a3a18' : '#5a435a');
        for (let wy = horizon - h + 8; wy < horizon - 6; wy += 12) {
          rr(x + 12, wy, 16, 4, m ? '#0a3a18' : '#6b5268');
          rr(x + 42, wy, 16, 4, m ? '#0a3a18' : '#5b4658');
          rr(x + 72, wy, 14, 4, m ? '#0a3a18' : '#75546a');
        }
      }
      rr(0, horizon + 1, W, 2, m ? '#0f5c28' : '#745165');
    }
  },
  drawPerson(x, gy, shirt, phase, sign) {
    const bob = phase ? 1 : 0;
    rr(x - 2, gy - 15 - bob, 5, 5, '#d7a17b');
    rr(x - 1, gy - 16 - bob, 3, 1, '#2a2024');
    rr(x - 3, gy - 10 - bob, 7, 7, shirt);
    rr(x - 3, gy - 3, 2, 3, '#24212b');
    rr(x + 2, gy - 3, 2, 3, '#24212b');
    if (sign) {
      rr(x + 4, gy - 25 - bob, 2, 15, '#d0c8b8');
      rr(x + 5, gy - 27 - bob, 17, 9, '#e8e0ce');
      Font.draw(sign, x + 13, gy - 25 - bob, '#3a2830', { align: 'center', scale: 1 });
    }
  },
  drawWorld() {
    const r = Level.rally;
    if (!r) return;
    const gy = r.y || Level.groundTopAt(r.x);
    if (gy < 0) return;
    // Люди стоят на площади ещё до развязки. После присоединения героя
    // толпа становится плотнее — его присутствие видно в мире.
    const count = r.joined ? 24 : 12;
    const spread = r.joined ? 150 : 110;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      const row = Math.floor(i / 2);
      const x = r.x + side * (18 + (row % 6) * 13 + Math.floor(row / 6) * 7);
      if (Math.abs(x - r.x) > spread) continue;
      const yy = gy + (row % 3 === 0 ? 0 : 2);
      const colors = ['#5b6ea8', '#8a5d78', '#4c7c6c', '#9a744e', '#6b5a92'];
      const sign = r.joined && i % 7 === 0 ? 'ТЫ ЕСТЬ' : '';
      this.drawPerson(x, yy, G.matrix ? '#178a3c' : colors[i % colors.length], (i + Math.floor(G.tick * 2)) % 2, sign);
    }
    const c = r.joined ? '#7dff8e' : '#ffd84a';
    Font.draw(r.joined ? 'ТЫ В ТОЛПЕ · ПОДВАЛЬНЫЙ НЕ ОДИН' : r.name, r.x, gy - 74, c, { align: 'center', scale: 1 });
    if (!r.joined && G.bossDefeated) {
      DC.globalAlpha = 0.18 + Math.sin(G.tick * 4) * 0.08;
      pcircle(DC, r.x, gy - 24, 38, '#ffd84a');
      DC.globalAlpha = 1;
    }
    if (!r.joined && Level.interaction && Level.interaction.rally) {
      Font.draw(Input.touchUsed ? '↑: ВСТАТЬ В ТОЛПУ' : '↑ / A: ВСТАТЬ В ТОЛПУ', r.x, gy - 91, '#fff3c4', { align: 'center', scale: 1 });
    }
    if (r.joined) {
      Font.draw('ПРИСУТСТВИЕ · НЕ ПРИКАЗ', r.x, gy - 62, '#a9c8ff', { align: 'center', scale: 1 });
    }
  },
  join() {
    const r = Level.rally;
    if (!r || r.joined) return false;
    if (!G.bossDefeated) {
      toast('ПЛОЩАДЬ ЕЩЁ ЗАКРЫТА ГЛАШАТАЕМ', 1.8, '#ff8b7a');
      return false;
    }
    r.joined = true; r.t = 0;
    G.bossDefeated = true;
    Player.invuln = 99;
    addScore(2600, r.x, r.y - 50);
    SX.setBranch('moscowRally', 'present');
    SX.setBranch('podvalny', 'supported');
    say('ПОДВАЛЬНЫЙ', 'Я УЖЕ СИДЕЛ В ТЮРЬМЕ. СЕГОДНЯ Я ВИЖУ НЕ ТОЛПУ ЗА СОБОЙ, А ЛЮДЕЙ РЯДОМ. ТЫ ПРИЕХАЛ — И НЕ СТАЛ ГОВОРИТЬ ЗА НИХ.', '#ffe9a8', 7, 2);
    toast('ТЫ В ТОЛПЕ · МИР НЕ ОБЯЗАН БЫТЬ ХОРОМ', 4.2, '#7dff8e');
    Sound.sfx.power(); Haptic.notify('success');
    return true;
  },
  update(dt) {
    const r = Level.rally;
    if (!r) return;
    if (r.joined) {
      r.t += dt;
      if (r.t > 5.4 && G.mode === 'play') levelClear();
    } else if (G.bossDefeated && !r.announced) {
      r.announced = true;
      say('ЮГАТН', 'ПЛОЩАДЬ СВОБОДНА. ТЕПЕРЬ НЕ ВЫСТРЕЛ, А ШАГ. Я ИДУ К ЛЮДЯМ.', '#a9c8ff', 5, 1);
      toast('ДОЙДИ ДО ПЛОЩАДИ · НАЖМИ ↑ В ТОЛПЕ', 4.2, '#ffd84a');
    }
  },
};
