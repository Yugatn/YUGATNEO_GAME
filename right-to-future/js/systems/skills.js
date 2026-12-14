/* skills.js — шесть навыков героя. Значение 0…100 считается по звёздам в мини-играх клуба (рекорды хранит minigames/shared/mg.js)
 * и немного по теории (критическое мышление). Навыки дают реальные игровые бонусы (перки) — см. PERKS.
 *
 * API: RTF.skills.all() → { reaction, attention, memory, logic, imagination, critical }
 *      RTF.skills.get(id)  RTF.skills.mod(name) → множитель/доля бонуса (1 = без бонуса)  RTF.skills.PERKS */
(function () {
  'use strict';
  var RTF = window.RTF, clamp = RTF.util.clamp;
  var RKEY = 'right-to-future-minigames-v1';
  var NAMES = {
    reaction:    { name: 'Реакция', icon: '⚡', color: '#f0c24a' },
    attention:   { name: 'Внимание', icon: '🎯', color: '#6ec8f0' },
    memory:      { name: 'Память', icon: '🃏', color: '#b58cf0' },
    logic:       { name: 'Логика', icon: '🧮', color: '#7be0a0' },
    imagination: { name: 'Воображение', icon: '🧩', color: '#f08cc0' },
    critical:    { name: 'Критическое мышление', icon: '🕵️', color: '#f09a6e' },
    self:        { name: 'Саморегуляция', icon: '🧘', color: '#8fd0c4' }
  };
  /* Описание бонусов. value(L) — доля от 0 до max при навыке L (0…100). */
  var PERKS = {
    reaction:    { title: 'Быстрая реакция', text: function (L) { return 'урон в столкновениях снижен на ' + Math.round(L * .35) + '%'; } },
    attention:   { title: 'Собранность', text: function (L) { return 'энергия восстанавливается быстрее на ' + Math.round(L * .35) + '%'; } },
    memory:      { title: 'Хорошая память', text: function (L) { return L >= 40 ? 'в тестах и экзаменах убирается один неверный вариант' : 'при навыке 40+ в тестах убирается один неверный вариант'; } },
    logic:       { title: 'Чёткое мышление', text: function (L) { return '+' + Math.round(L * .25) + '% очков за прохождение главы'; } },
    imagination: { title: 'Богатое воображение', text: function (L) { return 'восстановление здоровья мозга эффективнее на ' + Math.round(L * .4) + '%'; } },
    critical:    { title: 'Иммунитет к манипуляциям', text: function (L) { return 'вредное влияние ТВ накапливается медленнее на ' + Math.round(L * .4) + '%'; } },
    self:        { title: 'Спокойная голова', text: function (L) { return 'напряжение растёт медленнее на ' + Math.round(L * .35) + '%'; } }
  };

  function records() { return RTF.json(RTF.store.get(RKEY), {}) || {}; }
  function theoryBonus() {
    var j = RTF.save.data.journal, t = RTF.theoryData ? RTF.theoryData.articles.length : 0;
    if (!j || !j.theory || !t) return 0; return Object.keys(j.theory.passed || {}).length / t * 20;
  }
  var cache = null, cacheT = 0;
  function compute() {
    var rec = records(), out = {}, cat = window.MG_CATALOG || [];
    Object.keys(NAMES).forEach(function (k) {
      var games = cat.filter(function (g) { return (g.sk || []).indexOf(k) >= 0; }), max = games.length * 3, sum = 0;
      games.forEach(function (g) { sum += Math.min(3, (rec[g.id] && rec[g.id].stars) || 0); });
      var v = max ? sum / max * 100 : 0;
      if (k === 'critical') v = Math.min(100, v * .85 + theoryBonus());
      out[k] = Math.round(clamp(v, 0, 100));
    });
    return out;
  }
  var sk = {
    NAMES: NAMES, PERKS: PERKS,
    all: function () { var now = Date.now(); if (!cache || now - cacheT > 1500) { cache = compute(); cacheT = now; } return cache; },
    refresh: function () { cache = null; return sk.all(); },
    get: function (id) { return sk.all()[id] || 0; },
    min: function () { var a = sk.all(); return Math.min.apply(null, Object.keys(a).map(function (k) { return a[k]; })); },
    records: records,
    /** Бонусы (используются другими системами): 'hit' (доля снижения урона), 'regen' (множитель), 'points' (множитель),
     *  'heal' (множитель), 'tv' (множитель роста влияния ТВ), 'hint' (true — убрать один неверный вариант). */
    mod: function (name) {
      var a = sk.all();
      switch (name) {
        case 'hit': return 1 - a.reaction * .0035;
        case 'regen': return 1 + a.attention * .0035;
        case 'points': return 1 + a.logic * .0025;
        case 'heal': return 1 + a.imagination * .004;
        case 'tv': return 1 - a.critical * .004;
        case 'calm': return 1 - (a.self || 0) * .0035;
        case 'hint': return a.memory >= 40;
      }
      return 1;
    },
    /** Какой вариант скрыть в тесте: возвращает true для первого неверного, если есть перк «память». */
    hideOption: function (correct, i, total) {
      if (!sk.mod('hint') || total < 3) return false;
      var firstWrong = correct === 0 ? 1 : 0; return i === firstWrong;
    }
  };
  RTF.registerSystem('skills', sk);
  RTF.events.on('level:finish', function (ctx) {
    var m = sk.refresh().logic * .0025;
    if (m > 0 && ctx.first) { var add = Math.round(RTF.S.points * m); if (add > 0) { RTF.S.points += add; ctx.notes.push('🧮 Навык «Логика»: +' + add + ' очков.'); } }
  });
})();
