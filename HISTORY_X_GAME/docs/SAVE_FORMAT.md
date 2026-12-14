# Формат сохранения

- Ключ: `syuzhet_x_v1`
- Текущая схема: `2`
- Хранилища: `localStorage` и Telegram CloudStorage
- Область: все HTML одного origin/домена

## Поля схемы 2

```js
{
  schema: 2,
  best: 0,
  rebirths: 0,
  cycle: 1,
  stage: 0,
  introVersion: 3,
  wins: 0,
  memories: {},
  weapons: {},
  freed: 0,
  hacks: 0,
  muted: false,
  trueEnding: false,
  episodes: {
    "echo-a": { completed: true, at: 1730000000000, cycle: 1, ending: "resonance", score: 12000 }
  },
  lawInstalled: true,
  matrixCured: true,
  warsEnded: true,
  law: "ambivalent-development",
  cures: 1,
  branches: {
    echoA: "opened",
    bridge: "linked",
    merged: "linked",
    trainCall: "done",
    trainTrotsky: "rescued",
    moscowRally: "present",
    podvalny: "supported",
    law: "installed",
    matrix: "cured",
    wars: "ended"
  },
  lastEpisode: "echo-a",
  hero: "yugatn",
  heroChosen: true
}
```

В объекте также могут быть старые поля (`portal`, `peace`, `liberated` и др.) — они сохраняются и используются движком.

## Миграция

Схема 1 — сохранение эпохи одного HTML. При загрузке:

1. `Object.assign` переносит все старые значения;
2. отсутствующие `episodes`, `branches`, `lastEpisode` создаются;
3. `schema` поднимается до 2;
4. `best`, `memories`, `weapons`, `freed`, `hacks` не обнуляются;
5. `normalizeHeroState()` приводит `hero` к `yugatn`/`brotsky`, а `heroChosen` — к boolean; старый save без выбора получает Югатна;
6. `normalizeCureState()` / `SX.isCuredSave()` восстанавливают причинную цепочку:
   внедрённый Закон означает исцелённую Матрицу и оконченные войны, а
   повреждённые независимые флаги не могут показать мир без лекарства;
7. старое мирное сохранение (`peace`, `trueEnding` или `liberated` без новых
   полей) мигрирует в исцелённую Матрицу. Движок сохраняет это при загрузке,
   а хаб использует ту же проверку и показывает конец войн.

Неизвестная более новая схема не понижается: `save.schema = max(2, incoming)`.

## API

```js
SX.readSave();                       // хаб: прочитать снимок без движка
SX.savedState();                     // save движка или readSave()
SX.persist(s => { s.stage = 3; });   // изменить и записать
SX.markEpisodeComplete('echo-a', { ending: 'resonance' });
SX.isEpisodeComplete('echo-a');
SX.setBranch('echoA', 'opened');
SX.getBranch('echoA', 'closed');
SX.conditionMet({ key: 'echoA', value: 'opened' });
SX.isEpisodeAvailable('echo-b');
```

`persist` работает только в игровых HTML, где объявлены `save` и `writeSave()`. Хаб использует read-only `readSave()`.

## Правила совместимости

- Не удаляйте старые ключи при добавлении новой ветки.
- `hero` не меняет канон: при любом выборе лекарство остаётся лекарством Югатна, но визуальный главный герой и его силуэт выбираются игроком.
- Используйте простые JSON-значения: строки, числа, boolean, массивы и объекты.
- Не кладите в `branches` временные боевые данные.
- Не выставляйте `matrixCured` или `warsEnded` отдельно от `lawInstalled`:
  исцеление без Закона развития Амбивалентного Солипсизма — не канон.
- При переименовании episode id добавьте миграцию старого ключа в `loadSave()`.
- Проверяйте миграцию через E2E: seeded schema 1 → reload → сохранение рекорда и новых полей.

## Сброс для разработки

В консоли на любом HTTP-URL того же сайта:

```js
localStorage.removeItem('syuzhet_x_v1');
location.reload();
```

В Telegram CloudStorage может вернуть облачную копию; для полного сброса очистите данные Mini App/бота или добавьте отдельную подтверждённую debug-команду.

## Поле `city` (городская игра, P3)

Схема сохранения остаётся **2**. Поле `city` — `null` у тех, кто в город не заходил; любое значение нормализуется `SX.city.normalize` при загрузке (`normalizeCityState` в `01_core.js`), недостающие поля получают умолчания, неизвестные отбрасываются, ключи `__proto__/constructor/prototype` игнорируются.

```
city: {
  v: 1,
  pos: { loc, entry, x, lane },        // где игрок (id локации, вход, координата, дорожка)
  clock: { day, min },                 // сутки и минуты 0…1439.99 (по умолчанию 17:00)
  weather: { seed },
  visited: { <locId>: 1 }, discovered: { <locId>: 1 },
  loc: { <locId>: { … } },             // изменённые объекты локаций (резерв)
  flags: { <id>: true|число|строка≤64 }, quests: { … },
  tram: null | { route, stop, dir, t } // резерв под P10
}
```
Запись происходит при входе в город, смене локации и открытии меню (`City.persist`). Репутация и социальное состояние по-прежнему в `street`.
