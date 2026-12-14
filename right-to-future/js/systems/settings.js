/* settings.js — «Настройки» (доступность и комфорт) и текстовый отчёт «Мой путь».
 * Настройки хранятся отдельно от сохранения игры (localStorage 'right-to-future-settings-v1'), поэтому не зависят от версии схемы
 * и не теряются при импорте/сбросе прогресса.
 *   calm     — спокойный режим: без дождя, снега, листопада и анимаций интерфейса (по умолчанию включается, если в системе
 *              выбрано «уменьшить движение»);
 *   big      — крупный текст в окнах;
 *   contrast — повышенная контрастность.
 * API: RTF.settings.get(k) / set(k, v) / all();  RTF.settings.report() → строка;  RTF.settings.download()
 * Вкладка журнала «⚙ Настройки». */
(function () {
  'use strict';
  var RTF = window.RTF, KEY = 'right-to-future-settings-v1';
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var NAMES = {
    calm: ['🌿 Спокойный режим', 'Без дождя, снега, листопада и анимаций интерфейса. Подходит, если движение утомляет или мешает читать.'],
    big: ['🔠 Крупный текст', 'Увеличивает шрифт в окнах, журнале и статьях.'],
    contrast: ['◐ Высокий контраст', 'Светлее текст и чётче границы.'],
    music: ['🎵 Музыка', 'Фоновая музыка создаётся прямо в браузере и меняется вместе с временем суток, местом и напряжением. Начинается после первого нажатия (так требуют браузеры). Быстро выключить — кнопка 🎵 вверху.'],
    sound: ['🔔 Мягкие звуки', 'Короткие сигналы за успехи и звуковая подсказка в дыхательной паузе (вдох — звук растёт, выдох — опускается). Выключено по умолчанию.']
  };
  var cfg = { calm: false, big: false, contrast: false, sound: false, music: true, musicVol: 55 };
  try { cfg.calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
  try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && typeof raw === 'object') Object.keys(cfg).forEach(function (k) { if (typeof raw[k] === typeof cfg[k]) cfg[k] = raw[k]; }); } catch (e) {}

  function apply() {
    var b = document.body; if (!b) return;
    b.classList.toggle('pref-calm', cfg.calm); b.classList.toggle('pref-big', cfg.big); b.classList.toggle('pref-contrast', cfg.contrast);
  }
  function txt(n) { return String(n == null ? 0 : n); }

  var st = {
    get: function (k) { return !!cfg[k]; },
    value: function (k) { return cfg[k]; },
    all: function () { return Object.assign({}, cfg); },
    set: function (k, v) { if (!(k in cfg)) return; cfg[k] = typeof cfg[k] === 'number' ? Math.max(0, Math.min(100, +v || 0)) : !!v; apply(); try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} },
    NAMES: NAMES,
    report: function () {
      var d = RTF.dilemmaData, m = RTF.mind ? RTF.mind.state() : null, j = RTF.save.data.journal, L = [];
      var date = new Date().toLocaleDateString('ru-RU');
      L.push('ПРАВО НА БУДУЩЕЕ — мой путь', 'Дата: ' + date + ' · версия игры ' + RTF.VERSION, '');
      L.push('Это личные заметки из учебной игры. Их можно показать взрослому, которому доверяешь, — например, родителю, учителю или школьному психологу. Это не диагноз и не оценка человека.', '');
      var done = Object.keys(RTF.save.data.decisions || {}).length; L.push('Пройдено глав: ' + done + ' из ' + RTF.registry.levels.length);
      if (m && d) {
        if (m.goal && d.goals[m.goal]) L.push('Моя цель: ' + d.goals[m.goal].name + ' — ' + d.goals[m.goal].text);
        var pk = Object.keys(m.plans || {}); L.push('', 'Мои планы «если — то»:'); if (!pk.length) L.push('  (пока нет)');
        pk.forEach(function (k) { L.push('  • ' + (d.tactics[k] ? d.tactics[k].name + ': ' : '') + m.plans[k].text); });
        var ek = Object.keys(m.emotions || {}); L.push('', 'Чувства, которые я называл:'); L.push('  ' + (ek.length ? ek.map(function (k) { return (d.emotions[k] ? d.emotions[k].name : k) + ' ×' + m.emotions[k]; }).join(', ') : '(пока нет)'));
        L.push('', 'Практика: отказов и своих предложений — ' + txt(m.refusals) + '; просьб о поддержке — ' + txt(m.allies) + '; техник саморегуляции — ' + txt(m.breaths) + '; приёмов давления узнано — ' + Object.keys(m.tactics || {}).length + ' из ' + Object.keys(d.tactics).length + '.');
      }
      if (RTF.theory) { var s = RTF.theory.stats(); L.push('Теория: прочитано ' + s.read + ' из ' + s.total + ', тестов сдано ' + s.passed + '.'); }
      if (RTF.review) { var r = RTF.review.state(); L.push('Повторений: ' + r.sessions + ', верных ответов: ' + r.correct + ' из ' + r.asked + '.'); }
      if (RTF.skills) { var a = RTF.skills.all(); L.push('', 'Навыки: ' + Object.keys(RTF.skills.NAMES).map(function (k) { return RTF.skills.NAMES[k].name + ' ' + Math.round(a[k]); }).join(', ') + '.'); }
      if (RTF.achievements) { var l = RTF.achievements.list(); L.push('Достижений: ' + l.filter(function (x) { return x.got; }).length + ' из ' + l.length + '.'); }
      L.push('', 'Если трудно, тревожно или тяжело — об этом можно рассказать. Телефон доверия для детей и подростков: 8-800-2000-122 (бесплатно, по России). Экстренные службы: 112.');
      return L.join('\n');
    },
    download: function () {
      var blob = new Blob([st.report()], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'moy-put.txt'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    }
  };
  RTF.registerSystem('settings', st);
  apply(); document.addEventListener('DOMContentLoaded', apply); RTF.events.on('boot', apply);

  /* Приветствие при первом запуске: цель игры, что можно настроить, где помощь. Показывается один раз. */
  RTF.events.on('boot', function () {
    setTimeout(function () {
      try {
        var j = RTF.save.data.journal; if (!j || j.seen.welcome || !RTF.ui || RTF.save.data.unlocked > 0 || RTF.S.n > 0) return;
        var prev = RTF.ui.last, S = RTF.S, state = S.state;
        function back() { j.seen.welcome = 1; RTF.save.persist(); S.state = state; if (prev) RTF.ui.show.apply(null, prev); else RTF.ui.hide(); }
        RTF.ui.show('Добро пожаловать', [
          'Это игра о выборах: в каждой из 17 глав тебя ждёт ситуация, где можно сказать «нет», предложить своё или попросить о поддержке. Правильной «одной кнопки» нет — игра показывает, к чему ведёт каждый выбор.',
          '🫁 Если станет напряжённо — открой «Паузу». 📖 В «Журнале» — задания, теория, повторение и настройки (спокойный режим, крупный текст, музыка). 🎵 Музыка включается после первого нажатия; выключить её можно кнопкой 🎵 вверху.',
          'Игра — учебная и не заменяет помощь специалиста. Если тебе тяжело, расскажи близкому взрослому. Телефон доверия: 8-800-2000-122 (бесплатно), экстренные службы: 112.'
        ], [['Понятно, играть', back], ['⚙ Настройки', function () { back(); setTimeout(function () { if (RTF.journal) RTF.journal.open('settings'); }, 0); }]], { noRemember: true });
      } catch (e) { RTF.log && RTF.log.error && RTF.log.error('welcome', e); }
    }, 0);
  });

  if (RTF.journal) RTF.journal.addTab('settings', '⚙ Настройки', function (box) {
    box.append(h('p', 'muted', 'Настройки комфорта хранятся в этом браузере и не влияют на прогресс.'));
    Object.keys(NAMES).forEach(function (k) {
      var c = h('div', 'jcard'), lab = h('label', 'setrow'), cb = h('input'); cb.type = 'checkbox'; cb.checked = st.get(k);
      cb.onchange = function () { st.set(k, cb.checked); if (k === 'sound' && cb.checked && RTF.sound) RTF.sound.play('good'); };
      var t = h('span'); t.append(h('b', null, NAMES[k][0])); t.append(h('small', 'muted', NAMES[k][1])); lab.append(cb, t); c.append(lab); box.append(c);
    });
    var vc = h('div', 'jcard'), vl = h('label', 'setrow'), vr = h('input'); vr.type = 'range'; vr.min = 0; vr.max = 100; vr.step = 5; vr.value = st.value('musicVol'); vr.style.width = '100%';
    vr.oninput = function () { st.set('musicVol', vr.value); }; var vt = h('span'); vt.style.flex = '1'; vt.append(h('b', null, '🔊 Громкость музыки'), vr); vl.append(vt); vc.append(vl); box.append(vc);
    var rc = h('div', 'jcard'); rc.append(h('b', null, '📄 Мой путь — текстовый отчёт'));
    rc.append(h('p', 'muted small', 'Цель, планы, названные чувства и практика одним файлом. Можно показать взрослому, которому доверяешь. Файл создаётся на твоём устройстве и никуда не отправляется.'));
    var b = h('button', 'primary', '⬇ Скачать «Мой путь» (.txt)'); b.onclick = st.download; rc.append(b); box.append(rc);
    var tc = h('div', 'jcard'); tc.append(h('b', null, '👩‍🏫 Руководство для педагога и родителя'));
    tc.append(h('p', 'muted small', 'План занятия на 45 минут, приёмы давления и вопросы для обсуждения по каждой главе. Открывается в новой вкладке, можно распечатать.'));
    var ta = h('a', null, 'Открыть руководство'); ta.href = (RTF.base || '') + 'teacher.html'; ta.target = '_blank'; ta.rel = 'noopener'; tc.append(ta); box.append(tc);
  });
})();
