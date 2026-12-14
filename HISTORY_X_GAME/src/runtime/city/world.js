/* СЮЖЕТ ИКС · город · WorldManager/LocationManager (логика переходов). Чистая логика.
 * Загрузка графики и стриминг атласов — в engine (04f_city.js); здесь только состояние. */
(function (global) {
  'use strict';
  const SX = global.SX = global.SX || {};
  const C = SX.city = SX.city || {};
  const W = C.world = {};

  W.entry = function (locId, entryId) {
    const L = C.location(locId); if (!L) return null;
    return L.entries[entryId || L.start] || null;
  };
  // можно ли войти (время/флаги/посещённое) — условие `when` у входа в локацию
  W.canEnter = function (locId, st) {
    const L = C.location(locId);
    return !!L && C.when(L.when, st);
  };
  // активные объекты локации (учитывая when)
  W.objects = function (locId, st) {
    const L = C.location(locId);
    return L ? (L.objects || []).filter(o => C.when(o.when, st)) : [];
  };
  W.exits = function (locId, st) {
    const L = C.location(locId);
    return L ? (L.exits || []).filter(e => C.when(e.when, st)) : [];
  };
  // выход под точкой (x, lane); зона по x шириной e.at.w (по умолчанию 24)
  W.exitAt = function (locId, x, lane, st) {
    for (const e of W.exits(locId, st)) {
      const w = e.at.w || 24;
      if (Math.abs(e.at.x - x) <= w / 2 && Math.abs(e.at.lane - lane) <= (e.at.laneSpan == null ? 1 : e.at.laneSpan)) return e;
    }
    return null;
  };
  // ближайший объект с действием в радиусе r
  W.nearObject = function (locId, x, lane, st, r) {
    r = r || 22; let best = null, bd = 1e9;
    for (const o of W.objects(locId, st)) {
      if (!o.action) continue;
      const d = Math.abs(o.x - x) + Math.abs(o.lane - lane) * 18;
      if (d <= r + 18 && d < bd) { best = o; bd = d; }
    }
    return best;
  };
  // перейти в локацию: обновляет pos/visited/discovered, шлёт события; возвращает вход
  W.go = function (st, locId, entryId) {
    const L = C.location(locId);
    if (!L) throw new Error('SX.city.world.go: нет локации ' + locId);
    const e = W.entry(locId, entryId);
    if (!e) throw new Error('SX.city.world.go: нет входа ' + entryId + ' в ' + locId);
    const prev = st.pos.loc;
    if (prev && C.emit) C.emit('loc:exit', { loc: prev });
    st.pos = { loc: locId, entry: entryId || L.start, x: e.x, lane: e.lane };
    st.visited[locId] = 1;
    const fresh = !st.discovered[locId];
    st.discovered[locId] = 1;
    if (C.emit) { C.emit('loc:enter', { loc: locId, entry: st.pos.entry, from: prev }); if (fresh) C.emit('map:discover', { loc: locId }); }
    return e;
  };
})(typeof window !== 'undefined' ? window : globalThis);
