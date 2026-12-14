// Город (P3): реестр SX.city, валидатор, время суток, переходы, save.city, достоверность и анахронизмы.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
// объекты из vm-контекста имеют другие прототипы → сравниваем структуру через JSON
const J = v => JSON.parse(JSON.stringify(v));
const same = (a, b, m) => assert.deepStrictEqual(J(a), J(b), m);
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

function runtime(withContent = true) {
  const ctx = { console, URL, location: { href: 'https://test.invalid/', search: '' }, localStorage: null };
  ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(read('src/runtime/sx.js'), ctx);
  for (const f of ['events', 'city', 'clock', 'world']) vm.runInContext(read('src/runtime/city/' + f + '.js'), ctx, { filename: f });
  if (withContent) {
    const files = walk(path.join(ROOT, 'src/content/city')).filter(f => f.endsWith('.js'));
    const rank = f => /districts\.js$/.test(f) ? 0 : /neighborhoods\.js$/.test(f) ? 1 : 2;
    files.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    for (const f of files) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
  }
  return ctx.SX.city;
}
const baseLoc = (o = {}) => Object.assign({
  id: 'x', name: 'Х', district: 'd', neighborhood: 'n', cred: 'Р', era: { from: 1990, to: 2000 },
  size: { w: 640, lanes: 3 }, start: 'a', entries: { a: { x: 10, lane: 0 } }, objects: [], exits: [],
}, o);
function tiny() {
  const C = runtime(false);
  C.define('district', { id: 'd', name: 'Д', cred: 'Р' });
  C.define('neighborhood', { id: 'n', name: 'Н', district: 'd', cred: 'Р' });
  return C;
}

test('данные города проходят валидатор; 4 района; срез VS-1 на месте', () => {
  const C = runtime();
  same(C.validate(), []);
  assert.equal(C.ids('district').length, 4);
  for (const id of ['leninsky', 'zasviyazhsky', 'zheleznodorozhny', 'zavolzhsky']) assert.ok(C.get('district', id), id);
  assert.ok(C.location('vs1-street') && C.location('vs1-yard'));
  assert.equal(C.get('district', 'zavolzhsky').tram, false, 'D-08: в Заволжье нет трамвая');
  assert.equal(C.get('district', 'zasviyazhsky').tram, true);
});

test('реальные районы имеют cred «Д» и источники; композитные — «Р»', () => {
  const C = runtime();
  for (const id of C.ids('district')) { const d = C.get('district', id); assert.equal(d.cred, 'Д'); assert.ok(d.src.length); assert.ok(d.real); }
  for (const id of C.ids('location')) assert.equal(C.location(id).cred, 'Р', id + ': композит');
  assert.equal(C.get('neighborhood', 'vs1-composite').cred, 'Р');
});

test('валидатор ловит: нет cred, «Д» без src, real без «Д», дубликаты, висячие ссылки, выход вне карты', () => {
  const C = tiny();
  C.define('location', baseLoc({ id: 'a', cred: undefined }));
  C.define('location', baseLoc({ id: 'b', cred: 'Д' }));
  C.define('location', baseLoc({ id: 'c', real: true }));
  C.define('location', baseLoc({ id: 'e', exits: [{ id: 'q', at: { x: 10, lane: 0 }, to: { loc: 'nope', entry: 'a' } }] }));
  C.define('location', baseLoc({ id: 'f', exits: [{ id: 'q', at: { x: 9999, lane: 0 }, to: { loc: 'a', entry: 'a' } }] }));
  C.define('location', baseLoc({ id: 'g', exits: [{ id: 'q', at: { x: 10, lane: 0 }, to: { loc: 'c', entry: 'zz' } }] }));
  const e = C.validate().join('\n');
  assert.match(e, /location\/a: cred/);
  assert.match(e, /location\/b: cred «Д» требует src/);
  assert.match(e, /location\/c: реальное имя/);
  assert.match(e, /несуществующую nope/);
  assert.match(e, /выход q вне локации/);
  assert.match(e, /нет входа zz/);
  assert.throws(() => C.define('location', baseLoc({ id: 'a' })), /дубликат/);
  assert.throws(() => C.define('road', { id: 'r' }), /неизвестный вид/);
});

