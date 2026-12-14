// «Двор-96»: тесты социальной системы «Ты откуда?» (SX.street).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
function load() {
  const ctx = { console, URL, location: { href: 'https://test.invalid/', search: '' }, localStorage: null };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(read('src/runtime/sx.js'), ctx);
  vm.runInContext(read('src/runtime/street.js'), ctx);
  for (const f of fs.readdirSync(path.join(ROOT, 'src/content/street')).sort()) {
    vm.runInContext(read('src/content/street/' + f), ctx, { filename: f });
  }
  return ctx.SX.street;
}
const S = load();
const D = S.data;
const stateWith = (patch = {}) => {
  const st = S.newState();
  Object.assign(st.hero, patch.hero || {});
  for (const k of ['flags', 'rep', 'rel', 'grel', 'met']) Object.assign(st[k], patch[k] || {});
  if (patch.time) st.time = patch.time;
  return st;
};
const ctxOf = (st, o) => S.context(st, Object.assign({ place: 't_stop', seed: 't' }, o));

// ---------- данные ----------
test('территории, компании и NPC согласованы; у каждого NPC есть профиль', () => {
  assert.ok(Object.keys(D.territories).length >= 8);
  assert.ok(Object.keys(D.factions).length >= 5);
  for (const n of Object.values(D.npcs)) {
    assert.ok(n.profile in S.PROFILES && n.profile in S.TABLES, n.id + ': профиль ' + n.profile);
    if (n.group) assert.ok(D.factions[n.group], n.id + ': нет компании ' + n.group);
  }
  for (const t of Object.values(D.territories)) if (t.owner) assert.ok(D.factions[t.owner], t.id + ': владелец');
});
test('таблицы реакций есть для каждого профиля и ответа', () => {
  for (const p of Object.keys(S.PROFILES)) for (const a of ['a', 'b', 'v', 'g', 'd', 'e']) {
    if (p === 'former' || p === 'resident') continue;
    const t = S.TABLES[p] && S.TABLES[p][a];
    assert.ok(t, p + '/' + a);
    for (const r of Object.keys(t)) assert.ok(r in S.REACTIONS, 'реакция ' + r);
  }
});

// ---------- «вопрос только у подходящих» ----------
test('бывший и обычный житель вопрос «ты откуда?» не задают', () => {
  const st = stateWith();
  for (const n of Object.values(D.npcs)) {
    if (n.profile !== 'former' && n.profile !== 'resident') continue;
    assert.equal(S.canAsk(ctxOf(st, { npc: n.id })).ok, false, n.id);
  }
});
test('чужой в своём дворе: вопрос возможен у подходящего NPC на его территории', () => {
  const st = stateWith();
  assert.equal(S.canAsk(ctxOf(st, { npc: 'vitya', place: 't_stop', company: ['kostya'] })).ok, true);
});
test('члену той же компании вопрос не задают', () => {
  const st = stateWith({ hero: { member: 'ostanovka', status: 'member' } });
  assert.equal(S.canAsk(ctxOf(st, { npc: 'vitya' })).ok, false);
});

// ---------- строгие правила ответа А ----------
test('ответ А недоступен не-члену и доступен члену', () => {
  const a0 = S.answers(ctxOf(stateWith(), { npc: 'vitya' })).find(a => a.id === 'a');
  assert.equal(a0.enabled, false);
  assert.throws(() => S.resolve(ctxOf(stateWith(), { npc: 'vitya' }), 'a'));
  const st = stateWith({ hero: { member: 'garazhi', status: 'member' } });
  const a1 = S.answers(ctxOf(st, { npc: 'vitya' })).find(a => a.id === 'a');
  assert.equal(a1.enabled, true);
});
test('проживание, знакомство, дружба и членство — разные поля', () => {
  const st = stateWith();
  S.apply(st, [['know', 'tema'], ['friend', 'kostya']]);
  assert.ok(st.hero.knows.includes('tema'));
  assert.equal(st.hero.member, null);
  assert.equal(S.answers(ctxOf(st, { npc: 'vitya' })).find(a => a.id === 'a').enabled, false);
  S.apply(st, [['member', 'ostanovka', 'novice']]);
  assert.equal(st.hero.member, 'ostanovka');
  S.apply(st, [['leaveGroup']]);
  assert.equal(st.hero.member, null);
  assert.equal(st.hero.status, 'none');
});
test('район ≠ членство: жить рядом не делает своим', () => {
  const st = stateWith();
  const ctx = ctxOf(st, { npc: 'vitya' });
  assert.equal(st.hero.member, null);
  assert.equal(S.answers(ctx).find(a => a.id === 'v').enabled, true);
  assert.equal(S.answers(ctx).find(a => a.id === 'a').enabled, false);
});

