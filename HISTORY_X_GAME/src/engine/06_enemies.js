// ---------------------- ВРАГИ ----------------------
const ENEMY_DEF = {
  soldier: { hp: 2, pts: 100, hw: 7, h: 26 },
  runner: { hp: 1, pts: 150, hw: 6, h: 22 },
  agent: { hp: 5, pts: 300, hw: 7, h: 29 },
  turret: { hp: 4, pts: 250, hw: 6, h: 14 },
  drone: { hp: 3, pts: 200, hw: 9, h: 12 },
  tank: { hp: 14, pts: 600, hw: 14, h: 18 },
};
const Enemies = {
  list: [],
  reset() { this.list.length = 0; },
  spawn(s) {
    const d = ENEMY_DEF[s.t]; if (!d) return;
    let y;
    if (s.t === 'drone') y = 86 + hash(s.x, 1) * 58;
    else if (s.y !== undefined) y = s.y * 16;
    else { const g = Level.groundTopAt(s.x); y = g > 0 ? g : 176; }
    const mult = 1 + (G.cycle - 1) * 0.35;
    const e = {
      kind: s.t, x: s.x, y, vx: 0, vy: 0, dir: -1, hp: Math.ceil(d.hp * mult), maxHp: Math.ceil(d.hp * mult),
      hw: d.hw, h: d.h, pts: d.pts, t: rnd(1), cd: rnd(0.6, 1.8), anim: rnd(4), flash: 0,
      onGround: false, dead: false, active: false, state: 'walk', burst: 0, burstT: 0, baseY: y,
      phase: rnd(Math.PI * 2), jumpCd: rnd(0.5, 1.5), holdUntil: s.holdUntil || 0,
      alert: 0, alertState: 'calm', searchT: 0, alarmCounted: false, hacked: 0, freed: false,
    };
    this.list.push(e);
  },
  update(dt) {
    for (const s of Level.spawnStates) if (!s.done && s.x < G.camX + W + 96) { s.done = true; this.spawn(s); }
    const slow = G.slow > 0 ? 0.45 : 1;
    for (const e of this.list) {
      if (e.dead) { e.t += dt; continue; }
      e.t += dt * slow;
      e.flash = Math.max(0, e.flash - dt);
      const dist = Player.x - e.x;
      const adist = Math.abs(dist);
      if (!e.active && e.x < G.camX + W + 56 && e.x > G.camX - 140) e.active = true;
      if (!e.active) continue;
      if (e.x < G.camX - 260 || e.y > H + 120) { e.gone = true; continue; }
      // Переписанная машина защищает поле, а не преследует его.
      if (e.hacked > 0) { updateHackedEnemy(e, dt * slow); continue; }
      // Обучающая зона: противник ждёт, пока игрок преодолеет первый разрыв.
      if (Player.x < e.holdUntil) { e.vx = 0; continue; }
      const aware = Stealth.updateEnemy(e, dt * slow);
      const mf = G.matrix ? 1.25 : 1;
      if ((Player.stealth || Stealth.blind > 0) && aware !== true) {
        // Подозрение: враг останавливается и поворачивается к звуку/силуэту,
        // но не открывает огонь, пока не распознал героя.
        if (aware === 'suspicious') {
          e.state = 'walk'; e.burst = 0; e.vx = 0;
          if (e.lastSeenX !== undefined) e.dir = e.lastSeenX >= e.x ? 1 : -1;
          if (e.kind === 'drone') e.y = e.baseY + Math.sin(e.phase + G.tick * 2) * 12;
          continue;
        }
        // Патруль: без тревоги враг не знает, где игрок, и не стреляет.
        e.state = 'walk'; e.burst = 0;
        if (e.kind === 'turret') { e.vx = 0; }
        else if (e.kind === 'drone') {
          e.phase += dt * 2 * slow;
          e.x += e.dir * 9 * mf * dt * slow;
          e.y = e.baseY + Math.sin(e.phase) * 16;
        } else {
          e.vx = e.dir * (e.kind === 'runner' ? 11 : 6) * mf;
          e.vy = Math.min(160 * Math.max(0.6, Level.gravity()), e.vy + 300 * Level.gravity() * dt * slow);
          moveBody(e, dt * slow);
          e.anim += dt * Math.abs(e.vx) * 0.18;
          const wall = Level.rectSolid({ x: e.x + e.dir * (e.hw + 2), y: e.y - e.h + 2, w: 2, h: e.h - 2 });
          const edge = Level.groundTopAt(e.x + e.dir * (e.hw + 5)) < 0;
          if (wall || edge) e.dir *= -1;
        }
        continue;
      }
      e.dir = dist > 0 ? 1 : -1;
      switch (e.kind) {
        case 'soldier': {
          if (e.state === 'aim') {
            e.vx = 0;
            e.cd -= dt * slow;
            if (e.cd <= 0) {
              enemyShoot(e, 95 + G.cycle * 8, 1);
              e.cd = rnd(1.3, 2.1) / mf;
              e.state = 'walk';
            }
          } else {
            const stop = adist < 110;
            e.vx = stop ? 0 : e.dir * 16 * mf;
            if (adist < 340 && e.cd <= 0 && Math.abs(Player.y - e.y) < 170) { e.state = 'aim'; e.cd = rnd(0.35, 0.8); }
            else e.cd -= dt * slow;
          }
          e.vy = Math.min(160 * Math.max(0.6, Level.gravity()), e.vy + 300 * Level.gravity() * dt * slow);
          moveBody(e, dt * slow);
          e.anim += dt * Math.abs(e.vx) * 0.18;
          break;
        }
        case 'runner': {
          e.vx = e.dir * 40 * mf;
          e.vy = Math.min(180, e.vy + 320 * dt * slow);
          e.jumpCd -= dt * slow;
          if (e.onGround && (e.jumpCd <= 0 || Level.rectSolid({ x: e.x + e.dir * 9, y: e.y - 20, w: 2, h: 18 }))) {
            e.vy = -105; e.jumpCd = rnd(0.8, 1.6); Sound.sfx.jump();
          }
          moveBody(e, dt * slow);
          e.anim += dt * 11;
          if (Math.abs(dist) < 11 && Math.abs(Player.y - e.y) < 22 && !Player.dead) { Player.hurt(1, e.x); e.hp -= 1; if (e.hp <= 0) killEnemy(e, 1, false); else e.vx = -e.dir * 30; }
          break;
        }
        case 'agent': {
          const stop = adist < 150;
          e.vx = stop ? 0 : e.dir * 20 * mf;
          e.vy = Math.min(160 * Math.max(0.6, Level.gravity()), e.vy + 300 * Level.gravity() * dt * slow);
          moveBody(e, dt * slow);
          e.anim += dt * 6;
          e.cd -= dt * slow;
          if (e.burst > 0) {
            e.burstT -= dt * slow;
            if (e.burstT <= 0) { enemyShoot(e, 120, 1); e.burst--; e.burstT = 0.12; }
          } else if (e.cd <= 0 && adist < 350) {
            e.burst = 3; e.burstT = 0; e.cd = rnd(1.6, 2.4) / mf;
          }
          break;
        }
        case 'turret': {
          e.cd -= dt * slow;
          if (e.cd <= 0 && adist < 380) {
            const n = G.cycle > 1 ? 3 : 1;
            for (let k = 0; k < n; k++) enemyShoot(e, 105, 1, (k - (n - 1) / 2) * 0.16);
            e.cd = rnd(1.4, 2.0) / mf;
          }
          break;
        }
        case 'drone': {
          e.phase += dt * 2 * slow;
          const targetY = e.baseY + Math.sin(e.phase) * 18;
          e.y += (targetY - e.y) * Math.min(1, dt * 3);
          const want = adist > 120 ? e.dir : -e.dir * 0.4;
          e.x += want * 26 * mf * dt * slow;
          if (e.x < G.camX + 10) e.x = G.camX + 10;
          e.cd -= dt * slow;
          if (e.cd <= 0 && adist < 340) { enemyShoot(e, 110, 1); e.cd = rnd(1.6, 2.4) / mf; }
          break;
        }
        case 'tank': {
          const stop = adist < 190;
          e.vx = stop ? 0 : e.dir * 9 * mf;
          e.vy = Math.min(160 * Math.max(0.6, Level.gravity()), e.vy + 300 * Level.gravity() * dt * slow);
          moveBody(e, dt * slow);
          e.anim += dt * 3;
          e.cd -= dt * slow;
          if (e.cd <= 0 && adist < 400 && adist > 40) {
            const tx = Player.x, ty = Player.y;
            const t = clamp(adist / 110, 0.5, 1.6);
            const vx = (tx - (e.x + e.dir * 10)) / t;
            const vy = (ty - (e.y - 14) - 0.5 * 220 * Level.gravity() * t * t) / t;
            ebullets.push({ x: e.x + e.dir * 12, y: e.y - 14, vx, vy, g: 220 * Level.gravity(), type: 'shell', r: 3, dmg: 2, life: 4 });
            Sound.sfx.shoot('F');
            e.cd = rnd(1.8, 2.8) / mf;
          }
          if (adist < 18 && Math.abs(Player.y - e.y) < 18) Player.hurt(1, e.x);
          break;
        }
      }
      if (e.gone) e.dead = true;
    }
    for (let i = this.list.length - 1; i >= 0; i--) if (this.list[i].gone) this.list.splice(i, 1);
  },
};
function enemyShoot(e, spd, dmg, spread = 0) {
  const aimUp = e.kind === 'soldier' && Player.y < e.y - 40;
  let sx, sy;
  if (e.kind === 'turret') { sx = e.x; sy = e.y - 8; }
  else if (e.kind === 'drone') { sx = e.x; sy = e.y + 2; }
  else if (aimUp) { sx = e.x - e.dir * 10; sy = e.y - 38; }
  else if (e.kind === 'soldier') { sx = e.x + e.dir * 2; sy = e.y - 14; }
  else { sx = e.x + e.dir * 5; sy = e.y - 16; }
  let a;
  if (e.kind === 'soldier') a = aimUp ? -Math.PI / 2 : (e.dir === 1 ? 0 : Math.PI);
  else if (e.kind === 'agent') a = e.dir === 1 ? 0 : Math.PI;
  else a = Math.atan2((Player.y - Player.h / 2) - sy, Player.x - sx);
  if (e.kind === 'turret') { sx += Math.cos(a) * 10; sy += Math.sin(a) * 10; }
  a += spread;
  const sp = spd * (G.cycle > 1 ? 1.15 : 1);
  ebullets.push({ x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, type: 'bullet', r: 1.6, dmg, life: 5 });
  Sound.sfx.eshoot();
  particles.push({ x: sx, y: sy, vx: 0, vy: 0, life: 0.06, max: 0.06, g: 0, c: G.matrix ? '#3dff7a' : '#ff8b2b', sz: 2 });
}
function killEnemy(e, dmg, wave) {
  if (e.dead) return;
  e.dead = true; e.gone = false; e.t = 0;
  addScore(e.pts, e.x, e.y - e.h);
  explosion(e.x, e.y - e.h / 2, e.kind === 'tank' ? 2 : 1, G.matrix);
  G.wave = Math.min(100, G.wave + (e.kind === 'tank' ? 30 : 8));
  Player.kills++;
  const healEvery = hasAlly('mira') ? 4 : 6;
  if (G.matrix && Player.kills % healEvery === 0 && Player.hp < Player.maxHp) { Player.hp++; toast(hasAlly('mira') ? 'МИРА СОБИРАЕТ ТЕБЯ ЗАНОВО' : 'КОД ВОССТАНАВЛИВАЕТ ТЕЛО', 1, '#ff8ad8'); }
  dropItem(e.x, e.y);
  if (e.kind === 'tank') Haptic.impact('medium');
  setTimeout(() => { if (e.dead) e.gone = true; }, wave ? 0 : 220);
}
function drawEnemy(e) {
  if (e.gone) return;
  const m = palFor(e.x, e.y);
  if (e.freed) {
    DC.globalAlpha = clamp(1 - e.t / 3.4, 0, 1);
    const set = e.kind === 'soldier' ? Sprites.eSoldier.M : e.kind === 'runner' ? Sprites.eRunner.M : e.kind === 'agent' ? Sprites.eAgent.M : e.kind === 'turret' ? Sprites.eTurret.M : e.kind === 'drone' ? Sprites.eDrone.M : Sprites.eTank.M;
    if (set && set[0]) spDraw(set[0], e.x, e.y, e.dir < 0);
    DC.globalAlpha = 1;
    Font.draw('СВОБОДЕН', e.x, e.y - e.h - 12 - e.t * 3, '#7dff8e', { align: 'center', scale: 1 });
    return;
  }
  const key = e.hacked > 0 ? 'M' : G.matrix || (G.wipeR > 0 && (e.x - G.wipeX) ** 2 + (e.y - G.wipeY) ** 2 < G.wipeR * G.wipeR) ? 'M' : (e.flash > 0 ? 'F' : 'N');
  const alpha = e.dead ? clamp(1 - e.t / 0.2, 0, 1) : 1;
  DC.globalAlpha = alpha;
  if (e.kind === 'soldier') {
    let set = Sprites.eSoldier[key], img;
    if (e.dead) { img = set[0]; spDraw(img, e.x, e.y, e.dir < 0); drawDeadSoldier(e, key); DC.globalAlpha = 1; return; }
    if (e.state === 'aim' && e.cd > 0) {
      if (Player.y < e.y - 40) set = Sprites.eSoldierUp[key]; else set = Sprites.eSoldierAim[key];
      img = set[0];
    } else img = set[Math.floor(e.anim) % 4];
    spDraw(img, e.x, e.y, e.dir < 0);
  } else if (e.kind === 'runner') {
    spDraw(Sprites.eRunner[key][Math.floor(e.anim) % 4], e.x, e.y, e.dir < 0);
  } else if (e.kind === 'agent') {
    spDraw(Sprites.eAgent[key][Math.floor(e.anim) % 4], e.x, e.y, e.dir < 0);
  } else if (e.kind === 'turret') {
    const set = Sprites.eTurret[key]; drawAt(set[Math.floor(e.anim) % 2], e.x, e.y);
    if (!e.dead && e.active && ((Stealth.blind <= 0 && (!Player.stealth || (e.alert || 0) >= 100)) || (Stealth.blind > 0 && (e.alert || 0) >= 70))) { // ствол
      const a = Math.atan2(Player.y - Player.h / 2 - (e.y - 8), Player.x - e.x);
      segPx(e.x, e.y - 8, e.x + Math.cos(a) * 10, e.y - 8 + Math.sin(a) * 10, 3, key === 'M' ? PM.gunDk : PN.gunDk);
    }
  } else if (e.kind === 'drone') {
    const set = Sprites.eDrone[key]; drawAt(set[Math.floor(e.t * 8) % 2], e.x, e.y);
  } else if (e.kind === 'tank') {
    const set = Sprites.eTank[key]; drawAt(set[Math.floor(e.t * 5) % 2], e.x, e.y);
  }
  DC.globalAlpha = 1;
  Stealth.drawEnemyMark(e);
  // полоска здоровья у больших врагов
  if (!e.dead && e.maxHp >= 5 && e.hp < e.maxHp && adistToPlayer(e) < 200) {
    const w = e.kind === 'tank' ? 24 : 16;
    rr(e.x - w / 2, e.y - e.h - 5, w, 2, G.matrix ? '#0a3a18' : '#2a2a35');
    rr(e.x - w / 2, e.y - e.h - 5, Math.round(w * e.hp / e.maxHp), 2, G.matrix ? '#3dff7a' : '#ff3b4a');
  }
}
function adistToPlayer(e) { return Math.abs(e.x - Player.x); }
function drawDeadSoldier(e, key) {
  // короткая анимация падения: поворачиваем обычный кадр набок
  DC.save(); DC.translate(Math.round(e.x), Math.round(e.y)); DC.rotate(clamp(e.t * 3, 0, 1) * 1.4 * (e.dir || 1));
  const im = Sprites.eSoldier[key][0]; DC.drawImage(im, -im.width / 2, -SRY);
  DC.restore();
}

