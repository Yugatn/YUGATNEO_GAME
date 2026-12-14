/* props.js — мебель, двери, спортивные снаряды и ТЕЛЕВИЗОРЫ. Каждый «вид» (kind) — функция отрисовки.
 * Новые предметы: RTF.props.kinds.myKind = function (g, o, ctx) { ... } */
(function () {
  'use strict';
  var RTF = window.RTF, D = RTF.draw, shade = RTF.util.shade;
  var R = function (g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  var K = {};

  K.door = function (g, o) { var x = o.x; R(g, x - 25, 130, 50, 85, '#315e44'); R(g, x + 13, 174, 4, 5, '#dacd9a'); };

  K.shelf = function (g, o) {
    var x = o.x; R(g, x - 50, 100, 100, 114, '#604936');
    for (var i = 0; i < 4; i++) { R(g, x - 45, 122 + i * 23, 90, 3, '#bc9d72'); for (var j = 0; j < 8; j++) R(g, x - 43 + j * 11, 103 + i * 23, 8, 18, ['#b9a16c', '#587d83', '#8d5455'][j % 3]); }
  };

  function tableBase(g, x) { R(g, x - 55, 180, 110, 12, '#6c5038'); R(g, x - 48, 192, 9, 24, '#4b382e'); R(g, x + 39, 192, 9, 24, '#4b382e'); }
  K.table = function (g, o) {
    var x = o.x; tableBase(g, x);
    if (o.id === 'games') { for (var i = 0; i < 8; i++) for (var j = 0; j < 4; j++) R(g, x - 24 + i * 6, 158 + j * 6, 6, 6, (i + j) % 2 ? '#634e3c' : '#d9c39a'); }
    else if (o.id === 'table') { for (var k = 0; k < 3; k++) { R(g, x - 37 + k * 36, 139, 14, 16, '#cda78c'); R(g, x - 42 + k * 36, 155, 24, 25, '#626d75'); } }
    else if (o.id === 'produce') { [['#c9453a', -40], ['#d9b64a', -14], ['#7aa84e', 12], ['#e8e0c8', 36]].forEach(function (a) { R(g, x + a[1] - 9, 164, 18, 16, '#8d7050'); R(g, x + a[1] - 7, 158, 14, 8, a[0]); }); }
    else if (o.id === 'checkout') { R(g, x - 22, 160, 44, 20, '#2f3a40'); R(g, x - 16, 150, 32, 12, '#59717e'); R(g, x + 28, 166, 14, 14, '#c9b27a'); }
    else if (o.id === 'examdesk') { R(g, x - 30, 172, 28, 8, '#e8e6dc'); R(g, x + 6, 170, 22, 10, '#d9c39a'); R(g, x - 8, 130, 16, 16, '#cda78c'); R(g, x - 14, 146, 28, 26, '#566d91'); }
    else if (o.id === 'jobdesk') { R(g, x - 22, 160, 44, 20, '#2f3a40'); R(g, x - 18, 144, 36, 18, '#59717e'); R(g, x + 28, 168, 12, 12, '#b9d67c'); }
    else if (o.id === 'desk') { R(g, x - 40, 172, 34, 8, '#e8e6dc'); R(g, x + 4, 172, 34, 8, '#b9a16c'); R(g, x - 4, 168, 8, 12, '#587d83'); }
    else if (o.id === 'counter') { R(g, x - 40, 168, 10, 12, '#e8e6dc'); R(g, x - 20, 168, 10, 12, '#e8e6dc'); R(g, x + 10, 160, 28, 20, '#5a6a72'); }
  };

  K.sofa = function (g, o) { var x = o.x; R(g, x - 55, 150, 110, 44, shade(o.color || '#6a5a7a', -.1)); R(g, x - 62, 168, 124, 34, o.color || '#6a5a7a'); R(g, x - 62, 190, 124, 6, shade(o.color || '#6a5a7a', -.3)); };

  /* ---- спортивные снаряды: вид и габариты согласованы с анимацией героя ---- */
  var BAR_Y = 188, BAR_HALF = 62;
  K.pullbar = function (g, o) {
    var x = o.x, base = (o.y || 310) + 12;
    R(g, x - BAR_HALF - 3, BAR_Y, 6, base - BAR_Y, '#9daea6'); R(g, x + BAR_HALF - 3, BAR_Y, 6, base - BAR_Y, '#9daea6');
    R(g, x - BAR_HALF - 8, base - 3, 16, 5, '#6c7c75'); R(g, x + BAR_HALF - 8, base - 3, 16, 5, '#6c7c75');
    g.fillStyle = '#d9e2dc'; g.fillRect(x - BAR_HALF - 4, BAR_Y - 3, BAR_HALF * 2 + 8, 6); R(g, x - BAR_HALF - 4, BAR_Y - 3, BAR_HALF * 2 + 8, 2, '#f1f5ef');
  };
  K.pushmat = function (g, o) { var x = o.x, y = o.y || 328; R(g, x - 78, y - 12, 156, 28, '#2f5a50'); R(g, x - 75, y - 10, 150, 24, '#5f9a80'); R(g, x - 75, y + 12, 150, 2, '#3e6b5c'); };
  K.restbench = function (g, o) { var x = o.x; R(g, x - 55, 239, 110, 12, '#a18a61'); R(g, x - 48, 250, 8, 23, '#514c3c'); R(g, x + 40, 250, 8, 23, '#514c3c'); R(g, x - 55, 232, 110, 4, '#8a7550'); };
  K.wallbars = function (g, o) { var x = o.x; R(g, x - 50, 96, 100, 118, '#7b6446'); for (var i = 0; i < 8; i++) R(g, x - 46, 102 + i * 13, 92, 4, '#c8b184'); };

  K.wardrobe = function (g, o) { var x = o.x; R(g, x - 42, 96, 84, 118, '#6a4d38'); R(g, x - 38, 100, 36, 110, '#7d5c43'); R(g, x + 2, 100, 36, 110, '#7d5c43'); R(g, x - 30, 112, 20, 70, '#a9c7d4'); R(g, x + 10, 150, 4, 8, '#dacd9a'); R(g, x - 8, 150, 4, 8, '#dacd9a'); R(g, x - 36, 214, 72, 4, '#3d2e22'); };
  /* компьютер в игровом клубе: o.hue — цвет экрана */
  K.computer = function (g, o) {
    var x = o.x, hue = o.hue || '#3b8bd9', t = (RTF.S.t || 0);
    R(g, x - 44, 236, 88, 8, '#3a3f4d'); R(g, x - 40, 244, 6, 30, '#2a2e39'); R(g, x + 34, 244, 6, 30, '#2a2e39');
    R(g, x - 5, 222, 10, 14, '#2d323d'); R(g, x - 16, 232, 32, 5, '#2d323d');
    R(g, x - 30, 176, 60, 48, '#1c212b'); R(g, x - 27, 179, 54, 42, '#0d1117');
    g.fillStyle = hue; g.globalAlpha = .85; g.fillRect(x - 25, 181, 50, 38); g.globalAlpha = 1;
    for (var i = 0; i < 5; i++) { var w = 10 + ((i * 17 + Math.floor(t * 2)) % 28); R(g, x - 22, 185 + i * 7, w, 3, 'rgba(255,255,255,.55)'); }
    R(g, x - 20, 238, 40, 4, '#586074'); for (i = 0; i < 6; i++) R(g, x - 18 + i * 6, 238, 4, 2, '#8d96ab');
    R(g, x - 22, 262, 44, 7, '#252a35'); R(g, x - 4, 268, 8, 12, '#252a35');
    g.fillStyle = hue; g.globalAlpha = .12 + .04 * Math.sin(t * 3); g.fillRect(x - 50, 244, 100, 40); g.globalAlpha = 1;
  };
  K.books = K.shelf;

  /* ================= ТЕЛЕВИЗОР ================= */
  var SLOGANS = ['«Расслабься с бокалом!»', '«Одна сигарета — не страшно!»', '«Больше. Жирнее. Вкуснее!»', '«Пей, кури, ешь — не думай!»'];
  function drawPicto(g, kind, cx, cy, s) {
    var r = function (x, y, w, h, c) { R(g, cx + x * s, cy + y * s, Math.max(1, w * s), Math.max(1, h * s), c); };
    if (kind === 0) { r(-9, -10, 16, 20, '#d9a23a'); r(-9, -14, 16, 5, '#f4efe0'); r(7, -6, 5, 12, '#d9a23a'); r(9, -3, 2, 6, '#2b2118'); r(-7, -6, 3, 14, '#f0c866'); }
    else if (kind === 1) { r(-14, 0, 24, 5, '#efe9d8'); r(10, 0, 6, 5, '#d9742f'); r(-14, 0, 5, 5, '#c8a25a'); g.strokeStyle = '#c9d1d4'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx + 16 * s, cy - 2 * s); g.bezierCurveTo(cx + 20 * s, cy - 8 * s, cx + 10 * s, cy - 12 * s, cx + 16 * s, cy - 18 * s); g.stroke(); }
    else if (kind === 2) { r(-13, -10, 26, 7, '#d9a44f'); r(-13, -3, 26, 3, '#7ab04e'); r(-13, 0, 26, 5, '#7a3d2c'); r(-13, 5, 26, 3, '#e6c34a'); r(-13, 8, 26, 6, '#d9a44f'); }
    else { r(-16, -8, 12, 14, '#cda78c'); r(-14, 6, 8, 6, '#566d91'); r(4, -8, 12, 14, '#b58b6f'); r(6, 6, 8, 6, '#8d5455'); r(-3, -14, 6, 4, '#e8e6dc'); }
  }
  /** Экран телевизора. channel: 'ads' (деструктивные программы) | 'news' | 'edu' | 'off' */
  function drawScreen(g, sx, sy, sw, sh, channel, t, scale) {
    if (channel === 'off') { R(g, sx, sy, sw, sh, '#1b2024'); R(g, sx + 4, sy + 4, sw * .3, 3, '#2d363c'); return; }
    var fr = Math.floor(t / 2.4) % 4, bg;
    if (channel === 'ads') bg = ['#6b2c2c', '#4f4540', '#7a5a22', '#44335f'][fr];
    else if (channel === 'news') bg = '#2d4f7a'; else bg = '#2d5a45';
    R(g, sx, sy, sw, sh, bg);
    var cx = sx + sw / 2, cy = sy + sh * .46, s = Math.min(sw / 52, sh / 38);
    if (channel === 'ads') {
      drawPicto(g, fr, cx, cy, s);
      R(g, sx + 2, sy + 2, sw * .38, Math.max(4, 7 * scale), '#c33b3b'); D.txt('РЕКЛАМА', sx + 3, sy + 2 + Math.max(4, 7 * scale) - 1, '#fff', Math.max(5, 6 * scale), 'left', g);
      R(g, sx, sy + sh - 9 * scale, sw, 9 * scale, '#1a1210');
      var line = SLOGANS[fr], off = (t * 22 * scale) % (sw + line.length * 4.2 * scale);
      g.save(); g.beginPath(); g.rect(sx, sy + sh - 9 * scale, sw, 9 * scale); g.clip(); D.txt(line, sx + sw - off, sy + sh - 2 * scale, '#ffd27a', Math.max(5, 6.5 * scale), 'left', g); g.restore();
      if ((Math.floor(t * 6) % 9) === 0) R(g, sx, sy + ((t * 40) % sh), sw, 2, '#ffffff44'); // помехи
    } else if (channel === 'news') {
      R(g, cx - 5 * s, cy - 9 * s, 10 * s, 10 * s, '#cda78c'); R(g, cx - 9 * s, cy + s, 18 * s, 10 * s, '#1f2f4a');
      R(g, sx, sy + sh - 9 * scale, sw, 9 * scale, '#e8e6dc'); D.txt('НОВОСТИ ГОРОДА', sx + 3, sy + sh - 2 * scale, '#1f2f4a', Math.max(5, 6.5 * scale), 'left', g);
    } else {
      D.txt('a²+b²=c²', cx, cy - 2 * s, '#cfe8d4', Math.max(6, 8 * scale), 'center', g); D.txt('E = mc²', cx, cy + 8 * s, '#cfe8d4', Math.max(6, 8 * scale), 'center', g);
      R(g, sx, sy + sh - 9 * scale, sw, 9 * scale, '#e8e6dc'); D.txt('УЧЕБНЫЙ КАНАЛ', sx + 3, sy + sh - 2 * scale, '#245a3c', Math.max(5, 6.5 * scale), 'left', g);
    }
    for (var y = sy + 1; y < sy + sh; y += 3) R(g, sx, y, sw, 1, '#00000022');
  }
  K.tv = function (g, o, ctx) {
    var x = o.x, sc = o.scale || 1, st = ctx.tvState(o), t = ctx.t, ch = st.channel;
    var w = 80 * sc, h = 54 * sc, top = o.top || (o.mount === 'wall' ? 116 : 138);
    R(g, x - w / 2 - 3, top - 3, w + 6, h + 6, '#1d2023'); R(g, x - w / 2, top, w, h, '#282b2f');
    drawScreen(g, x - w / 2 + 6 * sc, top + 6 * sc, w - 12 * sc, h - 12 * sc, ch, t, sc);
    if (ch !== 'off') { g.fillStyle = ch === 'ads' ? 'rgba(255,120,80,0.07)' : 'rgba(120,180,255,0.05)'; g.fillRect(x - w, top - 20, w * 2, h + 60); }
    if (o.mount === 'wall') { R(g, x - 6, top + h + 3, 12, 6, '#1d2023'); }
    else { R(g, x - 43 * sc, top + h + 3, 86 * sc, 14, '#554538'); R(g, x - 30 * sc, top + h + 17, 8, 8, '#3b2f26'); R(g, x + 22 * sc, top + h + 17, 8, 8, '#3b2f26'); }
  };

  RTF.props = {
    kinds: K,
    draw: function (g, o, ctx) {
      var f = o.draw || K[o.kind || o.id] || ((o.kind === 'desk' || o.kind === 'counter') ? K.table : null);
      if (!f) f = K.table;
      f(g, o, ctx);
    },
    drawScreen: drawScreen,
    BAR_Y: BAR_Y
  };
})();
