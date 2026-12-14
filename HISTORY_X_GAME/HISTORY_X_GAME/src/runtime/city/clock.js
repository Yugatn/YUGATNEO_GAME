/* СЮЖЕТ ИКС · город · время суток (DayNightCycle). Чистая логика.
 * Состояние: st.clock = { day, min }, min — минуты суток 0…1439.99. */
(function (global) {
  'use strict';
  const SX = global.SX = global.SX || {};
  const C = SX.city = SX.city || {};
  const K = C.clock = {};

  K.SECONDS_PER_MINUTE = 1.5;           // 1 игровая минута = 1.5 с реального времени
  // границы фаз (в минутах суток); данные, не код — правятся здесь
  K.PHASES = [
    { id: 'night', from: 22 * 60, to: 6 * 60, label: 'НОЧЬ' },
    { id: 'morning', from: 6 * 60, to: 11 * 60, label: 'УТРО' },
    { id: 'day', from: 11 * 60, to: 17 * 60, label: 'ДЕНЬ' },
    { id: 'evening', from: 17 * 60, to: 22 * 60, label: 'ВЕЧЕР' },
  ];
  K.phaseOf = function (min) {
    const m = ((min % 1440) + 1440) % 1440;
    for (const p of K.PHASES) {
      if (p.from < p.to ? (m >= p.from && m < p.to) : (m >= p.from || m < p.to)) return p.id;
    }
    return 'day';
  };

  // Освещённость 0 (глубокая ночь) … 1 (ясный день): кусочно-линейная кривая по минутам суток.
  K.DAYLIGHT = [[0, 0], [330, 0], [480, 1], [990, 1], [1080, 0.7], [1230, 0.15], [1320, 0], [1440, 0]];
  K.daylight = function (min) {
    const m = ((min % 1440) + 1440) % 1440, P = K.DAYLIGHT;
    for (let i = 1; i < P.length; i++) {
      if (m <= P[i][0]) { const a = P[i - 1], b = P[i], t = (m - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * t; }
    }
    return 0;
  };
  K.label = id => (K.PHASES.find(p => p.id === id) || {}).label || '';
  K.fmt = function (min) {
    const m = Math.floor(((min % 1440) + 1440) % 1440);
    const h = Math.floor(m / 60), mm = m % 60;
    return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm;
  };
  // сдвиг времени на gameMinutes; возвращает число пересечённых границ фаз и шлёт time:phase
  K.advance = function (st, gameMinutes) {
    const c = st.clock, before = K.phaseOf(c.min);
    let m = c.min + gameMinutes;
    while (m >= 1440) { m -= 1440; c.day++; }
    while (m < 0) { m += 1440; c.day = Math.max(1, c.day - 1); }
    c.min = m;
    const after = K.phaseOf(m);
    if (after !== before && C.emit) C.emit('time:phase', { from: before, to: after, day: c.day, min: m });
    return after !== before ? 1 : 0;
  };
  // тик по реальным секундам
  K.tick = function (st, dt) { return K.advance(st, dt / K.SECONDS_PER_MINUTE); };
  K.set = function (st, min) { const before = K.phaseOf(st.clock.min); st.clock.min = ((min % 1440) + 1440) % 1440; const a = K.phaseOf(st.clock.min); if (a !== before && C.emit) C.emit('time:phase', { from: before, to: a, day: st.clock.day, min: st.clock.min }); };
})(typeof window !== 'undefined' ? window : globalThis);