test('анахронизмы (современные ТЦ, Президентский мост) запрещены в эпохе 1996, кроме era.modern', () => {
  const C = tiny();
  C.define('location', baseLoc({ id: 'a', name: 'У ТЦ Айсберг' }));
  C.define('location', baseLoc({ id: 'b', objects: [{ id: 'o', type: 'sign', x: 1, lane: 0, action: { say: 'Президентский мост виден вдали' } }] }));
  C.define('location', baseLoc({ id: 'm', name: 'ТЦ Аквамолл', era: { from: 2015, to: 2026, modern: true } }));
  const e = C.validate().join('\n');
  assert.match(e, /location\/a: анахронизм «Айсберг»/);
  assert.match(e, /location\/b: анахронизм «Президентский мост»/);
  assert.doesNotMatch(e, /location\/m/);
});

test('эпоха локации должна включать 1996', () => {
  const C = tiny();
  C.define('location', baseLoc({ id: 'a', era: { from: 2005, to: 2010 } }));
  assert.match(C.validate().join('\n'), /не включает 1996/);
});

test('запрет анахронизмов синхронен с geo-данными среза', () => {
  const C = runtime(false);
  const geo = JSON.parse(read('src/content/city/geo-zasviyazhye-slice.json'));
  same([...C.ANACHRONISMS].sort(), geo.anachronismBan.map(b => b.word).sort());
});

test('срез ссылается на существующую запись географии', () => {
  const C = runtime();
  const geo = JSON.parse(read('src/content/city/geo-zasviyazhye-slice.json'));
  for (const id of C.ids('location')) assert.equal(C.location(id).geoRef, geo.slice.id, id);
  assert.equal(C.get('neighborhood', 'vs1-composite').geoRef, geo.slice.id);
});

test('названия городских данных не содержат современных ТЦ и реальной школы как сцены', () => {
  const C = runtime();
  const all = JSON.stringify(C.data).toLowerCase();
  for (const w of C.ANACHRONISMS) assert.ok(!all.includes(w.toLowerCase()), w);
  assert.ok(!all.includes('школ'), 'D-15: реальная школа не используется как сцена');
  assert.ok(!all.includes('камышин'), 'D-15: реальный адрес не выводится в игровых текстах');
});

test('граф: все локации достижимы из старта, выходы взаимны', () => {
  const C = runtime();
  const reach = C.reachable('vs1-street');
  same([...reach].sort(), C.ids('location').sort());
  for (const id of C.ids('location')) for (const e of C.location(id).exits) {
    const back = C.location(e.to.loc).exits.some(x => x.to.loc === id);
    assert.ok(back, id + ' → ' + e.to.loc + ': нет обратного выхода');
  }
});

test('вход не попадает в зону выхода (нет петли «вошёл — сразу вышел»)', () => {
  const C = runtime();
  const st = C.newState();
  for (const id of C.ids('location')) for (const eid of Object.keys(C.location(id).entries)) {
    const e = C.location(id).entries[eid];
    assert.equal(C.world.exitAt(id, e.x, e.lane, st), null, id + '/' + eid + ': вход внутри зоны выхода');
  }
});

test('переход world.go: позиция, посещённое, события loc:enter/loc:exit/map:discover', () => {
  const C = runtime();
  const st = C.newState(), log = [];
  for (const ev of ['loc:enter', 'loc:exit', 'map:discover']) C.on(ev, p => log.push(ev + ':' + p.loc));
  C.world.go(st, 'vs1-street', 'west');
  same(st.pos, { loc: 'vs1-street', entry: 'west', x: 90, lane: 3 });
  C.world.go(st, 'vs1-yard', 'arch');
  C.world.go(st, 'vs1-street', 'arch');
  assert.ok(st.visited['vs1-yard'] && st.visited['vs1-street']);
  same(log, ['loc:enter:vs1-street', 'map:discover:vs1-street', 'loc:exit:vs1-street', 'loc:enter:vs1-yard', 'map:discover:vs1-yard', 'loc:exit:vs1-yard', 'loc:enter:vs1-street']);
  assert.throws(() => C.world.go(st, 'nope', 'a'), /нет локации/);
  assert.throws(() => C.world.go(st, 'vs1-street', 'nope'), /нет входа/);
});

