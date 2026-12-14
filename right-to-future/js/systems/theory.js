/* theory.js — энциклопедия («Теория»): список статей, чтение, тест из трёх вопросов, награды (один раз за статью).
 * Данные: js/content/theory-data.js. Прогресс: save.journal.theory = { read:{id:время}, passed:{id:лучший результат}, tries:{id:n} }.
 *
 * API: RTF.theory.view(контейнер, { onClose, articleId }) — рисует интерфейс внутри любого DOM-элемента;
 *      RTF.theory.recommended() — статья, привязанная к текущей главе;  RTF.theory.stats() */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, E = RTF.engine;
  function J() { return RTF.save.data.journal.theory; }
  function data() { return RTF.theoryData || { articles: [], disclaimer: '', help: '' }; }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function find(id) { return data().articles.filter(function (a) { return a.id === id; })[0]; }
  function unlocked(a) { return a.unlock <= RTF.save.data.unlocked || !!J().read[a.id]; }

  var T = {
    articles: function () { return data().articles; },
    unlocked: unlocked,
    stats: function () { var a = data().articles; return { total: a.length, read: Object.keys(J().read).length, passed: Object.keys(J().passed).length }; },
    recommended: function () { var n = S.n, l = data().articles.filter(function (a) { return a.unlock === n; }); return l.filter(function (a) { return !J().read[a.id]; })[0] || l[0] || null; },
    forChapter: function (n) { return data().articles.filter(function (a) { return a.unlock === n; }); },
    markRead: function (a) {
      if (J().read[a.id]) return false;
      J().read[a.id] = Date.now(); E.reward({ education: 2, brain: 1 }, 10, { persist: true });
      if (RTF.toast) RTF.toast('«' + a.title + '» · +2 образование, +1 здоровье мозга', { icon: a.icon, kind: 'good', title: 'Статья прочитана' });
      RTF.events.emit('theory:read', a); return true;
    },
    finishQuiz: function (a, score) {
      var j = J(), first = !j.passed[a.id], pass = score >= 2;
      j.tries[a.id] = (j.tries[a.id] || 0) + 1; var prev = j.passed[a.id] || 0;
      if (pass && score > prev) j.passed[a.id] = score;
      var msg = '';
      if (pass && first) { E.reward({ education: 3, brain: 2 }, 30, { persist: true }); if (score === 3) E.reward({ focus: 1 }, 10, { persist: true }); msg = 'Первый успешный тест: +3 образование, +2 здоровье мозга, +30 очков' + (score === 3 ? ', +1 внимание за идеальный результат.' : '.'); if (RTF.toast) RTF.toast(a.title + ' · ' + score + '/3', { icon: '🎓', kind: 'gold', title: 'Тест сдан' }); }
      else if (pass) { RTF.save.persist(); msg = 'Тест сдан. Повторно награда не начисляется — но знания остаются.'; }
      else { RTF.save.persist(); msg = 'Нужно минимум 2 верных ответа. Перечитай статью и попробуй снова — без штрафа.'; }
      RTF.events.emit('theory:quiz', { article: a, score: score, pass: pass }); return msg;
    },

    /** Рисует интерфейс теории внутри контейнера. */
    view: function (box, o) {
      o = o || {}; var cur = o.articleId ? find(o.articleId) : null;
      function list() {
        box.replaceChildren(); var st = T.stats();
        var top = h('p', 'muted', 'Прочитано: ' + st.read + ' из ' + st.total + ' · тестов сдано: ' + st.passed + '. Новые статьи открываются по ходу глав. За первое прочтение и первый сданный тест — награда.');
        box.append(top);
        var rec = T.recommended(); if (rec && unlocked(rec) && !J().read[rec.id] && S.level) { var r = h('p', 'rec', '⭐ К этой главе: «' + rec.title + '»'); box.append(r); }
        var grid = h('div', 'tgrid');
        data().articles.forEach(function (a) {
          var open = unlocked(a), card = h('button', 'tcard' + (open ? '' : ' lock'));
          card.disabled = !open; card.append(h('span', 'ticon', open ? a.icon : '🔒'));
          var t = h('span', 'ttxt'); t.append(h('b', null, open ? a.title : 'Откроется в главе ' + (a.unlock + 1)));
          t.append(h('small', null, open ? a.tag + ' · ' + a.summary : 'Пройди главу ' + a.unlock + ', чтобы открыть'));
          var badge = h('em', 'tbadge', J().passed[a.id] ? '🎓 ' + J().passed[a.id] + '/3' : J().read[a.id] ? '✓ прочитано' : ''); t.append(badge);
          card.append(t); card.onclick = function () { show(a); }; grid.append(card);
        });
        box.append(grid);
        box.append(h('p', 'muted small', data().disclaimer)); box.append(h('p', 'muted small', '☎ ' + data().help));
      }
      function show(a) {
        cur = a; box.replaceChildren();
        var back = h('button', 'ghost', '← Все статьи'); back.onclick = list; box.append(back);
        box.append(h('h3', null, a.icon + ' ' + a.title)); box.append(h('p', 'muted', a.tag + ' · ' + a.summary));
        a.body.forEach(function (p) { box.append(h('p', 'tbody', p)); });
        var kp = h('div', 'tpoints'); kp.append(h('b', null, 'Главное:')); var ul = h('ul'); a.points.forEach(function (p) { ul.append(h('li', null, p)); }); kp.append(ul); box.append(kp);
        if (a.sources && a.sources.length) {
          var src = h('p', 'muted small', 'Источники: ');
          a.sources.forEach(function (s, i) { if (i) src.append(document.createTextNode(' · ')); if (s[1]) { var l = h('a', null, s[0]); l.href = s[1]; l.target = '_blank'; l.rel = 'noopener noreferrer'; src.append(l); } else src.append(document.createTextNode(s[0])); });
          box.append(src);
        }
        T.markRead(a);
        var go = h('button', 'primary', J().passed[a.id] ? '🎓 Пройти тест ещё раз' : '🎓 Проверить знания'); go.onclick = function () { quiz(a); }; box.append(go);
        if (S.state !== undefined) box.scrollIntoView && box.scrollIntoView({ block: 'nearest' });
      }
      function quiz(a) {
        var i = 0, score = 0;
        function ask() {
          box.replaceChildren(); var q = a.quiz[i];
          box.append(h('p', 'muted', a.title + ' · вопрос ' + (i + 1) + ' из ' + a.quiz.length)); box.append(h('h3', null, q[0]));
          var wrap = h('div', 'qopts'), answered = false, hidden = [];
          q[1].forEach(function (label, k) {
            if (RTF.skills && RTF.skills.hideOption && RTF.skills.hideOption(q[2], k, q[1].length)) { hidden.push(k); return; }
            var b = h('button', 'qopt', label); b.onclick = function () {
              if (answered) return; answered = true; var ok = k === q[2]; if (ok) score++;
              Array.prototype.forEach.call(wrap.children, function (c) { c.disabled = true; });
              b.classList.add(ok ? 'right' : 'wrong'); if (!ok) { var right = wrap.querySelector('[data-i="' + q[2] + '"]'); if (right) right.classList.add('right'); }
              box.append(h('p', ok ? 'okmsg' : 'badmsg', (ok ? '✔ Верно. ' : '✖ Не совсем. ') + q[3]));
              var nx = h('button', 'primary', i + 1 < a.quiz.length ? 'Дальше' : 'Результат'); nx.onclick = function () { i++; if (i < a.quiz.length) ask(); else done(); }; box.append(nx); nx.focus();
            }; b.dataset.i = k; wrap.append(b);
          });
          box.append(wrap); if (hidden.length) box.append(h('p', 'muted small', '🃏 Навык «Память»: один заведомо неверный вариант убран.'));
        }
        function done() {
          box.replaceChildren(); var msg = T.finishQuiz(a, score);
          box.append(h('h3', null, (score >= 2 ? '🎓 Тест сдан: ' : 'Результат: ') + score + ' из ' + a.quiz.length)); box.append(h('p', null, msg));
          var again = h('button', null, 'Читать статью'); again.onclick = function () { show(a); }; var all = h('button', 'primary', 'Все статьи'); all.onclick = list; box.append(all); box.append(again);
        }
        ask();
      }
      if (cur) show(cur); else list();
    }
  };
  RTF.registerSystem('theory', T);
  RTF.events.on('level:finish', function (ctx) {
    var a = T.recommended(); if (a && ctx.first) ctx.notes.push('📚 Статья главы: «' + a.title + '» — ' + (RTF.save.data.journal.theory.read[a.id] ? 'прочитана.' : 'ждёт в журнале (раздел «Теория»).'));
    var next = RTF.theoryData && RTF.theoryData.articles.filter(function (x) { return x.unlock === ctx.n + 1; });
    if (next && next.length && ctx.first) ctx.notes.push('🔓 Откроются статьи: ' + next.map(function (x) { return '«' + x.title + '»'; }).join(', ') + '.');
  });
})();
