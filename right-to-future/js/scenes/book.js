/* book.js — мини-игры «книги»: космос и лабиринт. Вызывается из любой локации: RTF.Book.menu(). */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, clamp = RTF.util.clamp, D = RTF.draw, ui = RTF.ui, E = RTF.engine, W = RTF.W, H = RTF.H;
  var maze = ['1111111111111', '1000001000001', '1011101011101', '1010001010001', '1010111010101', '1000100010101', '1110101110101', '1000000000001', '1111111111111'];
  var bg = null;
  var Book = RTF.Book = {
    menu: function () {
      S.state = 'activity';
      ui.show('Книжная полка', 'Выбери книгу. Чтение открывает отдельный воображаемый мир.', [['Космическое приключение', function () { Book.start('space'); }], ['Тайна лабиринта', function () { Book.start('maze'); }], ['Вернуться', E.resume]]);
    },
    start: function (kind) {
      bg = { kind: kind, x: S.p.x, y: S.p.y, px: 1, py: 1, tick: 0, stars: [{ x: 240, y: 110 }, { x: 485, y: 300 }, { x: 725, y: 150 }], sx: 90, sy: 200, prev: E.sceneName };
      E.setScene('book'); E.resume(); ui.msg(kind === 'maze' ? 'Найди выход из лабиринта.' : 'Собери три звезды, затем долети до маяка справа.');
    },
    exit: function (won) {
      var b = bg; if (!b) return; bg = null; S.p.x = b.x; S.p.y = b.y; E.setScene(b.prev);
      if (won) E.once('book-' + b.kind, function () { S.life.education += 6; S.life.focus += 4; S.points += 50; RTF.health.heal(4, 'чтение тренирует мозг.'); });
      RTF.input.clearAll(); ui.msg(won ? 'Книга прочитана: +50 очков при первом завершении.' : 'Ты закрыл книгу.');
    },
    update: function (dt) {
      var h = function (k) { return RTF.input.held(k); }, b = bg;
      var dx = Number(h('ArrowRight')) - Number(h('ArrowLeft')), dy = Number(h('ArrowDown')) - Number(h('ArrowUp')), len = Math.hypot(dx, dy) || 1;
      if (b.kind === 'maze') {
        b.tick = Math.max(0, b.tick - dt);
        if ((dx || dy) && b.tick === 0) { var x = b.px + (dx || 0), y = b.py + (dx ? 0 : dy); if (maze[y] && maze[y][x] === '0') { b.px = x; b.py = y; } b.tick = .13; if (b.px === 11 && b.py === 7) Book.exit(true); }
      } else {
        b.sx = clamp(b.sx + dx / len * 210 * dt, 30, 930); b.sy = clamp(b.sy + dy / len * 210 * dt, 50, 370);
        b.stars = b.stars.filter(function (a) { return Math.hypot(a.x - b.sx, a.y - b.sy) > 26; }); if (!b.stars.length && b.sx > 875) Book.exit(true);
      }
    },
    interact: function () { Book.exit(false); },
    draw: function (g) {
      D.g = g; var b = bg, R = D.rect; R(0, 0, W, H, '#202a2b');
      if (b.kind === 'maze') {
        var size = 34, ox = (W - 13 * size) / 2, oy = 53;
        for (var y = 0; y < maze.length; y++) for (var x = 0; x < maze[y].length; x++) R(ox + x * size, oy + y * size, size - 1, size - 1, maze[y][x] === '1' ? '#52645a' : '#172a23');
        R(ox + 11 * size, oy + 7 * size, size - 1, size - 1, '#8be3a2'); R(ox + b.px * size + 8, oy + b.py * size + 8, 18, 18, '#ebcb8d'); D.txt('КНИГА · ЛАБИРИНТ', 20, 26);
      } else {
        R(0, 0, W, H, '#141b35'); for (var i = 0; i < 80; i++) R((i * 137) % W, (i * 83) % H, 2, 2, '#6c86a9');
        b.stars.forEach(function (a) { R(a.x - 6, a.y - 6, 12, 12, '#f1d58d'); R(a.x - 2, a.y - 12, 4, 24, '#f1d58d'); });
        R(880, 48, 22, 310, b.stars.length ? '#46516a' : '#83dea4'); R(b.sx - 18, b.sy - 6, 36, 12, '#b4cadc'); R(b.sx - 7, b.sy - 15, 14, 30, '#83a7cb'); R(b.sx - 24, b.sy - 3, 8, 6, '#e8b16e');
        D.txt('КНИГА · КОСМОС · осталось звёзд: ' + b.stars.length, 20, 26);
      }
    }
  };
  E.registerScene('book', Book);
})();
