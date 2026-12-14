/* achievements.js — достижения (данные: js/content/quest-data.js → RTF.questData.achievements).
 * Статистика собирается из сохранения и забега; проверка идёт раз в ~1,5 с и в конце главы.
 * Разблокированные хранятся в save.journal.ach = { id: время }.
 * API: RTF.achievements.stats()  RTF.achievements.list() → [{ def, got }]  RTF.achievements.check() */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, E = RTF.engine;
  function J() { return RTF.save.data.journal; }
  function list() { return (RTF.questData && RTF.questData.achievements) || []; }

  var providers = [];
  function stats() {
    var save = RTF.save.data, life = S.life || save.life, rec = (RTF.skills && RTF.skills.records()) || {}, sk = RTF.skills ? RTF.skills.all() : {};
    var plays = 0, stars = 0, maxStars = 0, r = {};
    Object.keys(rec).forEach(function (id) { plays += rec[id].plays || 0; stars += rec[id].stars || 0; maxStars = Math.max(maxStars, rec[id].stars || 0); r[id] = rec[id].stars || 0; });
    var th = J().theory, tt = RTF.theoryData ? RTF.theoryData.articles.length : 0, done = {};
    Object.keys(save.decisions || {}).forEach(function (k) { done[k] = true; });
    var vis = (save.world && save.world.visited) || {};
    return {
      chapters: Object.keys(save.decisions || {}).length, done: done, litter: life.cleanupTotal || 0, karma: life.karma || 0, training: life.trainingTotal || 0,
      streak: J().stats.streak || 0, mgPlays: Math.max(plays, life.mgPlays || 0), stars: stars, maxStars: maxStars, rec: r,
      theoryRead: Object.keys(th.read).length, theoryPass: Object.keys(th.passed).length, theoryTotal: tt,
      exposures: life.exposures || 0, brain: life.brain == null ? 100 : life.brain, conflicts: life.conflicts || 0,
      quests: RTF.quests ? RTF.quests.totalDone() : 0, trips: (save.world && save.world.trips) || 0, hanoi: !!(vis.hanoi || vis.Hanoi || (save.world && save.world.visitedHanoi) || (J().stats.hanoi)),
      skills: sk, skillMin: RTF.skills ? RTF.skills.min() : 0
    };
  }
  function fullStats() {
    var s = stats(); providers.forEach(function (f) { try { Object.assign(s, f(s)); } catch (e) { RTF.log.error('статистика достижений', e); } }); return s;
  }
  function unlock(def) {
    J().ach[def.id] = Date.now(); RTF.save.persist();
    if (RTF.toast) RTF.toast(def.text, { icon: def.icon, kind: 'gold', title: 'Достижение: ' + def.title, ms: 5200 });
    if (S.life) E.reward({}, 25);
    RTF.events.emit('achievement', def); return def;
  }
  var A = {
    stats: fullStats,
    /** Добавить свою статистику: RTF.achievements.addStats(function (s) { return { myValue: 1 }; }). */
    addStats: function (fn) { providers.push(fn); },
    list: function () { return list().map(function (d) { return { def: d, got: J().ach[d.id] || 0 }; }); },
    check: function () {
      if (!RTF.save.data || !J()) return []; var s = fullStats(), got = [];
      list().forEach(function (d) { if (!J().ach[d.id]) { var ok = false; try { ok = d.check(s); } catch (e) { RTF.log.error('достижение ' + d.id, e); } if (ok) got.push(unlock(d)); } });
      return got;
    },
    update: function (dt) { A._t = (A._t || 0) + dt; if (A._t < 1.5) return; A._t = 0; A.check(); }
  };
  RTF.registerSystem('achievements', A);
  RTF.events.on('theory:read', function () { A.check(); });
  RTF.events.on('theory:quiz', function () { A.check(); });
  RTF.events.on('level:finished', function (ctx) {
    var got = A.check(); got.forEach(function (d) { ctx.notes.push('🏆 Достижение: ' + d.icon + ' ' + d.title + ' — ' + d.text); });
  });
})();
