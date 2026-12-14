/* training.js — упражнения (турник, отжимания). Логика повторений отделена от рисования:
 * анимацию строит RTF.Character.drawPullup / drawPushup по одному параметру v (глубина повторения 0…1),
 * поэтому тело всегда в согласованном положении: руки на перекладине / кисти на полу, носки на месте. */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, ui = RTF.ui, E = RTF.engine, D = RTF.draw, dist = RTF.util.dist, $ = RTF.$;
  var rules = {
    pull: { name: 'Подтягивания', cap: 8, energy: 5, heal: 3, period: 1.15, obj: 'pullbar' },
    push: { name: 'Отжимания', cap: 10, energy: 4, heal: 2, period: .95, obj: 'pushmat' }
  };
  var tr = {
    name: 'training', rules: rules,
    menu: function (kind) {
      var rule = rules[kind];
      if (S.sport[kind] >= rule.cap) { ui.msg('Лимит упражнения на эту главу выполнен.'); return; }
      S.state = 'activity';
      ui.show(rule.name, 'Нажимай ' + RTF.labelKey('jump') + ' / «Прыжок» для каждого повторения и дожидайся, пока тело вернётся в исходное положение. ' + (kind === 'pull' ? 'Повторение засчитывается, когда подбородок поднялся над перекладиной и ты плавно опустился.' : 'Повторение засчитывается, когда ты опустился почти до пола и выпрямил руки.') + ' Упражнения повышают игровое здоровье, но расходуют энергию.',
        [['Начать подход', function () { tr.start(kind); }], ['Отмена', E.resume]]);
    },
    start: function (kind) {
      var rule = rules[kind], o = RTF.Room.objects().filter(function (a) { return a.id === rule.obj; })[0];
      if (!rule || !o || S.sport[kind] >= rule.cap || dist(S.p, o) >= 76) { E.resume(); return false; }
      S.training = { kind: kind, t: 0, pressed: false, pending: false, obj: o, enter: 0, flash: 0, reps: 0 };
      S.p.x = o.x; S.p.y = o.y; S.p.z = 0; S.p.vz = 0; S.p.pose = 'idle'; E.resume();
      ui.msg(rule.name + ': ' + RTF.labelKey('jump') + ' — повторение; ' + RTF.labelKey('f') + ' — закончить.'); return true;
    },
    stop: function () {
      if (!S.training) return; S.training = null; S.p.pose = 'idle'; RTF.input.clearAll(); ui.msg('Подход завершён. Можно продолжить прогулку.');
    },
    update: function (dt) {
      var a = S.training; if (!a || S.state !== 'playing') return;
      var rule = rules[a.kind]; a.enter = Math.min(1, a.enter + dt / .4); a.flash = Math.max(0, a.flash - dt);
      a.t = Math.max(0, a.t - dt);
      var down = RTF.input.held('jump');
      if (down && !a.pressed) {
        if (a.enter < 1 || a.t > 0) { a.flash = .6; ui.msg('Не торопись: сначала закончи текущее повторение.'); }
        else {
          if (S.sport[a.kind] >= rule.cap) { tr.stop(); ui.msg('Лимит упражнения выполнен.'); return; }
          if (S.stamina < rule.energy) { tr.stop(); ui.msg('Недостаточно энергии. Отдохни.'); return; }
          a.t = rule.period; a.pending = true; S.stamina -= rule.energy; ui.hud();
        }
      }
      a.pressed = down;
      if (a.t === 0 && a.pending) {
        a.pending = false; S.sport[a.kind]++; var life = S.life; life.trainingTotal++; life.fitness += .5; RTF.health.heal(.8); S.p.hp = Math.min(100, S.p.hp + rule.heal); S.points += 5; E.limitLife(); a.reps++; a.rise = 1; (function (st) { if (st && a.reps > (st.streak || 0)) st.streak = a.reps; })(RTF.save.data.journal && RTF.save.data.journal.stats);
        ui.hud(); ui.msg(rule.name + ': ' + S.sport[a.kind] + '/' + rule.cap + ' · +' + rule.heal + ' к игровому здоровью');
        if (S.sport[a.kind] >= rule.cap) { tr.stop(); ui.msg(rule.name + ': подход завершён.'); }
      }
      if (a.rise) a.rise = Math.max(0, a.rise - dt * 1.4);
    },
    /** Рисует упражнение вместо обычного спрайта героя. */
    draw: function (g) {
      var a = S.training, rule = rules[a.kind], o = a.obj, look = RTF.heroLook(), cam = S.cam;
      var u = a.t > 0 ? 1 - a.t / rule.period : 0, v = RTF.Character.repCurve(u), e = RTF.util.smooth(a.enter);
      g.save(); g.translate(-cam, 0);
      if (a.kind === 'pull') RTF.Character.drawPullup(g, { x: o.x, barY: RTF.props.BAR_Y, groundY: o.y + 12, v: v, look: look, t: S.t, dy: (1 - e) * 26 });
      else { g.save(); g.translate(0, -(1 - e) * 16); RTF.Character.drawPushup(g, { x: o.x - 58, groundY: o.y + 3, v: v, look: look }); g.restore(); }
      if (a.rise) D.txt('+1', o.x + 40, 150 - (1 - a.rise) * 24, 'rgba(190,240,190,' + a.rise + ')', 20);
      g.restore();
      D.txt(rule.name + ' ' + S.sport[a.kind] + '/' + rule.cap + ' · ' + RTF.labelKey('jump') + ' — повтор · ' + RTF.labelKey('f') + ' — выход', 15, 50, '#f0f4e6', 15);
      var bx = 15, by = 60; D.rect(bx, by, 160, 6, '#2a3a32'); D.rect(bx, by, 160 * u, 6, a.flash > 0 ? '#e08a6e' : '#9be9a8');
      if (a.flash > 0) D.txt('Не торопись!', bx + 170, by + 7, '#f0b49c', 13);
    }
  };
  RTF.registerSystem('training', tr);
  RTF.events.on('hud', function () {
    var el = $('sportHud'); if (!el) return; var l = S.life;
    var text = 'Спорт · Подготовка: ' + Math.round(l.fitness) + '/100 · Подтягивания: ' + S.sport.pull + '/8 · Отжимания: ' + S.sport.push + '/10 · Всего: ' + l.trainingTotal;
    if (el.textContent !== text) el.textContent = text;
  });
})();