test('exitAt / nearObject работают по зонам и дорожкам', () => {
  const C = runtime(), st = C.newState();
  const e = C.world.exitAt('vs1-street', 210, 0, st);
  assert.equal(e && e.id, 'to-yard');
  assert.equal(C.world.exitAt('vs1-street', 700, 3, st), null);
  assert.equal(C.world.nearObject('vs1-street', 700, 3, st, 22).id, 'kiosk');
  assert.equal(C.world.nearObject('vs1-street', 400, 3, st, 22), null);
});

test('условия when: фаза суток, флаги, посещённое', () => {
  const C = runtime(), st = C.newState();
  st.clock.min = 23 * 60;
  assert.equal(C.when({ phase: ['night'] }, st), true);
  assert.equal(C.when({ phase: 'day' }, st), false);
  st.flags.k = true;
  assert.equal(C.when({ flag: 'k' }, st), true);
  assert.equal(C.when({ notFlag: 'k' }, st), false);
  assert.equal(C.when({ visited: 'vs1-yard' }, st), false);
  assert.equal(C.when(null, st), true);
});

test('часы: фазы по границам, форматирование, переход через полночь, событие time:phase', () => {
  const C = runtime(), K = C.clock;
  const cases = [[5 * 60 + 59, 'night'], [6 * 60, 'morning'], [10 * 60 + 59, 'morning'], [11 * 60, 'day'], [17 * 60 - 1, 'day'], [17 * 60, 'evening'], [22 * 60 - 1, 'evening'], [22 * 60, 'night'], [0, 'night']];
  for (const [m, p] of cases) assert.equal(K.phaseOf(m), p, m + '');
  assert.equal(K.fmt(0), '00:00'); assert.equal(K.fmt(1019.9), '16:59'); assert.equal(K.fmt(-1), '23:59');
  const st = C.newState(), seen = [];
  C.on('time:phase', p => seen.push(p.from + '>' + p.to));
  st.clock.min = 21 * 60 + 59;
  K.advance(st, 2);
  same(seen, ['evening>night']);
  st.clock.min = 23 * 60 + 50; K.advance(st, 20);
  assert.equal(st.clock.day, 2); assert.ok(Math.abs(st.clock.min - 10) < 1e-9);
  const t0 = C.newState(); K.tick(t0, 3); assert.ok(Math.abs(t0.clock.min - (17 * 60 + 2)) < 1e-9, '3 с = 2 игровые минуты');
});

test('освещённость: монотонна на закате, ночью 0, днём 1, всегда в [0,1]', () => {
  const K = runtime(false).clock;
  assert.equal(K.daylight(0), 0); assert.equal(K.daylight(12 * 60), 1); assert.equal(K.daylight(23 * 60), 0);
  let prev = 2;
  for (let m = 16 * 60 + 30; m <= 22 * 60; m += 5) { const d = K.daylight(m); assert.ok(d >= 0 && d <= 1); assert.ok(d <= prev + 1e-12, 'закат: ' + m); prev = d; }
  for (let m = -100; m < 3000; m += 17) { const d = K.daylight(m); assert.ok(d >= 0 && d <= 1); }
});

test('шина событий: порядок, отписка, ошибки обработчиков не ломают остальных', () => {
  const C = runtime(false); const out = [];
  const off = C.on('x', p => out.push('a' + p));
  C.on('x', () => { throw new Error('boom'); });
  C.on('x', p => out.push('c' + p));
  C.emit('x', 1);
  off(); C.emit('x', 2);
  same(out, ['a1', 'c1', 'c2']);
  assert.equal(C.errors.length, 2);
  assert.equal(C.emit('нет-подписчиков'), 0);
  assert.throws(() => C.on('x', null), /обработчик/);
});