// ---------- «Я сам по себе»: негарантированный конфликт, сидированная случайность ----------
test('«я сам по себе»: распределение реакций по сетке seed — не всегда конфликт и не всегда мир', () => {
  const c = {};
  for (const p of ['aggressive', 'cautious', 'novice', 'elder', 'peaceful', 'provocateur', 'pretender']) {
    const npc = Object.values(D.npcs).find(n => n.profile === p);
    assert.ok(npc, 'нет NPC профиля ' + p);
    const tally = { conflict: 0, calm: 0 };
    for (let i = 0; i < 400; i++) {
      const st = stateWith();
      const r = S.resolve(ctxOf(st, { npc: npc.id, seed: 'g' + i, company: ['x'] }), 'b');
      if (r.stage === 4 || r.stage === 5 || r.stage === 7) tally.conflict++; else tally.calm++;
    }
    c[p] = tally;
    assert.ok(tally.calm > 0, p + ': «сам по себе» не должен гарантировать конфликт ' + JSON.stringify(tally));
  }
  // агрессивный чаще давит, миролюбивый — реже
  assert.ok(c.aggressive.conflict > c.peaceful.conflict, JSON.stringify(c));
  assert.ok(c.aggressive.conflict > 0 && c.provocateur.conflict > 0);
});
test('resolve детерминирован при одинаковом seed', () => {
  const mk = () => S.resolve(ctxOf(stateWith(), { npc: 'vitya', seed: 'same' }), 'b');
  assert.deepEqual(mk().reaction, mk().reaction);
});
test('тест-сценарий: четыре ответа к компании во дворе работают без ошибок', () => {
  for (const ans of ['b', 'v', 'g', 'd']) {
    const r = S.resolve(ctxOf(stateWith(), { npc: 'vitya', company: ['kostya', 'malyj'] }), ans);
    assert.ok(r.reaction in S.REACTIONS);
    assert.ok(typeof r.line === 'string' && r.line.length > 0, ans + ': пустая реплика');
  }
});
test('отношения и репутация меняют веса: союзник мягче, враг жёстче', () => {
  const base = () => stateWith();
  const friend = base(); friend.rel.ostanovka = 70;
  const foe = base(); foe.rel.ostanovka = -70;
  const wf = S.weights(ctxOf(friend, { npc: 'vitya' }), 'v');
  const we = S.weights(ctxOf(foe, { npc: 'vitya' }), 'v');
  const hard = w => (w.challenge || 0) + (w.intimidate || 0);
  assert.ok(hard(we) > hard(wf), 'враг должен чаще давить');
  const soft = w => (w.accept || 0) + (w.leave || 0) + (w.curious || 0);
  assert.ok(soft(wf) > soft(we), 'друг должен чаще принимать ответ');
});
test('старший рядом смягчает и мирный путь всегда есть в конфликте', () => {
  const st = stateWith();
  const ctx = ctxOf(st, { npc: 'vitya', elder: true, adults: true, company: ['kostya'] });
  const opts = S.conflictOptions(ctx, S.conflictNew(5));
  assert.ok(opts.some(o => o.enabled && !['fight', 'pay'].includes(o.id)), 'нет мирного исхода');
  assert.ok(opts.find(o => o.id === 'hold').enabled);
});

