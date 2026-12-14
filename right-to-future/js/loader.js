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
  /* Единственный источник версии: ею подписываются кэш-параметры, интерфейс и сохранения. */
  RTF.VERSION = '2.2.0';
  RTF.API = 2;                 // контракт API для пакетов и систем (requires: { api: 2 })
  RTF.bootReport = { loaded: [], failed: [], skipped: [] };

  /* Запись манифеста: 'путь' — обязательный модуль; { src, optional:true } — необязательный
   * (при ошибке загрузки игра продолжает работу, сбой попадает в RTF.bootReport.failed). */
  var opt = function (src) { return { src: src, optional: true }; };
  var MANIFEST = {
    core: [
      'js/core/rtf.js',          // пространство имён, реестры, события, защитные обёртки, диагностика
      'js/core/save.js',         // сохранения, схема и миграции, сессия между страницами
      'js/core/draw.js',         // примитивы рисования
      'js/render/wardrobe-data.js', // каталог одежды и обуви
      'js/render/character.js',  // отрисовка героя (спрайт + скелет для упражнений)
      'js/render/props.js',      // мебель, двери, телевизоры
      opt('js/render/fx.js'),    // небо, погода, свет, фасады зданий
      'js/core/ui.js',           // оболочка страницы, окна, HUD
      'js/core/input.js',        // клавиши и экранные кнопки
      'js/core/engine.js'        // цикл, сцены, переходы между локациями
    ],
    systems: [
      'js/systems/health.js',    // здоровье мозга, алкоголь, справка
      'js/systems/tv.js',        // телевизоры и «вредное влияние»
      'js/systems/training.js',  // турник и отжимания
      'js/systems/cleanup.js',
      'js/systems/social.js',
      'js/systems/appearance.js',// экран настройки внешности
      'js/systems/travel.js',    // билеты, карта мира, поездки
      opt('js/systems/skills.js'),       // навыки по рекордам мини-игр и их бонусы
      opt('js/systems/quests.js'),       // задания глав
      opt('js/systems/achievements.js'), // достижения
      opt('js/systems/theory.js'),       // энциклопедия и тесты знаний
      opt('js/systems/story.js'),        // вступления, итоги глав, дневник, эпилоги
      opt('js/systems/mind.js'),         // напряжение, техники саморегуляции, доверие к людям, забота о времени за экраном
      opt('js/systems/dilemma.js'),      // психологическая сцена выбора: чувство → приём давления → план «если — то» → цель
      opt('js/systems/journal.js'),      // окно «Журнал» (сюжет, задания, навыки, достижения, теория)
      opt('js/systems/review.js'),       // «Повторение»: закрепление прочитанных статей
      opt('js/audio/music-engine.js'),   // генеративная музыка (Web Audio, без файлов)
      opt('js/systems/music.js'),        // выбор музыки по месту, времени суток и напряжению; кнопка 🎵
      opt('js/systems/sound.js'),        // мягкие звуки (выключены по умолчанию)
      opt('js/systems/settings.js'),     // настройки доступности и отчёт «Мой путь»
      opt('js/systems/toast.js')         // всплывающие уведомления
    ],
    missions: [
      'js/missions/shop.js', 'js/missions/escort.js', 'js/missions/exam.js', 'js/missions/job.js'
    ],
    scenes: [
      'js/scenes/street.js', 'js/scenes/room.js', 'js/scenes/book.js', 'js/scenes/travel-ride.js'
    ],
    content: [
      'js/content/schools.js', 'js/content/quizzes.js',
      opt('js/content/story-data.js'),    // сюжет: персонажи, письма, вступления и итоги глав, эпилоги
      opt('js/content/story-extra.js'),   // дополнение к сюжету: внутренний голос и вопрос для размышления в каждой главе
      opt('js/content/theory-data.js'),   // статьи энциклопедии и вопросы
      opt('js/content/quest-data.js'),    // задания глав и достижения
      opt('js/content/psych-data.js'),    // дополнение: психологические задания и достижения
      opt('js/content/dilemma-data.js'),  // приёмы давления, планы, эмоции, цели
      opt('js/content/theory-psych.js'),  // дополнение: статьи по психологии
      'minigames/shared/catalog.js'       // каталог мини-игр игрового клуба
    ],
    /* ПАКЕТЫ КОНТЕНТА. Новый пакет = новый файл + строка здесь. */
    packs: [
      'js/packs/ulyanovsk.js',   // 17 глав кампании + городские локации
      'js/packs/travel.js',      // вокзал → Москва → аэропорт → Вьетнам
      opt('js/packs/club.js')    // игровой клуб: мини-игры на компьютерах
    ],
    boot: ['js/core/boot.js']
  };
  RTF.manifest = MANIFEST;

  var files = [].concat(MANIFEST.core, MANIFEST.systems, MANIFEST.missions, MANIFEST.scenes, MANIFEST.content, MANIFEST.packs, MANIFEST.boot)
    .map(function (f) { return typeof f === 'string' ? { src: f, optional: false } : f; });
  var i = 0;
  function fatal(s) {
    var el = document.getElementById('app') || document.body;
    el.insertAdjacentHTML('afterbegin', '<p style="color:#f99;padding:16px">Не удалось загрузить обязательный модуль: ' + s + '. Обновите страницу (Ctrl+F5).</p>');
  }
  function next() {
    if (i >= files.length) { RTF.bootReport.done = true; return; }
    var f = files[i++], s = document.createElement('script');
    s.src = base + f.src + '?v=' + RTF.VERSION;
    s.onload = function () { RTF.bootReport.loaded.push(f.src); next(); };
    s.onerror = function () {
      if (f.optional) { RTF.bootReport.failed.push(f.src); try { console.warn('[RTF] необязательный модуль не загружен: ' + f.src); } catch (e) {} next(); }
      else { RTF.bootReport.failed.push(f.src); fatal(s.src); }
    };
    document.head.appendChild(s);
  }
  next();
})();
