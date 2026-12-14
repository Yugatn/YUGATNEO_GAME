/* story.js — сюжет: вступление главы (письмо из будущего + описание), итог по выбору игрока, запись в дневник, реплики жителей,
 * эпилог (один из пяти финалов). Данные: js/content/story-data.js. Если данных для главы нет — игра покажет обычное описание.
 *
 * API: RTF.story.intro(level, extra) → { title, body, opts }   RTF.story.outro(n, choice)   RTF.story.talk(id)
 *      RTF.story.cast(maxChapter) → персонажи, с которыми герой уже встречался   RTF.story.ending(stats) */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S;
  var SEASONS = { autumn: '🍂 Осень', winter: '❄️ Зима', spring: '🌱 Весна', summer: '☀️ Лето' };
  var TIMES = { morning: 'утро', day: 'день', dusk: 'закат', night: 'ночь' };
  var WEATHER = { clear: '', rain: ', дождь', snow: ', снег', leaves: ', листопад', fog: ', туман' };
  function J() { return RTF.save.data.journal; }
  function data() { return RTF.storyData || { chapters: {}, cast: {}, epilogues: [] }; }
  function ch(lv) { return lv && data().chapters[lv.id]; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var story = {
    chapter: ch,
    sceneTag: function (lv) { var e = RTF.fx && RTF.fx.env ? RTF.fx.env(lv) : null; return e ? (SEASONS[e.season] || '') + ' · ' + (TIMES[e.time] || '') + (WEATHER[e.weather] || '') : ''; },
    intro: function (lv, extra) {
      var c = ch(lv); if (!c) return null;
      var body = [], tag = story.sceneTag(lv); if (tag) body.push(el('span', 'scenetag', tag + ' · ' + lv.area + ' · ' + lv.age + ' лет'));
      if (c.letter) { var q = el('blockquote', 'letter'); q.append(el('small', null, '✉ ' + (data().frame.title || 'Письмо из будущего'))); q.append(el('span', null, c.letter)); body.push(q); }
      (c.intro || []).forEach(function (p) { body.push(p); });
      if (c.inner) body.push(el('em', 'inner', '💭 ' + c.inner));
      body.push('🎯 ' + lv.brief + (extra || ''));
      var rec = RTF.theory && RTF.theory.recommended && RTF.theory.recommended();
      var qs = RTF.questData && RTF.questData.chapters[lv.id];
      if (qs && qs.length) body.push('🗒️ Задания главы: ' + qs.map(function (x) { return x.text; }).join('; ') + '.');
      if (rec) body.push('📚 В журнале — статья к этой главе: «' + rec.title + '».');
      if (c.cast && c.cast.length) { var cast = el('div', 'castline'); c.cast.forEach(function (id) { var p = data().cast[id]; if (p) cast.append(el('span', 'chip2', p.icon + ' ' + p.name + ' · ' + p.role)); }); body.push(cast); }
      return { title: (lv.index + 1) + '. ' + lv.title, body: body, opts: { wide: true } };
    },
    outro: function (n, choice) { var lv = RTF.registry.levels[n], c = ch(lv); if (!c || !c.outro) return ''; return c.outro[choice == null ? 0 : choice] || c.outro[0] || ''; },
    talk: function (npcId) {
      var lv = S.level, c = ch(lv); if (!c || !c.talk || !c.talk[npcId]) return null;
      var m = /^([^:]+):\s*(.*)$/.exec(c.talk[npcId]); return m ? { name: m[1], text: m[2] } : { name: '', text: c.talk[npcId] };
    },
    cast: function (maxChapter) {
      var seen = {}, d = data(); RTF.registry.levels.forEach(function (lv, i) { if (i <= maxChapter) ((ch(lv) || {}).cast || []).forEach(function (id) { seen[id] = true; }); });
      return Object.keys(d.cast).filter(function (id) { return seen[id]; }).map(function (id) { return Object.assign({ id: id }, d.cast[id]); });
    },
    stats: function () {
      var l = S.life || RTF.save.data.life, th = J().theory, sk = RTF.skills ? RTF.skills.all() : {}, vals = Object.keys(sk).map(function (k) { return sk[k]; });
      return { drinks: l.exposures || 0, brain: l.brain, education: l.education, karma: l.karma, fitness: l.fitness, support: l.support, theory: Object.keys(th.passed).length,
        skills: vals.length ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length : 0 };
    },
    ending: function (st) { var list = data().epilogues || []; for (var i = 0; i < list.length; i++) { var ok = false; try { ok = list[i].when(st); } catch (e) {} if (ok) return list[i]; } return list[list.length - 1] || null; },
    diary: function () { var d = J().diary, out = []; Object.keys(d).sort(function (a, b) { return a - b; }).forEach(function (k) { out.push(Object.assign({ n: +k }, d[k])); }); return out; }
  };
  RTF.registerSystem('story', story);

  RTF.events.on('level:finish', function (ctx) {
    var c = ch(ctx.level); if (!c) return;
    var t = story.outro(ctx.n, S.choice); if (t) ctx.notes.push('📖 ' + t);
    if (c.reflect) ctx.notes.push('💭 Вопрос для размышления: ' + c.reflect + ' (ответ можно никому не показывать).');
    if (ctx.first && c.diary) { J().diary[ctx.n] = { text: c.diary, choice: S.choice, ts: Date.now() }; ctx.notes.push('📝 Запись в дневнике: «' + c.diary + '»'); }
  });
  RTF.events.on('level:finished', function (ctx) {
    if (ctx.n !== RTF.registry.levels.length - 1) return;
    var e = story.ending(story.stats()); if (!e) return;
    J().ending = e.id; RTF.save.persist();
    ctx.notes.push('🎬 Финал: ' + e.icon + ' ' + e.title); e.text.forEach(function (p) { ctx.notes.push(p); });
    var gm = RTF.mind && RTF.mind.state().goal, gd = gm && RTF.dilemmaData && RTF.dilemmaData.goals[gm]; if (gd) ctx.notes.push('🎯 ' + gd.epilogue);
  });
  RTF.events.on('location:enter', function (l) {
    if (l && l.id === 'hanoi' && !J().stats.hanoi) { J().stats.hanoi = true; RTF.save.persist(); var d = data().dream; if (d && RTF.toast) RTF.toast(d.arrive, { icon: '🌴', kind: 'gold', title: 'Мечта сбылась', ms: 8000 }); }
  });
})();
