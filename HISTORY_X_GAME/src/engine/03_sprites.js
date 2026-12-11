// ---------------------- СПРАЙТЫ (рисуются кодом) ----------------------
const SW = 32, SH = 52, SRY = 44;   // размер кадра, положение ступней внутри кадра
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function g2d(img) { const g = img.getContext('2d'); g.translate(0, SRY); return g; }
function drawAt(img, x, y) { DC.drawImage(img, Math.round(x - img.width / 2), Math.round(y - SRY)); }
function spDraw(img, x, y, flip) {
  if (flip) { DC.save(); DC.translate(Math.round(x), Math.round(y)); DC.scale(-1, 1); DC.drawImage(img, -img.width / 2, -SRY); DC.restore(); }
  else DC.drawImage(img, Math.round(x - img.width / 2), Math.round(y - SRY));
}
function bone(g, x1, y1, x2, y2, t, col, hi) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.max(1, Math.hypot(dx, dy)), nx = -dy / len, ny = dx / len;
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(x1 + nx * t / 2, y1 + ny * t / 2); g.lineTo(x2 + nx * t / 2, y2 + ny * t / 2);
  g.lineTo(x2 - nx * t / 2, y2 - ny * t / 2); g.lineTo(x1 - nx * t / 2, y1 - ny * t / 2);
  g.closePath(); g.fill();
  if (hi) { g.fillStyle = hi; g.fillRect(Math.round((x1 + x2) / 2 - 1), Math.round((y1 + y2) / 2 - 1), 2, 2); }
}
function segPx(x0, y0, x1, y1, w, col) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.max(Math.abs(dx), Math.abs(dy), 1);
  DC.fillStyle = col; const hw = w / 2;
  for (let i = 0; i <= d; i++) DC.fillRect(Math.round(x0 + dx * i / d - hw), Math.round(y0 + dy * i / d - hw), Math.max(1, w), Math.max(1, w));
}
function gunSp(g, bx, by, ang, ox, oy, scale, P, kind) {
  const dx = Math.cos(ang), dy = Math.sin(ang), px = -dy, py = dx, X = bx + dx * scale, Y = by + dy * scale;
  const quad = (a, b, c, d, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fill(); };
  if (kind === 'F') {
    quad([bx - px * 2.6, by - py * 2.6], [X - px * 2.6, Y - py * 2.6], [X + dx * 8 + px * 2.6, Y + dy * 8 + py * 2.6], [bx + dx * 8 + px * 2.6, by + dy * 8 + py * 2.6], P.gunDk);
    quad([bx - px * 1.8, by - py * 1.8 - 0.5], [X - px * 1.8, Y - py * 1.8 - 0.5], [X + dx * 5 + px * 1.8, Y + dy * 5 + py * 1.8 - 0.5], [bx + dx * 5 + px * 1.8, by + dy * 5 + py * 1.8 - 0.5], P.gun);
    return { tx: X + dx * 8, ty: Y + dy * 8 };
  }
  if (kind === 'L') {
    quad([bx - px * 2.2, by - py * 2.2], [X - px * 2.2, Y - py * 2.2], [X + dx * 7 + px * 2.2, Y + dy * 7 + py * 2.2], [bx + dx * 7 + px * 2.2, by + dy * 7 + py * 2.2], P.gunDk);
    g.fillStyle = P.eb; g.fillRect(Math.round(bx + dx * 3 - 1), Math.round(by + dy * 3 - 1), 2, 2);
    g.fillStyle = P.white; g.fillRect(Math.round(X + dx * 7), Math.round(Y + dy * 7), 1, 1);
    return { tx: X + dx * 7, ty: Y + dy * 7 };
  }
  quad([bx - px * 2, by - py * 2], [X - px * 2, Y - py * 2], [X + dx * 6 + px * 2, Y + dy * 6 + py * 2], [bx + dx * 6 + px * 2, by + dy * 6 + py * 2], P.gunDk);
  quad([bx - px * 1.2, by - py * 1.2 - 0.5], [X - px * 1.2, Y - py * 1.2 - 0.5], [X + dx * 5 + px * 1.2, Y + dy * 5 + py * 1.2 - 0.5], [bx + dx * 5 + px * 1.2, by + dy * 5 + py * 1.2 - 0.5], P.gun);
  if (kind === 'M' || kind === 'X') { g.fillStyle = P.gun; g.fillRect(Math.round(bx + dx * 1 - px * 1), Math.round(by + dy * 1 - py * 1), 2, 2); }
  g.fillStyle = P.gunDk;
  g.fillRect(Math.round(ox - 1), Math.round(oy - 1), 2, 2);   // спусковая скоба
  if (kind === 'S') { g.fillStyle = P.metalHi; g.fillRect(Math.round(bx + dx * 2 - 1), Math.round(by + dy * 2 - 3), 2, 1); }
  return { tx: X + dx * 6, ty: Y + dy * 6 };
}
// Единая геометрия прицела: спрайт пушки и траектория пули совпадают.
const AIM_ANG = { f: 0, u: -Math.PI / 2, du: -Math.PI / 4, dd: Math.PI / 4, ddown: Math.PI / 2 };
const HERO_ORDER = ['aim:f', 'aim:u', 'aim:du', 'aim:dd', 'aim:ddown', 'wk:0', 'wk:1', 'wk:2', 'wk:3', 'jmp', 'hc', 'up', 'die'];