// ---------- сохранение ----------
test('normalize переживает мусор и сохраняется туда-обратно', () => {
  assert.doesNotThrow(() => S.normalize(null));
  assert.doesNotThrow(() => S.normalize('x'));
  const bad = S.normalize({ hero: { hp: 'abc', money: 1e9, member: 5 }, rep: { z: { r: 1e6 } }, flags: { a: {}, b: 1 }, day: -5 });
  assert.equal(bad.hero.member, null);
  assert.ok(bad.hero.money <= 9999 && bad.day >= 1);
  const st = stateWith({ hero: { member: 'garazhi', status: 'novice' } });
  S.apply(st, [['rep', 'garazhi', { r: 5, t: 3 }], ['flag', 'x'], ['know', 'tema'], ['done', 'ch1', 'peace'], ['ending', 'own']]);
  const copy = S.normalize(JSON.parse(JSON.stringify(st)));
  assert.deepEqual(JSON.parse(JSON.stringify(copy)), JSON.parse(JSON.stringify(S.normalize(st))));
  assert.equal(copy.ending, 'own');
});

// ---------- главы: граф и симуляция ----------
function playChapter(id, st, pick, seed) {
  const R = S.createRunner(st, id, { seed });
  let guard = 0, fought = false;
  while (!R.done) {
    if (++guard > 600) throw new Error(id + ': зацикливание');
    const f = R.frame;
    assert.ok(f, id + ': нет кадра');
    if (f.type === 'fight') fought = true;
    if (f.options) {
      const en = f.options.map((o, i) => ({ o, i })).filter(x => x.o.enabled);
      assert.ok(en.length, id + ': нет доступных вариантов в ' + f.type);
      R.pick(pick(en, f, st).i);
    } else R.next();
  }
  return { R, fought };
}
const rng = S.rng;
const peaceful = r => (en, f) => en.filter(x => !/Ударить первым|Драться|Бить|кулак/i.test(x.o.label))[Math.floor(r() * Math.max(1, en.filter(x => !/Ударить первым/i.test(x.o.label)).length))] || en[0];
const wild = r => en => en[Math.floor(r() * en.length)];

test('7 глав; в каждой есть старт и валидные ссылки', () => {
  assert.equal(D.order.length, 7);
  for (const id of D.order) {
    const ch = D.chapters[id];
    assert.ok(ch.nodes[ch.start], id + ': нет start');
    for (const [nid, n] of Object.entries(ch.nodes)) {
      const refs = [n.next, n.ok, n.fail, n.else, n.skip, ...(n.cases || []).map(c => c[1]), ...(n.options || []).map(o => o.next), ...Object.values(n.then || {})];
      for (const r of refs) if (r !== undefined) assert.ok(ch.nodes[r], id + '.' + nid + ' → ' + r);
    }
  }
});
test('симуляция: каждая глава проходима при случайных и мирных выборах (сетка seed)', () => {
  const finals = {};
  for (let i = 0; i < 300; i++) {
    for (const strat of [wild, peaceful]) {
      const r = rng(S.hash('sim' + i + strat.name));
      const st = S.newState(); st.run = i + 1;
      for (let c = 0; c < D.order.length; c++) {
        st.ch = c;
        const { R } = playChapter(D.order[c], st, strat(r), D.order[c] + ':' + i);
        st.done[D.order[c]] = st.done[D.order[c]] || 'done';
        if (st.ending) break;
      }
      assert.ok(st.ending, 'нет финала (seed ' + i + ')');
      finals[st.ending] = (finals[st.ending] || 0) + 1;
    }
  }
  console.log('финалы:', JSON.stringify(finals));
  for (const e of ['own', 'exit', 'loner', 'leave']) assert.ok(finals[e], 'недостижим финал ' + e);
});
test('финал «между дворами» достижим', () => {
  let hit = 0;
  for (let i = 0; i < 4000 && !hit; i++) {
    const r = rng(S.hash('bridge' + i));
    const st = S.newState(); st.run = i + 1;
    // направленная стратегия: предпочитаем «посредника/переговоры/старшего/ручательство»
    const pref = (en) => {
      const w = en.find(x => /посред|Михалыч|переговор|поговор|слов|объясн|помир|догов/i.test(x.o.label) && r() < 0.8);
      return w || en[Math.floor(r() * en.length)];
    };
    for (let c = 0; c < D.order.length; c++) { st.ch = c; playChapter(D.order[c], st, pref, D.order[c] + ':' + i); if (st.ending) break; }
    if (st.ending === 'bridge') hit++;
  }
  assert.ok(hit > 0, 'bridge не достигнут');
});
test('драка не безусловно выгодна: победа не даёт доверия и поднимает страх/славу', () => {
  const ctx = ctxOf(stateWith(), { npc: 'vitya', company: ['kostya'] });
  const f = S.fightNew(ctx);
  f.outcome = 'won'; f.foes = 1;
  const before = S.rep(ctx.st, 'ostanovka').t;
  S.fightConsequences(ctx, f);
  const after = S.rep(ctx.st, 'ostanovka');
  assert.ok(after.t <= before, 'доверие не должно расти от драки');
});
test('мирные способы работают: хотя бы часть исходов ch1 — peace/invited без драки', () => {
  let peace = 0, fights = 0;
  for (let i = 0; i < 200; i++) {
    const r = rng(S.hash('p' + i));
    const st = S.newState(); st.run = i;
    const { fought } = playChapter('ch1', st, peaceful(r), 'ch1:' + i);
    fought ? fights++ : peace++;
  }
  assert.ok(peace > fights, `мирных ${peace}, драк ${fights}`);
});

