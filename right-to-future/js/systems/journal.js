/* journal.js — «Журнал»: единое окно с вкладками (дневник, задания, навыки, достижения, теория, персонажи, сохранение).
 * Каждая вкладка — функция tab(box); модуль может добавить свою: RTF.journal.addTab(id, title, fn(box)).
 * Открывается кнопкой «📖 Журнал» в шапке, в окне итога главы и в начале главы. */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, E = RTF.engine, ui = RTF.ui, $ = RTF.$;
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function J() { return RTF.save.data.journal; }
  function bar(label, v, color, note) {
    var r = h('div', 'jrow'); r.append(h('span', 'jl', label)); var b = h('div', 'jbar'), i = h('i'); i.style.width = Math.max(0, Math.min(100, v)) + '%'; if (color) i.style.background = color; b.append(i); r.append(b); r.append(h('b', null, Math.round(v) + (note || ''))); return r;
  }
  var tabs = [];
  var jr = {
    addTab: function (id, title, fn) { tabs = tabs.filter(function (t) { return t.id !== id; }); tabs.push({ id: id, title: title, fn: fn }); },
    open: function (tabId) {
      var prevState = S.state, prevLast = ui.last, cur = tabId || (RTF.save.data.journal.seen.tab || 'diary');
      var root = h('div', 'journal'), nav = h('div', 'jtabs'), box = h('div', 'jbox');
      function close() {
        if (prevState === 'playing' || !prevLast) { if (prevState === 'playing') E.resume(); else ui.hide(); return; }
        S.state = prevState; ui.show.apply(null, prevLast);
      }
      function go(id) {
        cur = id; J().seen.tab = id; box.replaceChildren();
        Array.prototype.forEach.call(nav.children, function (b) { b.classList.toggle('on', b.dataset.id === id); });
        var t = tabs.filter(function (x) { return x.id === id; })[0]; if (t) RTF.safe('журнал «' + id + '»', function () { t.fn(box); });
      }
      tabs.forEach(function (t) { var b = h('button', 'jtab', t.title); b.dataset.id = t.id; b.onclick = function () { go(t.id); }; nav.append(b); });
      root.append(nav, box);
      ui.show('📖 Журнал', '', [['Закрыть', close]], { wide: true, node: root, noRemember: true, noFocus: true });
      go(tabs.some(function (t) { return t.id === cur; }) ? cur : tabs[0].id);
    }
  };
  RTF.registerSystem('journal', jr);

  jr.addTab('diary', '📝 Дневник', function (box) {
    var d = RTF.story ? RTF.story.diary() : [];
    var sd = RTF.storyData; if (sd && sd.frame) box.append(h('p', 'muted', sd.frame.note));
    if (!d.length) { box.append(h('p', null, 'Пока пусто. Записи появляются после каждой завершённой главы.')); return; }
    d.forEach(function (e) {
      var lv = RTF.registry.levels[e.n], c = h('div', 'jcard'); c.append(h('b', null, (e.n + 1) + '. ' + (lv ? lv.title : '')));
      c.append(h('p', null, '«' + e.text + '»')); box.append(c);
    });
    var en = J().ending, ep = RTF.storyData && (RTF.storyData.epilogues || []).filter(function (x) { return x.id === en; })[0];
    if (ep) { var f = h('div', 'jcard gold'); f.append(h('b', null, '🎬 Финал: ' + ep.icon + ' ' + ep.title)); ep.text.forEach(function (p) { f.append(h('p', null, p)); }); box.append(f); }
  });

  jr.addTab('quests', '🗒️ Задания', function (box) {
    var q = RTF.quests ? RTF.quests.list() : [];
    box.append(h('p', 'muted', 'Задания текущей главы. За каждое — очки и небольшие бонусы; награда выдаётся при первом прохождении главы. Всего выполнено: ' + (RTF.quests ? RTF.quests.totalDone() : 0) + '.'));
    if (!q.length) { box.append(h('p', null, 'Для этой главы заданий нет.')); return; }
    q.forEach(function (x) {
      var c = h('div', 'jcard' + (x.done ? ' gold' : '')); c.append(h('b', null, (x.done ? '☑ ' : '☐ ') + x.def.text));
      if (x.goal > 1) c.append(bar('Прогресс', x.done ? 100 : x.cur / x.goal * 100, '#6ee08c', '%'));
      var r = x.def.reward || {}; c.append(h('small', 'muted', 'Награда: +' + (r.points || 0) + ' очков' + Object.keys(r).filter(function (k) { return k !== 'points'; }).map(function (k) { return ', ' + ({ education: 'образование', focus: 'внимание', brain: 'мозг', karma: 'карма' }[k] || k) + ' +' + r[k]; }).join('')));
      box.append(c);
    });
  });

  jr.addTab('skills', '🧠 Навыки', function (box) {
    if (!RTF.skills) return; var a = RTF.skills.all();
    box.append(h('p', 'muted', 'Навыки растут от звёзд в мини-играх игрового клуба (локация «Клуб» открывается с 4-й главы) и дают реальные бонусы.'));
    Object.keys(RTF.skills.NAMES).forEach(function (k) {
      var n = RTF.skills.NAMES[k], p = RTF.skills.PERKS[k], c = h('div', 'jcard'); c.append(bar(n.icon + ' ' + n.name, a[k], n.color));
      c.append(h('small', 'muted', p.title + ': ' + p.text(a[k]))); box.append(c);
    });
  });

  jr.addTab('calm', '🫁 Пауза', function (box) { if (RTF.mind) RTF.mind.view(box, {}); else box.append(h('p', null, 'Модуль недоступен.')); });

  jr.addTab('path', '🧭 Мой путь', function (box) {
    var m = RTF.mind && RTF.mind.state(), d = RTF.dilemmaData; if (!m || !d) { box.append(h('p', null, 'Пока недоступно.')); return; }
    box.append(h('p', 'muted', 'Цель, планы «если — то» и чувства, которые ты называл. Всё это можно менять — человек растёт.'));
    var gc = h('div', 'jcard'); gc.append(h('b', null, '🎯 Моя цель'));
    var wrap = h('div', 'opts'); Object.keys(d.goals).forEach(function (k) { var g = d.goals[k], b = h('button', 'chip' + (m.goal === k ? ' on' : ''), g.icon + ' ' + g.name); b.title = g.text; b.onclick = function () { RTF.mind.setGoal(k); jr.open('path'); }; wrap.append(b); });
    gc.append(wrap); if (m.goal) gc.append(h('small', 'muted', d.goals[m.goal].text)); box.append(gc);
    var pc = h('div', 'jcard'); pc.append(h('b', null, '📝 Мои планы «если — то»'));
    var ks = Object.keys(m.plans); if (!ks.length) pc.append(h('small', 'muted', 'Пока нет. Планы появляются после сцен выбора.')); ks.forEach(function (k) { pc.append(h('p', null, d.tactics[k].icon + ' ' + d.tactics[k].name + ': ' + m.plans[k].text)); }); box.append(pc);
    var ec = h('div', 'jcard'); ec.append(h('b', null, '🏷️ Названные чувства'));
    var es = Object.keys(m.emotions); if (!es.length) ec.append(h('small', 'muted', 'Пока нет — в сцене выбора можно назвать, что ты чувствуешь.')); else ec.append(h('p', null, es.map(function (k) { return d.emotions[k].icon + ' ' + d.emotions[k].name + ' × ' + m.emotions[k]; }).join(' · '))); box.append(ec);
    var sc = h('div', 'jcard'); sc.append(h('b', null, '📈 Моя практика'));
    sc.append(h('p', null, 'Отказов и своих предложений: ' + m.refusals + ' · просьб о поддержке: ' + m.allies + ' · техник: ' + m.breaths + ' · приёмов давления узнано: ' + Object.keys(m.tactics).length + ' из ' + Object.keys(d.tactics).length)); box.append(sc);
    if (RTF.settings) { var rb = h('button', null, '📄 Скачать «Мой путь» (.txt)'); rb.onclick = RTF.settings.download; box.append(rb); }
  });

  jr.addTab('ach', '🏆 Достижения', function (box) {
    var l = RTF.achievements ? RTF.achievements.list() : [], got = l.filter(function (x) { return x.got; }).length;
    box.append(h('p', 'muted', 'Открыто: ' + got + ' из ' + l.length));
    var grid = h('div', 'agrid'); l.forEach(function (x) {
      var c = h('div', 'acard' + (x.got ? ' got' : '')); c.append(h('span', 'ai', x.got ? x.def.icon : '🔒'));
      var t = h('span', null); t.append(h('b', null, x.def.title)); t.append(h('small', null, x.def.text)); c.append(t); grid.append(c);
    }); box.append(grid);
  });

  jr.addTab('theory', '📚 Теория', function (box) { if (RTF.theory) RTF.theory.view(box, {}); });

  jr.addTab('cast', '👥 Персонажи', function (box) {
    var cast = RTF.story ? RTF.story.cast(RTF.save.data.unlocked) : [];
    if (!cast.length) { box.append(h('p', null, 'Пока никого.')); return; }
    cast.forEach(function (p) {
      var c = h('div', 'jcard'); c.append(h('b', null, p.icon + ' ' + p.name + ' — ' + p.role)); c.append(h('p', null, p.bio));
      if (RTF.mind && p.id !== 'gosha') { var v = RTF.mind.bondOf(p.id); c.append(bar('Доверие', v, v >= 30 ? '#f0a0c0' : '#8a8a8a', v >= 30 ? ' · опора' : '')); }
      box.append(c);
    });
  });

  jr.addTab('save', '💾 Сохранение', function (box) {
    box.append(h('p', 'muted', 'Прогресс хранится в браузере этого устройства. Чтобы перенести его на другое устройство или сохранить копию — скачайте файл и загрузите его там.'));
    var ex = h('button', 'primary', '⬇ Скачать сохранение'); ex.onclick = function () {
      var blob = new Blob([RTF.save.exportJSON()], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'right-to-future-save.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    };
    var im = h('button', null, '⬆ Загрузить сохранение'), inp = h('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.hidden = true;
    var msg = h('p', 'muted'); im.onclick = function () { inp.click(); };
    inp.onchange = function () {
      var f = inp.files[0]; if (!f) return; var r = new FileReader();
      r.onload = function () { var res = RTF.save.importJSON(String(r.result)); if (res.ok) { msg.textContent = 'Сохранение загружено. Страница перезагрузится…'; setTimeout(function () { location.href = location.pathname; }, 700); } else msg.textContent = res.error; };
      r.readAsText(f);
    };
    var d = h('p', 'muted small', 'Версия игры ' + RTF.VERSION + ' · API ' + RTF.API + ' · схема сохранения 3. Перед обновлением формата игра сама делает резервную копию в браузере.');
    var errs = RTF.log.errors().length; if (errs) d.textContent += ' · ошибок модулей в этой сессии: ' + errs + ' (см. консоль).';
    box.append(ex, im, inp, msg, d);
  });

  RTF.events.on('boot', function () {
    var top = document.querySelector('.topbtns'); if (!top || $('journalBtn')) return;
    var b = h('button', null, '📖 Журнал'); b.id = 'journalBtn'; b.onclick = function () { if (S.state === 'playing' || S.state === 'paused' || S.state === 'won' || S.state === 'lost' || S.state === 'decision' || S.state === 'activity') jr.open(); else ui.msg('Сначала закройте открытое окно.'); };
    top.insertBefore(b, top.firstChild.nextSibling || null);
    document.addEventListener('keydown', function (ev) { if ((ev.key === 'j' || ev.key === 'о' ) && ev.ctrlKey && S.state === 'playing') { ev.preventDefault(); jr.open(); } });
  });
})();
