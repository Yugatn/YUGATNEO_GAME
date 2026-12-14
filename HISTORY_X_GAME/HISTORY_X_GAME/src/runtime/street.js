/* СЮЖЕТ ИКС · «Ты откуда?» — социальная модель уличных компаний.
 *
 * Чистая логика без DOM и без движка: её можно прогнать в Node (tests/street.test.mjs).
 * Данные (территории, компании, NPC, главы) регистрируются из src/content/street/*.js
 * через SX.street.define({...}). Движок рисует и вводит — см. src/engine/04e_street.js.
 *
 * Модули ТЗ внутри одного объекта SX.street:
 *   Territory  — S.place(), S.isOwnPlace()
 *   Groups     — S.groupRel(), S.relLevel(), S.shiftGroupRel()
 *   NPC        — S.PROFILES + данные NPC
 *   Reputation — S.rep(), S.addRep()
 *   Context    — S.context()
 *   Resolver   — S.canAsk(), S.answers(), S.resolve()
 *   Conflict   — S.conflictOptions(), S.conflictAct(), S.fightRound()
 *   Events     — S.cond(), S.apply(), S.createRunner()
 *   Save       — S.newState(), S.normalize()
 *
 * Детерминизм: случайность только через сидированный генератор S.rng(seed).
 */
