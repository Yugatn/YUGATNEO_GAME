#!/usr/bin/env node
/* Генератор «Руководства для педагога и родителя» → teacher.html (в корне проекта).
 * Запуск:  node tools/make-teacher-guide.js
 * Берёт данные из js/content/* и js/packs/ulyanovsk.js, личных данных не использует. После изменения текстов сюжета или
 * теории запустите заново и закоммитьте обновлённый teacher.html. */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
global.window = {}; global.RTF = {}; window.RTF = RTF;
['story-data', 'story-extra', 'theory-data', 'theory-psych', 'dilemma-data'].forEach(f => require(path.join(root, 'js/content', f + '.js')));
const levels = fs.readFileSync(path.join(root, 'js/packs/ulyanovsk.js'), 'utf8').split('\n').filter(l => /^\s*\{"id"/.test(l)).map(l => JSON.parse(l.trim().replace(/,$/, '')));
const D = RTF.dilemmaData, SD = RTF.storyData, TA = RTF.theoryData.articles;
const VERSION = (/RTF\.VERSION = '([^']+)'/.exec(fs.readFileSync(path.join(root, 'js/loader.js'), 'utf8')) || [])[1] || '';
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const PRACTICE = { norm: ['refusal'], fomo: ['refusal'], mock: ['refusal', 'calm'], rush: ['refusal', 'thoughts'], reward: ['refusal'], crutch: ['calm', 'thoughts'], provoke: ['calm', 'refusal'], self: ['thoughts', 'calm'] };
const GAMES = { refusal: '🙅 Тренажёр отказа', thoughts: '🕸️ Мысли-ловушки', calm: '🫁 Дыхание 4–6' };

let chapters = '';
levels.forEach((lv, i) => {
  const s = SD.chapters[lv.id] || {}, d = D.chapters[lv.id] || {}, t = D.tactics[d.tactic] || {}, ev = lv.event || {};
  const arts = TA.filter(a => a.unlock === i);
  chapters += `<section class="ch"><h3>${i + 1}. ${esc(lv.title)} <small>· ${lv.age} лет · ${esc(lv.area)}</small></h3>
<p><b>Ситуация.</b> ${esc(ev.text || lv.brief)}</p>
${d.line ? `<p><b>Кто и как давит.</b> ${esc(d.who)}: «${esc(d.line)}» — приём ${esc(t.name || '')}. <i>${esc(t.how || '')}</i></p>` : ''}
${t.counter ? `<p><b>Чем можно ответить.</b> ${esc(t.counter)}</p>` : ''}
<p><b>Варианты в игре.</b> Спокойный отказ; своё предложение («${esc(d.alt || '')}»); обращение за поддержкой («${esc(d.allyLine || '')}»); рискованный вариант — с честными последствиями.</p>
<p><b>Внутренний голос героя.</b> <i>${esc(s.inner || '')}</i></p>
<p class="q"><b>Вопросы для разговора.</b></p>
<ol><li>Что чувствует герой? Где это чувство можно «найти» в теле?</li><li>Какой приём давления использован? Встречалось ли тебе похожее (не обязательно рассказывать личное)?</li><li>Какие ещё варианты ответа, кроме показанных, можно придумать?</li><li>${esc(s.reflect || '')}</li></ol>
${arts.length ? `<p><b>Статьи в игре:</b> ${arts.map(a => a.icon + ' ' + esc(a.title)).join('; ')}.</p>` : ''}
<p><b>Практика в клубе:</b> ${(PRACTICE[d.tactic] || ['calm']).map(g => GAMES[g]).join(', ')}.</p></section>\n`;
});

const tactics = Object.keys(D.tactics).map(k => `<tr><td>${D.tactics[k].icon || ''} ${esc(D.tactics[k].name)}</td><td>${esc(D.tactics[k].how)}</td><td>${esc(D.tactics[k].counter)}</td></tr>`).join('');

