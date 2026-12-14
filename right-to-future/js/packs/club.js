/* club.js (пакет) — «Игровой клуб»: компьютеры запускают мини-игры из отдельных HTML-страниц (minigames/*.html).
 *
 * Как добавить игру: положить minigames/<id>.html, дописать запись в minigames/shared/catalog.js (поле pc — номер компьютера).
 * Каталог читают и клуб, и страницы игр. Награды за звёзды страница игры записывает в сохранение и в «сессию»,
 * поэтому после возврата в клуб прогресс сохраняется. */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, ui = RTF.ui, E = RTF.engine, D = RTF.draw, W = RTF.W;
  var R = function (x, y, w, h, c) { D.rect(x, y, w, h, c); };
  var CAT = window.MG_CATALOG || [], PCS = window.MG_PCS || {};
  var HUES = { 1: '#3b8bd9', 2: '#b05fd9', 3: '#2fb36b', 4: '#d9a22f', 5: '#d9573b', 6: '#3bd9c0' };
  var RKEY = 'right-to-future-minigames-v1';

  function records() { return RTF.json(RTF.store.get(RKEY), null) || {}; }
  function stars(n) { return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n); }

  function launch(game, pcX) {
    E.launchPage('minigames/' + game.id + '.html', 'club', { spawn: { x: pcX, y: 320 }, game: game.id, from: 'street' });
  }
  function pcMenu(pc, x) {
    var rec = records(), games = CAT.filter(function (g) { return g.pc === pc; }), info = PCS[pc] || { title: 'Компьютер' };
    S.state = 'activity'; RTF.input.clearAll();
    var actions = games.map(function (g) { var r = rec[g.id] || { stars: 0 }; return [g.icon + ' ' + g.title + ' ' + stars(r.stars), function () { launch(g, x); }]; });
    actions.push(['Отойти', E.resume]);
    ui.show('Компьютер · ' + info.title, ['Выбери игру. Она откроется на отдельной странице. Когда закончишь, вернёшься в клуб.']
      .concat(games.map(function (g) { return g.icon + ' ' + g.title + ' — ' + g.skills + '. ' + g.desc; })), actions, { wide: true });
  }
  function board() {
    var rec = records(), total = 0, have = 0;
    var rows = Object.keys(PCS).map(function (pc) {
      return '<b>' + PCS[pc].title + ':</b> ' + CAT.filter(function (g) { return String(g.pc) === pc; }).map(function (g) { var r = rec[g.id] || { stars: 0 }; total += 3; have += r.stars; return g.icon + ' ' + g.title + ' ' + stars(r.stars); }).join(' · ');
    });
    S.state = 'activity'; RTF.input.clearAll();
    ui.show('Таблица рекордов', ['Собрано звёзд: <b>' + have + '</b> из ' + total + '.'].concat(rows, ['Каждая новая звезда даёт +3 к здоровью мозга, очки и бонус к вниманию или образованию. Повторные игры дают лишь небольшой бонус.']), [['Закрыть', E.resume]], { wide: true });
  }

  var objects = [];
  Object.keys(PCS).map(Number).sort().forEach(function (pc, i) {
    var x = 150 + i * 100;
    objects.push({ id: 'pc' + pc, kind: 'computer', hue: HUES[pc], x: x, y: 262, label: (PCS[pc] || {}).label || 'Компьютер ' + pc, labelY: i % 2 ? 306 : 292, interact: function () { pcMenu(pc, x); } });
  });
  objects.push({ id: 'records', x: 790, y: 262, label: 'Таблица рекордов', labelY: 292,
    draw: function (g, o) { var x = o.x; R(x - 34, 150, 68, 70, '#2b3347'); R(x - 30, 154, 60, 62, '#12161f'); D.txt('★★★', x - 18, 178, '#f2c94c', 14); D.txt('ТОП', x - 12, 198, '#8af4a5', 12); R(x - 3, 220, 6, 20, '#3a4256'); R(x - 18, 238, 36, 5, '#3a4256'); },
    interact: board });
  objects.push({ id: 'tv', kind: 'tv', mount: 'wall', x: 890, y: 280, label: 'Телевизор', labelY: 238, switchable: false, radius: 190 });

  function deco(g) {
    var t = S.t || 0;
    R(0, 60, W, 6, '#232a3d');
    var glow = .65 + .35 * Math.sin(t * 2.4); g.save(); g.shadowColor = '#4be3ff'; g.shadowBlur = 14 * glow; D.txt('ИГРОВОЙ КЛУБ', 480, 52, '#7defff', 22, 'center'); g.restore();
    [[120, '♟', '#d9a22f'], [320, '🔟', '#2fb36b'], [640, '🧠', '#b05fd9'], [820, '⚡', '#3b8bd9']].forEach(function (p) { R(p[0] - 34, 82, 68, 52, '#171c28'); R(p[0] - 31, 85, 62, 46, p[2]); D.txt(p[1], p[0], 118, '#fff', 26, 'center'); });
    for (var i = 0; i < 6; i++) R(60 + i * 170, 140, 40, 2, 'rgba(120,230,255,.18)');
  }

  RTF.registerPack({ id: 'club', title: 'Игровой клуб: мини-игры', locations: [{
    id: 'club', title: 'ИГРОВОЙ КЛУБ', entry: 'page', street: { at: .67, label: 'ИГРОВОЙ КЛУБ', color: '#3d4a7a', when: function (c) { return c.n >= 3; } },
    room: { wall: '#222a3e', floor: '#2d3042', line: '#3a3f55', deco: deco },
    onEnter: function (ctx) {
      var id = ctx.opts && ctx.opts.game; if (!id) return;
      var g = CAT.filter(function (x) { return x.id === id; })[0], r = records()[id];
      if (g) setTimeout(function () { ui.msg('Ты вернулся из игры «' + g.title + '». Рекорд: ' + stars(r ? r.stars : 0) + '. Игры тренируют мозг: здоровье мозга растёт за новые звёзды.'); }, 50);
    },
    objects: objects
  }] });
})();
