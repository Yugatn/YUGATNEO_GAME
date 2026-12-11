/* wardrobe-data.js — каталог внешности. Чтобы добавить предмет, допишите его в нужный список
 * и (при необходимости) реализуйте отрисовку в js/render/character.js (словари TOP / BOTTOM / SHOES). */
(function () {
  'use strict';
  var RTF = window.RTF;
  var palette = function (names) { return names.map(function (a) { return { id: a[0], name: a[1], color: a[0] }; }); };
  RTF.wardrobe = {
    skins: [
      { id: 'light', name: 'Светлая', color: '#e8c4a8' }, { id: 'tan', name: 'Нейтральная', color: '#d4a384' },
      { id: 'warm', name: 'Тёплая', color: '#dcb597' }, { id: 'olive', name: 'Оливковая', color: '#b98b6f' },
      { id: 'brown', name: 'Смуглая', color: '#8d5e44' }, { id: 'dark', name: 'Тёмная', color: '#5e3b2b' }
    ],
    hairStyles: [
      { id: 'crop', name: 'Короткая' }, { id: 'buzz', name: 'Ёжик' }, { id: 'curly', name: 'Кудрявая' },
      { id: 'long', name: 'Длинная' }, { id: 'ponytail', name: 'Хвост' }, { id: 'bald', name: 'Без волос' }
    ],
    hairColors: palette([['#1f1a18', 'Чёрный'], ['#3d362c', 'Тёмно-каштановый'], ['#6b4a30', 'Каштановый'], ['#a9773f', 'Русый'], ['#d1ad66', 'Светлый'], ['#a2422a', 'Рыжий'], ['#9a9a9a', 'Седой']]),
    tops: [
      { id: 'jacket', name: 'Куртка' }, { id: 'hoodie', name: 'Худи' }, { id: 'tee', name: 'Футболка' },
      { id: 'shirt', name: 'Рубашка' }, { id: 'sweater', name: 'Свитер' }
    ],
    topColors: [{ id: 'auto', name: 'По главе', color: '#478fbd' }].concat(palette([
      ['#478fbd', 'Синий'], ['#3f7d5a', 'Зелёный'], ['#b5523f', 'Красный'], ['#d3a53c', 'Жёлтый'], ['#7a5aa6', 'Фиолетовый'],
      ['#e8e6dc', 'Белый'], ['#4a4f57', 'Серый'], ['#1f2428', 'Чёрный'], ['#d98a4a', 'Оранжевый'], ['#c77d9b', 'Розовый']])),
    bottoms: [
      { id: 'trousers', name: 'Брюки' }, { id: 'jeans', name: 'Джинсы' }, { id: 'sport', name: 'Спортивные штаны' }, { id: 'shorts', name: 'Шорты' }
    ],
    bottomColors: palette([['#34475e', 'Тёмно-синий'], ['#3b6ea0', 'Джинсовый'], ['#1f2428', 'Чёрный'], ['#5a5a52', 'Серый'], ['#6b5a3c', 'Хаки'], ['#7c3b3b', 'Бордовый'], ['#2f5d4a', 'Зелёный']]),
    shoes: [
      { id: 'sneakers', name: 'Кроссовки' }, { id: 'canvas', name: 'Кеды' }, { id: 'boots', name: 'Ботинки' },
      { id: 'loafers', name: 'Туфли' }, { id: 'sandals', name: 'Сандалии' }
    ],
    shoesColors: palette([['#171e27', 'Чёрный'], ['#e8e6dc', 'Белый'], ['#b5523f', 'Красный'], ['#478fbd', 'Синий'], ['#6b4a30', 'Коричневый'], ['#d3a53c', 'Жёлтый'], ['#3f7d5a', 'Зелёный']]),
    bags: [{ id: 'auto', name: 'По возрасту' }, { id: 'on', name: 'Рюкзак' }, { id: 'off', name: 'Без рюкзака' }],
    hats: [{ id: 'none', name: 'Без головного убора' }, { id: 'cap', name: 'Кепка' }, { id: 'beanie', name: 'Шапка' }],
    hatColors: palette([['#9b3d3d', 'Красный'], ['#2f4f7a', 'Синий'], ['#1f2428', 'Чёрный'], ['#e8e6dc', 'Белый'], ['#3f7d5a', 'Зелёный'], ['#d3a53c', 'Жёлтый']]),
    chapterTones: ['#478fbd', '#528fac', '#4d8998', '#457f83', '#477d74', '#566d91', '#54768d', '#4a7370', '#647e59', '#547a66']
  };
})();
