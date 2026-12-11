/* ============================================================
 * loader.js — единственная точка входа для всех страниц игры.
 *
 *   <script src="js/loader.js" data-start="campaign"></script>
 *   <script src="../js/loader.js" data-start="location:gym"></script>
 *
 * Скрипты подключаются как обычные (не ES-модули), поэтому игра работает
 * и на GitHub Pages, и при открытии файла двойным кликом (file://).
 * Чтобы добавить модуль — допишите путь в MANIFEST ниже.
 * ============================================================ */
(function () {
  'use strict';
  var me = document.currentScript;
  var base = me.src.replace(/js\/loader\.js(\?.*)?$/, '');
  var start = me.getAttribute('data-start') || 'campaign';
  var RTF = (window.RTF = window.RTF || {});
  RTF.base = base;
  RTF.startSpec = start;
  RTF.url = function (p) { return base + p; };

  var MANIFEST = {
    core: [
      'js/core/rtf.js',          // пространство имён, реестры, события, хранилище
      'js/core/save.js',         // сохранения, жизненные показатели, сессия между страницами
      'js/core/draw.js',         // примитивы рисования
      'js/render/wardrobe-data.js', // каталог одежды и обуви
      'js/render/character.js',  // отрисовка героя (спрайт + скелет для упражнений)
      'js/render/props.js',      // мебель, двери, телевизоры
      'js/core/ui.js',           // оболочка страницы, окна, HUD
      'js/core/input.js',        // клавиши и экранные кнопки
      'js/core/engine.js'        // цикл, сцены, переходы между локациями
    ],
    systems: [
      'js/systems/tv.js',        // телевизоры и «вредное влияние»
      'js/systems/training.js',  // турник и отжимания
      'js/systems/cleanup.js',
      'js/systems/social.js',
      'js/systems/appearance.js',// экран настройки внешности
      'js/systems/travel.js'     // билеты, карта мира, поездки
    ],
    missions: [
      'js/missions/shop.js', 'js/missions/escort.js', 'js/missions/exam.js', 'js/missions/job.js'
    ],
    scenes: [
      'js/scenes/street.js', 'js/scenes/room.js', 'js/scenes/book.js', 'js/scenes/travel-ride.js'
    ],
    content: [
      'js/content/schools.js', 'js/content/quizzes.js'
    ],
    /* ПАКЕТЫ КОНТЕНТА. Новый пакет = новый файл + строка здесь. */
    packs: [
      'js/packs/ulyanovsk.js',   // 17 глав кампании + городские локации
      'js/packs/travel.js'       // вокзал → Москва → аэропорт → Вьетнам
    ],
    boot: ['js/core/boot.js']
  };
  RTF.manifest = MANIFEST;

  var files = [].concat(MANIFEST.core, MANIFEST.systems, MANIFEST.missions, MANIFEST.scenes, MANIFEST.content, MANIFEST.packs, MANIFEST.boot);
  var i = 0;
  function next() {
    if (i >= files.length) return;
    var s = document.createElement('script');
    s.src = base + files[i++] + '?v=1.0.0';
    s.onload = next;
    s.onerror = function () {
      var el = document.getElementById('app') || document.body;
      el.insertAdjacentHTML('afterbegin', '<p style="color:#f99;padding:16px">Не удалось загрузить модуль: ' + s.src + '</p>');
    };
    document.head.appendChild(s);
  }
  next();
})();
