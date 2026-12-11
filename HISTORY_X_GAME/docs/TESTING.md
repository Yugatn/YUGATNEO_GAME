# Проверки и regression baseline

## Быстрый набор

```bash
node tools/build.mjs --check    # 5 HTML синхронизированы с src/
node --test tests/*.test.mjs    # 7 architecture tests
node tests/check-site.mjs .     # 5 deep links и ресурсы

pip install -r tests/requirements.txt
playwright install chromium
python3 tests/e2e_multihmtl.py  # 22 multi-HTML checks
python3 tests/run_regression.py # 7 gameplay-наборов из tests/legacy/
npm run test:story             # 33 проверки вируса, Закона, исцеления и мира
npm run test:mobile            # 21 проверка Telegram touch и portrait rendering
```

Весь браузерный контур последовательно:

```bash
npm run test:browser
```

## Что покрыто

- 11 основных уровней и 11 хранителей;
- opening: первый разрыв **12 px**, противник ждёт пересечения;
- граф: fork/parallel/merge/return, условия ветвей;
- уникальные URL и наличие всех локальных script/link ресурсов;
- переходы main → Echo-A → Echo-B → bridge → main;
- сохранение `episodes`, `branches`, `lastEpisode` между HTML;
- миграция схемы 1 → 2 без потери `best` и `memories`;
- карта реальностей: 4 эпизода, 5 рёбер, состояние завершения;
- touch controls внутри отдельного side HTML;
- сюжетная причинная цепочка **вирус «Единственный субъект» → знание Югатна → Закон развития Амбивалентного Солипсизма в архитектуре ИИ → запрет участия ИИ в войне → исцеление Матрицы → прекращение всех войн**;
- точная формула Закона: **«Можно лишь то, что не вредит здоровью и развитию Субъекта»**;
- два пути внедрения: победа над хранителем и четырёхшаговый сюжетный взлом ядра;
- мирные финалы `peace`, `true`, `liberate`; силовой `power` честно оставляет вирус и войну;
- сохранение `lawInstalled`, `matrixCured`, `warsEnded`, `law`, `cures` и ветвей `law/matrix/wars`;
- Telegram Mini App: safe area, touch-кнопки, BackButton, выход из взлома, смена portrait/landscape и переходы между HTML;
- полная очистка portrait canvas во всех фоновых темах, включая область ниже логических `H=224`;
- попиксельная проверка отсутствия «млечного пути» после движения, выстрела, пули и вспышки;
- цифровой дождь использует актуальную `G.viewH`, а не `window.G` (такого свойства у `const G` нет);
- отсутствие page errors и пойманных frame errors.

## Результат актуального прохода

| Проверка | Результат |
|---|---:|
| Architecture tests | **7 / 7** |
| Deep links | **5 / 5** |
| Multi-HTML browser E2E | **22 / 22** |
| Campaign regression (`test_campaign.py`) | **26 / 26** |
| Story/opening (`test_story_opening.py`) | **20 / 20** |
| Expansion (`test_expansion.py`) | **21 / 21** |
| Deep infiltration (`test_infiltration_deep.py`) | **21 / 21** |
| Weapon/stealth/hack (`test_infiltration.py`) | **28 / 28** |
| Final/systems (`test_finales.py`) | **25 / 25** |
| Aim/pose/muzzle geometry (`test_aim_alignment.py`) | **480 states, 0 discrepancies** |
| Virus/Law/cure (`tests/story_cure.py`) | **33 / 33** |
| Telegram mobile/trails (`tests/mobile_telegram.py`) | **21 / 21** |

Ошибки JavaScript и `_errCount` в этих проходах отсутствуют.

## Корень исправленных мобильных следов

`const G` не становится свойством `window`. Старая проверка `window.G` всегда уходила
в fallback `H = 224`, поэтому в портретном Telegram-режиме очищалась только верхняя
часть высокого canvas. Всё ниже `y=224` сохраняло предыдущие кадры: дождь, героя,
пули и вспышки. Ошибка была и в фоне, и в цифровом дожде.

Теперь `bgFill()` и `Rain` читают лексический `G.viewH`. Regression проверяет не только
код, но и пиксели: после исчезновения героя/выстрела кадр должен полностью совпасть
с чистым кадром, а не просто «выглядеть лучше».

## Ручной smoke перед релизом

1. Открыть `/` и пройти первый разрыв обычным прыжком.
2. Проверить `Q/E`, `1–6`, `U`, `H`, `V`, выход из взлома по `Esc`.
3. Пройти портал, смену Явь/Сон, тотем, кик и Сад согласия.
4. Пройти финального хранителя: внедрение четырёх положений Закона, затем выбор исцеления.
5. Отдельно пройти взлом ядра через `V`: четыре шага Закона и путь «Освободить Протокол».
6. Проверить `power` как контраст: Закон не внедрён, вирус и война остаются.
7. Пройти Echo-A → Echo-B → мост → main и обновить страницу на каждом шаге.
8. Повторить навигацию на телефоне через Telegram: крестовина, A/B, ОРУЖИЕ, ТЕНЬ, УБРАТЬ, ВЗЛОМ, BackButton.
9. Повернуть телефон в обе стороны; убедиться, что нижняя полоса очищается и следы не появляются.
10. Убедиться, что после исцеления титул и карта реальностей показывают конец войн, а сохранение переживает перезапуск.