const Sprites = {
  hero: {}, eSoldier: {}, eAgent: {}, eTank: {}, eTurret: {}, eDrone: {}, eBoss: {}, eRunner: {}, eMira: {},
  item: {}, cat: {}, misc: {},

  drawHero(g, o) {
    const P = o.pal;
    const pose = o.pose || 'stand', aim = o.aim || 'f', wkind = o.weapon || 'N';
    const crouch = pose === 'crouch', faceUp = pose === 'up';
    const B = faceUp ? null : { x: 4, y: -1, ax: 9 };
    // ноги
    let lf, lr, rf, rr2;
    if (pose === 'jmp') { lf = { x: 1, y: -6 }; lr = { x: -2, y: -10 }; rf = { x: 6, y: -4 }; rr2 = { x: 3, y: -8 }; }
    else if (crouch) { lf = { x: -1, y: 0 }; lr = { x: -5, y: -1 }; rf = { x: 9, y: 0 }; rr2 = { x: 5, y: -1 }; }
    else if (pose === 'die') { lf = { x: -1, y: 0 }; lr = { x: -5, y: 0 }; rf = { x: 9, y: 0 }; rr2 = { x: 10, y: -1 }; }
    else if (pose === 'walk') {
      const f = o.f | 0;
      const t = [[-3, 3, 0], [-4, 2, -2], [3, -3, 0], [4, -2, 2]][f];
      lf = { x: -1 + t[0], y: 0 }; lr = { x: -3 + t[1], y: 0 }; rf = { x: 5 + t[2], y: 0 }; rr2 = { x: 8, y: 0 };
    } else { lf = { x: -1, y: 0 }; lr = { x: 1, y: 0 }; rf = { x: 5, y: 0 }; rr2 = { x: 8, y: 0 }; }
    bone(g, 2, -10, lr.x, lr.y - 4, 3.6, P.pants, null); bone(g, lr.x, lr.y - 4, lf.x, lf.y - 1, 3, P.pantsHi, null);
    g.fillStyle = P.shoe; g.fillRect(Math.round(lf.x - 2), Math.round(lf.y - 2), 5, 2); g.fillRect(Math.round(rf.x - 2), Math.round(rf.y - 2), 5, 2);
    // корпус
    const hipY = crouch ? -5 : -10, shY = crouch ? -11 : -19, hy = crouch ? -15 : -23;
    g.fillStyle = P.shirt; g.fillRect(1, shY, 6, hipY - shY + 3);
    g.fillStyle = P.shirtSh; g.fillRect(1, shY, 2, hipY - shY + 2);
    g.fillStyle = P.jacket; g.fillRect(-1, shY - 1, 3, hipY - shY + 4); g.fillRect(6, shY - 1, 3, hipY - shY + 4);
    g.fillStyle = P.jacketHi;
    g.beginPath(); g.moveTo(1, shY); g.lineTo(3, shY + 4); g.lineTo(1, shY + 5); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(7, shY); g.lineTo(5, shY + 4); g.lineTo(7, shY + 5); g.closePath(); g.fill();
    g.fillStyle = P.shirt; g.fillRect(3, shY + 1, 3, 3);   // открытый ворот
    // вторая нога (передняя)
    bone(g, 4, -10, rr2.x, rr2.y - 4, 3.8, P.pants, null); bone(g, rr2.x, rr2.y - 4, rf.x, rf.y - 1, 3.2, P.pants, null);
    g.fillStyle = P.shoe; g.fillRect(Math.round(rf.x - 2), Math.round(rf.y - 2), 5, 2);
    // Голова. Югатн и БРОцкий различаются силуэтом, а не только цветом:
    // у обоих круглые очки, у Югатна — борода, у БРОцкого бороды нет.
    const look = o.look || 'yugatn';
    g.fillStyle = P.hair; g.fillRect(0, hy, 8, 2);
    g.fillStyle = P.hairHi; g.fillRect(1, hy + 1, 5, 1);
    g.fillStyle = P.skin; g.fillRect(1, hy + 2, 7, 4); g.fillRect(7, hy + 3, 2, 1);
    g.fillStyle = P.skinSh; g.fillRect(1, hy + 5, 7, 1);
    if (look === 'yugatn') {
      g.fillStyle = P.beard; g.fillRect(1, hy + 4, 3, 3); g.fillRect(2, hy + 6, 2, 2);
      g.fillRect(6, hy + 5, 3, 2); g.fillRect(3, hy + 7, 5, 1);
    } else if (look === 'brotsky') {
      // Чистое лицо: только рот и лёгкая тень подбородка.
      g.fillStyle = P.skinSh; g.fillRect(5, hy + 5, 3, 1);
      g.fillStyle = P.beard; g.fillRect(6, hy + 6, 2, 1);
    } else {
      g.fillStyle = P.beard; g.fillRect(1, hy + 4, 3, 3); g.fillRect(2, hy + 6, 2, 2);
    }
    if (faceUp) {
      g.fillStyle = P.hair; g.fillRect(1, hy + 1, 7, 3);
    } else if (look === 'yugatn' || look === 'brotsky') {
      // Два круглых стекла в пиксельной оправе.
      pcircle(g, 2, hy + 3, 2, P.lens);
      pcircle(g, 6, hy + 3, 2, P.lens);
      g.fillStyle = P.lens; g.fillRect(4, hy + 2, 1, 1);
      g.fillStyle = P.glint; g.fillRect(2, hy + 2, 1, 1); g.fillRect(6, hy + 2, 1, 1);
      g.fillStyle = P.hair; g.fillRect(0, hy + 3, 1, 1);
    } else {
      g.fillStyle = P.lens; g.fillRect(3, hy + 2, 3, 2); g.fillRect(4, hy + 1, 2, 1); g.fillRect(4, hy + 4, 2, 1);
      g.fillStyle = P.glint; g.fillRect(5, hy + 2, 1, 1);
      g.fillStyle = P.hair; g.fillRect(0, hy + 3, 2, 1);
    }
    // руки и пушка
    const sh = { x: 4, y: shY + 1 };
    let gy, gg;
    if (faceUp) {
      const hx = 5, hhy = hy - 6, ex = 9, ey = hy + 1;
      if (wkind !== '0') {
        g.fillStyle = P.gunDk; g.fillRect(hx - 2, hhy - 4, 4, 6);
        g.fillStyle = P.gun; g.fillRect(hx - 1, hhy - 3, 2, 5);
      }
      g.fillStyle = P.skin; g.fillRect(hx - 1, hhy + 1, 3, 2);
      bone(g, 6, shY + 1, ex, ey, 3, P.jacket, null);
      g.fillStyle = P.skin; g.fillRect(ex - 1, hhy + 1, 3, 2);
      return wkind === '0' ? null : { tx: hx, ty: hhy - 4 };
    }
    const ang = AIM_ANG[aim] !== undefined ? AIM_ANG[aim] : 0;
    if (aim === 'ddown') {
      gy = { x: 2, y: -2 };
      bone(g, sh.x - 1, sh.y + 1, 3, 1, 3, P.jacket, null);
      bone(g, sh.x + 2, sh.y + 1, 1, -1, 3, P.jacket, null);
      gg = wkind === '0' ? null : gunSp(g, 2, -1, Math.PI / 2, 1, 0, 2.5, P, wkind);
    } else {
      let gx, gyY;
      if (aim === 'u') { gx = 3; gyY = hy - 5; } else if (aim === 'du') { gx = 10; gyY = hy - 3; } else if (aim === 'dd') { gx = 10; gyY = hipY; }
      else { gx = B.ax + 6; gyY = hipY - 2; }
      const ex = aim === 'u' ? 8 : aim === 'du' ? 8 : aim === 'dd' ? 10 : B.ax + 1;
      const ey = aim === 'u' ? hy : aim === 'du' ? hy + 3 : aim === 'dd' ? hipY + 5 : hipY + 4;
      bone(g, sh.x + 2, sh.y + 1, ex, ey - 1, 3, P.jacket, null);
      bone(g, ex, ey - 1, gx, gyY, 2.6, P.skin, null);
      bone(g, sh.x - 1, sh.y + 2, (sh.x + gx) / 2 - 1, (sh.y + gyY) / 2 + 2, 3, P.jacket, null);
      bone(g, (sh.x + gx) / 2 - 1, (sh.y + gyY) / 2 + 2, gx - 1, gyY + 1, 2.4, P.skin, null);
      gy = { x: gx, y: gyY };
      gg = wkind === '0' ? null : gunSp(g, gx, gyY, ang, 0, 2, 2.5, P, wkind);
    }
    return gg;   // кончик дула в локальных координатах
  },

  buildHero() {
    const sets = [
      ['N', PN, 'yugatn'], ['M', PH, 'yugatn'], ['F', PF, 'yugatn'], ['B', PB, 'yugatn'],
      ['R', PBR, 'brotsky'], ['S', PBM, 'brotsky'], ['T', PBF, 'brotsky'], ['U', PBB, 'brotsky'],
      ['Z', PZ, 'zelenin'],
    ];
    for (const palN of sets) {
      const P = palN[1], key = palN[0], look = palN[2];
      for (const w of Object.keys(WEAPONS).concat(['0'])) {
        const frames = {}, muzzles = {};
        for (const aid of ['f', 'u', 'du', 'dd', 'ddown']) {
          const img = mkCanvas(SW, SH), g = g2d(img);
          const mu = this.drawHero(g, { pal: P, look, pose: 'stand', aim: aid, weapon: w });
          frames['aim:' + aid] = img; muzzles['aim:' + aid] = mu ? { x: mu.tx, y: mu.ty } : null;
        }
        for (let f = 0; f < 4; f++) {
          const img = mkCanvas(SW, SH), g = g2d(img);
          const mu = this.drawHero(g, { pal: P, look, pose: 'walk', f, aim: 'f', weapon: w });
          frames['wk:' + f] = img; muzzles['wk:' + f] = mu ? { x: mu.tx, y: mu.ty } : null;
        }
        for (const ps of ['crouch', 'up', 'die']) {
          const img = mkCanvas(SW, SH), g = g2d(img);
          const mu = this.drawHero(g, { pal: P, look, pose: ps, aim: 'f', weapon: w });
          frames[ps] = img;
          muzzles[ps] = mu ? { x: mu.tx, y: mu.ty } : { x: 10, y: -6 };
        }
        // В прыжке корпус и ноги остаются «jmp», но руки и ствол
        // поворачиваются так же, как на земле. Раньше здесь всегда
        // рисовалась горизонтальная пушка, хотя пуля летела вверх/вниз.
        for (const aid of ['f', 'u', 'du', 'dd', 'ddown']) {
          const img = mkCanvas(SW, SH), g = g2d(img);
          const mu = this.drawHero(g, { pal: P, look, pose: 'jmp', aim: aid, weapon: w });
          frames['jmp:' + aid] = img;
          muzzles['jmp:' + aid] = mu ? { x: mu.tx, y: mu.ty } : { x: 10, y: -6 };
        }
        // обратная совместимость со старыми вызовами
        frames.jmp = frames['jmp:f'];
        muzzles.jmp = muzzles['jmp:f'];
        this.hero[key + ':' + w] = { f: frames, m: muzzles };
      }
    }
  },
  heroFrame(palKey, weapon) { return this.hero[palKey + ':' + weapon] || this.hero['N:N']; },

  soldier(g, P, pose, f) {
    const lean = pose === 'die' ? 0 : 1;
    if (pose === 'die') {
      bone(g, 2, -4, 10, -4, 4, P.sUni, null); bone(g, 8, -4, 13, -2, 3, P.sUniDk, null);
      g.fillStyle = P.sHelm; g.fillRect(-2, -8, 6, 5);
      g.fillStyle = P.sVisor; g.fillRect(2, -6, 4, 2);
      g.fillStyle = P.sBoot; g.fillRect(-2, -2, 5, 2); g.fillRect(10, -1, 4, 1);
      bone(g, 4, -5, 0, -1, 3, P.sUniDk, null);
      g.fillStyle = P.gun; g.fillRect(-7, -2, 6, 2);
      return;
    }
    const tk = [[-2, 2], [0, 0], [2, -2], [0, 0]][f | 0];
    bone(g, 2, -10, 2 + tk[0], -1, 3.6, P.sUniDk, null);
    bone(g, 4, -10, 4 + tk[1], -1, 3.6, P.sUni, null);
    g.fillStyle = P.sBoot; g.fillRect(tk[0] - 1, -2, 5, 2); g.fillRect(tk[1] + 1, -2, 5, 2);
    g.fillStyle = P.sUni; g.fillRect(-1, -19, 7, 10);
    g.fillStyle = P.sUniDk; g.fillRect(-1, -19, 2, 10);
    g.fillStyle = P.gun; g.fillRect(0, -12, 1, 2); g.fillRect(3, -12, 1, 2);   // патронташ
    g.fillStyle = P.sSkin; g.fillRect(0, -23, 6, 4);
    g.fillStyle = P.sHelm; g.fillRect(-1, -26, 8, 4);
    g.fillStyle = P.sVisor; g.fillRect(1, -24, 7, 2);
    g.fillStyle = P.sVisorHi; g.fillRect(5, -24, 1, 1);
    if (pose === 'aim') {
      const mu = gunSp(g, 9, -14, 0, 7, -12, 2, P, 'N');
      bone(g, 5, -18, 8, -15, 3, P.sUni, null); bone(g, 8, -15, 9, -14, 2.4, P.sSkin, null);
      return mu;
    }
    if (pose === 'aimup') {
      const mu = gunSp(g, 6, -29, -Math.PI / 2, 4, -26, 2, P, 'N');
      bone(g, 5, -18, 6, -24, 3, P.sUni, null); bone(g, 6, -24, 6, -27, 2.4, P.sSkin, null);
      return mu;
    }
    bone(g, -1, -18, -3, -10, 3, P.sUniDk, null);
    bone(g, 6, -18, 9, -11, 3, P.sUni, null);
    g.fillStyle = P.sSkin; g.fillRect(8, -12, 3, 3);
    return null;
  },
  agent(g, P, f) {
    const ph = f | 0;
    bone(g, 1, -11, -1 + (ph === 1 ? 2 : 0), -1, 4, P.agSuit, null);
    bone(g, 4, -11, 4 + (ph === 2 ? 3 : 0), -1, 4, P.agSuit, null);
    g.fillStyle = P.black; g.fillRect(-4 + (ph === 1 ? 2 : 0), -2, 6, 2); g.fillRect(3 + (ph === 2 ? 3 : 0), -2, 6, 2);
    g.fillStyle = P.agSuit; g.fillRect(-2, -22, 8, 12);
    g.fillStyle = P.agShirt; g.fillRect(0, -21, 4, 8);
    g.fillStyle = P.agTie; g.fillRect(1, -20, 2, 7);
    g.fillStyle = P.agSuit; g.fillRect(-2, -20, 3, 3); g.fillRect(4, -20, 2, 3);
    g.fillStyle = P.agSkin; g.fillRect(-1, -28, 7, 7);
    g.fillStyle = P.agHair; g.fillRect(-2, -31, 9, 4); g.fillRect(-2, -27, 2, 2);
    g.fillStyle = P.agGlass; g.fillRect(1, -27, 6, 2);
    bone(g, 5, -20, 9, -12, 3.5, P.agSuit, null);
    return gunSp(g, 12, -16, 0, 9, -13, 2, P, 'N');
  },
  runner(g, P, f) {
    const ph = f | 0, o = [0, 1, 0, -1][ph];
    bone(g, 0, -7, -3 + o, -1, 3, P.agSuit, null);
    bone(g, 2, -7, 5 - o, -1, 3, P.agSuit, null);
    g.fillStyle = P.black; g.fillRect(-6 + o, -2, 6, 2); g.fillRect(3 - o, -2, 6, 2);
    g.fillStyle = P.agSuit; g.fillRect(-3, -15, 8, 9);
    g.fillStyle = P.agShirt; g.fillRect(-1, -14, 4, 5);
    g.fillStyle = P.agTie; g.fillRect(0, -13, 2, 4);
    g.fillStyle = P.agSkin; g.fillRect(-2, -21, 6, 7);
    g.fillStyle = P.agGlass; g.fillRect(0, -19, 5, 2);
    g.fillStyle = P.agHair; g.fillRect(-3, -23, 7, 2);
    bone(g, 5, -13, 10, -10, 3, P.agSuit, null);
    g.fillStyle = P.agSkin; g.fillRect(9, -11, 3, 2);
    const kx = 13, ky = -12 + (ph % 2);
    bone(g, 10, -10, kx, ky, 1.4, P.metalHi, null);
    bone(g, kx, ky, kx + 2, ky + 3, 1.4, P.metalHi, null);
    return { x: kx + 2, y: ky + 3 };
  },
  tank(g, P, f) {
    const ph = f | 0, cx = 4;
    g.fillStyle = P.metalDk2; g.fillRect(-5, -2, 18, 2);
    g.fillStyle = P.metalDk; g.fillRect(-3, -7, 14, 6);
    g.fillStyle = P.metal; g.fillRect(-2, -12, 12, 7);
    g.fillStyle = P.metalHi; g.fillRect(-2, -12, 12, 1);
    g.fillStyle = P.metalDk; g.fillRect(0, -13, 8, 2);
    for (let i = -3; i < 13; i += 3) { g.fillStyle = (i % 2 ? P.black : P.metalDk2); g.fillRect(i, -3, 2, 3); }
    g.fillStyle = P.metalDk2;
    for (let i = -3; i < 13; i += 3) if (ph === 1 && i % 2) g.fillRect(i, -1, 2, 2);
    g.save(); g.translate(8, -12); g.rotate(0); g.fillStyle = P.metalDk; g.fillRect(0, -2, 14, 3); g.restore();
    g.fillStyle = P.metalDk; g.fillRect(6, -15, 5, 3);
    g.fillStyle = P.red; g.fillRect(7, -17, 2, 2);
    g.fillStyle = ph ? P.yellow : P.metalHi; g.fillRect(7, -17, 2, 1);
    if (ph === 0) { g.fillStyle = P.red; g.fillRect(-2, -10, 1, 1); }
  },
  turret(g, P, f) {
    g.fillStyle = P.metalDk; g.fillRect(-3, -2, 10, 2);
    g.fillStyle = P.metal; g.fillRect(-2, -5, 8, 4);
    g.fillStyle = P.metalHi; g.fillRect(-2, -5, 8, 1);
    g.fillStyle = P.red; g.fillRect(0, -9, 4, 3);
    g.fillStyle = f ? P.yellow : P.redDk; g.fillRect(1, -8, 2, 2);
    return { x: 10, y: -8 };
  },
  drone(g, P, f) {
    const ph = f | 0;
    g.fillStyle = P.metalDk; g.fillRect(-4, -3, 10, 4); g.fillRect(-3, -5, 8, 1); g.fillRect(-3, 2, 8, 1);
    g.fillStyle = P.metalHi; g.fillRect(-4, -3, 10, 1);
    g.fillStyle = P.red; g.fillRect(-1, -2, 4, 2);
    g.fillStyle = ph ? P.yellow : P.redDk; g.fillRect(0, -2, 2, 2);
    g.fillStyle = P.metalDk;
    if (ph) { g.fillRect(-10, -7, 6, 1); g.fillRect(6, -7, 6, 1); g.fillRect(-10, -7, 1, 4); g.fillRect(11, -7, 1, 4); }
    else { g.fillRect(-10, -6, 6, 1); g.fillRect(6, -5, 6, 1); g.fillRect(-10, -6, 1, 3); g.fillRect(11, -5, 1, 3); }
  },
  boss(g, P, f, big) {
    const ph = f | 0, s = big ? 1.5 : 1;
    g.save(); g.scale(s, s);
    // многоугольный «Конструкт»
    g.fillStyle = P.metalDk;
    g.beginPath(); g.moveTo(-14, 0); g.lineTo(-18, -18); g.lineTo(-10, -33); g.lineTo(6, -36); g.lineTo(15, -24); g.lineTo(13, -4); g.closePath(); g.fill();
    g.fillStyle = P.metal; g.fillRect(-12, -27, 22, 3); g.fillRect(-15, -17, 27, 2); g.fillRect(-9, -8, 15, 2);
    g.fillStyle = P.metalHi; g.fillRect(-10, -32, 14, 1);
    g.fillStyle = P.metalDk2; g.fillRect(-2, -33, 4, 29); g.fillRect(-12, -20, 20, 3);
    // незамкнутый контур — символ Лабиринта
    g.strokeStyle = P.eb; g.lineWidth = 2; g.beginPath(); g.arc(0, -18, 9, 0.3, Math.PI * 2 - 0.6); g.stroke();
    g.beginPath(); g.arc(0, -18, 6, Math.PI, 4.4); g.stroke();
    // глаз
    g.fillStyle = ph ? P.ebHi : P.eb; g.fillRect(-3, -20, 6, 3);
    g.fillStyle = P.white; g.fillRect(-1, -20, 2, 3);
    // орудия
    g.fillStyle = P.metalDk; g.fillRect(-19, -14, 4, 6); g.fillRect(13, -12, 4, 6);
    g.fillStyle = P.red; g.fillRect(-19, -14, 4, 1); g.fillRect(13, -12, 4, 1);
    g.restore();
  },
  mira(g, P, f) {
    const ph = f | 0;
    bone(g, 1, -8, 0, -1, 3, P.agSuit, null); bone(g, 4, -8, 4, -1, 3, P.agSuit, null);
    g.fillStyle = P.agSuit; g.fillRect(-2, -16, 8, 9);
    g.fillStyle = P.eb; g.fillRect(-1, -15, 6, 1);
    g.fillStyle = P.skin; g.fillRect(-1, -24, 7, 8);
    g.fillStyle = P.black; g.fillRect(-3, -27, 10, 4); g.fillRect(-3, -23, 2, 7);
    g.fillStyle = P.black; g.fillRect(5, -23 + (ph ? 1 : 0), 2, 5);
    g.fillStyle = P.skin; g.fillRect(-1, -22, 1, 1); g.fillRect(5, -22, 1, 1);
    g.fillStyle = P.heart; g.fillRect(2, -13, 2, 2);
    g.fillStyle = P.black; g.fillRect(-3, -2, 5, 2); g.fillRect(2, -2, 5, 2);
  },
  drawCat(g, P, f) {
    const ph = f | 0;
    g.fillStyle = P.cat; g.fillRect(-4, -5, 8, 4); g.fillRect(-5, -3, 2, 2);
    g.fillStyle = P.cat; g.fillRect(2, -8, 5, 5);
    g.fillStyle = P.cat; g.fillRect(2, -10, 2, 2); g.fillRect(5, -10, 2, 2);   // уши
    if (ph) { g.fillStyle = P.catEye; g.fillRect(4, -7, 1, 1); g.fillRect(6, -7, 1, 1); }
    else { g.fillStyle = P.catEye; g.fillRect(4, -6, 2, 1); }
    g.fillStyle = P.cat; g.fillRect(-8, -6 - (ph ? 1 : 0), 4, 1); g.fillRect(-7, -7 - (ph ? 1 : 0), 1, 2);
    g.fillStyle = P.black; g.fillRect(-3, -1, 2, 1); g.fillRect(3, -1, 2, 1);
  },
  k(g, P, f) { g.fillStyle = P.gold; g.fillRect(-1, -4, 3, 3); g.fillRect(-1, -1, 2, 1); g.fillRect(-3, -5, 4, 2); g.fillStyle = P.goldDk; g.fillRect(0, -4, 1, 2); },
  h(g, P, f) { g.fillStyle = P.heart; g.fillRect(-2, -5, 5, 4); g.fillRect(-3, -4, 7, 2); g.fillStyle = P.white; g.fillRect(-2, -5, 1, 1); g.fillStyle = P.heartDk; g.fillRect(2, -2, 1, 1); },
  g(g, P, f) { g.fillStyle = P.metalDk; g.fillRect(-3, -7, 6, 7); g.fillStyle = P.metal; g.fillRect(-2, -6, 4, 5); g.fillStyle = f ? P.yellow : P.red; g.fillRect(-1, -5, 2, 2); g.fillStyle = P.metalDk; g.fillRect(-2, -9, 4, 2); },
  portal(g, P, f) {
    const ph = f | 0;
    g.fillStyle = P.matrix || P.eb;
    for (let r = 0; r < 26; r += 2) {
      const y = -r, cx = Math.round(Math.sin(r * 0.42 + ph * 0.8) * 6 * (1 - r / 40));
      g.fillRect(cx - 1, y, 2, 2);
      g.fillStyle = P.ebHi; g.fillRect(cx - 2, y, 1, 1); g.fillStyle = P.matrix || P.eb;
    }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + ph * 0.4; g.fillStyle = P.ebHi; g.fillRect(Math.round(Math.cos(a) * 12), Math.round(-13 + Math.sin(a) * 12), 1, 1); }
    g.fillStyle = P.matrix || P.eb;
    g.beginPath(); g.ellipse(0, 0, 14, 4, 0, 0, Math.PI * 2); g.fill();
  },
  boomerang(g, P, f) {
    const a = f * 0.9; g.save(); g.translate(0, 0); g.rotate(a);
    g.fillStyle = P.eb; g.fillRect(-6, -1, 12, 2); g.fillStyle = P.ebHi; g.fillRect(-6, -1, 3, 2); g.fillRect(3, -3, 2, 6);
    g.restore();
  },

  buildAll() {
    this.buildHero();
    const mk = (fn, pals) => {
      const out = {};
      for (const [k, P] of pals) { out[k] = []; for (let f = 0; f < 4; f++) { const img = mkCanvas(SW + 16, SH + 4), g = g2d(img); fn.call(this, g, P, 'walk', f); out[k].push(img); } }
      return out;
    };
    const baseSets = [['N', PN], ['M', PM], ['F', PF], ['B', PB], ['A', PA]];
    this.eSoldier = {}; this.eSoldierAim = {}; this.eSoldierUp = {};
    for (const [k, P] of baseSets) {
      this.eSoldier[k] = []; this.eSoldierAim[k] = []; this.eSoldierUp[k] = [];
      for (let f = 0; f < 4; f++) {
        let img = mkCanvas(SW, SH); this.soldier(g2d(img), P, 'walk', f); this.eSoldier[k].push(img);
        img = mkCanvas(SW, SH); this.soldier(g2d(img), P, 'aim', 0); this.eSoldierAim[k].push(img);
        img = mkCanvas(SW, SH); this.soldier(g2d(img), P, 'aimup', 0); this.eSoldierUp[k].push(img);
      }
    }
    this.eAgent = {}; for (const [k, P] of baseSets) { this.eAgent[k] = []; for (let f = 0; f < 4; f++) { const img = mkCanvas(SW, SH); this.agent(g2d(img), P, f); this.eAgent[k].push(img); } }
    this.eRunner = {}; for (const [k, P] of baseSets) { this.eRunner[k] = []; for (let f = 0; f < 4; f++) { const img = mkCanvas(SW, SH); this.runner(g2d(img), P, f); this.eRunner[k].push(img); } }
    this.eTank = {}; for (const [k, P] of baseSets) { this.eTank[k] = []; for (let f = 0; f < 2; f++) { const img = mkCanvas(SW + 16, SH); const g = g2d(img); g.translate(10, 0); this.tank(g, P, f); this.eTank[k].push(img); } }
    this.eTurret = {}; for (const [k, P] of baseSets) { this.eTurret[k] = []; for (let f = 0; f < 2; f++) { const img = mkCanvas(SW, SH); this.turret(g2d(img), P, f); this.eTurret[k].push(img); } }
    this.eDrone = {}; for (const [k, P] of baseSets) { this.eDrone[k] = []; for (let f = 0; f < 2; f++) { const img = mkCanvas(SW + 12, SH); const g = g2d(img); g.translate(12, 2); this.drone(g, P, f); this.eDrone[k].push(img); } }
    this.eBoss = {}; for (const [k, P] of baseSets) { this.eBoss[k] = []; for (let f = 0; f < 2; f++) { const img = mkCanvas(SW * 2, SH * 2); const g = img.getContext('2d'); g.translate(28, 52); this.boss(g, P, f, false); this.eBoss[k].push(img); } }
    this.eMira = {}; for (const [k, P] of baseSets) { this.eMira[k] = []; for (let f = 0; f < 2; f++) { const img = mkCanvas(SW, SH); this.mira(g2d(img), P, f); this.eMira[k].push(img); } }
    this.cat = {}; for (const [k, P] of [['N', PN], ['M', PM]]) { this.cat[k] = []; for (let f = 0; f < 2; f++) { const img = mkCanvas(SW, SH); this.drawCat(g2d(img), P, f); this.cat[k].push(img); } }
    this.item = {};
    for (const kind of ['k', 'h', 'g']) {
      this.item[kind] = {};
      for (const [k, P] of [['N', PN], ['M', PM]]) { this.item[kind][k] = []; for (let f = 0; f < 2; f++) { const img = mkCanvas(SW, SH); this[kind](g2d(img), P, f); this.item[kind][k].push(img); } }
    }
    this.misc.portal = []; for (let f = 0; f < 3; f++) { const img = mkCanvas(40, SRY + 4); this.portal(g2d(img), PN, f); this.misc.portal.push(img); }
    this.misc.portalM = []; for (let f = 0; f < 3; f++) { const img = mkCanvas(40, SRY + 4); this.portal(g2d(img), PM, f); this.misc.portalM.push(img); }
    this.misc.boom = []; for (let f = 0; f < 3; f++) { const img = mkCanvas(SW, SH); this.boomerang(g2d(img), PM, f); this.misc.boom.push(img); }
    // фон: звёздное небо / экран Матрицы
    this.star = mkCanvas(480, H + 96); this.starM = mkCanvas(480, H + 96);
    const g = this.star.getContext('2d'), g2 = this.starM.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 480, H + 96);
    g2.fillStyle = '#000'; g2.fillRect(0, 0, 480, H + 96);
    let sd = 777;
    const rr2 = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < 240; i++) {
      const x = Math.floor(rr2() * 480), y = Math.floor(rr2() * (H + 96));
      const c = rr2() < 0.15 ? '#7c86a8' : rr2() < 0.5 ? '#3b4054' : '#1d2030';
      g.fillStyle = c; g.fillRect(x, y, 1, 1);
      g2.fillStyle = rr2() < 0.3 ? '#0a3a18' : '#06230f'; g2.fillRect(x, y, 1, 1);
    }
    // луна
    pcircle(g, 384, 46, 16, '#161822'); pcircle(g, 379, 41, 15, '#1d202c'); pcircle(g, 375, 38, 12, '#242838');
    pcircle(g2, 384, 46, 16, '#06130a'); pcircle(g2, 379, 41, 15, '#082a12'); pcircle(g2, 375, 38, 12, '#0a3a18');
    // глаза-наблюдатели в Матрице
    g2.fillStyle = '#0a3a18';
    for (let i = 0; i < 8; i++) { const x = 20 + rr2() * 440, y = 30 + rr2() * 120; g2.fillRect(x - 5, y, 11, 1); g2.fillRect(x - 3, y - 1, 7, 1); g2.fillRect(x - 3, y + 1, 7, 1); g2.fillStyle = '#1f8c3e'; g2.fillRect(x, y - 1, 1, 3); g2.fillStyle = '#0a3a18'; }
  },
};

// ---------------------- ОРУЖИЕ ----------------------
const WEAPONS = {
  N: { rate: 0.22, speed: 210, dmg: 1, spread: 0, color: 'gun', name: 'Пистолет', desc: 'обычный, зато бесконечный' },
  S: { rate: 0.1, speed: 260, dmg: 1, spread: 3, color: 'metalHi', name: 'Скорострел', desc: 'шьёт трассирующими очередями' },
  L: { rate: 0.055, speed: 330, dmg: 1, spread: 0, color: 'eb', name: 'Лазер', desc: 'луч пробивает всех насквозь' },
  F: { rate: 0.5, speed: 240, dmg: 1, spread: 1, color: 'orange', name: 'Огонь', desc: 'пламя поджигает и проходит сквозь' },
  M: { rate: 0.8, speed: 200, dmg: 2, spread: 0, color: 'metalHi', name: 'Дроид', desc: 'сам находит цель за спиной' },
  X: { rate: 0.95, speed: 170, dmg: 3, spread: 0, color: 'ebHi', name: 'Икс', desc: 'синий дрелл пробивает броню' },
};
const DROP_W = ['S', 'S', 'L', 'F', 'M', 'X'];
