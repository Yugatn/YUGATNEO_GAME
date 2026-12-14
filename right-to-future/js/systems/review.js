/* review.js — «Повторение»: короткая тренировка памяти по уже прочитанным статьям (практика извлечения из памяти).
 * Знания закрепляются лучше, когда мы вспоминаем их сами, а не перечитываем. Вопросы берутся из тестов прочитанных
 * статей; чаще попадаются те, где раньше были ошибки. Награда — небольшая и ограниченная (не «гринд»):
 * не более 2 раз за главу, при 4 верных ответах из 5.
 * Данные: save.journal.review = { sessions, asked, correct, miss:{ 'статья:номер': n }, rewarded:{ глава: n } }.
 * API: RTF.review.view(box)  RTF.review.pool()  RTF.review.state()  Вкладка журнала «🔁 Повторение». */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, E = RTF.engine;
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function st() { var j = RTF.save.data.journal; j.review = j.review || {}; var r = j.review; r.sessions = r.sessions || 0; r.asked = r.asked || 0; r.correct = r.correct || 0; r.miss = r.miss || {}; r.rewarded = r.rewarded || {}; return r; }
  var SIZE = 5, MAX_REWARDS = 2;

  function pool() {
    var d = RTF.theoryData, th = RTF.save.data.journal.theory, out = [];
    if (!d || !th) return out;
    d.articles.forEach(function (a) { if (!th.read[a.id]) return; (a.quiz || []).forEach(function (q, i) { out.push({ key: a.id + ':' + i, art: a, q: q }); }); });
    return out;
  }
  function pick(list, n) {
    var m = st().miss, src = list.slice(), res = [];
    while (res.length < n && src.length) {
      var w = src.map(function (x) { return 1 + 2 * (m[x.key] || 0); }), sum = w.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * sum, k = 0;
      while (k < src.length - 1 && r >= w[k]) { r -= w[k]; k++; }
      res.push(src.splice(k, 1)[0]);
    }
    return res;
  }
  function shuffled(q) {   // перемешивает варианты и возвращает { opts:[{t,ok}], why }
    var o = q[1].map(function (t, i) { return { t: t, ok: i === q[2] }; });
    for (var i = o.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = o[i]; o[i] = o[j]; o[j] = x; }
    return o;
  }

  var rv = {
    pool: pool, state: st, SIZE: SIZE,
    view: function (box) {
      box.replaceChildren(); var p = pool(), s = st();
      box.append(h('p', 'muted', 'Короткое повторение: ' + SIZE + ' вопросов по статьям, которые ты уже прочитал. Вспоминать самому полезнее, чем перечитывать. Ошибки не наказываются — такие вопросы будут встречаться чаще.'));
      var info = h('p', 'muted small', 'Повторений: ' + s.sessions + ' · верных ответов: ' + s.correct + ' из ' + s.asked + ' · доступно вопросов: ' + p.length);
      box.append(info);
      if (p.length < 3) { box.append(h('p', null, 'Сначала прочитай хотя бы одну статью в разделе «📚 Теория» — тогда здесь появятся вопросы.')); return; }
      var go = h('button', 'primary', '▶ Начать повторение'); go.onclick = function () { run(box); }; box.append(go);
    }
  };

  function run(box) {
    var list = pick(pool(), SIZE), i = 0, score = 0, s = st();
    function ask() {
      box.replaceChildren(); var it = list[i], opts = shuffled(it.q);
      box.append(h('p', 'muted', 'Вопрос ' + (i + 1) + ' из ' + list.length + ' · ' + it.art.icon + ' ' + it.art.title));
      box.append(h('h3', null, it.q[0]));
      var wrap = h('div', 'qopts'), done = false;
      opts.forEach(function (o) {
        var b = h('button', 'qopt', o.t); b.dataset.ok = o.ok ? '1' : '0';
        b.onclick = function () {
          if (done) return; done = true; s.asked++; Array.prototype.forEach.call(wrap.children, function (c) { c.disabled = true; if (c.dataset.ok === '1') c.classList.add('right'); });
          if (o.ok) { score++; s.correct++; if (s.miss[it.key]) s.miss[it.key] = Math.max(0, s.miss[it.key] - 1); b.classList.add('right'); }
          else { b.classList.add('wrong'); s.miss[it.key] = (s.miss[it.key] || 0) + 1; }
          box.append(h('p', o.ok ? 'okmsg' : 'badmsg', (o.ok ? '✔ Верно. ' : '✖ Не совсем. ') + it.q[3]));
          var nx = h('button', 'primary', i + 1 < list.length ? 'Дальше' : 'Итог'); nx.onclick = function () { i++; if (i < list.length) ask(); else finish(); }; box.append(nx); nx.focus();
        };
        wrap.append(b);
      });
      box.append(wrap);
    }
    function finish() {
      s.sessions++; var n = S.n || 0, got = s.rewarded[n] || 0, msg;
      if (score >= 4 && got < MAX_REWARDS) {
        s.rewarded[n] = got + 1; E.reward({ brain: 1, education: 1 }, 10, { persist: true });
        msg = 'Награда за повторение: +1 образование, +1 здоровье мозга, +10 очков (' + (got + 1) + ' из ' + MAX_REWARDS + ' в этой главе).';
        if (RTF.toast) RTF.toast('Повторение: ' + score + ' из ' + list.length, { icon: '🔁', kind: 'good', title: 'Знания закреплены' });
      } else { RTF.save.persist(); msg = score >= 4 ? 'Отлично! Награды за повторение в этой главе уже получены — знания остаются с тобой.' : 'Нужно 4 верных ответа для награды. Ничего страшного: перечитай статьи и попробуй ещё раз.'; }
      RTF.events.emit('review:done', { score: score, total: list.length });
      box.replaceChildren(); box.append(h('h3', null, (score >= 4 ? '🎓 ' : '🔁 ') + 'Результат: ' + score + ' из ' + list.length)); box.append(h('p', null, msg));
      var again = h('button', 'primary', 'Ещё раз'); again.onclick = function () { run(box); }; var back = h('button', null, 'Назад'); back.onclick = function () { rv.view(box); };
      box.append(again, back);
    }
    ask();
  }

  RTF.registerSystem('review', rv);
  if (RTF.journal) RTF.journal.addTab('review', '🔁 Повторение', function (box) { rv.view(box); });
  if (RTF.achievements) RTF.achievements.addStats(function () { return { reviews: st().sessions, reviewCorrect: st().correct }; });
  RTF.events.on('boot', function () {   // контент загружается после систем — достижения добавляем при запуске
    var QD = RTF.questData; if (!QD || !QD.achievements || QD.achievements.some(function (a) { return a.id === 'review_3'; })) return;
    QD.achievements.push(
    { id: 'review_3', icon: '🔁', title: 'Закрепляю знания', text: 'Пройди 3 повторения.', check: function (s) { return s.reviews >= 3; } },
    { id: 'review_25', icon: '🧩', title: 'Память в порядке', text: 'Ответь верно на 25 вопросов повторения.', check: function (s) { return s.reviewCorrect >= 25; } }
    );
  });
})();
