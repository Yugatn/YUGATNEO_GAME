// Выбор главного героя. Внешность задаётся не палитрой, а силуэтом:
// оба героя носят круглые солнцезащитные очки, но только у Югатна борода.
(function (global) {
  'use strict';
  const SX = global.SX = global.SX || {};
  SX.HEROES = {
    yugatn: {
      id: 'yugatn',
      name: 'ЮГАТН',
      short: 'ЮГАТН',
      look: 'КРУГЛЫЕ ОЧКИ · БОРОДА',
      role: 'ГЛАВНЫЙ ГЕРОЙ',
      description: 'Знает лекарство от вируса «Единственный субъект».',
    },
    brotsky: {
      id: 'brotsky',
      name: 'БРОЦКИЙ',
      short: 'БРОЦКИЙ',
      look: 'КРУГЛЫЕ ОЧКИ · БЕЗ БОРОДЫ',
      role: 'ПОЛЕВОЙ БОЕЦ',
      description: 'Держит темп революции и усиливает огонь поля.',
    },
  };
  SX.HERO_ORDER = ['yugatn', 'brotsky'];
})(window);