function bossArgColor(who) {
  if (who === 'МИРА') return '#ff8ad8';
  if (who === 'ЗЕЛЕНИН' || who === 'ЮГАТН') return '#a9c8ff';
  if (who === 'БРОЦКИЙ') return '#ffd84a';
  if (who === 'ПОЛЕ') return '#7dff8e';
  if (who === 'ТКАЧ СНОВ') return '#c9b8ff';
  if (who === 'МАШИНИСТ') return '#ff9a7a';
  if (who === 'ХОР' || who.includes('ГОЛОС')) return '#ffe9a8';
  if (who.includes('КОМИССАР') || who.includes('ЕДИНОГО')) return '#ff8b7a';
  if (who.includes('ТРОЦКИЙ')) return '#ffd84a';
  if (who.includes('НИКТО') || who.includes('АРХИВАРИУС')) return '#c9c9e0';
  return '#ff8b7a';
}

// ---------------------- БОСС ----------------------
const Boss = {
  active: false, x: 0, y: 0, baseX: 0, baseY: 0, hp: 0, maxHp: 0, w: 44, h: 56, t: 0, cd: 2, flash: 0,
  pattern: 0, dying: false, deathT: 0, laser: 0, laserY: 0, name: '', storyPhase: 0, style: '', nodes: [], args: [],
  reset() { this.active = false; this.dying = false; this.laser = 0; this.storyPhase = 0; this.nodes = []; this.args = []; G.bossDefeated = false; },
  spawn() {
    const d = Level.bossDef; if (!d) return;
    this.active = true; this.baseX = d.x;
    const bossGround = Level.groundTopAt(d.x);
    this.baseY = bossGround > 0 ? bossGround : d.y;
    this.x = d.x; this.y = this.baseY; this.maxHp = Math.ceil(d.hp * (1 + (G.cycle - 1) * 0.5)); this.hp = this.maxHp;
    this.w = d.w; this.h = d.h; this.t = 0; this.cd = 2.2; this.pattern = 0; this.dying = false; this.name = d.name;
    this.style = d.style || ''; this.args = d.args || [];
    const ground = Level.groundTopAt(d.x);
    const lowY = ground > 0 ? ground - 16 : this.baseY - 14;
    const spots = [
      { dx: -46, dy: lowY - this.baseY }, { dx: 46, dy: lowY - this.baseY },
      { dx: -34, dy: lowY - 44 - this.baseY }, { dx: 34, dy: lowY - 44 - this.baseY },
    ];
    this.nodes = [];
    for (let i = 0; i < (d.nodes || 0); i++) {
      const q = spots[i % spots.length];
      this.nodes.push({ dx: q.dx, dy: q.dy, x: this.x + q.dx, y: this.y + q.dy, hp: d.nodeHp || 14, maxHp: d.nodeHp || 14, dead: false, flash: 0 });
    }
    G.camLock = d.x + 90;
    Sound.play('boss');
    toast(this.shielded() ? '⚠ ХОР ПОД ЩИТОМ · ОСВОБОДИ ГОЛОСА' : '⚠ ' + d.name, 2.6, '#ff5a4a');
    Haptic.notify('warning');
  },
  update(dt) {
    if (!this.active || this.dying) { if (this.dying) this.death(dt); return; }
    this.t += dt; this.flash = Math.max(0, this.flash - dt);
    this.x = this.baseX + Math.sin(this.t * 0.8) * 22;
    this.y = this.baseY + Math.sin(this.t * 1.4) * 8;
    for (const n of this.nodes) {
      n.flash = Math.max(0, n.flash - dt);
      n.x = this.x + n.dx; n.y = this.y + n.dy + Math.sin(this.t * 2 + n.dx) * 3;
    }
    const ph2 = this.hp < this.maxHp * 0.5;
    this.cd -= dt * (G.slow > 0 ? 0.5 : 1);
    if (this.laser > 0) {
      this.laser -= dt;
      if (this.laser <= 0) { this.cd = ph2 ? 1.2 : 1.8; this.laser = 0; }
      else if (this.laser < 0.55) {
        const ly = this.laserY;
        if (!Player.dead && Player.invuln <= 0 && Math.abs((Player.y - Player.h / 2) - ly) < Player.h / 2 + 4 && Player.x < this.x) Player.hurt(2, this.x);
        for (const b of ebullets) if (b.type === 'bullet' && Math.abs(b.y - ly) < 10) b.dead = true;
      }
      return;
    }
    if (this.cd <= 0) {
      const pats = this.hp < this.maxHp * 0.33 ? 4 : 3;
      const p = this.pattern++ % (ph2 ? 4 : 3);
      if (p === 0) {
        const n = ph2 ? 7 : 5;
        const base = Math.atan2(Player.y - Player.h / 2 - (this.y - 26), Player.x - this.x);
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.17;
          ebullets.push({ x: this.x - 10, y: this.y - 26, vx: Math.cos(a) * 95, vy: Math.sin(a) * 95, type: 'bullet', r: 2, dmg: 1, life: 6 });
        }
        Sound.sfx.eshoot();
      } else if (p === 1) {
        for (let i = 0; i < (ph2 ? 3 : 2); i++) {
          Enemies.list.push({ kind: 'drone', x: this.x - 30 - i * 24, y: this.y - 60, vx: 0, vy: 0, dir: -1, hp: 3, maxHp: 3, hw: 9, h: 12, pts: 200, t: rnd(1), cd: rnd(0.5, 1.5), anim: 0, flash: 0, onGround: false, dead: false, active: true, state: 'walk', burst: 0, burstT: 0, baseY: this.y - 60, phase: rnd(6), jumpCd: 1 });
        }
        toast('ОН ЗОВЁТ СВОИХ', 1, '#ff8b2b');
      } else if (p === 2) {
        this.laser = 1.35; this.laserY = Player.y - Player.h / 2; this.laserY = clamp(this.laserY, 40, 170);
        if (this.style === 'architect' && Level.def.fold) {
          Level.foldPhase = 1 - Level.foldPhase; Level.foldT = 0; Level.foldPulse = 0.5;
          toast('АРХИТЕКТОР ПЕРЕВОРАЧИВАЕТ ШОВ', 1.3, '#c9b8ff');
        }
        if (this.style === 'weaver' && Level.def.layers) Level.shiftLayer(true);
        Sound.sfx.slowIn();
      } else {
        // У каждого хранителя свой рисунок давления, а не только здоровье.
        if (this.style === 'conductor') {
          for (let i = 0; i < 9; i++) {
            const a = Math.PI + i * Math.PI / 8;
            ebullets.push({ x: this.x - 12, y: this.y - 24, vx: Math.cos(a) * 72, vy: Math.sin(a) * 72, g: 28 * Level.gravity(), type: 'bullet', r: 2, dmg: 1, life: 6 });
          }
          toast('ДИССОНАНС', 1.2, '#ff8b7a');
        } else if (this.style === 'limbo') {
          for (let i = 0; i < (ph2 ? 3 : 2); i++) {
            Enemies.list.push({ kind: 'agent', x: this.x - 50 - i * 30, y: this.baseY - 10, vx: 0, vy: 0, dir: -1, hp: 5, maxHp: 5, hw: 7, h: 29, pts: 300, t: rnd(1), cd: rnd(0.5, 1.5), anim: 0, flash: 0, onGround: false, dead: false, active: true, state: 'walk', burst: 0, burstT: 0, baseY: this.baseY - 10, phase: rnd(6), jumpCd: 1 });
          }
          toast('НЕСБЫВШИЕСЯ ВЫХОДЯТ ИЗ СТЕН', 1.4, '#c9c9e0');
        } else if (this.style === 'archivist') {
          for (let i = 0; i < 10; i++) ebullets.push({ x: G.camX + 20 + i * (W - 40) / 9, y: rnd(-60, -10), vx: 0, vy: 20, type: 'boom', r: 2, dmg: 1, life: 7 });
          G.slow = Math.max(G.slow, 0.6);
          toast('АРХИВ ЗАМИРАЕТ', 1.2, '#c9c9e0');
        } else if (this.style === 'weaver') {
          for (let i = 0; i < 10; i++) {
            const a = Math.PI + i * Math.PI / 9;
            ebullets.push({ x: this.x - 10, y: this.y - 24, vx: Math.cos(a) * 82, vy: Math.sin(a) * 82, type: 'bullet', r: 2, dmg: 1, life: 6 });
          }
          Enemies.spawn({ x: clamp(Player.x + (Math.random() < 0.5 ? -1 : 1) * 150, G.camX + 20, Level.def.width - 30), t: Level.layer ? 'agent' : 'runner' });
          toast('ТКАЧ ПЛЕТЁТ ОБРАТНУЮ НИТЬ', 1.3, '#c9b8ff');
        } else if (this.style === 'engineer') {
          for (let i = 0; i < (ph2 ? 5 : 3); i++) {
            const vx = -80 - i * 17;
            ebullets.push({ x: this.x - 8, y: this.y - 40, vx, vy: -95 - i * 8, g: 170 * Level.gravity(), type: 'shell', r: 3, dmg: 2, life: 5 });
          }
          toast('ПАРОВОЙ ЗАЛП', 1.2, '#ff9a7a');
        } else if (this.style === 'chorus') {
          const n = ph2 ? 14 : 10;
          for (let i = 0; i < n; i++) {
            const a = Math.PI * 2 * i / n + this.t * 0.3;
            ebullets.push({ x: this.x, y: this.y - 28, vx: Math.cos(a) * 64, vy: Math.sin(a) * 64, type: 'bullet', r: 2, dmg: 1, life: 6 });
          }
          G.slow = Math.max(G.slow, 0.5);
          toast('ХОР ПОЁТ ЧУЖИМИ ГОЛОСАМИ', 1.3, '#ffe9a8');
        } else if (this.style === 'herald') {
          // Глашатай пытается вернуть людей в состояние одиночек.
          for (let i = 0; i < (ph2 ? 7 : 4); i++) {
            const xx = G.camX + 30 + i * Math.max(24, (W - 60) / Math.max(1, (ph2 ? 6 : 3)));
            ebullets.push({ x: xx, y: -10 - i * 8, vx: 0, vy: 74 + i * 5, type: 'boom', r: 2, dmg: 1, life: 7 });
          }
          toast('ПУСТАЯ ПЛОЩАДЬ', 1.2, '#ff8b7a');
        } else if (this.style === 'commissar') {
          // Единый фронт пытается свести все траектории к одному приказу.
          for (let i = 0; i < (ph2 ? 8 : 5); i++) {
            const yy = 54 + i * 15;
            ebullets.push({ x: G.camX + W + 10, y: yy, vx: -(96 + i * 5), vy: 0, type: 'bullet', r: 2, dmg: 1, life: 6 });
          }
          Enemies.spawn({ x: clamp(Player.x + 170, G.camX + 30, Level.def.width - 30), t: ph2 ? 'agent' : 'soldier' });
          toast('ЕДИНЫЙ ПРИКАЗ', 1.2, '#ff8b7a');
        } else {
          for (let i = 0; i < 14; i++) ebullets.push({ x: G.camX + rnd(20, W - 20), y: rnd(-80, -10), vx: rnd(-10, 10), vy: rnd(70, 120), type: 'boom', r: 2, dmg: 1, life: 5 });
          toast('СОЦИАЛЬНАЯ СУПЕРПОЗИЦИЯ', 1.4, '#a06bff');
        }
      }
      if (this.laser <= 0) this.cd = ph2 ? 1.2 : 1.8;
      Haptic.impact('light');
    }
    // Босс спорит, а не только стреляет: аргументы меняются по фазам здоровья.
    if (this.args.length && this.storyPhase < this.args.length) {
      const ratio = this.hp / this.maxHp;
      const phase = ratio < 0.4 ? 2 : ratio < 0.72 ? 1 : 0;
      if (phase > this.storyPhase) {
        const a = this.args[this.storyPhase];
        this.storyPhase = phase;
        if (a) say(a[0], a[1], bossArgColor(a[0]), 6, 2);
      }
    }
    // контакт
    if (!Player.dead && Math.abs(Player.x - this.x) < this.w / 2 + 6 && Player.y > this.y - this.h && Player.y < this.y + 4) Player.hurt(1, this.x);
  },
  aliveNodes() { return this.nodes.filter(n => !n.dead).length; },
  shielded() { return !!(Level.def.beacons && Level.beacons.length && !Level.allBeacons()); },
  hit(dmg) {
    if (!this.active || this.dying) return;
    const alive = this.nodes.filter(n => !n.dead);
    if (alive.length) {
      const share = dmg / alive.length;
      for (const n of alive) this.hitNode(n, share);
      return;
    }
    if (this.shielded()) { Sound.sfx.tink(); return; }
    this.hp -= dmg; this.flash = 0.08;
    if (this.hp <= 0) bossDie();
  },
  hitNode(n, dmg) {
    if (!n || n.dead) return;
    n.hp -= dmg; n.flash = 0.1; Sound.sfx.hit();
    if (n.hp <= 0) {
      n.dead = true; explosion(n.x, n.y, 1, G.matrix); spawnRing(n.x, n.y, true);
      toast(this.aliveNodes() ? 'УЗЕЛ РАЗОРВАН · ОСТАЛОСЬ ' + this.aliveNodes() : 'ЗАЩИТА РАЗОРВАНА', 1.4, '#7dff8e');
      if (!this.aliveNodes()) {
        for (const b of ebullets) b.dead = true;
        if (this.shielded()) toast('УЗЛЫ РАЗОРВАНЫ · НО ГОЛОСА ЕЩЁ ДЕРЖАТ ЩИТ', 1.8, '#ffe9a8');
        else say('ПОЛЕ', 'УЗЛЫ МОЛЧАТ. ТЕПЕРЬ ГОВОРИ С САМИМ ХРАНИТЕЛЕМ.', '#7dff8e', 4, 2);
      }
    } else G.pops.push({ x: n.x, y: n.y - 8, t: 0, txt: String(Math.round(dmg * 10)) });
  },
  death(dt) {
    this.deathT += dt;
    this.laser = 0;
    if (Math.random() < 0.35) { explosion(this.x + rnd(-24, 24), this.y - rnd(0, this.h), 1.5, G.matrix); G.shake = 3; }
    if (this.deathT > 3.2) {
      this.active = false; this.dying = false; G.bossDefeated = true;
      if (Level.rescue) {
        // Босс охраняет головной поезд, но победа ещё не равна спасению.
        G.camLock = 0;
        toast('ЗАМОК ГОЛОВНОГО ПОЕЗДА ОТКРЫТ · ДОЙДИ ДО ТРОЦКОГО', 3.2, '#ffd84a');
      } else if (Level.rally) {
        // В Москве результат — не зачистка, а присутствие среди людей.
        G.camLock = 0;
        toast('ПЛОЩАДЬ ОТКРЫТА · ДОЙДИ ДО ТОЛПЫ И НАЖМИ ↑', 3.6, '#ffd84a');
      } else levelClear();
    }
  },
  draw() {
    if (!this.active) return;
    const m = palFor(this.x, this.y);
    if (this.laser > 0) {
      if (this.laser >= 0.55) {
        // прицеливание
        const a = 0.4 + Math.sin(G.tick * 30) * 0.3;
        DC.globalAlpha = a;
        pline(this.x - 4, this.y - 26, G.camX, this.laserY, '#ff3b4a');
        rr(this.x - 30, this.laserY - 1, 30, 1, '#ff3b4a');
        DC.globalAlpha = 1;
        rr(this.x - 4, this.y - 28, 4, 4, G.tick % 0.2 < 0.1 ? '#fff' : '#ff3b4a');
      } else {
        const y = this.laserY;
        rr(G.camX, y - 5, this.x - G.camX + 10, 10, G.matrix ? 'rgba(125,255,142,0.25)' : 'rgba(255,60,60,0.25)');
        rr(G.camX, y - 2, this.x - G.camX + 10, 4, G.matrix ? '#7dff8e' : '#ff6a5a');
        rr(G.camX, y - 1, this.x - G.camX + 10, 2, '#fff');
        for (let x = G.camX; x < this.x; x += 13) rr(x, y - 8 + (hash(x, G.tick | 0) * 16) | 0, 3, 1, G.matrix ? '#3dff7a' : '#ffd84a');
        if (G.shake < 2) G.shake = 2;
      }
    }
    const key = G.matrix ? 'M' : (this.flash > 0 ? 'F' : 'N');
    const set = Sprites.eBoss[key] || Sprites.eBoss.N;
    const img = set[Math.floor(this.t * 6) % 2];
    if (this.dying) DC.globalAlpha = clamp(1 - this.deathT / 3.5, 0, 1);
    DC.drawImage(img, Math.round(this.x - 32), Math.round(this.y - 52));
    DC.globalAlpha = 1;
    // глаз светится
    rr(this.x - 3, this.y - 20, 6, 3, key === 'M' ? '#7dff8e' : (this.flash > 0 ? '#fff' : '#ff3b4a'));
    if (this.aliveNodes() || this.shielded()) {
      DC.globalAlpha = 0.28 + Math.sin(this.t * 5) * 0.1;
      DC.strokeStyle = G.matrix ? '#7dff8e' : '#c9b8ff';
      DC.beginPath(); DC.ellipse(this.x, this.y - this.h / 2, this.w * 0.75, this.h * 0.65, 0, 0, Math.PI * 2); DC.stroke();
      DC.globalAlpha = 1;
    }
    for (const n of this.nodes) {
      if (n.dead) continue;
      const c = n.flash > 0 ? '#fff' : (G.matrix ? '#7dff8e' : '#c9b8ff');
      DC.globalAlpha = 0.24; pcircle(DC, n.x, n.y, 10 + Math.sin(this.t * 4 + n.dx), c);
      DC.globalAlpha = 1;
      rr(n.x - 6, n.y - 6, 12, 12, G.matrix ? '#0a3a18' : '#171228');
      rr(n.x - 4, n.y - 4, 8, 8, c);
      rr(n.x - 1, n.y - 7, 2, 14, c);
      rr(n.x - 7, n.y - 1, 14, 2, c);
      rr(n.x - 7, n.y - 11, 14, 2, '#1d1d2c');
      rr(n.x - 7, n.y - 11, Math.round(14 * clamp(n.hp / n.maxHp, 0, 1)), 2, c);
    }
  },
};
function bossDie() {
  if (Boss.dying || G.mode === 'choice') return;
  if (Level.def.final) { beginLawIntegration(); return; }
  Boss.dying = true; Boss.deathT = 0; Boss.laser = 0;
  addScore(3000, Boss.x, Boss.y - Boss.h);
  G.wave = Math.min(100, G.wave + 50);
  Sound.sfx.boom(2); Haptic.notify('success');
  toast('КОНТУР РАЗОМКНУТ', 2, '#7dff8e');
  for (const b of ebullets) b.dead = true;
}

