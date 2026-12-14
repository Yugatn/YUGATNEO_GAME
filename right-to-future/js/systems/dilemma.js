/* dilemma.js — «сцена выбора» главы вместо трёх одинаковых кнопок.
 * Последовательность: (1) давление и вопрос «что ты чувствуешь?» → (2) название приёма давления и варианты ответа в случайном порядке →
 * (3) последствия (короткие и долгие) → (4) план «если — то» → (5) один раз: выбор цели.
 * Игровые исходы по-прежнему 0 / 1 / 2 (отказ / риск / поддержка) — их считает Street.decide(); здесь добавляется психологический слой.
 * Данные: js/content/dilemma-data.js. Если модуля или данных нет, игра показывает прежнее окно из трёх кнопок.
 *
 * API: RTF.dilemma.open(event) → true, если сцену показал этот модуль · after(v) → строки итога · followup(v, done) */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, E = RTF.engine, ui = RTF.ui;
  if (!RTF.mind) return;   // без модуля «mind» сцена выбора остаётся прежней
  function D() { return RTF.dilemmaData; }
  function M() { return RTF.mind.state(); }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function chapter() { var d = D(); return d && S.level && d.chapters[S.level.id]; }
  var cur = null;    // { skill, tactic, plan, emotion, ally }

  var dil = {
    open: function (e) {
      var c = chapter(); if (!c || !RTF.mind) return false;
      cur = { skill: null, tactic: c.tactic, plan: !!M().plans[c.tactic], emotion: null, ally: c.ally };
      step1(e, c); return true;
    },
    after: function (v) {
      var c = chapter(), d = D(); if (!c || !cur) return [];
      var out = [], t = d.tactics[c.tactic], m = M(), mind = RTF.mind, tx = d.text;
      m.tactics[c.tactic] = (m.tactics[c.tactic] || 0) + 1;
      if (cur.skill === 'simple') { mind.relief(6); m.refusals++; out.push('🙅 ' + tx.safeSimple); }
      else if (cur.skill === 'alt') { mind.relief(8); m.refusals++; S.points += 20; S.life.karma += 1; out.push('🔀 ' + tx.safeAlt + ' (+20 очков, +1 карма)'); }
      else if (cur.skill === 'ally') {
        mind.relief(10); m.allies++; RTF.mind.run.allies++; var p = RTF.storyData && RTF.storyData.cast[c.ally], before = mind.bondOf(c.ally); mind.bond(c.ally, 10);
        out.push('🤝 ' + tx.safeAlly + (p ? ' Рядом — ' + p.name + ' (' + p.role + ').' : ''));
        if (before >= 30) { S.life.support += 4; out.push('Доверие уже было — поддержка сработала сильнее (+4 к поддержке).'); }
      } else { mind.relief(4); RTF.mind.run.delayed += 12; out.push('⏳ ' + tx.riskyShort, tx.riskyLater, 'Это не приговор: можно сделать паузу, поговорить с близким и вернуться к своему плану.'); }
      if (cur.plan && (cur.skill === 'simple' || cur.skill === 'alt')) { mind.relief(6); S.points += 20; out.push('🧠 ' + tx.planHit + ' «' + m.plans[c.tactic].text + '» (+20 очков, напряжение −6)'); }
      out.push('🧩 Приём ' + t.name + ': ' + t.counter);
      return out;
    },
    followup: function (v, done) {
      var c = chapter(), d = D(); if (!c || !cur) { done(); return; }
      planStep(c, d, function () { goalStep(d, done); });
    }
  };
  RTF.registerSystem('dilemma', dil);

  /* ---------- шаг 1: что происходит и что я чувствую ---------- */
  function step1(e, c) {
    var d = D(), t = d.tactics[c.tactic], lv = S.level; S.state = 'decision';
    var lines = [c.who + ': «' + c.line + '»', lv.drinking ? '⚠ Справка: ' + RTF.health.FACTS[1] : null];
    var high = RTF.mind.level() === 'high';
    if (high) lines.push('😮‍💨 ' + d.text.stressHigh);
    lines.push('Прежде чем выбирать — что ты сейчас чувствуешь? Назвать чувство уже помогает (это можно пропустить).');
    var acts = [];
    if (high) acts.push(['🫁 Сначала подышать', function () { RTF.mind.open(function () { step1(e, c); }); }]);
    Object.keys(d.emotions).forEach(function (k) { acts.push([d.emotions[k].icon + ' ' + d.emotions[k].name, function () { labelEmotion(k, e, c); }]); });
    acts.push(['Пропустить', function () { step2(e, c, ''); }]);
    ui.show(e.title, lines, acts, { wide: true });
  }
  function labelEmotion(k, e, c) {
    var d = D(), em = d.emotions[k], m = M(); m.emotions[k] = (m.emotions[k] || 0) + 1; m.reflections++; RTF.mind.run.labels++; cur.emotion = k;
    RTF.mind.relief(k === 'unknown' ? 1 : 4); step2(e, c, em.icon + ' ' + em.reply + (k === 'unknown' ? '' : ' ' + d.text.labelDone));
  }

  /* ---------- шаг 2: приём давления и варианты ---------- */
  function step2(e, c, note) {
    var d = D(), t = d.tactics[c.tactic], m = M(), plan = m.plans[c.tactic];
    var lines = [note || null, t.icon + ' Приём давления: ' + t.name + '. ' + t.how, plan ? '🧠 Твой план: «' + plan.text + '»' : null, 'Что ты делаешь?'];
    var tag = plan ? ' (по твоему плану)' : '';
    var opts = [
      ['🙅 Сказать «нет» коротко и спокойно' + tag, 0, 'simple'],
      ['🔀 Предложить другое: «' + c.alt + '»' + tag, 0, 'alt'],
      ['🤝 ' + c.allyLine, 2, 'ally'],
      ['⚡ ' + e.risky, 1, 'risky']
    ];
    ui.show(e.title, lines, shuffle(opts).map(function (o) { return [o[0], function () { cur.skill = o[2]; RTF.Street.decide(o[1]); }]; }), { wide: true });
  }

  /* ---------- шаг 4: план «если — то» ---------- */
  function planStep(c, d, next) {
    var list = d.plans[c.tactic]; if (!list) { next(); return; }
    var have = M().plans[c.tactic], lines = [d.text.planAsk, 'Приём: ' + d.tactics[c.tactic].name + '.'];
    if (have) lines.push('Сейчас у тебя план: «' + have.text + '». Можно оставить или выбрать другой.');
    var acts = list.map(function (txt) { return ['📝 ' + txt, function () { M().plans[c.tactic] = { text: txt, n: S.n }; RTF.mind.run.plans++; RTF.save.persist(); if (RTF.toast) RTF.toast(txt, { icon: '📝', kind: 'good', title: 'План сохранён' }); next(); }]; });
    acts.push([have ? 'Оставить как есть' : 'Пропустить', next]);
    S.state = 'decision'; ui.show('План на следующий раз', lines, acts, { wide: true });
  }

  /* ---------- шаг 5: выбор цели (один раз) ---------- */
  function goalStep(d, done) {
    var m = M(); if (m.goal || m.goalAsked) { done(); return; }
    m.goalAsked = true; RTF.save.persist();
    var acts = Object.keys(d.goals).map(function (k) { var g = d.goals[k]; return [g.icon + ' ' + g.name + ' — ' + g.text, function () { RTF.mind.setGoal(k); done(); }]; });
    acts.push(['Пока не знаю', done]);
    S.state = 'decision'; ui.show('Куда я иду?', [d.text.goalAsk], acts, { wide: true });
  }
  RTF.mind.setGoal = function (k) {
    var g = D().goals[k]; if (!g) return; M().goal = k; RTF.save.persist();
    if (RTF.toast) RTF.toast(g.name + ': ' + g.text, { icon: g.icon, kind: 'gold', title: 'Моя цель' });
    RTF.events.emit('goal', k);
  };
  /* Шаг к цели: выполненные задания и сданные тесты приближают её. */
  RTF.events.on('quest:done', function () { var g = M().goal && D().goals[M().goal]; if (g && RTF.toast) { RTF.mind.relief(2); RTF.toast(g.cheer, { icon: g.icon, kind: 'info', title: 'Шаг к цели' }); } });
})();
