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
