/* appearance.js — настройка внешности: одежда, обувь, причёска, аксессуары, живой предпросмотр.
 * Хранится в localStorage отдельно от кампании (сброс кампании не стирает гардероб). */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, ui = RTF.ui, E = RTF.engine, WD = RTF.wardrobe, $ = RTF.$;
  var raf = 0;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  var ap = RTF.registerSystem('appearance', {
    open: function () {
      var prev = S.state, last = ui.last; if (prev === 'playing') S.state = 'paused';
      var app = RTF.save.appearance, pose = 'idle', dir = 1, root = el('div', 'wardrobe');
      var left = el('div', 'wprev'), cv = el('canvas'); cv.width = 240; cv.height = 280; left.append(cv);
      var poses = el('div', 'wposes');
      [['idle', 'Стоя'], ['walk', 'Идёт'], ['pull', 'Турник'], ['push', 'Отжимания']].forEach(function (a) { var b = el('button', 'chip', a[1]); b.onclick = function () { pose = a[0]; }; poses.append(b); });
      var turn = el('button', 'chip', '↺ Повернуть'); turn.onclick = function () { dir = -dir; }; poses.append(turn); left.append(poses);
      var right = el('div', 'wopts'); root.append(left, right);

      function opt(title, list, key, kind) {
        var row = el('div', 'wrow'); row.append(el('label', '', title)); var box = el('div', 'opts');
        list.forEach(function (o) {
          var b = el('button', kind === 'color' ? 'sw' : 'chip'); b.type = 'button';
          if (kind === 'color') { b.style.background = o.color; b.title = o.name; b.setAttribute('aria-label', o.name); } else b.textContent = o.name;
          var val = kind === 'color' ? o.id : o.id; if (app[key] === val) b.classList.add('on');
          b.onclick = function () { app[key] = val; RTF.save.saveAppearance(); RTF.events.emit('appearance'); renderOpts(); };
          box.append(b);
        });
        row.append(box); right.append(row);
      }
      function toggle(title, key) {
        var row = el('div', 'wrow'); row.append(el('label', '', title)); var b = el('button', 'chip' + (app[key] ? ' on' : ''), app[key] ? 'Да' : 'Нет');
        b.onclick = function () { app[key] = !app[key]; RTF.save.saveAppearance(); renderOpts(); }; row.append(b); right.append(row);
      }
      function renderOpts() {
        right.replaceChildren();
        opt('Кожа', WD.skins, 'skin', 'color');
        opt('Причёска', WD.hairStyles, 'hairStyle'); opt('Цвет волос', WD.hairColors, 'hairColor', 'color');
        opt('Верхняя одежда', WD.tops, 'top'); opt('Цвет верха', WD.topColors, 'topColor', 'color');
        opt('Низ', WD.bottoms, 'bottom'); opt('Цвет низа', WD.bottomColors, 'bottomColor', 'color');
        opt('Обувь', WD.shoes, 'shoes'); opt('Цвет обуви', WD.shoesColors, 'shoesColor', 'color');
        opt('Рюкзак', WD.bags, 'bag'); opt('Головной убор', WD.hats, 'hat'); if (app.hat !== 'none') opt('Цвет головного убора', WD.hatColors, 'hatColor', 'color');
        toggle('Очки', 'glasses');
      }
      renderOpts();

      function loop(ts) {
        if (!document.body.contains(cv)) { raf = 0; return; }
        var g = cv.getContext('2d'), L = RTF.Character.look(app, { age: S.level ? S.level.age : 18, n: S.n }), t = ts / 1000;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 240, 280); g.fillStyle = '#1d2a24'; g.fillRect(0, 0, 240, 280); g.fillStyle = '#2b3b31'; g.fillRect(0, 232, 240, 48);
        if (pose === 'pull') { g.save(); g.translate(120, 0); g.scale(1.55, 1.55); g.translate(-120, 0); var by = 40; g.fillStyle = '#d9e2dc'; g.fillRect(40, by - 3, 160, 6); RTF.Character.drawPullup(g, { x: 120, barY: by, groundY: 160, v: RTF.Character.repCurve((t % 2.2) / 2.2), look: L, t: t }); g.restore(); }
        else if (pose === 'push') { g.save(); g.scale(1.75, 1.75); RTF.Character.drawPushup(g, { x: 18, groundY: 120, v: RTF.Character.repCurve((t % 1.8) / 1.8), look: L }); g.restore(); }
        else RTF.Character.sprite(g, { x: 120, y: 236, dir: dir, scale: 4.3, pose: pose, frame: t * 6, moving: pose === 'walk', look: L, shadow: true });
        raf = requestAnimationFrame(loop);
      }
      if (!raf) raf = requestAnimationFrame(loop); else { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }

      function close() {
        cancelAnimationFrame(raf); raf = 0; RTF.save.saveAppearance(); RTF.events.emit('appearance');
        if (prev === 'playing') { S.state = 'playing'; ui.hide(); E.resume(); } else if (last) { ui.show(last[0], last[1], last[2], last[3]); }
      }
      ui.show('Внешность', 'Выбери одежду, обувь и причёску. Изменения сразу видны на улице, в помещениях и во время упражнений.', [
        ['Готово', close],
        ['Случайный образ', function () { var r = function (a) { return a[Math.floor(Math.random() * a.length)]; }; Object.assign(app, { skin: r(WD.skins).id, hairStyle: r(WD.hairStyles).id, hairColor: r(WD.hairColors).id, top: r(WD.tops).id, topColor: r(WD.topColors).id, bottom: r(WD.bottoms).id, bottomColor: r(WD.bottomColors).id, shoes: r(WD.shoes).id, shoesColor: r(WD.shoesColors).id, hat: r(WD.hats).id, glasses: Math.random() < .3 }); RTF.save.saveAppearance(); renderOpts(); }],
        ['Вернуть стандартный', function () { Object.assign(app, RTF.save.defaultAppearance()); RTF.save.saveAppearance(); renderOpts(); }]
      ], { node: root, wide: true, noFocus: true, noRemember: true });
      ui.last = last;
    },
    /** Для кнопки в шапке: открывать можно, пока нет другого активного окна. */
    openFromHeader: function () {
      if (S.state === 'playing' || S.state === 'intro' || S.state === 'paused' || S.state === 'won') ap.open();
      else ui.msg('Сначала закрой текущее окно.');
    }
  });
})();