const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Руководство для педагога и родителя — Право на будущее</title>
<style>
body{font:16px/1.55 system-ui,sans-serif;max-width:860px;margin:0 auto;padding:18px;color:#1d2a22;background:#fbfdfb}
h1{font-size:28px;margin:.2em 0}h2{margin-top:1.6em;border-bottom:2px solid #8af4a5;padding-bottom:4px}h3{margin:.2em 0}small{color:#5a6b61;font-weight:400}
.box{background:#eef8f1;border:1px solid #b9dcc4;border-radius:10px;padding:10px 14px;margin:12px 0}.warn{background:#fff6e5;border-color:#ecc67a}
.ch{border:1px solid #cfe3d6;border-radius:10px;padding:8px 16px;margin:14px 0;background:#fff;break-inside:avoid}
table{border-collapse:collapse;width:100%;font-size:14px}td,th{border:1px solid #cfe3d6;padding:6px 8px;vertical-align:top;text-align:left}th{background:#eef8f1}
a{color:#1b6b3a}.top{display:flex;gap:12px;flex-wrap:wrap;font-size:14px}
@media print{body{max-width:none;font-size:12pt}.top{display:none}}
</style></head><body>
<div class="top"><a href="index.html">← К игре</a><a href="#plan">План урока</a><a href="#tactics">Приёмы давления</a><a href="#chapters">Главы</a><a href="javascript:print()">🖨 Печать</a></div>
<h1>Руководство для педагога и родителя</h1>
<p>Игра «Право на будущее», версия ${esc(VERSION)}. Учебный тренажёр жизненных навыков для подростков: распознать давление, назвать чувство, выбрать действие, попросить о поддержке. Игра <b>не лечит и не диагностирует</b>; в ней нет «правильной кнопки» — каждый выбор показывает свои последствия.</p>
<div class="box warn"><b>Правила безопасного разговора.</b> Не требуйте личных историй: достаточно обсуждать героя. Не оценивайте и не стыдите; ответы «не знаю» и молчание допустимы. Не обещайте тайну там, где речь о безопасности ребёнка. Если подросток рассказывает о насилии, самоповреждении, зависимости или мыслях о смерти — не оставляйте его одного и привлеките специалиста.<br><b>Детский телефон доверия: 8-800-2000-122</b> (бесплатно, по России). Экстренные службы: <b>112</b>.</div>

<h2>Как устроена игра</h2>
<ul>
<li><b>17 глав</b> от 12 до 32 лет: в каждой — ситуация давления или внутреннего «голоса потом».</li>
<li><b>Сцена выбора:</b> назвать чувство → распознать приём давления → выбрать (отказ, своё предложение, союзник, риск) → увидеть последствия → составить план «если — то» → поставить цель.</li>
<li><b>Пауза 🫁</b> (клавиша B): дыхание 4–6, заземление 5-4-3-2-1, СТОП.</li>
<li><b>Журнал:</b> задания, навыки, ${TA.length} статей с тестами, «Повторение», «Мой путь» (подросток сам решает, показывать ли отчёт взрослому), настройки доступности.</li>
<li><b>Игровой клуб:</b> 16 мини-игр; три из них — про отказ, «мысли-ловушки» и дыхание.</li>
<li>Данные хранятся только в браузере устройства; ничего не отправляется на сервер.</li>
</ul>

<h2 id="plan">План занятия (45 минут)</h2>
<ol>
<li><b>5 мин.</b> Знакомство с правилами разговора (см. выше). Один человек играет, остальные смотрят на экран или играют парами.</li>
<li><b>15 мин.</b> Глава по выбору: пройти до сцены выбора. Остановиться на шаге «назови чувство» и спросить класс.</li>
<li><b>10 мин.</b> Обсуждение по вопросам главы (ниже). Составить общий план «если — то» для приёма давления.</li>
<li><b>10 мин.</b> Практика: «Тренажёр отказа» или «Дыхание 4–6» (по очереди или парами).</li>
<li><b>5 мин.</b> Итог: что я возьму себе; к кому можно обратиться за помощью; телефон доверия.</li>
</ol>
<p><b>Для домашнего чтения.</b> Родителям: играйте вместе с подростком, спрашивайте «что ты выбрал бы и почему?», а не «почему ты так сделал?». Хвалите попытки, а не только результат.</p>

<h2 id="tactics">Приёмы давления, которые встречаются в игре</h2>
<table><tr><th>Приём</th><th>Как выглядит</th><th>Чем ответить</th></tr>${tactics}</table>

<h2 id="chapters">Главы и вопросы для обсуждения</h2>
${chapters}
<h2>Опора на исследования</h2>
<p>Приёмы основаны на общедоступных подходах: аффективная маркировка (называние эмоции), «намерения реализации» («если — то»), навыки отказа и ассертивность, дыхание с удлинённым выдохом, когнитивно-поведенческие техники (мысли-ловушки), практика извлечения знаний из памяти. Подробности и ограничения — в документе <code>docs/PSYCHOLOGY.md</code> проекта. Игра — образовательная и не заменяет помощь специалиста.</p>
<p><small>Файл создан автоматически: <code>node tools/make-teacher-guide.js</code>. Проект открытый, лицензия MIT.</small></p>
</body></html>`;
fs.writeFileSync(path.join(root, 'teacher.html'), html);
console.log('teacher.html: ' + html.length + ' байт, глав: ' + levels.length);
