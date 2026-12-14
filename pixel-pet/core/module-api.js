/* PIXEL PET · core/module-api.js
 * window.PixelCore — единый API модулей (ТЗ §3, §9).
 * Модуль НЕ меняет состояние питомца напрямую: он сообщает сессию,
 * ядро начисляет опыт/монеты/навыки с анти-фармом и пишет дневник.
 */
(function () {
  'use strict';

  const H = () => window.TamaHooks || null;
  const BUS = () => window.PixelBus;
  const EV = () => window.PixelEvents || {};

  // Карта игр → навыки (ТЗ §10). Навыки: logic memory comm empathy creativity selfreg focus
  const GAME_SKILLS = {
    'tic-tac-toe': ['logic', 'focus'],
    'chess': ['logic', 'focus'],
    'checkers': ['logic', 'memory'],
    'color-balls': ['logic', 'creativity'],
    'sudoku': ['logic', 'focus'],
    'puzzle': ['creativity', 'memory'],
  };

  // Состояние анти-фарма: {gameId: {day:'YYYY-MM-DD', count, coins}}
  const farmState = loadFarm();
  const FARM_KEY = 'tama_mod_farm_v1';
  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function loadFarm() {
    try { return JSON.parse(localStorage.getItem('tama_mod_farm_v1')) || {}; }
    catch (e) { return {}; }
  }
  function saveFarm() {
    try { localStorage.setItem('tama_mod_farm_v1', JSON.stringify(farmState)); }
    catch (e) { /* переполнение хранилища не должно ронять игру */ }
  }

  // Коэффициенты наград по числу сессий в сутки (ТЗ: анти-фарм)
  function rewardCoef(count) {
    if (count <= 3) return 1;
    if (count <= 6) return 0.5;
    return 0.25;
  }
  const DAY_COIN_CAP = 120; // жёсткий дневной лимит монет за мини-игры

  function getPetPublic() {
    const h = H();
    if (!h || !h.getPet) return null;
    const p = h.getPet();
    if (!p) return null;
    return {
      name: p.name || 'Тама',
      ageHours: h.ageHours ? h.ageHours() : 0,
      stage: h.stageIndex ? h.stageIndex() : 0,
      stageName: h.stageName ? h.stageName() : '',
      skills: p.skills || {},
    };
  }

  /**
   * reportSession(session) — модуль завершил партию.
   * session: {gameId, mode, difficulty, result:'win'|'lose'|'draw', moves, mistakes, durationSec, score}
   * → {awarded:{xp,coins,skills:{...}}, coef, reason} — модуль может показать «Награда ×0.5» и т.п.
   */
  function reportSession(session) {
    const out = { awarded: { xp: 0, coins: 0, skills: {} }, coef: 0, reason: '' };
    if (!session || typeof session !== 'object' || typeof session.gameId !== 'string') return out;

    // Анти-фарм: сессии без ходов или короче 20 секунд не награждаются
    const moves = Number(session.moves) || 0;
    const dur = Number(session.durationSec) || 0;
    if (moves <= 0 || dur < 20) {
      out.reason = 'too_short';
      BUS().emit(EV().GAME_COMPLETED, Object.assign({}, session, out));
      return out;
    }

    const day = todayKey();
    const st = farmState[session.gameId] = farmState[session.gameId] || { day: day, count: 0, coins: 0 };
    if (st.day !== day) { st.day = day; st.count = 0; st.coins = 0; }
    st.count++;
    const coef = rewardCoef(st.count);
    out.coef = coef;

    // Базовые награды по результату (малыши получают меньше — период смягчает)
    const base = { win: { xp: 22, coins: 12 }, draw: { xp: 12, coins: 7 }, lose: { xp: 8, coins: 4 } }[session.result] || base_by_score(session.score);
    const pet = getPetPublic();
    const ageSoft = pet && pet.stage <= 1 ? 0.6 : 1;

    let xp = Math.round(base.xp * coef * ageSoft);
    let coins = Math.round(base.coins * coef * ageSoft);
    // Дневной потолок монет
    coins = Math.max(0, Math.min(coins, DAY_COIN_CAP - st.coins));
    st.coins += coins;

    out.awarded.xp = xp;
    out.awarded.coins = coins;

    const h = H();
    if (h && h.addCoins && coins > 0) h.addCoins(coins);
    if (h && h.addXp && xp > 0) h.addXp(xp);

    // Навыки: +0.1 базы на ход (ограничено), +0.4 за победу; по карте GAME_SKILLS
    const petFull = (h && h.getPet) ? h.getPet() : null;
    const skills = GAME_SKILLS[session.gameId] || [];
    const gain = {};
    skills.forEach((k, i) => {
      let v = 0.4 * coef * ageSoft;                       // за партию
      v += Math.min(0.6, moves * 0.03) * coef;            // за ходы (анализ вариантов)
      if (session.result === 'win') v += 0.3;
      v = Math.round(v * 100) / 100;
      gain[k] = v;
      if (window.Skills && window.Skills.addSkill && petFull && v > 0) window.Skills.addSkill(petFull, k, v);
    });
    out.awarded.skills = gain;

    if (h && h.logSay) {
      const nm = { 'tic-tac-toe': 'крестики-нолики', 'chess': 'шахматы', 'checkers': 'шашки', 'color-balls': 'цветные шарики' }[session.gameId] || session.gameId;
      const res = session.result === 'win' ? 'победил' : session.result === 'draw' ? 'сыграл вничью' : 'проиграл';
      h.logSay(`${res} в «${nm}» (+${xp} опыта, +${coins} монет${coef < 1 ? ', награда ×' + coef : ''})`);
    }
    if (h && h.save) h.save();
    if (h && h.renderAll) h.renderAll();

    BUS().emit(EV().SKILL_UPDATED, { gameId: session.gameId, skills: gain });
    BUS().emit(EV().GAME_COMPLETED, Object.assign({}, session, out));
    return out;

    function base_by_score(score) {
      return score > 50 ? { xp: 14, coins: 8 } : { xp: 6, coins: 3 };
    }
  }

  /** Сообщение из модуля (приёмник postMessage). */
  function onModuleMessage(source, msg) {
    const valid = window.pixelProtocolValid || (m => !!m && m.v === 1 && typeof m.type === 'string');
    if (!valid(msg)) return;
    const P = window.PIXEL_MODULE_PROTOCOL || { RESULT: 'RESULT', SAVE: 'SAVE', LOAD: 'LOAD', LOG: 'LOG' };
    switch (msg.type) {
      case P.RESULT:
        return reportSession(msg.payload);
      case P.SAVE: {
        if (!msg.payload || typeof msg.payload.key !== 'string') return;
        const key = 'tama_mod_' + (msg.payload.gameId || 'x') + '_' + msg.payload.key.replace(/[^\w-]/g, '');
        try { localStorage.setItem(key, JSON.stringify(msg.payload.data)); } catch (e) { /* noop */ }
        return { ok: true };
      }
      case P.LOAD: {
        if (!msg.payload || typeof msg.payload.key !== 'string') return;
        const key = 'tama_mod_' + (msg.payload.gameId || 'x') + '_' + msg.payload.key.replace(/[^\w-]/g, '');
        try { return { data: JSON.parse(localStorage.getItem(key)) }; }
        catch (e) { return { data: null }; }
      }
      case P.LOG:
        if (window.console && msg.payload && msg.payload.message) console.log('[module]', msg.payload.message);
        return;
    }
  }

  window.PixelCore = {
    GAME_SKILLS,
    getPetPublic,
    reportSession,
    onModuleMessage,
    rewardCoef,
    _farmState: farmState, // для тестов
  };
})();
