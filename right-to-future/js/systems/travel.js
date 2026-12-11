/* travel.js — билеты, маршруты и карта мира. Маршруты регистрируются пакетами:
 *   RTF.travel.registerRoute({ id, from, to, title, cost, pair, mode:'train'|'plane', ride:{...} })
 * Билет покупается «туда-обратно» (pair): обратный маршрут уже оплачен, застрять в пути нельзя. */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, ui = RTF.ui, E = RTF.engine;
  var routes = {}, nodes = [];
  var world = function () { return RTF.save.data.world; };

  var tr = RTF.travel = {
    routes: routes, nodes: nodes,
    registerRoute: function (r) { routes[r.id] = r; return r; },
    registerNode: function (n) { nodes.push(n); return n; },
    tickets: function (id) { return world().tickets[id] || 0; },
    money: function () { return world().freeTravel ? '∞ (режим исследования)' : RTF.wallet.get() + ' усл. ед.'; },
    ticketMenu: function (id) {
      var r = routes[id]; if (!r) return; S.state = 'activity';
      var have = tr.tickets(id), cost = world().freeTravel ? 0 : r.cost, can = RTF.wallet.canPay(cost);
      var body = [r.title + ' · ' + r.info, 'Цена билета «туда-обратно»: ' + (cost ? cost + ' усл. ед.' : 'бесплатно (режим исследования)') + '. Твои деньги: ' + tr.money() + '. ' + (have ? 'Билет у тебя уже есть.' : 'Билета пока нет.'),
        can || have ? '' : 'Не хватает денег. Заработай на работе (глава 14 и далее) или подработай в Москве.'];
      var actions = [];
      if (!have) actions.push(['Купить билет' + (cost ? ' — ' + cost : ''), function () {
        if (!RTF.wallet.pay(cost)) { ui.msg('Недостаточно денег.'); return tr.ticketMenu(id); }
        var w = world(); w.tickets[id] = (w.tickets[id] || 0) + 1; if (r.pair) w.tickets[r.pair] = (w.tickets[r.pair] || 0) + 1; RTF.save.persist(); ui.hud();
        S.state = 'activity'; ui.show('Билет куплен', 'Билет «туда-обратно» оформлен. Теперь можно идти к посадке.', [['Хорошо', E.resume]]);
      }, !can]);
      actions.push([have ? 'Понятно' : 'Отмена', E.resume]);
      ui.show('Касса', body, actions);
    },
    /** Посадка: проверка билета и запуск анимации поездки. */
    board: function (id) {
      var r = routes[id]; if (!r) return; var w = world();
      if (r.requires && !r.requires()) { ui.msg(r.lockedMessage || 'Сюда пока нельзя.'); return; }
      if (!r.free && !w.tickets[id] && !w.freeTravel) { ui.msg('Нужен билет. Купите его в кассе.'); return; }
      if (!r.free && w.tickets[id]) w.tickets[id]--;
      if (r.onBoard) r.onBoard(w);
      if (S.loc && S.loc.id === 'station' && w.homeLevel == null) w.homeLevel = S.n;
      if (r.id === 'ulyanovsk-moscow') w.gigs = 0;
      w.trips++; w.visited[r.to] = true; RTF.save.persist();
      RTF.input.clearAll(); S.training = null;
      RTF.RideScene.start(r, function () { E.openLocation(r.to, { from: r.from, spawn: r.spawn }); });
    },
    /** Разовая награда (сохраняется навсегда, не теряется при выходе из главы). */
    reward: function (key, fx, points, text) {
      var w = world(); w.rewards = w.rewards || {};
      if (w.rewards[key]) { ui.msg('Здесь ты уже был: повторная награда не начисляется.'); return false; }
      w.rewards[key] = 1; var sv = RTF.save.data.life;
      Object.keys(fx || {}).forEach(function (k) { S.life[k] = (S.life[k] || 0) + fx[k]; sv[k] = (sv[k] || 0) + fx[k]; });
      S.points += points || 0; E.limitLife(); ['focus', 'education', 'support', 'risk', 'reputation', 'quality', 'karma'].forEach(function (k) { sv[k] = Math.max(k === 'karma' ? -100 : 0, Math.min(100, sv[k])); });
      RTF.save.persist(); ui.hud(); if (text) ui.msg(text); return true;
    },
    openMap: function () {
      if (['playing', 'intro', 'paused', 'won'].indexOf(S.state) < 0) { ui.msg('Сначала закрой текущее окно.'); return; }
      var w = world(), prev = S.state, last = ui.last; if (prev === 'playing') S.state = 'paused';
      var body = ['Маршрут: Ульяновск → Москва → аэропорт → Вьетнам. Билеты покупаются на вокзале и в аэропорту. Деньги: ' + tr.money() + '.', 'Режим исследования: ' + (w.freeTravel ? 'ВКЛ — билеты бесплатны, можно переходить между точками мира.' : 'ВЫКЛ — нужно покупать билеты.')];
      var actions = [['Закрыть', function () { if (prev === 'playing') E.resume(); else if (last) ui.show(last[0], last[1], last[2], last[3]); }]];
      actions.push([w.freeTravel ? 'Выключить режим исследования' : 'Включить режим исследования (бесплатные билеты)', function () { w.freeTravel = !w.freeTravel; RTF.save.persist(); S.state = prev; tr.openMap(); }]);
      nodes.forEach(function (n) {
        var seen = n.start || w.visited[n.id], can = w.freeTravel && E.sceneName !== 'ride';
        actions.push([(seen ? '✓ ' : '🔒 ') + n.title + (can ? ' — перейти' : ''), function () {
          if (!can) { S.state = 'activity'; ui.show(n.title, n.desc + (seen ? ' Ты здесь уже бывал.' : ' Туда ещё не добирался.') + ' Чтобы попасть сюда, купи билет на вокзале/в аэропорту или включи режим исследования.', [['Назад', function () { S.state = prev; tr.openMap(); }]]); return; }
          w.visited[n.id] = true; RTF.save.persist(); S.state = prev; ui.hide();
          if (n.id === 'street') { E.returnToStreet({ spawnAt: 'station' }); S.state = 'playing'; } else E.openLocation(n.id, { from: 'map' });
        }]);
      });
      ui.show('Карта мира', body, actions, { noPrimary: false });
      ui.last = last;
    }
  };
})();
