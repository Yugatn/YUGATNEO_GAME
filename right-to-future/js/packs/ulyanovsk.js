/* ulyanovsk.js — ПАКЕТ КОНТЕНТА «Ульяновск»: 17 глав кампании (12–32 года), городские темы, помещения.
 * Образец для новых пакетов: RTF.registerPack({ id, themes, missions, levels, locations, init }).
 * Главы только ДОБАВЛЯЮТСЯ в конец списка — номер главы используется в сохранениях. */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, ui = RTF.ui, E = RTF.engine, D = RTF.draw, W = RTF.W;
  var R = function (x, y, w, h, c) { D.rect(x, y, w, h, c); };

  /* ---------- темы улицы ---------- */
  var themes = {
    'default': { bg: '#35444b', sky: '#455761', sidewalk: '#8d8d80', goal: '#596f60' },
    school: { goal: '#827d68' }, study: { goal: '#788c8c' }, shop: { goal: '#847460' }, home: { goal: '#776b70' }, work: { goal: '#596f60' },
    party: { bg: '#303447', sky: '#272e40', goal: '#857189' },
    sport: { goal: '#587c55', backdrop: function (g, cam) { for (var i = 0; i < 8; i++) { var x = i * 130 - cam * .5; R(x, 140, 90, 48, '#4a7354'); R(x + 10, 145, 3, 38, '#d5dfce'); R(x + 75, 145, 3, 38, '#d5dfce'); } } },
    beach: { bg: '#759eb6', sidewalk: '#bda16d', goal: '#b5a06d', backdrop: function (g, cam) { R(0, 85, W, 103, '#447f96'); for (var i = 0; i < 12; i++) R((i * 94 - cam * .2) % W, 108 + (i % 4) * 15, 48, 2, '#9eb9bd'); R(0, 170, W, 44, '#c4ac78'); } }
  };
  Object.keys(themes).forEach(function (k) { if (k !== 'default') themes[k] = Object.assign({}, themes['default'], themes[k]); });

  /* ---------- главы ---------- */
  var levels = [
    {"id": "first-choice", "title": "Первый выбор", "age": 12, "area": "Ближнее Засвияжье", "goal": "ШКОЛА", "brief": "Ребята предлагают сигарету. Выбери свой путь.", "theme": "school", "event": {"title": "Компания во дворе", "text": "Ровесники предлагают сигарету и алкоголь.", "safe": "Отказаться и идти дальше", "risky": "Согласиться на алкоголь", "support": "Обратиться за поддержкой"}, "drinking": true, "educationStage": false, "startEvent": true},
    {"id": "road-to-school", "title": "Дорога в школу", "age": 13, "area": "Дальнее Засвияжье", "goal": "ШКОЛА", "brief": "Доберись до уроков вовремя.", "theme": "school", "event": {"title": "Перед уроками", "text": "Знакомые зовут прогулять уроки.", "safe": "Идти в школу", "risky": "Пропустить занятия", "support": "Поговорить с учителем"}, "drinking": false, "educationStage": true},
    {"id": "shop-trip", "title": "Поход в магазин", "age": 13, "area": "Пески", "goal": "МАГАЗИН", "brief": "Купи продукты для дома.", "theme": "shop", "event": {"title": "У магазина", "text": "Компания предлагает алкоголь вместо покупки продуктов.", "safe": "Отказаться, выполнить поручение", "risky": "Выпить с компанией", "support": "Позвать взрослого"}, "drinking": true, "educationStage": false, "mission": "shop"},
    {"id": "birthday", "title": "День рождения", "age": 14, "area": "Даманский", "goal": "ДОМ", "brief": "На празднике начали пить. Реши, когда уходить.", "theme": "party", "event": {"title": "День рождения", "text": "Гости начали пить. Тебя уговаривают остаться и выпить.", "safe": "Попрощаться и уйти", "risky": "Остаться и выпить", "support": "Договориться о безопасной поездке домой"}, "drinking": true, "educationStage": false, "startEvent": true},
    {"id": "visit-friend", "title": "В гости к подруге", "age": 15, "area": "Киндяковка", "goal": "ДОМ ПОДРУГИ", "brief": "Доберись до дома подруги.", "theme": "home", "event": {"title": "Встреча", "text": "Знакомые предлагают выпить для уверенности перед встречей.", "safe": "Отказаться", "risky": "Выпить", "support": "Поговорить с другом"}, "drinking": true, "educationStage": false},
    {"id": "walk-together", "title": "Проводить подругу", "age": 15, "area": "Тути", "goal": "ДОМ", "brief": "Договоритесь о безопасном пути домой.", "theme": "home", "event": {"title": "Дорога вдвоём", "text": "Компания провоцирует конфликт.", "safe": "Не поддерживать конфликт", "risky": "Ответить агрессивно", "support": "Обратиться за помощью"}, "drinking": false, "educationStage": false, "mission": "escort"},
    {"id": "library", "title": "Библиотека", "age": 16, "area": "Новый Венец", "goal": "БИБЛИОТЕКА", "brief": "Возьми книги для самостоятельного обучения.", "theme": "study", "event": {"title": "Выбор времени", "text": "Зовут выпить вместо библиотеки.", "safe": "Продолжить учёбу", "risky": "Выпить и пропустить занятие", "support": "Попросить помочь с учёбой"}, "drinking": true, "educationStage": true},
    {"id": "sport-section", "title": "Спортивная секция", "age": 16, "area": "Вырыпаевка", "goal": "СЕКЦИЯ", "brief": "Выбери тренировку вместо уличного конфликта.", "theme": "sport", "event": {"title": "После тренировки", "text": "Знакомые предлагают выпить после спорта.", "safe": "Отказаться", "risky": "Выпить", "support": "Попросить поддержки тренера"}, "drinking": true, "educationStage": false},
    {"id": "graduation", "title": "Выпускной", "age": 17, "area": "Ленинский район", "goal": "ШКОЛА", "brief": "Сохрани возможность завершить образование.", "theme": "school", "event": {"title": "Выпускной", "text": "Предлагают выпить за окончание школы.", "safe": "Выбрать безалкогольный вариант", "risky": "Выпить", "support": "Уйти с поддержкой друга"}, "drinking": true, "educationStage": true},
    {"id": "applicant", "title": "Абитуриент", "age": 18, "area": "Центр", "goal": "ИНСТИТУТ", "brief": "Дойди до вступительных испытаний.", "theme": "study", "event": {"title": "Перед поступлением", "text": "Компания предлагает выпить накануне экзамена.", "safe": "Сохранить ясность и готовиться", "risky": "Выпить", "support": "Попросить помощи с подготовкой"}, "drinking": true, "educationStage": true, "mission": "exam", "quiz": "applicant"},
    {"id": "beach-day", "title": "День на пляже", "age": 19, "area": "Нижняя Терраса", "goal": "ПЛЯЖ", "brief": "Отдых и безопасность у Волги.", "theme": "beach", "event": {"title": "На пляже", "text": "Знакомые предлагают алкоголь перед купанием.", "safe": "Отказаться", "risky": "Выпить (не купаться)", "support": "Уйти в безопасное место"}, "drinking": true, "educationStage": false},
    {"id": "exam", "title": "Экзамен", "age": 20, "area": "Верхняя Терраса", "goal": "БИБЛИОТЕКА", "brief": "Подготовься к экзамену.", "theme": "study", "event": {"title": "Перед экзаменом", "text": "Накопились сложности с учебой.", "safe": "Подготовиться", "risky": "Пропустить подготовку", "support": "Обратиться к преподавателю"}, "drinking": false, "educationStage": true, "mission": "exam", "quiz": "student"},
    {"id": "student", "title": "Студент", "age": 21, "area": "Новый город", "goal": "ИНСТИТУТ", "brief": "Вернись к занятиям и продолжи образование.", "theme": "study", "event": {"title": "Возвращение в институт", "text": "Компания предлагает выпить вместо занятий.", "safe": "Идти на занятия", "risky": "Выпить и пропустить занятия", "support": "Получить помощь в учебе"}, "drinking": true, "educationStage": true, "mission": "exam", "quiz": "returning"},
    {"id": "first-job", "title": "Первая работа", "age": 23, "area": "Железнодорожный район", "goal": "РАБОТА", "brief": "Начни профессиональный путь.", "theme": "work", "event": {"title": "Первая работа", "text": "После смены предлагают алкоголь.", "safe": "Отказаться", "risky": "Выпить", "support": "Выбрать поддержку и обучение"}, "drinking": true, "educationStage": false, "mission": "job"},
    {"id": "home-after-work", "title": "Дом после работы", "age": 24, "area": "Киндяковка", "goal": "ДОМ", "brief": "Вернись домой и выбери восстановление.", "theme": "home", "event": {"title": "После работы", "text": "Знакомые зовут выпить, хотя пора домой.", "safe": "Вернуться домой", "risky": "Выпить", "support": "Обратиться за поддержкой"}, "drinking": true, "educationStage": false, "endAt": "home"},
    {"id": "new-profession", "title": "Новая профессия", "age": 27, "area": "Заволжский район", "goal": "КУРСЫ", "brief": "Освой новую специальность.", "theme": "work", "event": {"title": "Переобучение", "text": "Появилась возможность пройти курсы.", "safe": "Учиться", "risky": "Отложить обучение", "support": "Найти наставника"}, "drinking": false, "educationStage": true, "mission": "job", "allowSchoolChange": true},
    {"id": "future", "title": "Будущее", "age": 32, "area": "Ленинский район", "goal": "ЦЕНТР РАЗВИТИЯ", "brief": "Создай условия для развития других.", "theme": "work", "event": {"title": "Последний выбор", "text": "Как распорядиться опытом?", "safe": "Создать образовательный проект", "risky": "Отложить проект", "support": "Создать проект вместе с командой"}, "drinking": false, "educationStage": false}
  ];
  function lv(id) { return levels.filter(function (l) { return l.id === id; })[0]; }
  ['applicant', 'exam', 'student'].forEach(function (id) {
    lv(id).goalLabel = function () { var a = RTF.careers.track(); return a ? a.schoolName.toUpperCase() : lv(id).goal; };
  });
  lv('first-job').introExtra = function () { return ' Доступная траектория: ' + RTF.careers.profession(); };

  /* ---------- помещения ---------- */
  var openBooks = function () { RTF.Book.menu(); };
  var examLabel = function () { var a = RTF.careers.track(); return a ? a.schoolName.toUpperCase() : 'УЧЕБНЫЙ КЛАСС'; };
  var trainObjects = function (x1, x2, x3) {
    return [
      { id: 'pullbar', x: x1, y: 310, label: 'Турник', labelY: 176, interact: function () { RTF.training.menu('pull'); } },
      { id: 'pushmat', x: x2, y: 328, label: 'Отжимания', labelY: 294, interact: function () { RTF.training.menu('push'); } },
      { id: 'restbench', x: x3, y: 270, label: 'Скамейка', labelY: 226, interact: function () {
        if (!S.sport.rested) { S.sport.rested = true; S.stamina = Math.min(100, S.stamina + 30); ui.hud(); ui.msg('Отдых: +30 энергии (один раз за главу).'); } else ui.msg('Ты уже отдохнул.'); } }
    ];
  };

  var locations = [
    { id: 'yard', title: 'СПОРТИВНЫЙ ДВОР', entry: 'inline', street: { at: .34, label: 'СПОРТДВОР' },
      room: { draw: function (g) {
        R(0, 0, W, 400, '#647d84'); R(0, 65, W, 150, '#7c8b7e');
        for (var i = 0; i < 8; i++) { var x = i * 137; R(x + 40, 106, 12, 103, '#615b48'); R(x + 10, 75, 72, 70, '#4d7056'); R(x + 21, 60, 52, 56, '#62865d'); }
        R(0, 210, W, 190, '#59694b'); for (i = 0; i < 24; i++) R(i * 43, 210, 2, 18, '#859477'); R(0, 315, W, 85, '#67736b');
      } },
      objects: trainObjects(310, 610, 820) },

    { id: 'gym', title: 'СПОРТЗАЛ', entry: 'page', street: { at: .06, label: 'СПОРТЗАЛ', color: '#4f6a63', when: function (c) { return c.n >= 7; } },
      room: { wall: '#7d8794', floor: '#8a6b45', line: '#74592f', base: '#4a3a24', deco: function (g, ctx) {
        R(0, 120, W, 6, '#5d6670'); for (var i = 0; i < 6; i++) { R(40 + i * 160 - S.cam % 160, 60, 70, 50, '#a8c4d0'); R(44 + i * 160 - S.cam % 160, 64, 62, 42, '#c9dde6'); }
      } },
      objects: trainObjects(300, 640, 880).concat([
        { id: 'tv', kind: 'tv', mount: 'wall', x: 470, y: 270, label: 'Телевизор в зале', labelY: 238, switchable: false, radius: 270 },
        { id: 'wallbars', kind: 'wallbars', x: 160, y: 262, label: 'Шведская стенка', interact: function () { ui.msg('Шведская стенка: можно размяться. Награды дают только подтягивания и отжимания.'); } }
      ]) },

    { id: 'library', title: 'БИБЛИОТЕКА', entry: 'page', street: { at: .25, label: 'БИБЛИОТЕКА' }, room: { wall: '#79766b' },
      objects: [
        { id: 'shelf', x: 270, y: 260, label: 'Книжный стеллаж', interact: openBooks },
        { id: 'desk', x: 590, y: 260, label: 'Читальный зал', interact: function () { E.once('study', function () { S.life.education += 5; S.points += 25; }); ui.msg('Ты позанимался в читальном зале.'); } }
      ] },

    { id: 'cafe', title: 'ЗАКУСОЧНАЯ', entry: 'inline', street: { at: .57, label: 'ЗАКУСОЧНАЯ' },
      objects: [
        { id: 'table', x: 325, y: 265, label: 'Стол посетителей', interact: function () {
          S.state = 'activity';
          ui.show('Компания за столом', 'Некоторые посетители выпивают. Они предлагают остаться.', [
            ['Отказаться', function () { E.once('refuse', function () { S.life.risk -= 3; S.points += 15; }); E.resume(); }],
            ['Остаться без алкоголя', function () { E.once('stay', function () { S.life.support += 1; }); E.resume(); }],
            ['Выпить', function () { E.once('drink', function () { S.life.exposures++; S.life.focus -= 12; S.life.risk += 14; S.impair = 18; S.stamina = Math.min(S.stamina, 65); }); S.state = 'activity'; ui.show('Последствия', 'Временное ухудшение внимания; повторное употребление повышает риски.', [['Продолжить', E.resume]]); }],
            ['Выйти из закусочной', function () { E.resume(); RTF.Room.useExit({ to: 'street', isExit: true }); }]]); } },
        { id: 'counter', x: 700, y: 270, label: 'Стойка', interact: function () { ui.msg('Можно взять безалкогольный напиток или выйти.'); E.once('water', function () { S.stamina = 100; }); } },
        { id: 'tv', kind: 'tv', mount: 'wall', x: 515, y: 276, label: 'Телевизор', labelY: 238, switchable: false }
      ] },

    { id: 'shop', title: 'МАГАЗИН', entry: 'inline', street: { at: .88, label: 'МАГАЗИН', when: function (c) { return c.mission === 'shop'; } },
      objects: [
        { id: 'produce', x: 260, y: 260, label: 'Продукты', interact: function () { RTF.missions.shop.menu(); } },
        { id: 'checkout', x: 690, y: 260, label: 'Касса', interact: function () { RTF.missions.shop.checkout(); } }
      ] },

    { id: 'exam', title: 'УЧЕБНЫЙ КЛАСС', entry: 'inline', street: { at: .88, label: examLabel, when: function (c) { return c.mission === 'exam'; } },
      objects: [{ id: 'examdesk', x: 480, y: 260, label: 'Стол преподавателя', interact: function () { RTF.missions.exam.menu(); } }] },

    { id: 'workplace', title: 'РАБОЧЕЕ МЕСТО', entry: 'inline', street: { at: .88, label: 'РАБОТА', when: function (c) { return c.mission === 'job'; } },
      objects: [{ id: 'jobdesk', x: 480, y: 260, label: 'Рабочее место', interact: function () { RTF.missions.job.menu(); } }] },

    { id: 'home', title: 'КВАРТИРА', entry: 'inline', street: { at: .79, label: 'КВАРТИРА' }, room: { wall: '#887a6b' },
      objects: [
        { id: 'tv', kind: 'tv', x: 230, y: 258, label: 'Телевизор', switchable: true, channel: 'ads' },
        { id: 'shelf', x: 465, y: 258, label: 'Книги', interact: openBooks },
        { id: 'games', x: 700, y: 258, label: 'Игровой стол', interact: function () {
          var open = function (id) { var p = { tetris: '../tetris/', checkers: '../checkers/', 'chess-mini': '../chess-mini/' }[id]; if (p) window.open(RTF.url(p), '_blank', 'noopener,noreferrer'); };
          S.state = 'activity'; ui.show('Игры с друзьями', 'Выберите игру из каталога YUGATNEO. Она откроется в отдельной вкладке; автоматического зачёта результата пока нет.', [['Тетрис', function () { open('tetris'); }], ['Шашки', function () { open('checkers'); }], ['Шахматы', function () { open('chess-mini'); }], ['Вернуться', E.resume]]); } },
        { id: 'wardrobe', kind: 'wardrobe', x: 860, y: 258, label: 'Шкаф · внешность', interact: function () { RTF.appearance.open(); } }
      ] }
  ];

  RTF.registerPack({ id: 'ulyanovsk', title: 'Ульяновск: кампания', themes: themes, levels: levels, locations: locations });
})();