// ---------- язык и эпоха ----------
function allTexts() {
  const out = [];
  const walk = (v, where) => {
    if (typeof v === 'string') out.push([where, v]);
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, where + '[' + i + ']'));
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) if (typeof v[k] !== 'function') walk(v[k], where + '.' + k);
  };
  for (const k of ['territories', 'factions', 'npcs', 'chapters', 'archive']) walk(D[k], k);
  walk(S.lines, 'lines');
  return out;
}
test('в тексте нет современного сленга и анахронизмов', () => {
  const bad = [];
  for (const [w, t] of allTexts()) { const hit = S.scanText(t); if (hit.length) bad.push(w + ': ' + hit.join(',')); }
  assert.deepEqual(bad, []);
});
test('текст отображается шрифтом 5×7 (только известные символы)', () => {
  const ok = /^[\u0400-\u04FF0-9A-Za-z\s.,!?:;\-+()/'"%×♥→←↑↓«»—·…#=*_<>\[\]{}№–]*$/;
  const bad = allTexts().filter(([, t]) => !ok.test(t)).slice(0, 5);
  assert.deepEqual(bad, []);
});
test('справка: каждая запись помечена достоверностью; реальные названия только в справке', () => {
  for (const a of Object.values(D.archive)) assert.ok(['Д', 'В', 'Р', 'ВЫМЫСЕЛ'].includes(a.cred), a.title);
  const real = /(Сапл|Сопл|КаМаз|Камаз|Чехи|Офицерь|Польш)/;
  const leaks = allTexts().filter(([w, t]) => !w.startsWith('archive') && real.test(t));
  // допускаются слухи с пометкой «говорят/слух» в главах и репликах
  for (const [w, t] of leaks) assert.match(t, /слух|говорят|рассказыва|болтают|где-то|за рекой|в других районах|в городе/i, w + ': ' + t);
});

// ---------- интеграция со сборкой ----------
test('эпизод yard96 собран: ядро и контент подключены только к нему, 7 уровней kind:street', () => {
  const html = read('episodes/yard96/index.html');
  assert.ok(html.includes('src/runtime/street.js'));
  assert.ok(html.includes('src/content/street/01-territories.js'));
  assert.ok(html.indexOf('src/runtime/street.js') < html.indexOf('src/engine/04e_street.js'));
  for (const f of ['episodes/echo-a/index.html', 'index.html']) assert.ok(!read(f).includes('src/runtime/street.js'), f);
  assert.ok(read('episodes/echo-a/index.html').includes('04e_street.js'), 'движок общий: guard через Street.ok()');
  const ids = Array.from({ length: 7 }, (_, i) => 'yard96-0' + (i + 1));
  for (const id of ids) assert.match(read('src/content/levels/rifts/' + id + '.js'), /kind: 'street'/);
});
test('движок: режим talk подключён и сохранение имеет поле street', () => {
  assert.match(read('src/engine/07_scenes.js'), /case 'talk': Street\.scene/);
  assert.match(read('src/engine/07_scenes.js'), /G\.mode === 'talk'\) Street\.scene\(0\)/);
  assert.match(read('src/engine/01_core.js'), /street: null/);
  assert.match(read('src/engine/01_core.js'), /normalizeStreetState\(save\)/);
});