test('save.city: пустое/мусор → значения по умолчанию; идемпотентность; ограничения', () => {
  const C = runtime(false);
  const def = C.newState();
  for (const bad of [undefined, null, 0, 'x', [], 5, { pos: 'x', clock: [], flags: 7 }]) same(C.normalize(bad), def, JSON.stringify(bad));
  assert.equal(def.v, 1); assert.equal(def.clock.min, 17 * 60); assert.equal(def.tram, null);
  const messy = C.normalize({
    pos: { loc: 'vs1-street', entry: 'west', x: 1e9, lane: 99 },
    clock: { day: -5, min: 1500.5 }, weather: { seed: -7.9 },
    visited: { a: 1, b: 0, 'плохой id!': 1 }, flags: { ok: true, n: 5, s: 'x'.repeat(200), bad: {}, 'a b': 1 },
    loc: { z: { taken: { a: 1 } }, 'q?': {} }, tram: { route: 'r', stop: 's', dir: 5, t: -3 }, evil: 1,
  });
  assert.equal(messy.pos.x, 20000); assert.equal(messy.pos.lane, 9);
  assert.equal(messy.clock.day, 1); assert.ok(Math.abs(messy.clock.min - 60.5) < 1e-9);
  assert.ok(messy.weather.seed >= 1);
  same(Object.keys(messy.visited), ['a']);
  same(Object.keys(messy.flags).sort(), ['n', 'ok', 's']);
  assert.equal(messy.flags.s.length, 64);
  same(Object.keys(messy.loc), ['z']);
  same(messy.tram, { route: 'r', stop: 's', dir: 1, t: 0 });
  assert.equal(messy.evil, undefined);
  same(C.normalize(JSON.parse(JSON.stringify(messy))), messy);
  same(C.clone(messy), messy);
});

test('save.city: ключи прототипа не загрязняют объекты', () => {
  const C = runtime(false);
  const raw = JSON.parse('{"flags":{"__proto__":{"x":1},"ok":1},"visited":{"__proto__":1,"constructor":1,"a":1},"loc":{"__proto__":{"evil":1},"z":{}},"pos":{"loc":"__proto__"}}');
  const s = C.normalize(raw);
  assert.equal({}.x, undefined);
  assert.ok(!Object.prototype.hasOwnProperty.call(s.flags, '__proto__') || Object.getPrototypeOf(s.flags) === Object.prototype);
  assert.equal(s.flags.ok, 1);
  assert.equal(s.loc.evil, undefined);
  same(Object.keys(s.loc), ['z']);
  same(Object.keys(s.visited), ['a']);
  assert.equal(s.pos.loc, null);
});

test('эпизод city96: dev, вне графа кампании; уровень ссылается на существующую локацию', () => {
  const ctx = { console, URL, location: { href: 'https://t.invalid/', search: '' }, localStorage: null };
  ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(read('src/runtime/sx.js'), ctx);
  vm.runInContext(read('src/content/episodes/city96.js'), ctx);
  vm.runInContext(read('src/content/levels/rifts/city96-01.js'), ctx);
  const ep = ctx.SX.getEpisode('city96'), lv = ctx.SX.levels.get('city96-01');
  assert.equal(ep.kind, 'city'); assert.equal(ep.dev, true); same(ep.levels, ['city96-01']);
  assert.equal(lv.kind, 'city');
  const C = runtime();
  assert.ok(C.location(lv.location).entries[lv.entry]);
  assert.ok(!read('src/content/campaign.js').includes('city96'), 'A-10: в граф — отдельным шагом');
});

test('engine 04f_city.js: синтаксис и ключевые точки врезки на месте', () => {
  const src = read('src/engine/04f_city.js');
  new vm.Script(src, { filename: '04f_city.js' });
  assert.match(read('src/engine/07_scenes.js'), /kind === 'city' && typeof City !== 'undefined'/);
  assert.match(read('src/engine/07_scenes.js'), /case 'city': City\.update\(dt\)/);
  assert.match(read('src/engine/07_scenes.js'), /G\.mode === 'city'\) City\.draw\(\)/);
  assert.match(read('src/engine/01_core.js'), /city: null/);
  assert.match(read('src/engine/01_core.js'), /normalizeCityState\(save\)/);
});
