/* shop.js — миссия «Поход в магазин». */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, ui = RTF.ui, E = RTF.engine;
  var groceries = [{ id: 'bread', name: 'Хлеб', price: 35 }, { id: 'milk', name: 'Молоко', price: 55 }, { id: 'apple', name: 'Яблоки', price: 45 }, { id: 'juice', name: 'Сок (не в списке)', price: 40 }];
  var total = function () { return S.mission.basket.reduce(function (s, id) { return s + groceries.filter(function (g) { return g.id === id; })[0].price; }, 0); };
  var shop = {
    create: function () { return { kind: 'shop', budget: 150, basket: [], paid: false, result: null }; },
    ready: function (m) { return m.paid; },
    hint: function (m) { return m.paid ? 'Покупки оплачены. Дойди до выхода справа.' : 'Зайди в магазин, выбери хлеб, молоко и яблоки, затем оплати покупки на кассе.'; },
    hud: function (m) { return ' · Бюджет: ' + m.budget + ' · В корзине: ' + total() + ' руб.'; },
    menu: function () {
      var m = S.mission; if (!m || m.kind !== 'shop') { ui.msg('Здесь можно рассмотреть товары.'); return; }
      if (m.paid) { ui.msg('Покупки уже оплачены.'); return; } S.state = 'activity';
      ui.show('Список покупок', 'Хлеб, молоко, яблоки. Бюджет: ' + m.budget + ' игровых рублей. Корзина: ' + (m.basket.map(function (id) { return groceries.filter(function (g) { return g.id === id; })[0].name; }).join(', ') || 'пуста') + '. Сумма: ' + total(),
        groceries.map(function (item) {
          return [(m.basket.indexOf(item.id) >= 0 ? 'Убрать ' : 'Добавить ') + item.name + ' — ' + item.price, function () {
            if (m.basket.indexOf(item.id) >= 0) m.basket = m.basket.filter(function (id) { return id !== item.id; });
            else if (total() + item.price <= m.budget) m.basket.push(item.id);
            else { ui.show('Не хватает денег', 'Убери лишние товары, чтобы уложиться в бюджет.', [['Вернуться к полке', shop.menu]]); return; }
            ui.hud(); shop.menu();
          }];
        }).concat([['Продолжить к кассе', E.resume]]));
    },
    checkout: function () {
      var m = S.mission; if (!m || m.kind !== 'shop') { ui.msg('Касса. Сейчас покупки не нужны.'); return; }
      if (m.paid) { ui.msg('Чек получен.'); return; }
      if (!['bread', 'milk', 'apple'].every(function (id) { return m.basket.indexOf(id) >= 0; }) || total() > m.budget) { S.state = 'activity'; ui.show('Касса', 'Проверь список и бюджет. Все три продукта нужны для выполнения поручения.', [['Вернуться к полке', E.resume]]); return; }
      S.state = 'activity';
      ui.show('Касса', 'Сумма: ' + total() + ' руб. Сдача: ' + (m.budget - total()) + ' руб.', [['Оплатить', function () { m.paid = true; m.result = { total: total(), change: m.budget - total() }; E.once('purchase', function () { S.life.reputation += 4; S.life.focus += 2; S.points += 45; }); E.resume(); }], ['Отмена', E.resume]]);
    }
  };
  RTF.registerMission('shop', shop);
})();
