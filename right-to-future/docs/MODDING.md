# Как добавлять уровни и локации

Игра — набор обычных скриптов (без сборки), которые подключает `js/loader.js` по списку `MANIFEST`.
Чтобы добавить модуль, положите файл в `js/…` и допишите путь в нужный раздел `MANIFEST`.

## Новая глава (уровень)
```js
RTF.registerLevel({
  id: 'my-chapter', title: 'Название', age: 18, area: 'Район', goal: 'Цель', brief: 'Описание…',
  theme: 'city',                // тема из RTF.registerTheme
  event: { title, text, safe, risky, support },   // необязательно
  mission: { kind: 'shop' },    // shop | escort | exam | job | ваш тип из RTF.registerMission
  startEvent: true, endAt: 'home'
});
```
Новые главы удобнее объединять в пакет: `RTF.registerPack({ id, title, levels: [...], locations: [...], themes: {...} })`.

## Новая локация
```js
RTF.registerLocation({
  id: 'museum', title: 'МУЗЕЙ',
  entry: 'page',                 // 'inline' — внутри игры; 'page' — отдельная страница locations/museum.html
  street: { at: .5, label: 'МУЗЕЙ', when: ctx => ctx.n >= 5 },   // вход на улице (необязательно)
  room: { wall: '#79766b', floor: '#4b4a44', deco: (g) => {…} },
  exits: [{ id: 'exit', x: 65, label: 'Выход', to: 'street' }],
  objects: [
    { id: 'shelf', x: 270, y: 260, label: 'Стеллаж', interact() { … } },
    { id: 'tv', kind: 'tv', mount: 'wall', x: 600, y: 270, switchable: false, radius: 250 }
  ]
});
```
Для `entry:'page'` создайте `locations/museum.html` (скопируйте любой файл из `locations/`, поменяйте
`data-start="location:museum"`). Состояние между страницами переносится через `sessionStorage`.

## Новый маршрут путешествия
```js
RTF.travel.registerRoute({ id: 'a-b', from: 'nodeA', to: 'nodeB', cost: 50, pair: 'b-a', ride: { duration: 8, facts: ['…'] } });
RTF.travel.registerNode({ id: 'nodeB', title: 'Город Б' });
```
В пакете `js/packs/travel.js` показан полный пример: вокзал → Москва → аэропорт → Ханой.

## Другие точки расширения
`RTF.registerMission(kind, {create, ready, hint, hud})`, `RTF.registerSystem(id, {update, drawOverlay})`,
`RTF.registerTheme`, `RTF.events.on('hud' | 'boot' | …)`, каталог одежды — `js/render/wardrobe-data.js`.

## Проверка
`tools/check.sh` — проверка синтаксиса всех скриптов (нужен Node.js). Запуск локально: `python3 -m http.server`.

## Мини-игры игрового клуба
1. Создайте `minigames/<id>.html` (скопируйте любую игру) — подключите `shared/catalog.js` и `shared/mg.js`, вызовите
   `MG.init('<id>')`, а по окончании — `MG.finish({ stars: 0..3, best: 'строка рекорда', headline, lines, again })`.
2. Добавьте запись в `minigames/shared/catalog.js`: `{ id, pc, icon, title, skills, desc, fx }`.
   `pc` — номер компьютера в клубе (1–5, подписи в `MG_PCS`), `fx` — бонус за каждую новую звезду.
3. Логика настольных игр вынесена в `shared/chess-engine.js`, `checkers-engine.js`, `sudoku-engine.js` (чистые функции, можно тестировать в Node).
Возврат в клуб и сохранение награды обеспечивает `MG.finish` (запись в сохранение и сессию основной игры).

## Сюжет, теория, задания (v2.0)
Тексты и данные лежат отдельно от кода: `js/content/story-data.js`, `theory-data.js`, `quest-data.js`. Формат полей и точки расширения — в `docs/ARCHITECTURE.md`.

## Руководство для педагога
После правки текстов сюжета, приёмов давления или теории запустите `node tools/make-teacher-guide.js` — `teacher.html` пересоберётся (его проверяет `tools/check.sh`).

## Новые поля сюжета (v2.2)
В `story-extra.js` для главы задаются `inner` (внутренний голос) и `reflect` (вопрос для размышления, заканчивается «?»). Те же поля можно писать прямо в `story-data.js`.

## Музыка (v2.2)
- Новое настроение: добавьте запись в `MOODS` (`js/audio/music-engine.js`: `bpm`, `root` — полутонов от до, `scale`, `prog` — пары «смещение аккорда, тип», слои) и условие в `pick()` (`js/systems/music.js`).
- Проверка без колонок: в консоли `RTFMusic.render('day', 20).then(r => console.log(r.left.length))`.

## Настройки и повторение (v2.2)
- Новая настройка: добавьте ключ в `cfg` и `NAMES` в `js/systems/settings.js`, а стиль — как `body.pref-<ключ>` в `css/game.css` (и при необходимости в `minigames/shared/mg.css`).
- Повторение использует тесты статей автоматически: достаточно добавить статью с `quiz`.

## Психология выбора (v2.1)
- Сцена выбора глав: `js/content/dilemma-data.js` (`tactics`, записи по `level.id`) — без правки кода. Подробности — `docs/PSYCHOLOGY.md`.
- Новая техника паузы — в `js/systems/mind.js`; новая психологическая статья — в `js/content/theory-psych.js`.
- Игра пака 6: страница в `minigames/`, запись в `shared/catalog.js` с `pc: 6`, `sk: ['self']`, `fx: { stress: -4 }`.
