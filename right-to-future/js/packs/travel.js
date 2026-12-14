/* travel.js (пакет) — «Путешествия»: вокзал Ульяновска → поезд → Москва → аэропорт → Вьетнам.
 * Показывает, как подключается целая сюжетная ветка без правок движка: маршруты + локации + узлы карты. */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, ui = RTF.ui, E = RTF.engine, D = RTF.draw, W = RTF.W, TR = RTF.travel;
  var R = function (x, y, w, h, c) { D.rect(x, y, w, h, c); };
  var w = function () { return RTF.save.data.world; };
  w.checks = function () { var x = w(); x.checks = x.checks || {}; return x.checks; };

  /* ---------- маршруты ---------- */
  TR.registerRoute({ id: 'ulyanovsk-moscow', from: 'station', to: 'moscow-station', title: 'Поезд Ульяновск → Москва', info: 'Ночной поезд до Казанского вокзала.', cost: 40, pair: 'moscow-ulyanovsk', mode: 'train',
    ride: { night: true, duration: 9, facts: ['Вечер. Поезд отходит от платформы Ульяновск-Центральный.', 'Ночью за окном тянутся мосты, реки и огни станций.', 'Утро. Впереди Москва и Казанский вокзал.'] } });
  TR.registerRoute({ id: 'moscow-ulyanovsk', from: 'moscow-station', to: 'station', title: 'Поезд Москва → Ульяновск', info: 'Обратный поезд домой.', cost: 40, pair: 'ulyanovsk-moscow', mode: 'train',
    ride: { night: false, duration: 8, facts: ['Поезд уходит с Казанского вокзала.', 'За окном — поля и перелески средней полосы.', 'Ульяновск. Ты дома.'] } });
  TR.registerRoute({ id: 'moscow-airport', from: 'moscow-city', to: 'airport-svo', title: 'Аэроэкспресс → Шереметьево', info: 'Поездка в аэропорт.', free: true, mode: 'train', ride: { duration: 5, speed: 520, facts: ['Едем в аэропорт: до рейса нужно успеть на регистрацию.', 'Шереметьево. Следуй указателям «Вылет».'] } });
  TR.registerRoute({ id: 'airport-moscow', from: 'airport-svo', to: 'moscow-city', title: 'Шереметьево → Москва', info: 'Возвращение в город.', free: true, mode: 'train', ride: { duration: 4, speed: 520, facts: ['Назад в город.'] } });
  TR.registerRoute({ id: 'moscow-hanoi', from: 'airport-svo', to: 'hanoi', title: 'Рейс Москва → Ханой', info: 'Дальний перелёт во Вьетнам.', cost: 120, pair: 'hanoi-moscow', mode: 'plane',
    requires: function () { return w().freeTravel || (w.checks().checkin && w.checks().passport); }, lockedMessage: 'Сначала регистрация и паспортный контроль.',
    onBoard: function (x) { x.checks = {}; }, ride: { duration: 10, facts: ['Взлёт. Москва остаётся внизу.', 'Над облаками: маршрут пересекает Евразию.', 'Снижение. Ханой встречает тёплым влажным воздухом.'] } });
  TR.registerRoute({ id: 'hanoi-moscow', from: 'hanoi', to: 'airport-svo', title: 'Рейс Ханой → Москва', info: 'Обратный перелёт.', cost: 120, pair: 'moscow-hanoi', mode: 'plane', ride: { duration: 9, facts: ['Взлёт из Ханоя.', 'Много часов над облаками — время подумать о планах.', 'Шереметьево. Добро пожаловать домой.'] } });

  TR.registerNode({ id: 'street', title: 'Ульяновск · улица', desc: 'Ты в родном городе.', start: true });
  TR.registerNode({ id: 'station', title: 'Ульяновск-Центральный (вокзал)', desc: 'Отсюда уходят поезда на Москву.', start: true });
  TR.registerNode({ id: 'moscow-station', title: 'Москва · Казанский вокзал', desc: 'Первая остановка в столице.' });
  TR.registerNode({ id: 'moscow-city', title: 'Москва · центр', desc: 'Красная площадь, библиотека, подработка, аэроэкспресс.' });
  TR.registerNode({ id: 'airport-svo', title: 'Москва · аэропорт Шереметьево', desc: 'Регистрация, паспортный контроль и посадка.' });
  TR.registerNode({ id: 'hanoi', title: 'Вьетнам · Ханой', desc: 'Озеро Хоанкьем, Храм литературы, уличное кафе.' });

  /* ---------- общие декорации ---------- */
  function hallDeco(title, wall) {
    return function (g, ctx) {
      var cam = S.cam;
      R(0, 60, W, 6, '#3c4247'); D.txt(title, 480 - cam * 0, 52, '#f1d98a', 18, 'center');
      for (var i = 0; i < 5; i++) { R(80 + i * 190 - cam, 76, 60, 90, '#bcd2dc'); R(84 + i * 190 - cam, 80, 52, 82, '#d8e8ee'); }
      R(900 - cam, 80, 40, 40, '#e8e6dc'); g.strokeStyle = '#222'; g.lineWidth = 2; g.beginPath(); g.arc(920 - cam, 100, 15, 0, 7); g.moveTo(920 - cam, 100); g.lineTo(920 - cam, 90); g.moveTo(920 - cam, 100); g.lineTo(928 - cam, 104); g.stroke();
    };
  }
  var rest = function () { return { id: 'restbench', x: 0, y: 270, label: 'Скамейка ожидания', labelY: 226, interact: function () { S.stamina = Math.min(100, S.stamina + 10); ui.hud(); ui.msg('Ты немного посидел: +10 энергии.'); } }; };

  /* ---------- локации ---------- */
  var locations = [];

  locations.push({ id: 'station', title: 'ЖД ВОКЗАЛ · Ульяновск-Центральный', entry: 'page', street: { at: .455, label: 'ВОКЗАЛ', color: '#5f6470', when: function (c) { return c.n >= 9; } },
    room: { wall: '#7a8087', floor: '#5b5f63', line: '#6c7075', deco: hallDeco('УЛЬЯНОВСК-ЦЕНТРАЛЬНЫЙ') },
    exits: [{ id: 'exit', x: 65, label: 'Выход в город', to: 'street' }, { id: 'platform', x: 895, label: 'Перрон · поезд на Москву', route: 'ulyanovsk-moscow' }],
    objects: [
      { id: 'checkout', x: 280, y: 262, label: 'Билетная касса', interact: function () { TR.ticketMenu('ulyanovsk-moscow'); } },
      Object.assign(rest(), { x: 470 }),
      { id: 'tv', kind: 'tv', mount: 'wall', x: 700, y: 270, label: 'Телевизор в зале ожидания', labelY: 238, switchable: false, radius: 250 }
    ] });

  locations.push({ noArea: true, id: 'moscow-station', title: 'МОСКВА · Казанский вокзал', entry: 'inline',
    room: { wall: '#85796a', floor: '#59544d', line: '#6a645b', deco: hallDeco('КАЗАНСКИЙ ВОКЗАЛ') },
    exits: [{ id: 'train', x: 65, label: 'Поезд домой (Ульяновск)', route: 'moscow-ulyanovsk' }, { id: 'city', x: 895, label: 'Выход в город', to: 'moscow-city' }],
    objects: [
      { id: 'checkout', x: 300, y: 262, label: 'Касса', interact: function () { S.state = 'activity'; ui.show('Касса', 'Обратный билет в Ульяновск уже входит в твою поездку: покупать ничего не нужно.', [['Понятно', E.resume]]); } },
      { id: 'tv', kind: 'tv', mount: 'wall', x: 560, y: 272, label: 'Телевизор в зале', labelY: 238, switchable: false, radius: 250 }
    ] });

  /* --- Москва, центр (прокручиваемая улица) --- */
  function dome(g, x, y, r, c1, c2) { g.fillStyle = c1; g.beginPath(); g.ellipse(x, y, r, r * 1.35, 0, Math.PI, 0); g.lineTo(x + r, y); g.closePath(); g.fill(); g.fillStyle = c2; for (var i = -1; i <= 1; i++) { g.fillRect(x + i * r * .45 - 1, y - r * 1.2, 2, r * 1.2); } R(x - 1, y - r * 1.6, 2, r * .35, '#e8c75a'); }
  locations.push({ noArea: true, id: 'moscow-city', title: 'МОСКВА · центр', entry: 'inline', width: 2300,
    room: { draw: function (g) {
      var cam = S.cam, sky = g.createLinearGradient(0, 0, 0, 215); sky.addColorStop(0, '#7fb2e0'); sky.addColorStop(1, '#d9eaf1'); g.fillStyle = sky; g.fillRect(0, 0, W, 215);
      for (var i = 0; i < 18; i++) { var bx = i * 150 - cam * .35, bh = 60 + (i * 37) % 70; R(bx, 190 - bh, 110, bh, ['#9aa7ad', '#a7a9a0', '#8f9aa6'][i % 3]); for (var k = 0; k < 6; k++) R(bx + 10 + (k % 3) * 32, 200 - bh + Math.floor(k / 3) * 26, 14, 16, '#5c6b78'); }
      var wx = 560 - cam; R(wx, 120, 900, 95, '#9a3f32'); for (i = 0; i < 45; i++) R(wx + i * 20, 112, 12, 10, '#9a3f32'); R(wx, 205, 900, 10, '#7d3228');
      [0, 380, 850].forEach(function (o) { var tx = wx + o; R(tx, 60, 36, 155, '#a8453a'); R(tx - 6, 56, 48, 8, '#8a362c'); g.fillStyle = '#2f6b4a'; g.beginPath(); g.moveTo(tx - 4, 56); g.lineTo(tx + 18, 14); g.lineTo(tx + 40, 56); g.fill(); R(tx + 17, 6, 2, 10, '#e8c75a'); R(tx + 10, 90, 16, 24, '#e7d9a0'); });
      var sx = 1180 - cam; R(sx - 80, 120, 160, 95, '#e9e1d2'); R(sx - 60, 100, 120, 24, '#c46a50'); dome(g, sx, 120, 26, '#3b8a6b', '#f1d98a'); dome(g, sx - 56, 140, 16, '#d9a23a', '#c74b3a'); dome(g, sx + 56, 140, 16, '#c74b3a', '#f1d98a'); dome(g, sx - 28, 122, 14, '#4a7fc0', '#f1d98a'); dome(g, sx + 28, 122, 14, '#7a5aa6', '#f1d98a');
      R(0, 215, W, 185, '#7d776e'); for (i = 0; i < 40; i++) { R(i * 60 - cam % 60, 215, 1, 185, '#6c665e'); } for (i = 0; i < 8; i++) R(0, 215 + i * 24, W, 1, '#6c665e');
      D.txt('МОСКВА', 20 - 0, 52, '#1f3b4d', 20);
    } },
    exits: [{ id: 'exit', x: 65, label: 'Казанский вокзал', to: 'moscow-station' }, { id: 'aeroexpress', x: 2235, label: 'Аэроэкспресс → Шереметьево', route: 'moscow-airport' }],
    objects: [
      { id: 'square', kind: 'sign', x: 900, y: 300, label: 'Красная площадь', hideLabel: false, labelY: 205, draw: function () { }, interact: function () {
        S.state = 'activity'; ui.show('Красная площадь', 'Главная площадь Москвы. Рядом — собор Василия Блаженного (XVI век), стены и башни Кремля и ГУМ. Столица — место, где встречаются история, образование и работа.', [['Сделать фото на память', function () { TR.reward('moscow-square', { quality: 3, karma: 1 }, 30, 'Яркие впечатления: +3 к качеству жизни.'); E.resume(); }], ['Идти дальше', E.resume]]); } },
      { id: 'library', kind: 'shelf', x: 1500, y: 262, label: 'Российская государственная библиотека', labelY: 240, interact: function () { TR.reward('moscow-library', { education: 4, focus: 2 }, 25); RTF.Book.menu(); } },
      { id: 'cafe', kind: 'table', x: 1750, y: 268, label: 'Кафе на площади', interact: function () {
        S.state = 'activity'; ui.show('Кафе', 'Время перекусить. На большом экране рядом крутят рекламу. Алкоголь вредит коре мозга, репродуктивной системе и ДНК, лучше выбрать еду.', [
          ['Салат, суп и чай', function () { S.stamina = 100; TR.reward('moscow-cafe', { quality: 2, focus: 2 }, 10, 'Сытный и полезный обед: энергия восстановлена.'); E.resume(); }],
          ['Бокал вина', function () { RTF.health.drinkNow(1); }],
          ['Сладкая газировка и чипсы', function () { S.stamina = Math.min(100, S.stamina + 20); TR.reward('moscow-cafe-junk', { quality: -3, focus: -2 }, 0, 'Быстро, но вредно: качество жизни и внимание снизились.'); E.resume(); }], ['Не заказывать', E.resume]]); } },
      { id: 'tv', kind: 'tv', mount: 'wall', scale: 1.5, top: 70, x: 1960, y: 280, label: 'Уличный экран', labelY: 238, switchable: false, radius: 330 },
      { id: 'gig', kind: 'counter', x: 1250, y: 270, label: 'Подработка: курьер', interact: function () {
        var x = w(); if ((x.gigs || 0) >= 3) { ui.msg('На сегодня заказов больше нет.'); return; } S.state = 'activity';
        ui.show('Курьер', 'Заказ: доставить документы через площадь. Заказов за поездку: ' + (x.gigs || 0) + '/3.', [
          ['Доставить аккуратно и вовремя (+30)', function () { x.gigs = (x.gigs || 0) + 1; RTF.wallet.add(30); S.life.reputation += 1; E.limitLife(); ui.hud(); E.resume(); ui.msg('+30 условных денежных единиц.'); }],
          ['Спешить, нарушая правила (+10)', function () { x.gigs = (x.gigs || 0) + 1; RTF.wallet.add(10); S.life.reputation -= 2; S.life.risk += 3; E.limitLife(); ui.hud(); E.resume(); ui.msg('Безопасность важнее скорости: +10, репутация снизилась.'); }], ['Отказаться', E.resume]]); } }
    ] });

  /* --- Аэропорт --- */
  locations.push({ noArea: true, id: 'airport-svo', title: 'АЭРОПОРТ · Шереметьево', entry: 'page',
    room: { wall: '#8a98a6', floor: '#a7a39a', line: '#b6b2a9', base: '#5a6470', deco: function (g) {
      R(0, 60, W, 6, '#3c4a57'); D.txt('ВЫЛЕТ · DEPARTURES', 480, 52, '#f1d98a', 18, 'center');
      for (var i = 0; i < 4; i++) { R(80 + i * 220, 76, 180, 110, '#bfe0f2'); R(84 + i * 220, 80, 172, 102, '#d9eef7'); } g.fillStyle = '#eef1f4'; g.beginPath(); g.ellipse(250, 150, 60, 10, 0, 0, 7); g.fill(); R(215, 148, 70, 3, '#c93c3c'); g.beginPath(); g.ellipse(690, 130, 50, 8, 0, 0, 7); g.fill();
    } },
    exits: [{ id: 'exit', x: 65, label: 'Назад в Москву', route: 'airport-moscow' }, { id: 'gate', x: 895, label: 'Посадка · рейс на Ханой', route: 'moscow-hanoi', requires: function () { return w().freeTravel || (w.checks().checkin && w.checks().passport); }, lockedMessage: 'Сначала регистрация и паспортный контроль.' }],
    objects: [
      { id: 'checkout', x: 250, y: 262, label: 'Стойка регистрации', interact: function () {
        var x = w(); if (!TR.tickets('moscow-hanoi') && !x.freeTravel) { TR.ticketMenu('moscow-hanoi'); return; }
        if (w.checks().checkin) { ui.msg('Регистрация уже пройдена.'); return; } w.checks().checkin = true; RTF.save.persist(); S.state = 'activity'; ui.show('Регистрация', 'Багаж сдан, посадочный талон получен. Дальше — паспортный контроль.', [['Хорошо', E.resume]]); } },
      { id: 'passport', kind: 'counter', x: 520, y: 262, label: 'Паспортный контроль', interact: function () {
        if (!w.checks().checkin && !w().freeTravel) { ui.msg('Сначала пройди регистрацию.'); return; } if (w.checks().passport) { ui.msg('Контроль уже пройден. Иди на посадку.'); return; }
        w.checks().passport = true; RTF.save.persist(); S.state = 'activity'; ui.show('Паспортный контроль', 'Документы в порядке (в игре — условно). Можно идти к выходу на посадку.', [['Хорошо', E.resume]]); } },
      Object.assign(rest(), { x: 400 }),
      { id: 'tv', kind: 'tv', mount: 'wall', x: 770, y: 280, label: 'Телевизор в зале ожидания', labelY: 238, switchable: false, radius: 260 }
    ] });

  /* --- Ханой --- */
  function lantern(g, x, y) { R(x - 1, y - 24, 2, 24, '#444'); g.fillStyle = '#c93c3c'; g.beginPath(); g.ellipse(x, y, 7, 9, 0, 0, 7); g.fill(); R(x - 3, y + 8, 6, 3, '#e8c75a'); }
  locations.push({ noArea: true, id: 'hanoi', title: 'ВЬЕТНАМ · Ханой', entry: 'page', width: 2400,
    room: { draw: function (g) {
      var cam = S.cam, sky = g.createLinearGradient(0, 0, 0, 215); sky.addColorStop(0, '#f0c987'); sky.addColorStop(1, '#f6e6c4'); g.fillStyle = sky; g.fillRect(0, 0, W, 215);
      var cols = ['#d9a05b', '#7fb0a0', '#e0b6b0', '#9ec1d6', '#e6d27a'];
      for (var i = 0; i < 40; i++) { var bx = i * 78 - cam * .6, bh = 110 + (i * 53) % 50; if (bx < -90 || bx > W + 10) continue; R(bx, 205 - bh, 70, bh, cols[i % 5]); R(bx, 205 - bh, 70, 6, '#a3592f'); for (var k = 0; k < 3; k++) { R(bx + 8, 205 - bh + 18 + k * 32, 20, 22, '#4b5b64'); R(bx + 40, 205 - bh + 18 + k * 32, 20, 22, '#4b5b64'); R(bx + 5, 205 - bh + 40 + k * 32, 60, 3, '#6b6b60'); } }
      var lx = 720 - cam; R(lx - 220, 150, 440, 65, '#5aa0a8'); for (i = 0; i < 14; i++) R(lx - 200 + i * 28, 165 + (i % 3) * 14, 16, 2, '#9ed2d6'); R(lx - 6, 118, 12, 34, '#a69a7a'); R(lx - 14, 108, 28, 12, '#b9ad8b'); R(lx - 6, 98, 12, 10, '#a69a7a');
      var tx = 1330 - cam; R(tx - 90, 130, 180, 85, '#b8452f'); R(tx - 110, 118, 220, 16, '#7a2d20'); R(tx - 90, 104, 180, 14, '#8f3a27'); R(tx - 30, 160, 60, 55, '#2a1c16'); R(tx - 100, 112, 18, 8, '#e8c75a'); R(tx + 82, 112, 18, 8, '#e8c75a');
      R(0, 215, W, 185, '#8a8478'); for (i = 0; i < 12; i++) R(0, 215 + i * 16, W, 1, '#7a7468');
      for (i = 0; i < 12; i++) lantern(g, (i * 210 + 40) - cam, 110);
      D.txt('HÀ NỘI', 20, 52, '#5b2d14', 20);
    } },
    exits: [{ id: 'exit', x: 65, label: 'Нойбай · домой', route: 'hanoi-moscow' }],
    objects: [
      { id: 'lake', kind: 'sign', x: 700, y: 300, label: 'Озеро Хоанкьем', labelY: 205, draw: function () { }, interact: function () {
        S.state = 'activity'; ui.show('Озеро Хоанкьем', 'Озеро в центре Ханоя: по преданию, его назвали «озером Возвращённого меча». Утром вокруг гуляют, занимаются гимнастикой и играют в шахматы.', [['Прогуляться вокруг озера', function () { TR.reward('hanoi-lake', { quality: 4, karma: 1 }, 30, 'Спокойная прогулка: +4 к качеству жизни.'); E.resume(); }], ['Идти дальше', E.resume]]); } },
      { id: 'temple', kind: 'sign', x: 1330, y: 300, label: 'Храм литературы', labelY: 205, draw: function () { }, interact: function () {
        S.state = 'activity'; ui.show('Храм литературы', ['Основан в XI веке; рядом с ним в 1076 году открылась первая в стране императорская академия. Здесь чтили учёность и учителей.', 'Вопрос: чему посвящён этот храм?'], [
          ['Конфуцию и учёности', function () { TR.reward('hanoi-temple', { education: 5, focus: 2 }, 50, 'Верно! +5 к образованию.'); S.state = 'activity'; ui.show('Верно', 'Храм посвящён Конфуцию и учёности — это один из старейших центров образования Вьетнама.', [['Продолжить', E.resume]]); }],
          ['Морским богам', function () { S.state = 'activity'; ui.show('Не совсем', 'Подсказка: речь о мыслителе и об учёбе. Попробуй ещё раз.', [['Назад', E.resume]]); }],
          ['Военным победам', function () { S.state = 'activity'; ui.show('Не совсем', 'Подсказка: храм связан с образованием, а не с войной.', [['Назад', E.resume]]); }]]); } },
      { id: 'cafe', kind: 'table', x: 1800, y: 268, label: 'Уличное кафе', interact: function () {
        S.state = 'activity'; ui.show('Уличное кафе', 'Пахнет бульоном и свежей зеленью. Над стойкой висит телевизор с рекламой.', [
          ['Фо с говядиной и зеленью', function () { S.stamina = 100; TR.reward('hanoi-pho', { quality: 3, focus: 2 }, 20, 'Горячий суп с овощами: энергия восстановлена.'); E.resume(); }],
          ['Местное пиво', function () { RTF.health.drinkNow(1); }],
          ['Кофе с яйцом', function () { S.stamina = Math.min(100, S.stamina + 30); TR.reward('hanoi-coffee', { quality: 1 }, 10, 'Необычный десерт-напиток. Вкусно, но сладко.'); E.resume(); }], ['Не заказывать', E.resume]]); } },
      { id: 'tv', kind: 'tv', mount: 'wall', x: 1960, y: 278, label: 'Телевизор в кафе', labelY: 238, switchable: false, radius: 240 },
      { id: 'phrases', kind: 'desk', x: 2200, y: 268, label: 'Разговорник', interact: function () {
        S.state = 'activity'; ui.show('Разговорник', 'Xin chào — «здравствуйте». Tạm biệt — «до свидания». Как сказать «спасибо»?', [
          ['Cảm ơn', function () { TR.reward('hanoi-phrases', { support: 3, education: 2 }, 30, 'Верно! Знание языка сближает.'); S.state = 'activity'; ui.show('Верно', 'Cảm ơn — «спасибо». Вежливость понимают везде.', [['Продолжить', E.resume]]); }],
          ['Xin chào', function () { S.state = 'activity'; ui.show('Не совсем', 'Xin chào — это «здравствуйте». Попробуй ещё раз.', [['Назад', E.resume]]); }],
          ['Tạm biệt', function () { S.state = 'activity'; ui.show('Не совсем', 'Tạm biệt — это «до свидания». Попробуй ещё раз.', [['Назад', E.resume]]); }]]); } }
    ] });

  RTF.registerPack({ id: 'travel', title: 'Путешествия: вокзал → Москва → Вьетнам', locations: locations });
})();
