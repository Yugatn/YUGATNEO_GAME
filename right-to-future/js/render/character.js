/* character.js — отрисовка героя: спрайт для улицы/комнат и скелет для упражнений.
 * Всё берётся из объекта «look» (разрешённая внешность), поэтому одежда, обувь и причёска
 * одинаково выглядят на улице, в комнатах, в упражнениях и в окне настройки. */
(function () {
  'use strict';
  var RTF = window.RTF, U = RTF.util, D = RTF.draw, shade = U.shade, lerp = U.lerp;
  var WD = RTF.wardrobe;

  /* ---------- внешность → «look» ---------- */
  function skinColor(id) { var s = WD.skins.filter(function (a) { return a.id === id; })[0]; return (s || WD.skins[1]).color; }
  function look(a, ctx) {
    a = a || RTF.save.appearance; ctx = ctx || {};
    var age = ctx.age != null ? ctx.age : (RTF.S.level ? RTF.S.level.age : 18);
    var idx = ctx.n != null ? ctx.n : RTF.S.n, total = Math.max(1, RTF.registry.levels.length);
    var auto = WD.chapterTones[Math.min(9, Math.floor((idx || 0) * 10 / total))];
    var skin = skinColor(a.skin);
    return {
      skin: skin, skinDark: shade(skin, -.12), hairStyle: a.hairStyle, hair: a.hairColor,
      top: a.top, topColor: a.topColor === 'auto' ? auto : a.topColor,
      bottom: a.bottom, bottomColor: a.bottomColor, shoes: a.shoes, shoesColor: a.shoesColor,
      bag: a.bag === 'on' || (a.bag === 'auto' && age < 22), hat: a.hat, hatColor: a.hatColor, glasses: !!a.glasses
    };
  }
  var NPC_SKIN = ['#d4a384', '#b98b6f', '#dcb597'], NPC_TOP = ['#9a6650', '#6f748d', '#8c8060'];
  function npcLook(variant) {
    variant = variant || 0;
    return { skin: NPC_SKIN[variant % 3], skinDark: shade(NPC_SKIN[variant % 3], -.12), hairStyle: variant === 1 ? 'long' : 'crop', hair: '#393536', top: 'jacket', topColor: NPC_TOP[variant % 3],
      bottom: 'trousers', bottomColor: '#3d3c48', shoes: 'sneakers', shoesColor: '#171e27', bag: false, hat: variant === 2 ? 'cap' : 'none', hatColor: '#4c4542', glasses: false };
  }

  /* ---------- спрайт (вид сбоку, начало координат — ступни) ---------- */
  function sprite(g, o) {
    var L = o.look, pose = o.flash > 0 ? 'hurt' : (o.pose || 'idle'), frame = ((Math.floor(o.frame || 0) % 4) + 4) % 4;
    var R = function (x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    var moving = pose === 'walk' || pose === 'run' || (pose === 'stealth' && o.moving);
    var stride = moving ? [0, 5, 0, -5][frame] * (pose === 'run' ? 1.5 : 1) : 0, bob = moving && frame % 2 ? 2 : 0, c = pose === 'stealth' ? 7 : 0;
    var jump = pose === 'jump', skin = L.skin, col = L.topColor, dark = shade(col, -.3), pc = L.bottomColor;
    g.save(); g.translate(Math.round(o.x), Math.round(o.y));
    if (o.shadow !== false) { g.fillStyle = '#14191988'; g.beginPath(); g.ellipse(0, 2, 19 * (o.scale || 1) / 1.2, 5, 0, 0, Math.PI * 2); g.fill(); }
    g.translate(0, -(o.z || 0)); g.scale((o.scale || 1.2) * (o.dir || 1), (o.scale || 1.2)); g.translate(0, bob + c);

    var legH = 12 - c / 2;
    // ноги / штаны
    [-11, 2].forEach(function (x0, i) {
      if (L.bottom === 'shorts') { R(x0, -13 - c, 8, 6, pc); R(x0 + 1, -7 - c, 6, legH - 6, skin); }
      else R(x0, -13 - c, 8, legH, pc);
      if (L.bottom === 'sport') R(x0 + (i ? 6 : 0), -13 - c, 2, legH, '#e8e6dc');
      if (L.bottom === 'jeans') { R(x0 + 3, -13 - c, 1, legH, shade(pc, .22)); R(x0, -13 - c, 8, 2, shade(pc, -.2)); }
      if (L.bottom === 'trousers') R(x0 + 2, -12 - c, 4, 8, shade(pc, .14));
    });
    // обувь
    [[-12 - stride, jump ? 5 : 0, -1], [3 + stride, jump ? 9 : 0, 1]].forEach(function (s) {
      var x = s[0], y = -3 - c - s[1], sc = L.shoesColor, sole = '#e8e6dc';
      switch (L.shoes) {
        case 'boots': R(x + 1, y - 5, 8, 6, sc); R(x, y, 11, 4, shade(sc, -.15)); R(x, y + 3, 11, 1, '#111'); R(x + 1, y - 5, 8, 1, shade(sc, .2)); break;
        case 'canvas': R(x, y, 10, 4, sc); R(x + 7, y, 3, 4, '#f2f0e6'); R(x, y + 3, 10, 1, '#f2f0e6'); R(x + 2, y - 1, 4, 1, '#f2f0e6'); break;
        case 'loafers': R(x, y, 10, 4, sc); R(x + 1, y, 6, 1, shade(sc, .45)); R(x, y + 3, 10, 1, '#0d0d0d'); break;
        case 'sandals': R(x, y + 2, 10, 2, sc); R(x + 2, y, 2, 3, sc); R(x + 6, y, 2, 3, sc); R(x + 1, y - 1, 8, 2, skin); break;
        default: R(x, y, 10, 4, sc); R(x, y + 3, 10, 1, sole); R(x + 6, y, 4, 2, shade(sc, .3));
      }
    });
    // рюкзак (за спиной)
    if (L.bag) { R(-17, -31, 8, 18, '#503e30'); R(-16, -30, 6, 15, '#b58b57'); R(-15, -24, 4, 2, '#d9b77b'); }
    // торс
    var hurt = pose === 'hurt', tc = hurt ? '#d8a9a1' : col, short = L.top === 'tee';
    R(-12, -33, 24, 22, shade(col, -.55)); R(-10, -31, 20, 19, tc); R(-10, -30, 4, 17, dark);
    if (L.top === 'jacket') { R(0, -31, 2, 17, '#b4b5a4'); R(4, -27, 5, 2, '#d0c8ad'); R(-10, -32, 20, 2, shade(col, .12)); }
    else if (L.top === 'hoodie') { R(-9, -35, 12, 5, shade(col, -.18)); R(-5, -21, 10, 5, shade(col, -.2)); R(-1, -30, 1, 7, '#e8e6dc'); R(3, -30, 1, 7, '#e8e6dc'); }
    else if (L.top === 'shirt') { R(-4, -32, 9, 3, '#f2f0e6'); R(0, -29, 1, 16, shade(col, -.22)); for (var b = 0; b < 4; b++) R(2, -27 + b * 4, 2, 2, '#f2f0e6'); }
    else if (L.top === 'sweater') { R(-10, -26, 20, 2, shade(col, .28)); R(-10, -20, 20, 2, shade(col, .28)); R(-10, -14, 20, 2, shade(col, -.2)); R(-4, -32, 9, 2, shade(col, -.2)); }
    else if (L.top === 'tee') { R(-3, -32, 7, 2, shade(col, -.25)); R(-4, -22, 8, 6, shade(col, .12)); }
    // голова
    var hc = L.hair, hs = L.hairStyle;
    if (hs === 'long') R(-11, -44, 6, 22, hc);
    if (hs === 'ponytail') { R(-13, -42, 6, 5, hc); R(-15, -38, 4, 10, hc); }
    if (hs === 'curly') { R(-10, -47, 20, 7, hc); R(-10, -43, 4, 7, hc); }
    R(-8, -44, 16, 13, hs === 'bald' ? skin : hc); R(-6, -43, 13, 11, skin);
    if (hs !== 'bald') R(-8, hs === 'buzz' ? -45 : -46, 16, hs === 'buzz' ? 3 : 5, hc);
    if (hs === 'crop') R(-1, -42, 8, 2, hc);
    R(-7, -41, 3, 5, L.skinDark); R(4, -40, 2, 2, '#24272b'); R(7, -36, 2, 2, shade(skin, -.25)); R(-3, -32, 6, 3, skin);
    if (L.glasses) { R(2, -41, 6, 4, '#1b1b1b'); R(3, -40, 4, 2, '#9fd6e0'); R(-5, -40, 8, 1, '#1b1b1b'); }
    if (L.hat === 'cap') { R(-9, -49, 18, 6, L.hatColor); R(5, -45, 9, 2, shade(L.hatColor, -.25)); R(-9, -45, 15, 1, shade(L.hatColor, -.25)); }
    if (L.hat === 'beanie') { R(-9, -51, 18, 10, L.hatColor); R(-9, -45, 18, 3, shade(L.hatColor, .22)); R(-2, -54, 5, 4, shade(L.hatColor, .22)); }
    // руки
    var arm = pose === 'attack' ? 18 : pose === 'guard' ? 8 : pose === 'windup' ? 11 : 0, up = pose === 'guard' || pose === 'windup' ? 8 : 0;
    var sleeveBack = short ? 6 : 12;
    R(-15, -29, 6, sleeveBack, col); if (short) R(-15, -23, 6, 6, skin);
    R(-15, -17 + stride / 2, 6, 5, skin);
    var fw = 6 + arm, sw = short ? 5 : fw;
    R(9, -29 - up, sw, 7, col); if (short) R(9 + sw, -29 - up, fw - sw, 7, skin);
    R(13 + arm, -28 - up + (!arm ? -stride / 2 : 0), 6, 6, skin);
    if (pose === 'guard') { R(7, -36, 7, 7, skin); R(-3, -36, 7, 7, skin); }
    if (pose === 'attack') { R(19, -29, 18, 2, '#e5e5cf'); R(28, -33, 12, 2, '#c1ccce'); }
    g.restore();
  }

  /* ---------- общие части для скелета ---------- */
  function topLimb(look) { return look.top === 'tee' ? 0.45 : 1; }          // доля руки с рукавом
  function sleeveLimb(g, a, b, w, look, frac) {
    if (frac >= 1) return D.limb(g, a.x, a.y, b.x, b.y, w, look.topColor);
    var mx = lerp(a.x, b.x, frac), my = lerp(a.y, b.y, frac);
    D.limb(g, mx, my, b.x, b.y, w - 1, look.skin); D.limb(g, a.x, a.y, mx, my, w, look.topColor);
  }

  /* ---------- ПОДТЯГИВАНИЯ (вид спереди, v: 0 — вис, 1 — подбородок над перекладиной) ---------- */
  function drawPullup(g, o) {
    var L = o.look, x = o.x, barY = o.barY, v = U.clamp(o.v, 0, 1), UA = 19, FA = 19, GRIP = 24, SH = 11;
    var hangSy = barY + 3 + Math.sqrt(Math.pow(UA + FA - 1.5, 2) - Math.pow(GRIP - SH, 2)), topSy = barY - 1;
    var sy = lerp(hangSy, topSy, v) + (o.dy || 0), sway = Math.sin((o.t || 0) * 2) * 0.6 * (1 - v);
    var cx = x + sway, hipY = sy + 30;
    var skin = L.skin, tcol = L.topColor, pc = L.bottomColor;
    // тень на земле (сжимается с высотой)
    var ground = o.groundY || (barY + 130);
    g.fillStyle = '#10161455'; g.beginPath(); g.ellipse(x, ground, 22 - v * 3, 5, 0, 0, Math.PI * 2); g.fill();
    // ноги: слегка поджимаются на подъёме
    var ankleY = hipY + 42 - v * 6, kneeY = hipY + 21 - v * 2;
    [-1, 1].forEach(function (s) {
      var hx = cx + s * 5, kx = cx + s * (5 - v * 1), ax = cx + s * (4 - v * 2.5);
      if (L.bottom === 'shorts') { D.limb(g, hx, hipY, kx, kneeY - 6, 10, pc); D.limb(g, kx, kneeY - 6, kx, kneeY, 8, skin); D.limb(g, kx, kneeY, ax, ankleY, 7, skin); }
      else { D.limb(g, hx, hipY, kx, kneeY, 10, pc); D.limb(g, kx, kneeY, ax, ankleY, 9, pc); if (L.bottom === 'sport') D.limb(g, hx + s * 4, hipY, kx + s * 4, kneeY, 1.5, '#e8e6dc'); }
      shoeFront(g, ax, ankleY, s, L);
    });
    // торс
    D.poly(g, [[cx - 12, sy - 1], [cx + 12, sy - 1], [cx + 9.5, hipY + 3], [cx - 9.5, hipY + 3]], shade(tcol, -.4));
    D.poly(g, [[cx - 11, sy], [cx + 11, sy], [cx + 8.5, hipY + 2], [cx - 8.5, hipY + 2]], tcol);
    var R = function (a, b, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(a), Math.round(b), w, h); };
    if (L.top === 'jacket') { R(cx - 1, sy, 2, 32, '#b4b5a4'); R(cx - 9, sy + 2, 18, 2, shade(tcol, .14)); }
    else if (L.top === 'hoodie') { R(cx - 6, hipY - 10, 12, 7, shade(tcol, -.2)); R(cx - 3, sy + 1, 1, 8, '#e8e6dc'); R(cx + 2, sy + 1, 1, 8, '#e8e6dc'); }
    else if (L.top === 'shirt') { R(cx - 1, sy + 2, 1, 28, shade(tcol, -.25)); for (var b = 0; b < 4; b++) R(cx + 1, sy + 6 + b * 6, 2, 2, '#f2f0e6'); }
    else if (L.top === 'sweater') { R(cx - 9, sy + 8, 18, 2, shade(tcol, .28)); R(cx - 9, sy + 15, 18, 2, shade(tcol, .28)); R(cx - 9, hipY, 18, 3, shade(tcol, -.2)); }
    // пояс/штаны
    D.poly(g, [[cx - 9, hipY + 1], [cx + 9, hipY + 1], [cx + 10, hipY + 8], [cx - 10, hipY + 8]], pc);
    // лямки рюкзака
    if (L.bag) { D.limb(g, cx - 8, sy + 1, cx - 7, sy + 20, 3, '#503e30'); D.limb(g, cx + 8, sy + 1, cx + 7, sy + 20, 3, '#503e30'); }
    // руки (хват сверху, локти уходят вниз и в стороны)
    var frac = topLimb(L), slv = L.top === 'tee' ? tcol : tcol;
    [-1, 1].forEach(function (s) {
      var sh = { x: cx + s * SH, y: sy + 1 }, hand = { x: x + s * GRIP, y: barY + 3 };
      var k = D.ik(sh.x, sh.y, hand.x, hand.y, UA, FA, s);
      var el = { x: k.x, y: k.y }, hh = { x: k.hx, y: k.hy };
      D.limb(g, el.x, el.y, hh.x, hh.y, 7, frac >= 1 ? slv : skin);
      D.limb(g, sh.x, sh.y, el.x, el.y, 8, slv);
      g.fillStyle = skin; g.beginPath(); g.arc(hand.x, hand.y - 1, 4.2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#d9e2dc'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(hand.x - 4, hand.y + 2); g.lineTo(hand.x + 4, hand.y + 2); g.stroke(); // пальцы поверх перекладины
    });
    // шея и голова
    var hy = sy - 13;
    R(cx - 3, sy - 6, 6, 6, L.skinDark);
    headFront(g, cx, hy, L, v);
  }

  function shoeFront(g, x, y, s, L) {
    var sc = L.shoesColor, R = function (a, b, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(a), Math.round(b), w, h); };
    var ox = s > 0 ? 0 : -9;
    switch (L.shoes) {
      case 'boots': R(x - 4, y - 5, 8, 6, sc); R(x + ox - 1, y + 1, 10, 5, shade(sc, -.15)); R(x - 4, y - 5, 8, 1, shade(sc, .2)); break;
      case 'canvas': R(x + ox - 1, y + 1, 10, 5, sc); R(x + ox + (s > 0 ? 6 : 0), y + 1, 4, 5, '#f2f0e6'); R(x + ox - 1, y + 5, 10, 1, '#f2f0e6'); break;
      case 'loafers': R(x + ox - 1, y + 1, 10, 5, sc); R(x + ox + 1, y + 1, 5, 1, shade(sc, .45)); break;
      case 'sandals': R(x + ox - 1, y + 4, 10, 2, sc); R(x + ox + 2, y + 1, 5, 3, L.skin); R(x + ox + 3, y + 1, 2, 4, sc); break;
      default: R(x + ox - 1, y + 1, 10, 5, sc); R(x + ox - 1, y + 5, 10, 1, '#e8e6dc');
    }
  }

  function headFront(g, cx, hy, L, effort) {
    var R = function (a, b, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(a), Math.round(b), w, h); };
    var hs = L.hairStyle, hc = L.hair;
    if (hs === 'long') { R(cx - 11, hy - 6, 5, 22, hc); R(cx + 6, hy - 6, 5, 22, hc); }
    if (hs === 'ponytail') { R(cx + 8, hy - 4, 5, 6, hc); R(cx + 10, hy + 1, 4, 10, hc); }
    g.fillStyle = L.skin; g.beginPath(); g.ellipse(cx, hy, 9, 10.5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = L.skinDark; g.fillRect(cx - 10, hy - 1, 2, 5); g.fillRect(cx + 8, hy - 1, 2, 5);
    if (hs !== 'bald') {
      g.fillStyle = hc; g.beginPath();
      var top = hs === 'buzz' ? 0.55 : hs === 'curly' ? 1.25 : 0.95;
      g.ellipse(cx, hy - 1, 9.6, 10.8, 0, Math.PI, Math.PI * 2); g.fill();
      g.fillStyle = L.skin; g.beginPath(); g.ellipse(cx, hy - 5 + (hs === 'buzz' ? -1 : 0), 7.4, 4.2 * (1.45 - top * .6), 0, 0, Math.PI); g.fill();
      if (hs === 'curly') { for (var i = -2; i <= 2; i++) { g.fillStyle = hc; g.beginPath(); g.arc(cx + i * 4.5, hy - 10 - (i % 2 ? 0 : 1.5), 3.6, 0, Math.PI * 2); g.fill(); } }
    }
    // лицо
    R(cx - 5, hy - 2, 2, 2, '#24272b'); R(cx + 3, hy - 2, 2, 2, '#24272b');
    if (effort > 0.55) { R(cx - 2, hy + 4, 5, 3, '#6b2c2c'); R(cx - 6, hy - 5, 4, 1, '#24272b'); R(cx + 2, hy - 5, 4, 1, '#24272b'); }
    else R(cx - 2, hy + 4, 5, 1, shade(L.skin, -.35));
    if (L.glasses) { R(cx - 7, hy - 3, 6, 4, '#1b1b1b'); R(cx + 1, hy - 3, 6, 4, '#1b1b1b'); R(cx - 6, hy - 2, 4, 2, '#9fd6e0'); R(cx + 2, hy - 2, 4, 2, '#9fd6e0'); R(cx - 1, hy - 2, 2, 1, '#1b1b1b'); }
    if (L.hat === 'cap') { g.fillStyle = L.hatColor; g.beginPath(); g.ellipse(cx, hy - 5, 10.2, 8, 0, Math.PI, Math.PI * 2); g.fill(); R(cx - 11, hy - 6, 22, 3, shade(L.hatColor, -.2)); }
    if (L.hat === 'beanie') { g.fillStyle = L.hatColor; g.beginPath(); g.ellipse(cx, hy - 4, 10.4, 9, 0, Math.PI, Math.PI * 2); g.fill(); R(cx - 10, hy - 6, 20, 4, shade(L.hatColor, .22)); }
  }

  /* ---------- ОТЖИМАНИЯ (вид сбоку, лицом вправо; v: 0 — упор лёжа, 1 — нижняя точка) ---------- */
  function drawPushup(g, o) {
    var L = o.look, v = U.clamp(o.v, 0, 1), tx = o.x, gy = o.groundY, LEN = 84, UA = 19, FA = 18;
    var hTop = 31, hBot = 10, h = lerp(hTop, hBot, v);
    var pv = { x: tx, y: gy - 4 };                                    // носки — единственная точка опоры ногами
    var th = Math.asin(h / LEN), dir = { x: Math.cos(th), y: -Math.sin(th) };
    var sh = { x: pv.x + dir.x * LEN, y: pv.y + dir.y * LEN };        // плечо: тело — жёсткая линия от носков
    var hip = { x: pv.x + dir.x * LEN * .52, y: pv.y + dir.y * LEN * .52 - 1.5 };
    var hand = { x: tx + Math.sqrt(LEN * LEN - hTop * hTop) + 1, y: gy - 3 }; // кисти стоят на полу и не двигаются
    var skin = L.skin, pc = L.bottomColor, tcol = L.topColor, frac = topLimb(L);
    // тень
    g.fillStyle = '#10161455'; g.beginPath(); g.ellipse(tx + 48, gy + 2, 62, 5, 0, 0, Math.PI * 2); g.fill();
    var upArm = function (dx, dark) {
      var k = D.ik(sh.x + dx, sh.y + 2, hand.x + dx, hand.y, UA, FA, 1);
      var sk = dark ? L.skinDark : skin, sl = dark ? shade(tcol, -.3) : tcol;
      D.limb(g, k.x, k.y, k.hx, k.hy, 7, frac >= 1 ? sl : sk);
      D.limb(g, sh.x + dx, sh.y + 2, k.x, k.y, 8, sl);
      g.fillStyle = sk; g.beginPath(); g.arc(k.hx + 1.5, k.hy + 1, 4, 0, Math.PI * 2); g.fill();
    };
    upArm(-5, true);
    // ноги (от носков к тазу)
    var ankle = { x: pv.x + dir.x * 11, y: pv.y + dir.y * 11 - 1 };
    D.limb(g, pv.x, pv.y, ankle.x, ankle.y, 9, shade(L.shoesColor, 0));
    if (L.shoes === 'boots') D.limb(g, ankle.x, ankle.y, ankle.x + dir.x * 8, ankle.y + dir.y * 8, 9, shade(L.shoesColor, -.1));
    g.fillStyle = L.shoes === 'canvas' || L.shoes === 'sneakers' ? '#e8e6dc' : shade(L.shoesColor, -.4); g.fillRect(Math.round(pv.x - 5), Math.round(gy - 1), 11, 2); // подошва на полу
    if (L.shoes === 'sandals') D.limb(g, ankle.x, ankle.y, ankle.x + dir.x * 3, ankle.y + dir.y * 3, 7, skin);
    var legStart = { x: pv.x + dir.x * 17, y: pv.y + dir.y * 17 - 1 };
    if (L.bottom === 'shorts') { var mid = { x: lerp(legStart.x, hip.x, .45), y: lerp(legStart.y, hip.y, .45) }; D.limb(g, legStart.x, legStart.y, mid.x, mid.y, 8, skin); D.limb(g, mid.x, mid.y, hip.x, hip.y, 11, pc); }
    else { D.limb(g, legStart.x, legStart.y, hip.x, hip.y, 10, pc); if (L.bottom === 'sport') D.limb(g, legStart.x, legStart.y - 4, hip.x, hip.y - 4, 1.6, '#e8e6dc'); }
    // торс
    if (L.bag) D.limb(g, sh.x - dir.x * 4 - dir.y * 9, sh.y - dir.y * 4 + dir.x * -9 + 1, hip.x - dir.y * 9, hip.y + dir.x * -9 + 1, 8, '#b58b57');
    D.limb(g, hip.x, hip.y, sh.x - dir.x * 2, sh.y - dir.y * 2 + 1, 13, shade(tcol, -.25));
    D.limb(g, hip.x + dir.x, hip.y + dir.y, sh.x - dir.x * 2, sh.y - dir.y * 2 + 1, 11, tcol);
    D.limb(g, hip.x - dir.x * 4, hip.y - dir.y * 4 + 0, hip.x + dir.x * 4, hip.y + dir.y * 4, 12, pc);   // пояс
    if (L.top === 'sweater') { D.limb(g, lerp(hip.x, sh.x, .35), lerp(hip.y, sh.y, .35) - 1, lerp(hip.x, sh.x, .35) + 1, lerp(hip.y, sh.y, .35) - 1, 12, shade(tcol, .28)); }
    if (L.top === 'hoodie') D.limb(g, sh.x - dir.x * 7, sh.y - dir.y * 7 - 5, sh.x - dir.x * 1, sh.y - dir.y * 1 - 6, 6, shade(tcol, -.2));
    upArm(0, false);
    // голова (смотрит вперёд-вниз)
    var ha = th + 0.55, head = { x: sh.x + Math.cos(ha) * 17, y: sh.y - Math.sin(ha) * 17 + 2 };
    D.limb(g, sh.x, sh.y, head.x - 2, head.y + 4, 6, L.skinDark);
    headSide(g, head.x, head.y, L);
  }

  function headSide(g, hx, hy, L) {
    var hs = L.hairStyle;
    if (hs === 'long') D.limb(g, hx - 6, hy - 2, hx - 9, hy + 17, 6, L.hair);
    if (hs === 'ponytail') D.limb(g, hx - 8, hy - 1, hx - 12, hy + 12, 4, L.hair);
    g.fillStyle = hs === 'bald' ? L.skin : L.hair; g.beginPath(); g.arc(hx, hy, 9.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = L.skin; g.beginPath(); g.ellipse(hx + 2.5, hy + 1.8, 7.6, 7.8, 0, 0, Math.PI * 2); g.fill();
    if (hs === 'curly') { g.fillStyle = L.hair; [[-6, -7], [-1, -10], [5, -9], [-9, -2]].forEach(function (a) { g.beginPath(); g.arc(hx + a[0], hy + a[1], 4, 0, Math.PI * 2); g.fill(); }); }
    if (hs === 'crop' || hs === 'curly' || hs === 'long' || hs === 'ponytail') { g.fillStyle = L.hair; g.beginPath(); g.ellipse(hx + 1, hy - 4.5, 9.6, 5, 0, Math.PI, Math.PI * 2); g.fill(); }
    g.fillStyle = L.skinDark; g.fillRect(Math.round(hx - 3), Math.round(hy), 3, 4);
    g.fillStyle = '#24272b'; g.fillRect(Math.round(hx + 5), Math.round(hy - 1), 2, 2);
    g.fillStyle = shade(L.skin, -.3); g.fillRect(Math.round(hx + 6), Math.round(hy + 5), 4, 1);
    if (L.glasses) { g.fillStyle = '#1b1b1b'; g.fillRect(Math.round(hx + 3), Math.round(hy - 2), 7, 4); g.fillStyle = '#9fd6e0'; g.fillRect(Math.round(hx + 4), Math.round(hy - 1), 5, 2); g.fillStyle = '#1b1b1b'; g.fillRect(Math.round(hx - 4), Math.round(hy - 2), 8, 1); }
    if (L.hat === 'cap') { g.fillStyle = L.hatColor; g.beginPath(); g.ellipse(hx, hy - 3, 10, 8, 0, Math.PI, Math.PI * 2); g.fill(); g.fillStyle = shade(L.hatColor, -.25); g.fillRect(Math.round(hx + 2), Math.round(hy - 5), 14, 3); }
    if (L.hat === 'beanie') { g.fillStyle = L.hatColor; g.beginPath(); g.ellipse(hx, hy - 3, 10.4, 9.5, 0, Math.PI, Math.PI * 2); g.fill(); g.fillStyle = shade(L.hatColor, .22); g.fillRect(Math.round(hx - 10), Math.round(hy - 5), 20, 4); }
  }

  /** Кривая повторения: подъём (0→0.45), удержание, опускание. u: 0…1 → v: 0…1…0 */
  function repCurve(u) {
    u = U.clamp(u, 0, 1);
    if (u < 0.42) return U.smooth(u / 0.42);
    if (u < 0.56) return 1;
    return U.smooth((1 - u) / 0.44);
  }

  RTF.Character = { look: look, npcLook: npcLook, sprite: sprite, drawPullup: drawPullup, drawPushup: drawPushup, repCurve: repCurve };
})();
