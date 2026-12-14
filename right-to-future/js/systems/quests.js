/* quests.js — дополнительные задания глав (данные: js/content/quest-data.js).
 * Прогресс хранится в забеге (S.quests) и переезжает между страницами через события snapshot / restore.
 * Награда выдаётся один раз и только при первом прохождении главы; в сохранение она попадает при завершении главы.
 *
 * API: RTF.quests.list() → [{ def, cur, goal, done }]   RTF.quests.metrics — счётчики, можно дополнять в своём модуле. */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, E = RTF.engine, ui = RTF.ui, $ = RTF.$;
  var run = null;
  function J() { return RTF.save.data.journal; }
  function D() { return RTF.Street && RTF.Street.ready ? RTF.Street.data : null; }
  function readCount() { var t = J().theory; return t ? Object.keys(t.read).length : 0; }
  function passCount() { var t = J().theory; return t ? Object.keys(t.passed).length : 0; }
  function defs() { var d = RTF.questData && RTF.questData.chapters && S.level && RTF.questData.chapters[S.level.id]; return d || []; }

  var metrics = {
    litter: function () { var d = D(); return d ? d.cleanup.disposed : 0; },
    pull: function () { return S.sport ? S.sport.pull : 0; },
    push: function () { return S.sport ? S.sport.push : 0; },
    books: function () { var d = D(); return d ? d.books.filter(function (b) { return b.taken; }).length : 0; },
    mg: function () { return Math.max(0, ((S.life && S.life.mgPlays) || 0) - (run ? run.base.mg : 0)); },
    theoryRead: function () { return Math.max(0, readCount() - (run ? run.base.read : 0)); },
    theoryPass: function () { return Math.max(0, passCount() - (run ? run.base.pass : 0)); },
    talk: function () { var n = 0; S.visited.forEach(function (k) { if (/:talk-/.test(k)) n++; }); return n; },
    visits: function () { return run ? Object.keys(run.visits).length : 0; },
    sober: function () { return S.choice === 0 || S.choice === 2 ? 1 : 0; },
    peace: function () { return run && run.peace ? 1 : 0; }
  };

  function begin() {
    if (!S.level) return;
    run = { n: S.n, done: {}, visits: {}, peace: false, base: { mg: (S.life && S.life.mgPlays) || 0, read: readCount(), pass: passCount() } };
    S.quests = run; refresh();
  }
  function repeat() { return S.n in RTF.save.data.decisions; }
  function complete(def) {
    if (!run || run.done[def.id]) return;
    run.done[def.id] = true;
    var r = Object.assign({}, def.reward || {}), pts = r.points || 0; delete r.points;
    if (!repeat()) E.reward(r, pts, { persist: false });
    if (RTF.toast) RTF.toast(def.text + (repeat() ? ' (повтор — без награды)' : ' · +' + pts + ' очков'), { icon: '🗒️', kind: 'good', title: 'Задание выполнено' });
    ui.msg('Задание выполнено: ' + def.text);
    RTF.events.emit('quest:done', def);
  }
  function check() {
    if (!run || run.n !== S.n) return;
    defs().forEach(function (d) { if (!run.done[d.id] && (metrics[d.metric] ? metrics[d.metric]() : 0) >= d.goal) complete(d); });
  }
  var cache = '';
  function refresh() {
    var el = $('questHud'); if (!el) return;
    var d = defs(), text = d.length && run ? 'Задания: ' + d.map(function (q) {
      var cur = metrics[q.metric] ? metrics[q.metric]() : 0, done = run.done[q.id];
      return (done ? '☑ ' : '☐ ') + q.text + (q.goal > 1 && !done ? ' (' + Math.min(cur, q.goal) + '/' + q.goal + ')' : '');
    }).join(' · ') : '';
    if (text !== cache) { cache = text; el.textContent = text; el.hidden = !text; }
  }

  var Q = {
    metrics: metrics,
    list: function () {
      return defs().map(function (d) { var cur = metrics[d.metric] ? metrics[d.metric]() : 0; return { def: d, cur: Math.min(cur, d.goal), goal: d.goal, done: !!(run && run.n === S.n && run.done[d.id]) || !!(J().quests[S.n] || []).some(function (x) { return x === d.id; }) }; });
    },
    /** Все выполненные задания (сохранённые) — число. */
    totalDone: function () { var n = 0, q = J().quests; Object.keys(q).forEach(function (k) { n += q[k].length; }); return n; },
    update: function (dt) { Q._t = (Q._t || 0) + dt; if (Q._t < .4) return; Q._t = 0; check(); refresh(); }
  };
  RTF.registerSystem('quests', Q);

  RTF.events.on('level:load', begin);
  RTF.events.on('snapshot', function (mod) { if (run) mod.quests = run; });
  RTF.events.on('restore', function (mod) { run = mod.quests || null; S.quests = run; if (!run && S.level) begin(); });
  RTF.events.on('location:enter', function (l) { if (run && l && l.id) run.visits[l.id] = 1; });
  RTF.events.on('boot', function () {
    var ob = $('objective'); if (ob && !$('questHud')) { var el = document.createElement('p'); el.id = 'questHud'; el.className = 'questhud'; el.hidden = true; ob.insertAdjacentElement('afterend', el); }
  });
  RTF.events.on('level:finish', function (ctx) {
    if (!run) return;
    run.peace = S.encounters === 0; check();
    var d = defs(), ids = d.filter(function (q) { return run.done[q.id]; }).map(function (q) { return q.id; });
    if (ctx.first || !J().quests[ctx.n]) J().quests[ctx.n] = ids;
    else J().quests[ctx.n] = Array.from(new Set((J().quests[ctx.n] || []).concat(ids)));
    if (d.length) ctx.notes.push('🗒️ Задания главы: ' + ids.length + ' из ' + d.length + (ids.length === d.length ? ' — отлично!' : '. Невыполненные можно сделать при повторе главы (без награды).'));
  });
})();
