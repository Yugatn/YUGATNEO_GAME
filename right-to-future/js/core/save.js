/* save.js — сохранения, жизненные показатели, внешность, сессия между HTML-страницами. */
(function () {
  'use strict';
  var RTF = window.RTF, clamp = RTF.util.clamp;
  var KEY = 'right-to-future-v2';          // тот же ключ, что и в версии 0.5.x — прогресс сохраняется
  var APPEAR_KEY = 'right-to-future-appearance-v1';
  var SESSION_KEY = 'right-to-future-session-v1';

  var fresh = function () {
    return { focus: 85, education: 20, support: 35, risk: 0, exposures: 0, conflicts: 0, reputation: 65, rank: 0, quality: 85, karma: 0,
      offences: 0, member: false, cleanupTotal: 0, fitness: 0, trainingTotal: 0, route: '', credits: 0, job: '', earned: 0, dna: 100,
      orc: false, orcTv: 0, tvEpisodes: 0 };
  };
  var freshWorld = function () { return { tickets: {}, visited: {}, trips: 0, freeTravel: false, homeLevel: null, gigs: 0 }; };
  var freshSave = function () { return { unlocked: 0, results: {}, life: fresh(), decisions: {}, legacy: {}, news: [], world: freshWorld(), flags: {} }; };

  var save = freshSave();
  var oldMap = [0, 1, 6, 7, 8, 9, 12, 13, 15, 16];
  function loadSave() {
    save = freshSave();
    var raw = RTF.store.get(KEY), count = RTF.registry.levels.length || 17;
    var v = RTF.json(raw, null);
    if (v && Number.isInteger(v.unlocked) && v.results) {
      save = Object.assign(save, v, { unlocked: clamp(v.unlocked, 0, count - 1), life: Object.assign(fresh(), v.life), decisions: v.decisions || {} });
      save.world = Object.assign(freshWorld(), v.world || {});
      save.flags = v.flags || {};
    } else if (!raw) {
      var old = RTF.json(RTF.store.get('right-to-future-v1'), null);
      if (old && Number.isInteger(old.unlocked)) {
        save.legacy = old.results || {};
        Object.keys(save.legacy).forEach(function (i) { if (oldMap[i] !== undefined) save.results[oldMap[i]] = save.legacy[i]; });
        save.unlocked = oldMap[clamp(old.unlocked, 0, 9)];
      }
    }
    return save;
  }
  function persist() { RTF.store.set(KEY, JSON.stringify(save)); }

  /* ---------- внешность ---------- */
  var defaultAppearance = function () {
    return { skin: 'tan', hairStyle: 'crop', hairColor: '#3d362c', top: 'jacket', topColor: 'auto', bottom: 'trousers', bottomColor: '#34475e',
      shoes: 'sneakers', shoesColor: '#171e27', bag: 'auto', hat: 'none', hatColor: '#9b3d3d', glasses: false };
  };
  var appearance = defaultAppearance();
  function loadAppearance() { appearance = Object.assign(defaultAppearance(), RTF.json(RTF.store.get(APPEAR_KEY), {})); return appearance; }
  function saveAppearance() { RTF.store.set(APPEAR_KEY, JSON.stringify(appearance)); }

  /* ---------- сессия: «забег» в полёте между страницами ---------- */
  var session = {
    save: function (data) { try { RTF.sessionStore.set(SESSION_KEY, JSON.stringify(data)); RTF.store.set(SESSION_KEY, JSON.stringify(data)); } catch (e) {} },
    load: function () { return RTF.json(RTF.sessionStore.get(SESSION_KEY), null) || RTF.json(RTF.store.get(SESSION_KEY), null); },
    clear: function () { RTF.sessionStore.remove(SESSION_KEY); RTF.store.remove(SESSION_KEY); }
  };

  RTF.save = {
    get data() { return save; }, set data(v) { save = v; },
    get appearance() { return appearance; }, set appearance(v) { appearance = v; },
    fresh: fresh, freshWorld: freshWorld, freshSave: freshSave, load: loadSave, persist: persist,
    reset: function () { save = freshSave(); persist(); },
    loadAppearance: loadAppearance, saveAppearance: saveAppearance, defaultAppearance: defaultAppearance,
    session: session
  };

  /* ---------- кошелёк (условные единицы) ---------- */
  RTF.wallet = {
    get: function () { return (RTF.S.life && RTF.S.life.earned) || 0; },
    add: function (a) { // меняет и текущий забег, и сохранение: покупка не откатывается рестартом главы
      if (RTF.S.life) RTF.S.life.earned = Math.max(0, (RTF.S.life.earned || 0) + a);
      save.life.earned = Math.max(0, (save.life.earned || 0) + a); persist();
    },
    canPay: function (a) { return save.world.freeTravel || RTF.wallet.get() >= a; },
    pay: function (a) { if (save.world.freeTravel) return true; if (RTF.wallet.get() < a) return false; RTF.wallet.add(-a); return true; }
  };
})();