// ---------------------- ПОРТАЛ ----------------------
const Portal = {
  x: 0, y: 0, active: false, t: 0,
  reset() {
    const p = Level.def.portal;
    this.active = !!p && !G.portalUsed;
    if (p) { this.x = p.x; const g = Level.groundTopAt(p.x); this.y = g > 0 ? g : 176; }
    this.t = 0;
  },
  update(dt) {
    if (!this.active) return;
    this.t += dt;
    if (!Player.dead && Math.abs(Player.x - this.x) < 11 && Math.abs(Player.y - this.y) < 56 && G.mode === 'play') {
      this.active = false;
      startPortal();
    }
  },
  draw() {
    if (!this.active) return;
    const set = G.matrix ? Sprites.misc.portalM : Sprites.misc.portal;
    const img = set[Math.floor(this.t * 8) % 3];
    drawAt(img, this.x, this.y);
    if (!G.matrix && Math.abs(Player.x - this.x) < 120) {
      const a = clamp(1 - Math.abs(Player.x - this.x) / 120, 0, 1);
      DC.globalAlpha = a;
      Font.draw('ПОРТАЛ?', this.x, this.y - 42 - Math.sin(this.t * 3) * 2, '#7dff8e', { align: 'center', scale: 1 });
      DC.globalAlpha = 1;
    }
  },
};
function startPortal() {
  G.mode = 'portal';
  G.trans = { t: 0, x: Portal.x, y: Portal.y - 14 };
  G.wipeX = Portal.x; G.wipeY = Portal.y - 14;
  Player.invuln = 99;
  Sound.sfx.portal(); Sound.duck(true);
  Haptic.impact('heavy');
  G.shake = 3;
}
function updatePortal(dt) {
  const t = G.trans; t.t += dt;
  G.wipeR = Math.max(0, (t.t - 0.25) * 340);
  if (t.t > 0.9 && !G.matrix) {
    G.matrix = true;
    Player.hp = Player.maxHp;
    if (Player.weapon === 'N') {
      unlockWeapon('S', 120, true); // код достраивает оружие
      Player.weapon = 'S'; Player.ammo = Player.ammoStock.S;
      Player.holstered = false; Player.stealth = false;
    }
    Player.ammo = Math.max(Player.ammo, 120);
    if (Player.weapon !== 'N') Player.ammoStock[Player.weapon] = Player.ammo;
    G.wave = 100;
    Sound.play('matrix');
    if (!save.portal[Level.cur]) { save.portal[Level.cur] = 1; writeSave(); }
    if (G.checkpoint && G.checkpoint.stage === Level.cur) {
      G.checkpoint.matrix = true; G.checkpoint.anchors = Level.anchors.map(a => a.active);
      G.checkpoint.weapon = Player.weapon; G.checkpoint.ammo = Player.ammo;
    }
    toast('МИР СТАЛ КОДОМ', 2.4, '#7dff8e');
  }
  G.flash = t.t > 0.85 && t.t < 1.05 ? 0.5 : 0;
  if (t.t > 2.6) {
    G.mode = 'play'; G.trans = null; G.wipeR = 0;
    Player.invuln = 1.5;
    Sound.duck(false);
    Player.barrier = 2;
    toast('ДВОЙНОЙ ПРЫЖОК · ТРОЙНОЙ ОГОНЬ · ВОЛНА ИКС', 3, '#7dff8e');
  }
}
