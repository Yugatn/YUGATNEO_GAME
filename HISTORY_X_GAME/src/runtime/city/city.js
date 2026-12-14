/* СЮЖЕТ ИКС · город · реестр данных, валидатор, сохранение (save.city).
 *
 * Чистая логика без DOM и без движка (грузится в Node: tests/city.test.mjs).
 * Данные регистрируются из src/content/city/**.js через SX.city.define(kind, def).
 * Рисование и ввод — src/engine/04f_city.js.
 *
 * Достоверность (cred): Д — подтверждено источником (src обязателен), Р — реконструкция,
 * В — воспоминание, В! — вымысел. Реальное имя/адрес допускается только при cred «Д».
 */
(function (global) {
  'use strict';
  const SX = global.SX = global.SX || {};
  const C = SX.city = SX.city || {};

  C.KINDS = ['district', 'neighborhood', 'location'];
  C.CRED = ['Д', 'Р', 'В', 'В!'];
  C.EPOCH = 1996;                       // эпоха по умолчанию (D-02)
  // Названия и объекты, которых в 1996 году быть не могло или чья эпоха не подтверждена
  // (синхронно с «anachronismBan» в content/city/geo-zasviyazhye-slice.json — проверяет тест).
  C.ANACHRONISMS = ['Айсберг', 'Альянс', 'Аквамолл', 'Пушкаревское кольцо', 'Волга-Спорт-Арена', 'Президентский мост'];

  const data = { district: {}, neighborhood: {}, location: {} };
  C.data = data;

  C.define = function (kind, def) {
    if (!data[kind]) throw new Error('SX.city.define: неизвестный вид «' + kind + '»');
    if (!def || typeof def !== 'object' || !def.id || typeof def.id !== 'string') throw new Error('SX.city.define: у записи ' + kind + ' нет id');
    if (data[kind][def.id]) throw new Error('SX.city: дубликат ' + kind + '/' + def.id);
    data[kind][def.id] = def;
    return def.id;
  };
  C.get = (kind, id) => (data[kind] && data[kind][id]) || null;
  C.ids = kind => Object.keys(data[kind] || {});
  C.location = id => C.get('location', id);

  // ------------------------------------------------------------------ условия
  // { phase:['evening','night'], flag:'x', notFlag:'y', visited:'loc' }
  C.when = function (cond, st) {
    if (!cond) return true;
    st = st || C.newState();
    if (cond.phase) { const list = [].concat(cond.phase); if (!list.includes(C.clock.phaseOf(st.clock.min))) return false; }
    if (cond.flag && !st.flags[cond.flag]) return false;
    if (cond.notFlag && st.flags[cond.notFlag]) return false;
    if (cond.visited && !st.visited[cond.visited]) return false;
    return true;
  };

  // ------------------------------------------------------------------ валидатор
  function strings(v, out) {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach(x => strings(x, out));
    else if (v && typeof v === 'object') Object.keys(v).forEach(k => strings(v[k], out));
    return out;
  }
  const num = v => typeof v === 'number' && isFinite(v);

  C.validate = function () {
    const errors = [];
    const bad = (m) => errors.push(m);
    const D = data;
    for (const kind of C.KINDS) {
      for (const id of Object.keys(D[kind])) {
        const d = D[kind][id], at = kind + '/' + id;
        if (!d.name || typeof d.name !== 'string') bad(at + ': нет name');
        if (!C.CRED.includes(d.cred)) bad(at + ': cred должен быть один из ' + C.CRED.join(', '));
        if (d.cred === 'Д' && !(Array.isArray(d.src) && d.src.length)) bad(at + ': cred «Д» требует src[]');
        if (d.real && d.cred !== 'Д') bad(at + ': реальное имя/адрес (real) допускается только при cred «Д»');
        if (!d.era || !num(d.era.from) || !num(d.era.to) || d.era.from > d.era.to) {
          if (kind === 'location') bad(at + ': нужен era {from,to}');
        } else if (!d.era.modern && !(d.era.from <= C.EPOCH && C.EPOCH <= d.era.to)) {
          bad(at + ': эпоха ' + d.era.from + '–' + d.era.to + ' не включает ' + C.EPOCH + ' (для иной эпохи era.modern:true)');
        }
        if (!(d.era && d.era.modern)) {
          const text = strings(d, []).join('\n').toLowerCase();
          for (const w of C.ANACHRONISMS) if (text.includes(w.toLowerCase())) bad(at + ': анахронизм «' + w + '»');
        }
      }
    }
    for (const id of Object.keys(D.neighborhood)) {
      const n = D.neighborhood[id];
      if (!D.district[n.district]) bad('neighborhood/' + id + ': нет района ' + n.district);
    }
    for (const id of Object.keys(D.location)) {
      const L = D.location[id], at = 'location/' + id;
      if (!D.district[L.district]) bad(at + ': нет района ' + L.district);
      const nb = D.neighborhood[L.neighborhood];
      if (!nb) bad(at + ': нет микрорайона ' + L.neighborhood);
      else if (nb.district !== L.district) bad(at + ': микрорайон ' + L.neighborhood + ' принадлежит другому району');
      if (!L.size || !num(L.size.w) || L.size.w < 320 || !(L.size.lanes >= 1 && L.size.lanes <= 6)) { bad(at + ': size {w≥320, lanes 1…6}'); continue; }
      const inside = p => p && num(p.x) && p.x >= 0 && p.x <= L.size.w && Number.isInteger(p.lane) && p.lane >= 0 && p.lane < L.size.lanes;
      const entries = L.entries || {};
      if (!Object.keys(entries).length) bad(at + ': нет entries');
      for (const eid of Object.keys(entries)) if (!inside(entries[eid])) bad(at + ': entry ' + eid + ' вне локации');
      if (!entries[L.start]) bad(at + ': start ' + L.start + ' не среди entries');
      const seen = new Set();
      for (const o of L.objects || []) {
        if (!o.id || seen.has('o:' + o.id)) bad(at + ': объект без id или дубликат ' + o.id);
        seen.add('o:' + o.id);
        if (!inside(o)) bad(at + ': объект ' + o.id + ' вне локации');
        if (!o.type) bad(at + ': у объекта ' + o.id + ' нет type');
      }
      for (const e of L.exits || []) {
        if (!e.id || seen.has('e:' + e.id)) bad(at + ': выход без id или дубликат ' + e.id);
        seen.add('e:' + e.id);
        if (!inside(e.at)) { bad(at + ': выход ' + e.id + ' вне локации'); continue; }
        const T = D.location[e.to && e.to.loc];
        if (!T) bad(at + ': выход ' + e.id + ' ведёт в несуществующую ' + (e.to && e.to.loc));
        else if (!(T.entries && T.entries[e.to.entry])) bad(at + ': выход ' + e.id + ' — у ' + T.id + ' нет входа ' + e.to.entry);
      }
      for (const l of L.lights || []) if (!num(l.x) || !num(l.y) || !num(l.r)) bad(at + ': некорректный источник света');
    }
    return errors;
  };

  // локации, достижимые из start по выходам (без учёта when)
  C.reachable = function (start) {
    const out = new Set(), q = [start];
    while (q.length) {
      const id = q.pop(); if (out.has(id) || !data.location[id]) continue;
      out.add(id);
      for (const e of data.location[id].exits || []) if (e.to) q.push(e.to.loc);
    }
    return out;
  };

  // ------------------------------------------------------------------ состояние (save.city)
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const SAFE_ID_RE = /^[\w.\-а-яА-ЯёЁ]{1,64}$/;
  const SAFE_ID = { test: k => SAFE_ID_RE.test(k) && k !== '__proto__' && k !== 'constructor' && k !== 'prototype' };
  function boolMap(v, limit) {
    const o = {}; if (!isObj(v)) return o;
    let n = 0;
    for (const k of Object.keys(v)) { if (n >= (limit || 400)) break; if (SAFE_ID.test(k) && v[k]) { o[k] = 1; n++; } }
    return o;
  }
  function flagMap(v) {
    const o = {}; if (!isObj(v)) return o;
    let n = 0;
    for (const k of Object.keys(v)) {
      if (n >= 400) break;
      const x = v[k];
      if (!SAFE_ID.test(k)) continue;
      if (x === true || x === false) { o[k] = x; n++; }
      else if (num(x)) { o[k] = Math.max(-1e6, Math.min(1e6, x)); n++; }
      else if (typeof x === 'string') { o[k] = x.slice(0, 64); n++; }
    }
    return o;
  }

  C.STATE_VERSION = 1;
  C.newState = function () {
    return {
      v: C.STATE_VERSION,
      pos: { loc: null, entry: null, x: 0, lane: 0 },
      clock: { day: 1, min: 17 * 60 },     // 17:00 — начало вечера
      weather: { seed: 1 },
      visited: {}, discovered: {}, loc: {}, flags: {}, quests: {}, tram: null,
    };
  };
  C.normalize = function (raw) {
    const s = C.newState();
    if (!isObj(raw)) return s;
    if (isObj(raw.pos)) {
      if (typeof raw.pos.loc === 'string' && SAFE_ID.test(raw.pos.loc)) s.pos.loc = raw.pos.loc;
      if (typeof raw.pos.entry === 'string' && SAFE_ID.test(raw.pos.entry)) s.pos.entry = raw.pos.entry;
      if (num(raw.pos.x)) s.pos.x = Math.max(0, Math.min(20000, raw.pos.x));
      if (Number.isInteger(raw.pos.lane)) s.pos.lane = Math.max(0, Math.min(9, raw.pos.lane));
    }
    if (isObj(raw.clock)) {
      if (num(raw.clock.day)) s.clock.day = Math.max(1, Math.min(99999, Math.floor(raw.clock.day)));
      if (num(raw.clock.min)) { const m = raw.clock.min % 1440; s.clock.min = m < 0 ? m + 1440 : m; }
    }
    if (isObj(raw.weather) && num(raw.weather.seed)) s.weather.seed = Math.floor(raw.weather.seed) >>> 0 || 1;
    s.visited = boolMap(raw.visited); s.discovered = boolMap(raw.discovered);
    if (isObj(raw.loc)) {
      let n = 0;
      for (const k of Object.keys(raw.loc)) { if (n++ > 100) break; if (SAFE_ID.test(k) && isObj(raw.loc[k])) s.loc[k] = JSON.parse(JSON.stringify(raw.loc[k])); }
    }
    s.flags = flagMap(raw.flags);
    s.quests = flagMap(raw.quests);
    if (isObj(raw.tram) && typeof raw.tram.route === 'string' && SAFE_ID.test(raw.tram.route) && typeof raw.tram.stop === 'string' && SAFE_ID.test(raw.tram.stop)) {
      s.tram = { route: raw.tram.route, stop: raw.tram.stop, dir: raw.tram.dir === -1 ? -1 : 1, t: num(raw.tram.t) ? Math.max(0, Math.min(1e5, raw.tram.t)) : 0 };
    }
    return s;
  };
  C.clone = st => C.normalize(JSON.parse(JSON.stringify(st)));
})(typeof window !== 'undefined' ? window : globalThis);