(function (global) {
  'use strict';
  const SX = global.SX = global.SX || {};
  const S = SX.street = SX.street || {};

  S.VERSION = 1;
  S.data = { territories: {}, factions: {}, npcs: {}, chapters: {}, archive: {}, order: [] };

  // ------------------------------------------------------------------ данные
  S.define = function (pack) {
    for (const kind of ['territories', 'factions', 'npcs', 'chapters', 'archive']) {
      for (const item of (pack && pack[kind]) || []) {
        if (!item || !item.id) throw new Error('SX.street.define: у записи ' + kind + ' нет id');
        if (S.data[kind][item.id]) throw new Error('SX.street: дубликат ' + kind + '/' + item.id);
        S.data[kind][item.id] = item;
        if (kind === 'chapters') S.data.order.push(item.id);
      }
    }
  };
  S.faction = id => S.data.factions[id] || null;
  S.place = id => S.data.territories[id] || null;
  S.npc = id => S.data.npcs[id] || null;
  S.chapter = id => S.data.chapters[id] || null;

  // ------------------------------------------------------------------ утилиты
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  S.hash = function (str) {
    let h = 2166136261 >>> 0;
    str = String(str);
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  };
  S.rng = function (seed) {
    let a = (typeof seed === 'number' ? seed : S.hash(seed)) >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  function pickWeighted(table, r) {
    let sum = 0;
    for (const k in table) sum += Math.max(0, table[k]);
    if (sum <= 0) return null;
    let x = r * sum;
    for (const k in table) { x -= Math.max(0, table[k]); if (x < 0) return k; }
    return Object.keys(table).pop();
  }

  // ------------------------------------------------------------------ профили
  // Девять социальных профилей из ТЗ. askWeight — насколько профиль вообще
  // склонен задавать вопрос «Ты откуда?» (0 — не задаёт никогда).
  S.PROFILES = {
    aggressive:  { label: 'Агрессивный',      askWeight: 1.0, power: 0.60 },
    cautious:    { label: 'Осторожный',       askWeight: 0.6, power: 0.40 },
    novice:      { label: 'Новичок',          askWeight: 0.5, power: 0.30 },
    elder:       { label: 'Авторитетный старший', askWeight: 0.7, power: 0.80 },
    peaceful:    { label: 'Миролюбивый',      askWeight: 0.25, power: 0.30 },
    provocateur: { label: 'Провокатор',       askWeight: 0.9, power: 0.45 },
    former:      { label: 'Бывший',           askWeight: 0,   power: 0.40 },
    resident:    { label: 'Обычный житель',   askWeight: 0,   power: 0.10 },
    pretender:   { label: 'Изображающий',     askWeight: 0.8, power: 0.35 },
  };

  S.REACTIONS = {
    accept:     'принимает ответ, отстаёт',
    leave:      'теряет интерес, уходит',
    curious:    'проявляет любопытство',
    recruit:    'зовёт к себе',
    recheck:    'переспрашивает',
    doubt:      'сомневается',
    mock:       'насмехается',
    intimidate: 'давит',
    challenge:  'бросает вызов',
  };
  // стадия эскалации после реакции
  const STAGE_OF = { accept: 6, leave: 6, curious: 6, recruit: 6, recheck: 2, doubt: 3, mock: 3, intimidate: 4, challenge: 5 };
  S.STAGES = ['', 'знакомство', 'проверка', 'недоверие', 'давление', 'провокация', 'мирное разрешение', 'столкновение', 'последствия'];

  // Таблицы весов: профиль → ответ → реакция → вес. Ответы: A Б В Г Д Е (латиницей в коде).
  // a — «Я с района…», b — «Я сам по себе», v — «Я здесь живу», g — «Тебе какое дело?»,
  // d — «Да просто прохожу», e — молчание.
  const T = S.TABLES = {
    aggressive: {
      a: { challenge: 30, doubt: 25, intimidate: 20, recheck: 15, accept: 10 },
      b: { recheck: 15, doubt: 25, mock: 20, intimidate: 25, challenge: 10, leave: 5 },
      v: { recheck: 35, doubt: 20, intimidate: 15, accept: 15, mock: 10, leave: 5 },
      g: { challenge: 45, intimidate: 30, mock: 15, doubt: 5, accept: 5 },
      d: { doubt: 25, intimidate: 25, recheck: 20, leave: 15, mock: 10, accept: 5 },
      e: { intimidate: 35, mock: 20, challenge: 20, doubt: 15, leave: 10 },
    },
    provocateur: {
      a: { challenge: 25, mock: 25, doubt: 20, recheck: 15, accept: 15 },
      b: { mock: 35, doubt: 20, intimidate: 15, challenge: 10, curious: 10, recheck: 10 },
      v: { mock: 25, recheck: 25, doubt: 15, accept: 15, curious: 10, challenge: 10 },
      g: { challenge: 40, mock: 30, intimidate: 15, doubt: 10, leave: 5 },
      d: { mock: 35, doubt: 25, recheck: 15, leave: 15, intimidate: 10 },
      e: { mock: 35, intimidate: 25, challenge: 20, doubt: 10, leave: 10 },
    },
    cautious: {
      a: { accept: 35, recheck: 30, doubt: 20, curious: 10, challenge: 5 },
      b: { recheck: 30, doubt: 30, curious: 15, leave: 15, mock: 5, intimidate: 5 },
      v: { accept: 30, recheck: 30, doubt: 20, curious: 10, leave: 10 },
      g: { doubt: 35, intimidate: 20, challenge: 15, recheck: 15, leave: 15 },
      d: { accept: 30, leave: 25, recheck: 20, doubt: 20, intimidate: 5 },
      e: { doubt: 35, recheck: 25, leave: 25, intimidate: 10, mock: 5 },
    },
    novice: {
      a: { recheck: 35, accept: 25, doubt: 20, challenge: 10, mock: 10 },
      b: { recheck: 30, mock: 25, doubt: 20, intimidate: 10, curious: 10, leave: 5 },
      v: { recheck: 40, accept: 20, doubt: 15, mock: 15, leave: 10 },
      g: { mock: 30, challenge: 20, intimidate: 20, doubt: 15, leave: 15 },
      d: { leave: 30, recheck: 25, mock: 20, doubt: 15, accept: 10 },
      e: { recheck: 30, mock: 25, leave: 25, doubt: 20 },
    },
    elder: {
      a: { accept: 35, curious: 25, recheck: 20, doubt: 15, challenge: 5 },
      b: { curious: 30, doubt: 25, recruit: 15, recheck: 15, accept: 10, intimidate: 5 },
      v: { accept: 35, recheck: 25, curious: 20, doubt: 15, recruit: 5 },
      g: { curious: 30, intimidate: 25, challenge: 20, doubt: 15, accept: 10 },
      d: { accept: 35, doubt: 20, recheck: 20, leave: 20, intimidate: 5 },
      e: { doubt: 30, curious: 25, intimidate: 20, recheck: 15, leave: 10 },
    },
    peaceful: {
      a: { accept: 55, curious: 25, recheck: 15, doubt: 5 },
      b: { curious: 40, accept: 25, recruit: 15, recheck: 15, leave: 5 },
      v: { accept: 50, curious: 30, recheck: 15, leave: 5 },
      g: { doubt: 30, accept: 25, recheck: 20, curious: 15, challenge: 5, leave: 5 },
      d: { accept: 55, leave: 25, recheck: 15, doubt: 5 },
      e: { curious: 35, accept: 30, recheck: 20, leave: 15 },
    },
    pretender: {
      a: { challenge: 30, doubt: 25, mock: 20, recheck: 15, accept: 10 },
      b: { intimidate: 30, mock: 25, doubt: 20, challenge: 15, recheck: 10 },
      v: { recheck: 30, doubt: 30, intimidate: 20, mock: 20 },
      g: { challenge: 40, intimidate: 30, mock: 20, leave: 10 },
      d: { mock: 30, intimidate: 25, leave: 25, doubt: 20 },
      e: { intimidate: 35, mock: 30, challenge: 20, leave: 15 },
    },
    former: {
      a: { curious: 40, accept: 40, recheck: 20 },
      b: { curious: 50, accept: 30, recheck: 20 },
      v: { accept: 50, curious: 40, recheck: 10 },
      g: { doubt: 30, curious: 40, accept: 30 },
      d: { accept: 60, leave: 40 },
      e: { curious: 50, accept: 50 },
    },
    resident: {
      a: { accept: 60, curious: 40 },
      b: { recheck: 40, accept: 40, curious: 20 },
      v: { accept: 80, curious: 20 },
      g: { doubt: 50, accept: 30, mock: 20 },
      d: { accept: 70, leave: 30 },
      e: { recheck: 50, accept: 50 },
    },
  };

  // ------------------------------------------------------------------ отношения
  // шкала −100…100 → шесть уровней из ТЗ
  S.REL_LEVELS = ['hostile', 'conflict', 'tense', 'neutral', 'acquainted', 'friendly'];
  S.REL_LABEL = { hostile: 'враждебные', conflict: 'конфликтные', tense: 'напряжённые', neutral: 'нейтральные', acquainted: 'знакомые', friendly: 'дружественные' };
  S.relLevel = function (v) {
    v = Number(v) || 0;
    if (v >= 50) return 'friendly';
    if (v >= 20) return 'acquainted';
    if (v > -20) return 'neutral';
    if (v > -45) return 'tense';
    if (v > -75) return 'conflict';
    return 'hostile';
  };
  const gkey = (a, b) => [a, b].sort().join('|');
  S.groupRel = function (st, a, b) {
    if (a === b) return 100;
    const k = gkey(a, b);
    if (st && st.grel && k in st.grel) return st.grel[k];
    const fa = S.faction(a);
    return (fa && fa.rel && Number(fa.rel[b])) || 0;
  };
  S.shiftGroupRel = function (st, a, b, d) {
    if (a === b) return;
    st.grel[gkey(a, b)] = clamp(S.groupRel(st, a, b) + d, -100, 100);
  };

  // ------------------------------------------------------------------ состояние / сохранение
  S.newState = function () {
    return {
      v: S.VERSION, run: 0, day: 1, time: 'evening', ch: 0,
      hero: { res: 'mkr', member: null, status: 'none', knows: [], friends: [], vouchers: [], hp: 100, fit: 0.4, money: 30 },
      rep: {}, rel: {}, grel: {}, met: {}, flags: {}, pending: [], closed: [], log: [], done: {}, ending: null,
    };
  };
  function sane(obj) { return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : {}; }
  function strList(a, max) { return (Array.isArray(a) ? a : []).filter(x => typeof x === 'string').slice(0, max || 40); }
  function numMap(o, lo, hi, maxKeys) {
    const out = {}; let n = 0;
    for (const k of Object.keys(sane(o))) {
      const v = Number(o[k]); if (!Number.isFinite(v) || n++ >= (maxKeys || 40)) continue;
      out[k] = clamp(Math.round(v), lo, hi);
    }
    return out;
  }
  // Любое входное значение превращается в корректное состояние: старые сохранения
  // без поля street, повреждённые данные и будущие версии не ломают игру.
  S.normalize = function (raw) {
    const base = S.newState();
    const r = sane(raw);
    const h = sane(r.hero), bh = base.hero;
    const st = base;
    st.v = Math.max(S.VERSION, Number(r.v) || 0);
    st.run = clamp(Math.floor(Number(r.run)) || 0, 0, 2147483647);
    st.day = clamp(Math.floor(Number(r.day)) || 1, 1, 99);
    st.time = ['day', 'evening', 'night'].includes(r.time) ? r.time : 'evening';
    st.ch = clamp(Math.floor(Number(r.ch)) || 0, 0, 20);
    st.hero = {
      res: typeof h.res === 'string' ? h.res : bh.res,
      member: typeof h.member === 'string' ? h.member : null,
      status: ['none', 'novice', 'member', 'senior'].includes(h.status) ? h.status : 'none',
      knows: strList(h.knows), friends: strList(h.friends), vouchers: strList(h.vouchers),
      hp: clamp(Math.round(Number(h.hp) || bh.hp), 1, 100),
      fit: clamp(Number.isFinite(Number(h.fit)) ? Number(h.fit) : bh.fit, 0, 1),
      money: clamp(Math.round(Number.isFinite(Number(h.money)) ? Number(h.money) : bh.money), 0, 9999),
    };
    if (!st.hero.member) st.hero.status = 'none';
    st.rep = {};
    for (const g of Object.keys(sane(r.rep)).slice(0, 20)) {
      const x = sane(r.rep[g]);
      st.rep[g] = { r: clamp(Math.round(Number(x.r) || 0), -100, 100), f: clamp(Math.round(Number(x.f) || 0), -100, 100),
        t: clamp(Math.round(Number(x.t) || 0), -100, 100), n: clamp(Math.round(Number(x.n) || 0), 0, 100) };
    }
    st.rel = numMap(r.rel, -100, 100, 20);
    st.grel = numMap(r.grel, -100, 100, 40);
    st.met = numMap(r.met, 0, 99, 60);
    st.flags = {};
    for (const k of Object.keys(sane(r.flags)).slice(0, 80)) {
      const v = r.flags[k];
      if (typeof v === 'boolean' || typeof v === 'number' || (typeof v === 'string' && v.length < 40)) st.flags[k] = v;
    }
    st.pending = strList(r.pending, 20);
    st.closed = strList(r.closed, 20);
    st.log = strList(r.log, 14);
    st.done = {};
    for (const k of Object.keys(sane(r.done)).slice(0, 12)) if (typeof r.done[k] === 'string') st.done[k] = r.done[k].slice(0, 30);
    st.ending = typeof r.ending === 'string' ? r.ending.slice(0, 30) : null;
    return st;
  };
  S.clone = st => S.normalize(JSON.parse(JSON.stringify(st)));

  // ------------------------------------------------------------------ репутация
  S.rep = function (st, g) { return st.rep[g] || { r: 0, f: 0, t: 0, n: 0 }; };
  S.addRep = function (st, g, d) {
    const x = st.rep[g] = st.rep[g] || { r: 0, f: 0, t: 0, n: 0 };
    for (const k of ['r', 'f', 't']) if (d[k]) x[k] = clamp(x[k] + d[k], -100, 100);
    if (d.n) x.n = clamp(x.n + d.n, 0, 100);
    return x;
  };
  S.relWithHero = (st, g) => Number(st.rel[g]) || 0;
  S.addRelHero = function (st, g, d) { st.rel[g] = clamp(S.relWithHero(st, g) + d, -100, 100); };

  // ------------------------------------------------------------------ условия и эффекты
  S.cond = function (st, c) {
    if (c === undefined || c === null || c === true) return true;
    if (typeof c === 'function') return !!c(st);
    if (!Array.isArray(c)) return !!c;
    const [op, a, b, c3, d] = c;
    switch (op) {
      case 'and': return c.slice(1).every(x => S.cond(st, x));
      case 'or': return c.slice(1).some(x => S.cond(st, x));
      case 'not': return !S.cond(st, a);
      case 'flag': return b === undefined ? !!st.flags[a] : st.flags[a] === b;
      case '!flag': return !st.flags[a];
      case 'member': return a ? st.hero.member === a : !!st.hero.member;
      case '!member': return !st.hero.member;
      case 'pending': return st.pending.includes(a);
      case 'knows': return st.hero.knows.includes(a) || st.hero.friends.includes(a);
      case 'friend': return st.hero.friends.includes(a);
      case 'closed': return st.closed.includes(a);
      case 'rep': { // ['rep', group, stat, op, value]
        const v = S.rep(st, a)[b]; return cmp(v, c3, d);
      }
      case 'rel': return cmp(S.relWithHero(st, a), b, c3);
      case 'relLevel': return b.includes(S.relLevel(S.relWithHero(st, a)));
      case 'grelLevel': return d.includes(S.relLevel(S.groupRel(st, a, b)));
      case 'time': return st.time === a;
      case 'money': return typeof a === 'number' ? cmp(st.hero.money, b || '>=', a) : cmp(st.hero.money, a, b);
      case 'done': return st.done[a] === b;
      default: throw new Error('SX.street.cond: неизвестное условие ' + op);
    }
  };
  function cmp(v, op, x) {
    switch (op) { case '>=': return v >= x; case '>': return v > x; case '<=': return v <= x; case '<': return v < x; case '==': return v === x; default: throw new Error('cmp ' + op); }
  }
  function pushUnique(arr, v, max) { if (!arr.includes(v)) arr.push(v); while (arr.length > (max || 40)) arr.shift(); }
  function logLine(st, text) { st.log.push(text); while (st.log.length > 14) st.log.shift(); }
  // Эффекты возвращают список «дельт» для показа игроку.
  S.apply = function (st, effects, out) {
    out = out || [];
    for (const e of effects || []) {
      if (typeof e === 'function') { e(st); continue; }
      const [op, a, b, c] = e;
      switch (op) {
        case 'flag': st.flags[a] = b === undefined ? true : b; break;
        case 'unflag': delete st.flags[a]; break;
        case 'rep': { S.addRep(st, a, b); const f = S.faction(a);
          const nm = a === 'street' ? 'ДВОР' : f ? f.short || f.name : a;
          const lab = { r: 'УВАЖЕНИЕ', f: 'СТРАХ', t: 'ДОВЕРИЕ', n: 'СЛАВА' };
          for (const k of Object.keys(b)) if (b[k]) out.push((nm + ': ' + lab[k] + ' ' + (b[k] > 0 ? '+' : '') + b[k]).toUpperCase());
          break; }
        case 'rel': { S.addRelHero(st, a, b); const f = S.faction(a);
          out.push(('ОТНОШЕНИЕ · ' + (f ? f.short || f.name : a) + ': ' + (b > 0 ? '+' : '') + b).toUpperCase()); break; }
        case 'grel': S.shiftGroupRel(st, a, b, c); break;
        case 'know': pushUnique(st.hero.knows, a); break;
        case 'friend': pushUnique(st.hero.friends, a); pushUnique(st.hero.knows, a); break;
        case 'voucher': pushUnique(st.hero.vouchers, a); break;
        case 'member': st.hero.member = a; st.hero.status = b || 'novice'; out.push('ТЫ В КОМПАНИИ: ' + ((S.faction(a) || {}).short || a)); break;
        case 'leaveGroup': st.hero.member = null; st.hero.status = 'none'; break;
        case 'money': st.hero.money = clamp(st.hero.money + a, 0, 9999); out.push('ДЕНЬГИ ' + (a > 0 ? '+' : '') + a + ' ТЫС.'); break;
        case 'hp': st.hero.hp = clamp(st.hero.hp + a, 1, 100); if (a < 0) out.push('ЗДОРОВЬЕ ' + a); break;
        case 'fit': st.hero.fit = clamp(st.hero.fit + a, 0, 1); break;
        case 'pending': pushUnique(st.pending, a); break;
        case 'resolve': st.pending = st.pending.filter(x => x !== a); break;
        case 'close': pushUnique(st.closed, a); break;
        case 'open': st.closed = st.closed.filter(x => x !== a); break;
        case 'met': st.met[a] = clamp((st.met[a] || 0) + 1, 0, 99); break;
        case 'day': st.day = clamp(st.day + a, 1, 99); if (b) st.time = b; break;
        case 'time': st.time = a; break;
        case 'log': logLine(st, a); break;
        case 'done': st.done[a] = b; break;
        case 'ending': st.ending = a; break;
        default: throw new Error('SX.street.apply: неизвестный эффект ' + op);
      }
    }
    return out;
  };

  // ------------------------------------------------------------------ контекст диалога
  // opts: npc (id), place (id), company (число рядом из той же компании), elder, adults,
  //       voucher (id знакомого, который рядом), mods (набор строк), seed, exempt
  S.context = function (st, opts) {
    const npc = typeof opts.npc === 'string' ? S.npc(opts.npc) : opts.npc;
    if (!npc) throw new Error('SX.street.context: нет NPC ' + opts.npc);
    const place = typeof opts.place === 'string' ? S.place(opts.place) : opts.place;
    if (!place) throw new Error('SX.street.context: нет места ' + opts.place);
    const companyIds = Array.isArray(opts.company) ? opts.company : [];
    const company = Array.isArray(opts.company) ? companyIds.length : (opts.company || 0);
    return {
      st, npc, place, group: npc.group ? S.faction(npc.group) : null,
      time: opts.time || st.time, company, companyIds,
      elder: !!opts.elder, adults: !!opts.adults, voucher: opts.voucher || null,
      mods: opts.mods || [], seed: opts.seed || '', exempt: !!opts.exempt, rechecks: opts.rechecks || 0,
    };
  };
  const alone = ctx => !ctx.voucher;

  // ------------------------------------------------------------------ кто задаёт вопрос
  S.isOwnPlace = (place, groupId) => !!groupId && (place.owner === groupId || (place.contested || []).includes(groupId));
  S.canAsk = function (ctx) {
    const { st, npc, place, group } = ctx;
    const prof = S.PROFILES[npc.profile];
    if (!prof) return { ok: false, reason: 'no-profile' };
    if (prof.askWeight <= 0) return { ok: false, reason: 'profile' };
    if (ctx.exempt || st.flags['exempt_' + npc.id]) return { ok: false, reason: 'exempt' };
    if (npc.profile !== 'pretender') {
      if (!group) return { ok: false, reason: 'no-group' };
      if (!S.isOwnPlace(place, group.id) && !place.shared) return { ok: false, reason: 'not-their-place' };
      if (st.hero.member === group.id) return { ok: false, reason: 'own' };
    }
    if (st.hero.friends.includes(npc.id)) return { ok: false, reason: 'friend' };
    if (st.hero.knows.includes(npc.id) && !st.flags['bad_' + npc.id]) return { ok: false, reason: 'known' };
    if (st.flags['asked_' + npc.id] === st.day && !ctx.mods.includes('recheck')) return { ok: false, reason: 'cooldown' };
    if (ctx.time === 'day' && ['school', 'market'].includes(place.kind) && ['novice', 'peaceful'].includes(npc.profile)) return { ok: false, reason: 'daytime-public' };
    if (npc.profile === 'peaceful' && ctx.time === 'day') return { ok: false, reason: 'peaceful-day' };
    if (npc.profile === 'novice' && ctx.company < 1 && !ctx.elder) return { ok: false, reason: 'novice-alone' };
    return { ok: true, reason: 'ok', kind: npc.profile === 'peaceful' ? 'soft' : 'otkuda' };
  };

  // ------------------------------------------------------------------ ответы
  S.ANSWERS = [
    { id: 'a', code: 'А', label: 'Я с района…' },
    { id: 'b', code: 'Б', label: 'Я сам по себе' },
    { id: 'v', code: 'В', label: 'Я здесь живу' },
    { id: 'g', code: 'Г', label: 'Тебе какое дело?' },
    { id: 'd', code: 'Д', label: 'Да просто прохожу' },
    { id: 'e', code: 'Е', label: '(Промолчать)' },
  ];
  // Различаем проживание, знакомство, дружбу, членство и статус: это разные поля.
  S.answers = function (ctx) {
    const h = ctx.st.hero;
    return S.ANSWERS.map(a => {
      const o = { id: a.id, code: a.code, label: a.label, enabled: true, reason: '' };
      if (a.id === 'a') {
        const basis = Object.keys(ctx.st.flags).find(k => k.startsWith('basis_') && ctx.st.flags[k]);
        if (h.member) {
          const f = S.faction(h.member);
          o.label = 'Я с района. Мы — «' + (f ? f.short || f.name : h.member) + '»';
        } else if (basis) {
          o.label = 'За меня могут сказать…';
        } else { o.enabled = false; o.reason = 'ты не состоишь ни в одной компании'; }
      }
      if (a.id === 'v') {
        if (h.res !== ctx.place.district) { o.enabled = false; o.reason = 'ты живёшь не здесь'; }
      }
      return o;
    });
  };

  // ------------------------------------------------------------------ резолвер
  function modifiers(ctx, ans) {
    const { st, npc } = ctx;
    const m = {};
    const mul = (keys, k) => { for (const r of keys.split(' ')) m[r] = (m[r] || 1) * k; };
    const g = npc.group;
    // время суток
    if (ctx.time === 'night') { mul('intimidate challenge', 1.4); mul('leave accept', 0.75); }
    else if (ctx.time === 'evening') mul('intimidate', 1.15);
    else { mul('intimidate challenge', 0.65); mul('accept', 1.2); }
    // один / с поручителем / с компанией
    if (alone(ctx)) mul('intimidate mock', 1.2);
    if (ctx.company >= 2 && npc.profile !== 'elder') mul('challenge mock intimidate', 1.3);
    if (ctx.elder) { mul('challenge', 0.4); mul('intimidate mock', 0.6); mul('accept', 1.3); }
    if (ctx.voucher) { mul('accept', 2); mul('doubt', 0.6); mul('challenge intimidate', 0.45); }
    // репутация в компании
    if (g) {
      const r = S.rep(st, g);
      if (r.r > 0) mul('accept curious recruit', 1 + r.r / 40);
      if (r.r < 0) mul('mock doubt', 1 + (-r.r) / 50);
      if (r.f > 0) { mul('leave', 1 + r.f / 40); mul('challenge', Math.max(0.3, 1 - r.f / 120)); }
      if (r.t > 0) { mul('accept', 1 + r.t / 30); mul('doubt', Math.max(0.3, 1 - r.t / 120)); }
      if (r.n > 0) mul('doubt intimidate challenge', 1 + r.n / 60);
      // отношения компании с героем (динамические шесть уровней)
      const lv = S.relLevel(S.relWithHero(st, g));
      if (lv === 'friendly') { mul('accept', 2.5); mul('challenge intimidate', 0.4); }
      else if (lv === 'acquainted') { mul('accept', 1.5); mul('challenge', 0.7); }
      else if (lv === 'tense') mul('intimidate challenge', 1.4);
      else if (lv === 'conflict') { mul('intimidate challenge', 2); mul('accept', 0.4); }
      else if (lv === 'hostile') { mul('challenge', 3); mul('accept', 0.1); mul('leave', 0.3); }
      // прошлые встречи
      if (st.flags['ok_' + npc.id]) { mul('doubt', 0.5); mul('recheck', 0.4); mul('accept', 1.4); }
      if (st.flags['bad_' + npc.id]) { mul('challenge', 1.5); mul('intimidate', 1.4); mul('accept', 0.5); }
      // ответ А без членства (поручительство): без поручителя рядом проверка жёсткая
      if (ans === 'a' && !st.hero.member && !ctx.voucher) { mul('doubt recheck', 1.8); mul('challenge', 1.5); mul('accept', 0.2); }
      // ответ А: проверяется отношение твоей компании к компании спрашивающего
      if (ans === 'a' && st.hero.member) {
        const gl = S.relLevel(S.groupRel(st, st.hero.member, g));
        if (gl === 'friendly' || gl === 'acquainted') mul('accept', 3);
        if (gl === 'tense') mul('challenge intimidate', 1.6);
        if (gl === 'conflict' || gl === 'hostile') mul('challenge', 3);
      }
    }
    // поза героя
    if (ctx.mods.includes('hurry')) { mul('doubt', 1.3); mul('intimidate', 1.15); }
    if (ctx.mods.includes('calm')) { mul('accept curious', 1.2); mul('intimidate', 0.85); }
    // уже переспрашивали — второе «переспросить» редко
    if (ctx.rechecks >= 1) mul('recheck', 0.35);
    if (ctx.rechecks >= 2) mul('recheck', 0);
    return m;
  }
  S.weights = function (ctx, ans) {
    const base = (T[ctx.npc.profile] || T.resident)[ans];
    if (!base) throw new Error('Нет таблицы ответа ' + ans + ' для ' + ctx.npc.profile);
    const m = modifiers(ctx, ans);
    const w = {};
    for (const k of Object.keys(base)) w[k] = base[k] * (m[k] === undefined ? 1 : m[k]);
    return w;
  };
  S.resolve = function (ctx, ans) {
    const avail = S.answers(ctx).find(a => a.id === ans);
    if (!avail) throw new Error('Неизвестный ответ ' + ans);
    if (!avail.enabled) throw new Error('Ответ недоступен: ' + ans + ' (' + avail.reason + ')');
    const w = S.weights(ctx, ans);
    const rnd = S.rng(S.hash([ctx.seed, ctx.npc.id, ans, ctx.st.day, ctx.rechecks, ctx.st.met[ctx.npc.id] || 0].join('|')));
    const reaction = pickWeighted(w, rnd());
    const stage = STAGE_OF[reaction];
    return { answer: ans, reaction, stage, weights: w, line: S.reactionLine(ctx, reaction, ans) };
  };
  // Реплики из content/street/dialogue.js: SX.street.lines[profile][reaction] (массив) → сидированный выбор.
  S.reactionLine = function (ctx, reaction, ans) {
    const L = S.lines || {};
    const set = (L[ctx.npc.id] && L[ctx.npc.id][reaction]) || (L[ctx.npc.profile] && L[ctx.npc.profile][reaction]) || (L._ && L._[reaction]) || [''];
    const rnd = S.rng(S.hash(['line', ctx.seed, ctx.npc.id, reaction, ans, ctx.st.day].join('|')));
    return set[Math.floor(rnd() * set.length)];
  };
  // Применить социальные последствия реакции (до того, как игрок пошёл дальше по стадиям).
  S.applyReaction = function (ctx, res) {
    const { st, npc } = ctx; const g = npc.group; const out = [];
    st.met[npc.id] = clamp((st.met[npc.id] || 0) + 1, 0, 99);
    st.flags['asked_' + npc.id] = st.day;
    const R = (d) => { if (g) S.apply(st, [['rep', g, d]], out); };
    switch (res.reaction) {
      case 'accept': R({ t: 3 }); st.flags['ok_' + npc.id] = true; break;
      case 'leave': st.flags['ok_' + npc.id] = true; break;
      case 'curious': R({ t: 2 }); st.flags['ok_' + npc.id] = true; S.apply(st, [['know', npc.id]], out); break;
      case 'recruit': R({ t: 2 }); st.flags['ok_' + npc.id] = true; st.flags['invited_' + g] = true; S.apply(st, [['know', npc.id]], out); break;
      case 'doubt': R({ t: -1 }); break;
      case 'mock': R({ r: -2 }); break;
      case 'intimidate': break;
      case 'challenge': break;
      case 'recheck': break;
    }
    return out;
  };

  // ------------------------------------------------------------------ конфликт (стадии 3–7)
  // conflict = { stage, tries, resolved, outcome }
  S.conflictNew = function (stage) { return { stage: stage, tries: 0, resolved: false, outcome: null }; };
  // Поручительство: «свой» знакомый (own), знакомый из дружественной компании (cross) или присутствующий поручитель.
  S.vouchLink = function (ctx) {
    if (ctx.voucher) return 'present';
    if (!ctx.group) return null;
    const h = ctx.st.hero; let cross = null;
    for (const id of h.knows.concat(h.friends)) {
      const n = S.npc(id); if (!n || !n.group) continue;
      if (n.group === ctx.group.id) return 'own';
      if (S.groupRel(ctx.st, n.group, ctx.group.id) >= 20) cross = 'cross';
    }
    return cross;
  };
  S.conflictOptions = function (ctx, cf) {
    const { st, npc, place } = ctx; const h = st.hero;
    const opts = [];
    const surrounded = ctx.company >= 2 && cf.stage >= 5 && npc.profile !== 'elder';
    opts.push({ id: 'leave', label: 'Уйти, не ускоряясь', enabled: !surrounded, reason: surrounded ? 'тебя обступили' : '' });
    const link = S.vouchLink(ctx);
    opts.push({ id: 'vouch', label: 'Назвать, кого ты знаешь', enabled: !!link, reason: link ? '' : 'здесь тебя никто не знает' });
    const lives = h.res === place.district;
    opts.push({ id: 'explain', label: 'Объяснить: ты не к вам, ты тут живёшь', enabled: lives, reason: lives ? '' : 'ты живёшь не здесь' });
    opts.push({ id: 'elder', label: 'Сказать, что поговоришь со старшим', enabled: ctx.elder && npc.profile !== 'elder', reason: ctx.elder ? '' : 'старшего рядом нет' });
    const canPay = h.money >= 5 && ['aggressive', 'provocateur', 'pretender', 'novice'].includes(npc.profile) && cf.stage >= 4;
    opts.push({ id: 'pay', label: 'Откупиться — отдать 5 тысяч', enabled: canPay, reason: canPay ? '' : (h.money < 5 ? 'нет денег' : 'не тот случай') });
    opts.push({ id: 'adults', label: 'Крикнуть так, чтобы услышали взрослые', enabled: ctx.adults, reason: ctx.adults ? '' : 'вокруг никого' });
    opts.push({ id: 'hold', label: 'Стоять на своём, не отводить глаз', enabled: true, reason: '' });
    opts.push({ id: 'fight', label: 'Ударить первым', enabled: true, reason: '' });
    return opts;
  };
  function chance(ctx, cf, id) {
    const { st, npc } = ctx; const r = S.rep(st, npc.group || '_');
    const prof = npc.profile;
    let p = 0.5;
    if (id === 'leave') {
      p = 0.6 - (cf.stage - 3) * 0.12 + r.f * 0.004 + r.r * 0.003 - (ctx.company >= 2 ? 0.15 : 0) - (ctx.time === 'night' ? 0.1 : 0);
      if (prof === 'elder' || prof === 'peaceful') p += 0.15;
    } else if (id === 'vouch') {
      const lk = S.vouchLink(ctx);
      p = lk === 'present' ? 0.85 : (lk === 'cross' ? 0.42 : 0.58) + r.t * 0.004 + r.r * 0.002;
      if (prof === 'pretender') p -= 0.2;
    } else if (id === 'explain') {
      p = 0.45 + r.t * 0.004 + r.r * 0.003 - r.n * 0.003 - (cf.stage - 3) * 0.08;
      const adj = { elder: 0.2, cautious: 0.15, peaceful: 0.25, aggressive: -0.2, provocateur: -0.15, novice: -0.05, pretender: -0.25 };
      p += adj[prof] || 0;
    } else if (id === 'elder') {
      p = 0.75;
    } else if (id === 'adults') {
      p = 0.7 - (prof === 'aggressive' ? 0.1 : 0);
    } else if (id === 'hold') {
      p = 0.3 + st.hero.fit * 0.25 + r.r * 0.003 + (prof === 'elder' ? 0.15 : 0) + (prof === 'peaceful' ? 0.2 : 0) - (prof === 'aggressive' ? 0.1 : 0) - (ctx.company >= 2 ? 0.1 : 0);
    }
    return clamp(p, 0.05, 0.95);
  }
  S.chance = chance;
  // Возвращает { outcome:null|'peace'|'paid'|'fight', stage, text, effects[], deltas[] }
  S.conflictAct = function (ctx, cf, id) {
    const { st, npc } = ctx; const g = npc.group; const out = [];
    const rnd = S.rng(S.hash(['cf', ctx.seed, npc.id, id, cf.tries, st.day].join('|')));
    cf.tries++;
    const res = { id, ok: false, outcome: null, stage: cf.stage, deltas: out };
    const R = d => { if (g) S.apply(st, [['rep', g, d]], out); };
    if (id === 'fight') { cf.stage = 7; res.stage = 7; res.outcome = 'fight'; res.ok = true; return res; }
    if (id === 'pay') {
      S.apply(st, [['money', -5]], out); R({ r: -3 });
      S.apply(st, [['pending', 'tribute_' + g], ['flag', 'bad_' + npc.id, false]], out);
      cf.stage = 6; cf.resolved = true; cf.outcome = 'paid'; res.outcome = 'paid'; res.stage = 6; res.ok = true;
      return res;
    }
    const ok = rnd() < chance(ctx, cf, id);
    res.ok = ok;
    if (ok) {
      cf.stage = 6; cf.resolved = true; res.stage = 6;
      cf.outcome = id === 'adults' ? 'adults' : id === 'elder' ? 'elder' : 'peace'; res.outcome = cf.outcome;
      if (id === 'adults') R({ r: -4 });
      if (id === 'vouch') R({ t: 3 });
      if (id === 'explain') R({ t: 2, r: 1 });
      if (id === 'hold') R({ r: 4, f: 2 });
      if (id === 'leave') R({ f: 1 });
      if (id === 'elder') R({ t: 1 });
      st.flags['ok_' + npc.id] = true;
    } else {
      // неудача поднимает напряжение, но не сразу ведёт к драке
      cf.stage = Math.min(cf.stage + 1, 6) === 6 ? 7 : cf.stage + 1;
      res.stage = cf.stage;
      if (cf.stage >= 7) res.outcome = 'fight';
      if (id === 'hold') R({ r: -1 });
    }
    return res;
  };

  // ------------------------------------------------------------------ столкновение (стадия 7)
  // fight = { round, foes, morale, hp, over, outcome }
  S.fightNew = function (ctx) {
    const foes = clamp(1 + ctx.company, 1, 3);
    return { round: 0, foes, morale: 100, over: false, outcome: null, log: [] };
  };
  S.fightActions = function (ctx, f) {
    return [
      { id: 'strike', label: 'Ответить', enabled: true },
      { id: 'guard', label: 'Держать защиту', enabled: true },
      { id: 'retreat', label: 'Отступить', enabled: true },
      { id: 'call', label: 'Позвать на помощь', enabled: ctx.adults || !!ctx.voucher, reason: 'некого' },
    ];
  };
  S.fightRound = function (ctx, f, act) {
    const { st, npc } = ctx; const h = st.hero;
    const rnd = S.rng(S.hash(['fight', ctx.seed, npc.id, f.round, act, st.day].join('|')));
    const foePow = (S.PROFILES[npc.profile] || {}).power || 0.4;
    const heroPow = 0.3 + h.fit * 0.4 + (st.flags.injured && st.flags.injured >= st.day ? -0.15 : 0);
    const ratio = clamp(heroPow / (heroPow + foePow * (0.6 + 0.4 * f.foes)), 0.1, 0.9);
    f.round++;
    let text = '';
    if (act === 'strike') {
      if (rnd() < ratio) { f.morale -= 45; text = 'Ты попал. Он пошатнулся.'; }
      else text = 'Промах: тебя встретили сразу втроём — или так показалось.';
      h.hp = clamp(h.hp - Math.round((6 + rnd() * 8) * (0.6 + 0.4 * f.foes)), 1, 100);
    } else if (act === 'guard') {
      h.hp = clamp(h.hp - Math.round((3 + rnd() * 4) * (0.6 + 0.4 * f.foes)), 1, 100);
      f.morale -= 10; text = 'Ты закрылся. Удары идут вскользь.';
    } else if (act === 'retreat') {
      const p = clamp(0.55 - (f.foes - 1) * 0.12 - (ctx.time === 'night' ? 0.05 : 0), 0.15, 0.8);
      if (rnd() < p) { f.over = true; f.outcome = 'fled'; text = 'Ты вырвался и побежал.'; }
      else { h.hp = clamp(h.hp - 8, 1, 100); text = 'Не вышло — схватили за куртку.'; }
    } else if (act === 'call') {
      if (rnd() < 0.7) { f.over = true; f.outcome = 'stopped'; text = 'Кто-то закричал; драка рассыпалась.'; }
      else { text = 'Тебя не услышали.'; h.hp = clamp(h.hp - 6, 1, 100); }
    }
    if (!f.over && ctx.elder && rnd() < 0.35) { f.over = true; f.outcome = 'stopped'; text += ' Подошёл старший: «Хватит».'; }
    if (!f.over && f.morale <= 0) { f.over = true; f.outcome = 'won'; }
    if (!f.over && (h.hp <= 35 || f.round >= 3)) { f.over = true; f.outcome = f.morale < 50 ? 'draw' : 'lost'; }
    f.log.push(text);
    return { text, over: f.over, outcome: f.outcome };
  };
  // Стадия 8: последствия. Насилие НЕ безусловно выгодно: даже победа закрывает мирные пути.
  S.fightConsequences = function (ctx, f) {
    const { st, npc } = ctx; const g = npc.group; const out = []; const o = f.outcome;
    const A = e => S.apply(st, e, out);
    if (!g) return out;
    if (o === 'won') {
      A([['rep', g, { f: 10, r: 2, n: 15, t: -6 }], ['rel', g, -30], ['pending', 'retaliation_' + g], ['flag', 'bad_' + npc.id], ['flag', 'injured', st.day + 1], ['close', 'evening@' + ctx.place.id], ['rep', 'street', { n: 8 }]]);
      out.push('СТАРШИЕ ЗАПОМНИЛИ ТЕБЯ');
    } else if (o === 'lost') {
      A([['rep', g, { r: -4, f: -4, n: 0 }], ['rel', g, -10], ['flag', 'bad_' + npc.id], ['flag', 'injured', st.day + 2], ['pending', 'pressure_' + g]]);
    } else if (o === 'draw') {
      A([['rep', g, { r: 1, n: 5, t: -3 }], ['rel', g, -20], ['flag', 'bad_' + npc.id], ['flag', 'injured', st.day + 1], ['pending', 'retaliation_' + g]]);
    } else if (o === 'fled') {
      A([['rep', g, { r: -3 }], ['rel', g, -5], ['flag', 'bad_' + npc.id], ['pending', 'pressure_' + g]]);
    } else if (o === 'stopped') {
      A([['rel', g, -8], ['flag', 'warned_' + g]]);
    }
    st.hero.fit = clamp(st.hero.fit, 0, 1);
    return out;
  };

  // ------------------------------------------------------------------ сценарии (раннер глав)
  // Узлы глав: say | choice | ask | set | branch | roll | end. См. content/street/chapters.js.
  S.createRunner = function (st, chapterId, opts) {
    opts = opts || {};
    const ch = S.chapter(chapterId);
    if (!ch) throw new Error('SX.street: нет главы ' + chapterId);
    const R = {
      st, ch, frame: null, deltas: [], done: false, result: null, seed: opts.seed || chapterId,
      bg: ch.bg, trail: [], sub: null, crowd: [],
    };
    const nodeById = id => { const n = ch.nodes[id]; if (!n) throw new Error('SX.street: ' + chapterId + ': нет узла ' + id); return n; };
    const addDeltas = d => { for (const x of d || []) if (!R.deltas.includes(x)) R.deltas.push(x); };

    function go(id) {
      if (id === undefined || id === null) throw new Error('SX.street: ' + chapterId + ': переход в никуда');
      R.trail.push(id);
      if (R.trail.length > 400) throw new Error('SX.street: зацикливание в ' + chapterId);
      const n = nodeById(id);
      if (n.bg) R.bg = n.bg;
      if (n.do) addDeltas(S.apply(st, n.do));
      switch (n.t) {
        case 'say': return sayFrame(n, n.next);
        case 'set': return go(n.next);
        case 'branch': {
          for (const [c, to] of n.cases) if (S.cond(st, c)) return go(to);
          return go(n.else);
        }
        case 'roll': {
          const p = typeof n.p === 'function' ? n.p(st) : n.p;
          const rnd = S.rng(S.hash([R.seed, id, st.day, st.ch].join('|')))();
          return go(rnd < p ? n.ok : n.fail);
        }
        case 'choice': return choiceFrame(n);
        case 'ask': return askFlow(n);
        case 'end': return endFrame(n);
        default: throw new Error('SX.street: неизвестный узел ' + n.t);
      }
    }
    function sayFrame(n, next) {
      const lines = Array.isArray(n.text) ? n.text : [n.text];
      let i = 0;
      const mk = () => ({
        type: 'say', who: n.who || '', color: n.color, text: lines[i], npc: n.npc || null, deltas: R.deltas.splice(0),
        next() { i++; if (i < lines.length) { R.frame = mk(); } else go(next); },
      });
      R.frame = mk();
    }
    function choiceFrame(n) {
      const opts2 = n.options.map(o => ({ label: o.label, enabled: S.cond(st, o.cond), reason: o.reason || '', o }));
      R.frame = {
        type: 'choice', who: n.who || '', color: n.color, text: n.prompt || '', options: opts2.map(o => ({ label: o.label, enabled: o.enabled, reason: o.reason })),
        deltas: R.deltas.splice(0),
        pick(i) {
          const o = opts2[i];
          if (!o || !o.enabled) return false;
          if (o.o.do) addDeltas(S.apply(st, o.o.do));
          go(o.o.next);
          return true;
        },
      };
    }
    function endFrame(n) {
      R.frame = { type: 'end', title: n.title || ch.title, text: n.text, archive: n.archive || ch.archive || [], deltas: R.deltas.splice(0), summary: R.summarize() };
      R.done = true;
    }
    R.summarize = function () {
      const groups = Object.keys(S.data.factions);
      return groups.filter(g => st.rep[g] || st.rel[g]).map(g => {
        const f = S.faction(g);
        return { id: g, name: f.short || f.name, rel: S.relLevel(S.relWithHero(st, g)), rep: S.rep(st, g) };
      });
    };

    // ----- «Ты откуда?»: ask-узел
    function askFlow(n) {
      const base = {
        npc: n.npc, place: n.place || ch.place, company: n.company || [], elder: !!n.elder, adults: !!n.adults,
        voucher: typeof n.voucher === 'function' ? n.voucher(st) : (n.voucher || null),
        mods: (n.mods || []).concat(st.flags.hurry ? ['hurry'] : [], st.flags.calm ? ['calm'] : []),
        seed: R.seed + ':' + id0(n), exempt: !!n.exempt,
      };
      const first = S.context(st, base);
      const can = S.canAsk(first);
      const then = outcome => {
        const to = (n.then && (n.then[outcome] || n.then.default));
        if (!to) throw new Error('SX.street: ask без перехода для ' + outcome);
        go(to);
      };
      R.sub = { ctx: first, can };
      R.crowd = base.company.slice();
      if (!can.ok) {
        // вопрос не задан: NPC не подходит по контексту (критерий «только у подходящих»)
        R.crowd = [];
        return go(n.skip || n.then.default);
      }
      let rechecks = 0;
      const stageLabel = s => (S.STAGES[s] || '').toUpperCase();
      function askQuestion(line) {
        const ctx = S.context(st, Object.assign({}, base, { rechecks, mods: base.mods.concat(rechecks ? ['recheck'] : []) }));
        const answers = S.answers(ctx);
        R.frame = {
          type: 'ask', who: first.npc.name, color: first.npc.color, npc: first.npc.id,
          text: line, stage: rechecks ? 2 : 2, stageLabel: stageLabel(2),
          options: answers.map(a => ({ label: a.code + '. ' + a.label, enabled: a.enabled, reason: a.reason })),
          deltas: R.deltas.splice(0),
          pick(i) {
            const a = answers[i]; if (!a || !a.enabled) return false;
            const res = S.resolve(ctx, a.id);
            addDeltas(S.applyReaction(ctx, res));
            if (res.reaction === 'recheck') { rechecks++; askQuestion(res.line || n.recheck || 'А чей подъезд? Кого знаешь?'); return true; }
            reactFrame(ctx, a, res);
            return true;
          },
        };
      }
      function reactFrame(ctx, a, res) {
        const who = first.npc.name;
        R.frame = {
          type: 'say', who, color: first.npc.color, npc: first.npc.id, text: res.line,
          stage: res.stage, stageLabel: stageLabel(res.stage), reaction: res.reaction, heroSaid: a.label.replace(/^[А-Я]\.\s*/, ''),
          deltas: R.deltas.splice(0),
          next() {
            if (res.stage === 6) return finish(res.reaction === 'recruit' ? 'invited' : 'peace', ctx);
            conflictFlow(ctx, S.conflictNew(res.stage));
          },
        };
      }
      function conflictFlow(ctx, cf) {
        const optsList = S.conflictOptions(ctx, cf);
        R.frame = {
          type: 'conflict', who: first.npc.name, color: first.npc.color, npc: first.npc.id,
          text: n.pressure || 'Тебя не отпускают. Что делать?', stage: cf.stage, stageLabel: stageLabel(cf.stage),
          options: optsList.map(o => ({ label: o.label, enabled: o.enabled, reason: o.reason, chance: o.id === 'fight' || o.id === 'pay' ? null : Math.round(S.chance(ctx, cf, o.id) * 100) })),
          deltas: R.deltas.splice(0),
          pick(i) {
            const o = optsList[i]; if (!o || !o.enabled) return false;
            const r = S.conflictAct(ctx, cf, o.id);
            addDeltas(r.deltas);
            const line = S.conflictLine(ctx, o.id, r);
            R.frame = {
              type: 'say', who: first.npc.name, color: first.npc.color, npc: first.npc.id, text: line,
              stage: cf.stage, stageLabel: stageLabel(cf.stage), deltas: R.deltas.splice(0),
              next() {
                if (cf.resolved) return finish(cf.outcome === 'paid' ? 'paid' : 'peace', ctx);
                if (cf.stage >= 7) return fightFlow(ctx);
                conflictFlow(ctx, cf);
              },
            };
            return true;
          },
        };
      }
      function fightFlow(ctx) {
        const f = S.fightNew(ctx);
        const step = (lastText) => {
          const acts = S.fightActions(ctx, f);
          R.frame = {
            type: 'fight', who: 'СТОЛКНОВЕНИЕ', color: '#ff8b7a', text: lastText || 'Началось. Ты не герой боевика: держись и думай.',
            stage: 7, stageLabel: stageLabel(7), round: f.round, hp: st.hero.hp, morale: f.morale, foes: f.foes,
            options: acts.map(a => ({ label: a.label, enabled: a.enabled, reason: a.reason || '' })),
            deltas: R.deltas.splice(0),
            pick(i) {
              const a = acts[i]; if (!a || !a.enabled) return false;
              const r = S.fightRound(ctx, f, a.id);
              if (r.over) {
                addDeltas(S.fightConsequences(ctx, f));
                R.frame = {
                  type: 'say', who: 'ПОСЛЕДСТВИЯ', color: '#ffd84a', text: r.text + ' ' + S.fightSummary(f.outcome),
                  stage: 8, stageLabel: stageLabel(8), deltas: R.deltas.splice(0),
                  next() { finish(f.outcome === 'draw' ? 'lost' : f.outcome, ctx); },
                };
              } else step(r.text);
              return true;
            },
          };
        };
        step();
      }
      function finish(outcome, ctx) {
        R.crowd = [];
        st.flags['last_' + first.npc.id] = outcome;
        st.flags.lastAsk = outcome;
        then(outcome);
      }
      askQuestion(n.question || 'Эй, постой. Ты откуда?');
    }
    function id0(n) { return n.npc + ':' + R.trail[R.trail.length - 1]; }

    R.pick = function (i) { return R.frame && R.frame.pick ? R.frame.pick(i) : false; };
    R.next = function () { if (R.frame && R.frame.next) R.frame.next(); };
    go(opts.start || ch.start);
    return R;
  };

  S.fightSummary = function (o) {
    return ({
      won: 'Ты устоял. Но во дворе это запомнят — и не только те, кто был рядом.',
      lost: 'Тебя побили. Ты поднялся сам. Двор запомнил и это.',
      draw: 'Разошлись, не победив. Счёт остался.',
      fled: 'Ты ушёл. Это не позор — но в этом дворе тебя теперь знают.',
      stopped: 'Драку остановили. Вопрос остался открытым.',
    })[o] || '';
  };
  S.conflictLine = function (ctx, id, res) {
    const L = S.lines || {};
    const key = id + (res.ok ? '_ok' : '_no');
    const set = (L[ctx.npc.id] && L[ctx.npc.id][key]) || (L[ctx.npc.profile] && L[ctx.npc.profile][key]) || (L._ && L._[key]) || [''];
    const rnd = S.rng(S.hash(['cl', ctx.seed, ctx.npc.id, key, ctx.st.day, ctx.st.met[ctx.npc.id] || 0].join('|')));
    return set[Math.floor(rnd() * set.length)];
  };

  // ------------------------------------------------------------------ лексический контроль
  // Слова, которых не должно быть в тексте эпохи 1996 года (современный сленг и анахронизмы).
  S.BANNED = ['кринж', 'рофл', 'хейтер', 'токсичн', 'лайк', 'ватсап', 'телеграм', 'инстаграм', 'смартфон', 'вайб', 'стрим', 'хайп', 'флекс', 'сорян', 'контент', 'мессенджер', 'интернет', 'wi-fi', 'вайфай', 'зашквар', 'нормис', 'чилл', 'имхо', 'окей', 'гаджет', 'ютуб', 'тикток', 'селфи', 'эмодзи'];
  S.scanText = function (text) {
    const t = String(text).toLowerCase();
    return S.BANNED.filter(w => t.includes(w));
  };
})(typeof window !== 'undefined' ? window : globalThis);
