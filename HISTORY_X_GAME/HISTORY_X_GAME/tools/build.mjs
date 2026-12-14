#!/usr/bin/env node
/* Собирает взаимосвязанные HTML из общих модулей.
 * Игровые файлы не требуют сборки после генерации: это обычные классические
 * script-теги, поэтому тот же src/ работает на GitHub Pages и static hosting.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const check = args.includes('--check');
const listOnly = args.includes('--list');
const outArg = args.indexOf('--out');
const OUT = outArg >= 0 ? path.resolve(ROOT, args[outArg + 1]) : ROOT;
if (outArg >= 0 && !args[outArg + 1]) throw new Error('--out требует каталог');
if (check && outArg >= 0) throw new Error('--check проверяет канонические HTML корня; не сочетайте с --out');

const rel = p => path.relative(ROOT, p).split(path.sep).join('/');
const read = p => fs.readFileSync(p, 'utf8');
const filesUnder = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const p = path.join(dir, entry.name);
  return entry.isDirectory() ? filesUnder(p) : [p];
}).sort();

function sandbox() {
  const box = {
    console,
    URL,
    URLSearchParams,
    location: { href: 'https://build.invalid/', search: '' },
    localStorage: null,
  };
  box.window = box;
  box.globalThis = box;
  return vm.createContext(box);
}
function run(ctx, file) {
  vm.runInContext(read(file), ctx, { filename: rel(file) });
}
function manifestContext() {
  const ctx = sandbox();
  run(ctx, path.join(ROOT, 'src/runtime/sx.js'));
  return ctx;
}

const runtimeFile = path.join(ROOT, 'src/runtime/sx.js');
const storyFile = path.join(ROOT, 'src/content/story.js');
const engineFiles = filesUnder(path.join(ROOT, 'src/engine')).filter(f => f.endsWith('.js'));
const episodeFiles = filesUnder(path.join(ROOT, 'src/content/episodes')).filter(f => f.endsWith('.js'));
const levelFiles = filesUnder(path.join(ROOT, 'src/content/levels')).filter(f => f.endsWith('.js'));
const campaignFile = path.join(ROOT, 'src/content/campaign.js');
// «Двор-96»: логическое ядро + контент социальных сцен подключаются только в street-эпизоды.
const streetRuntime = path.join(ROOT, 'src/runtime/street.js');
const streetFiles = fs.existsSync(path.join(ROOT, 'src/content/street'))
  ? filesUnder(path.join(ROOT, 'src/content/street')).filter(f => f.endsWith('.js')) : [];

// Город (P3): логика SX.city (порядок важен) + данные локаций подключаются только в эпизоды kind:'city'.
const CITY_RUNTIME_ORDER = ['events.js', 'city.js', 'clock.js', 'world.js'];
const cityRuntimeDir = path.join(ROOT, 'src/runtime/city');
const cityRuntime = fs.existsSync(cityRuntimeDir)
  ? [...CITY_RUNTIME_ORDER.filter(n => fs.existsSync(path.join(cityRuntimeDir, n))),
     ...fs.readdirSync(cityRuntimeDir).filter(n => n.endsWith('.js') && !CITY_RUNTIME_ORDER.includes(n)).sort()]
      .map(n => path.join(cityRuntimeDir, n)) : [];
const cityContentDir = path.join(ROOT, 'src/content/city');
// порядок: districts → neighborhoods → locations/** (по именам)
const cityContent = fs.existsSync(cityContentDir)
  ? filesUnder(cityContentDir).filter(f => f.endsWith('.js'))
      .sort((a, b) => {
        const rank = f => /districts\.js$/.test(f) ? 0 : /neighborhoods\.js$/.test(f) ? 1 : 2;
        return rank(a) - rank(b) || a.localeCompare(b);
      }) : [];

// Загружаем каждый level-модуль отдельно, чтобы связать id и физический файл.
// Так новые уровни автоматически попадают в нужный HTML без правок сборщика.
const levelFileById = new Map();
const allCtx = manifestContext();
for (const file of levelFiles) {
  const before = new Set(allCtx.SX.levels.ids());
  run(allCtx, file);
  for (const id of allCtx.SX.levels.ids()) {
    if (!before.has(id)) {
      if (levelFileById.has(id)) throw new Error('Дубликат уровня: ' + id);
      levelFileById.set(id, file);
    }
  }
}

// Для проверки глав street-уровней загружаем ядро и контент в отдельный контекст.
const streetCtx = manifestContext();
if (fs.existsSync(streetRuntime)) { run(streetCtx, streetRuntime); streetFiles.forEach(f => run(streetCtx, f)); }

// Для проверки city-уровней загружаем логику и данные города в отдельный контекст.
const cityCtx = manifestContext();
let cityErrors = [];
if (cityRuntime.length) {
  cityRuntime.forEach(f => run(cityCtx, f));
  cityContent.forEach(f => run(cityCtx, f));
  cityErrors = cityCtx.SX.city.validate();
}

const episodes = [];
for (const file of episodeFiles) {
  const ctx = manifestContext();
  run(ctx, file);
  const ep = ctx.SX.currentEpisode();
  if (!ep || !ep.id) throw new Error('Эпизод не зарегистрирован: ' + rel(file));
  episodes.push({ def: ep, file });
}
episodes.sort((a, b) => a.def.id === 'main' ? -1 : b.def.id === 'main' ? 1 : a.def.id.localeCompare(b.def.id));
const episodeById = new Map(episodes.map(e => [e.def.id, e]));

const campaignCtx = manifestContext();
episodeFiles.forEach(f => run(campaignCtx, f));
run(campaignCtx, campaignFile);
const campaign = campaignCtx.SX.campaign();
if (!campaign) throw new Error('Нет src/content/campaign.js');

function validate() {
  const errors = [];
  const assert = (ok, message) => { if (!ok) errors.push(message); };
  for (const id of campaign.episodes) assert(episodeById.has(id), 'Граф: нет эпизода ' + id);
  for (const { def } of episodes) {
    assert(def.dev || campaign.episodes.includes(def.id), 'Эпизод отсутствует в графе: ' + def.id);
    assert(!def.dev || !campaign.episodes.includes(def.id), def.id + ': dev-эпизод не должен быть в графе (уберите dev:true при включении в кампанию)');
    for (const levelId of def.levels) assert(levelFileById.has(levelId), def.id + ': нет модуля ' + levelId);
    assert(def.levels.length > 0, def.id + ': пустой список уровней');
    if (def.complete) {
      for (const choice of def.complete.choices || []) {
        assert(!choice.episode || episodeById.has(choice.episode), def.id + ': неизвестный переход ' + choice.episode);
      }
    }
  }
  for (const edge of campaign.edges || []) {
    assert(episodeById.has(edge.from), 'Ребро от неизвестного ' + edge.from);
    assert(episodeById.has(edge.to), 'Ребро к неизвестному ' + edge.to);
  }
  for (const m of cityErrors) errors.push('Город: ' + m);
  const main = episodeById.get('main');
  assert(main && main.def.levels.length >= 11, 'Основная линия не должна терять исходные 11 уровней');
  const first = allCtx.SX.levels.get('main-01');
  if (first) {
    const gap = first.grounds[1][0] - first.grounds[0][1];
    assert(gap === 12, 'Регрессия opening: первый разрыв должен остаться 12 px, сейчас ' + gap);
    assert(first.spawns[0].holdUntil === 760, 'Регрессия opening: первый противник должен ждать разрыв');
  }
  for (const [id, file] of levelFileById) {
    const level = allCtx.SX.levels.get(id);
    if (level.kind === 'city') {
      const loc = cityCtx.SX.city && cityCtx.SX.city.location(level.location);
      assert(loc, id + ': нет локации города ' + level.location);
      assert(loc && loc.entries && loc.entries[level.entry || loc.start], id + ': нет входа ' + level.entry);
      continue;
    }
    if (level.kind === 'street') {
      const sx = streetCtx.SX.street;
      assert(sx && sx.data.chapters[level.chapter], id + ': нет главы ' + level.chapter);
      continue;
    }
    assert(level.width >= 640, id + ': слишком маленькая ширина');
    assert(Array.isArray(level.grounds) && level.grounds.length, id + ': нет grounds[]');
    for (const g of level.grounds || []) {
      assert(g[0] >= 0 && g[1] > g[0] && g[1] <= level.width, id + ': неверный ground ' + JSON.stringify(g));
    }
    assert(level.boss && level.boss.x < level.width, id + ': хранитель вне уровня');
    assert(level.boss && level.boss.hp > 0, id + ': некорректный hp хранителя');
    if (!file) errors.push(id + ': нет файла');
  }
  if (errors.length) throw new Error('Проверка контента не пройдена:\n - ' + errors.join('\n - '));
  return { episodes: episodes.length, levels: levelFileById.size, edges: (campaign.edges || []).length };
}
const stats = validate();

function scriptTag(src) {
  return '<script src="' + src.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"></script>';
}
function inlineConfig(root, episodeId) {
  return '<script>window.SX_ROOT=' + JSON.stringify(root) + ';window.SX_EPISODE_ID=' + JSON.stringify(episodeId) + ';</script>';
}
function commonScripts(prefix) {
  const list = [
    'src/runtime/sx.js',
    rel(storyFile),
    'src/content/heroes.js',
    ...episodeFiles.map(rel),
    rel(campaignFile),
  ];
  return list.map(p => scriptTag(prefix + p)).join('\n');
}

function gameHtml(ep) {
  const depth = ep.url.split('/').length - 1;
  const prefix = depth ? '../'.repeat(depth) : './';
  const neededLevels = [...new Set(ep.levels.map(id => {
    const levelFile = levelFileById.get(id);
    if (!levelFile) throw new Error(ep.id + ': не найден ' + id);
    return rel(levelFile);
  }))];
  const streetScripts = (ep.kind === 'street' || ep.kind === 'city') ? [rel(streetRuntime), ...streetFiles.map(rel)] : [];
  const cityScripts = ep.kind === 'city' ? [...cityRuntime.map(rel), ...cityContent.map(rel)] : [];
  const scripts = [
    commonScripts(prefix),
    ...streetScripts.map(p => scriptTag(prefix + p)),
    ...cityScripts.map(p => scriptTag(prefix + p)),
    ...neededLevels.map(p => scriptTag(prefix + p)),
    ...engineFiles.map(p => scriptTag(prefix + rel(p))),
  ].join('\n');
  const shell = read(path.join(ROOT, 'src/shell/game.html'));
  const html = shell
    .replace('<!--__TITLE__-->', (ep.shortTitle ? ep.shortTitle + ' · ' : '') + 'Сюжет Икс')
    .replace('<!--__HUB__-->', prefix + 'episodes/index.html')
    .replace('<!--__CONFIG__-->', inlineConfig(prefix, ep.id))
    .replace('<!--__SCRIPTS__-->', scripts);
  if (html.includes('<!--__')) throw new Error('Незаполненный placeholder в ' + ep.url);
  return html;
}

function hubHtml() {
  const root = '../';
  const scripts = [commonScripts(root), scriptTag(root + 'src/hub/hub.js')].join('\n');
  const html = read(path.join(ROOT, 'src/shell/hub.html'))
    .replaceAll('<!--__ROOT__-->', root)
    .replace('<!--__CONFIG__-->', inlineConfig(root, 'main'))
    .replace('<!--__SCRIPTS__-->', scripts);
  if (html.includes('<!--__')) throw new Error('Незаполненный placeholder в hub');
  return html;
}

const outputs = new Map();
for (const { def, file } of episodes) {
  if (def.url.includes('..') || path.isAbsolute(def.url)) throw new Error('Небезопасный URL: ' + def.url);
  outputs.set(def.url, gameHtml(def));
}
outputs.set('episodes/index.html', hubHtml());

if (listOnly) {
  console.log(JSON.stringify({ stats, pages: [...outputs.keys()] }, null, 2));
  process.exit(0);
}

function copyTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name), b = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(a, b);
    else fs.copyFileSync(a, b);
  }
}

if (OUT !== ROOT) {
  fs.rmSync(OUT, { recursive: true, force: true });
  copyTree(path.join(ROOT, 'src'), path.join(OUT, 'src'));
  fs.copyFileSync(path.join(ROOT, '.nojekyll'), path.join(OUT, '.nojekyll'));
}

let drift = 0;
for (const [name, content] of outputs) {
  const target = path.join(OUT, name);
  if (check) {
    if (!fs.existsSync(target) || read(target) !== content) {
      console.error('НЕ СИНХРОНИЗИРОВАНО: ' + name + ' — запусти node tools/build.mjs');
      drift++;
    }
  } else {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
}
if (check) {
  if (drift) process.exit(1);
  console.log('OK: ' + outputs.size + ' HTML синхронизированы · ' + stats.episodes + ' эпизода · ' + stats.levels + ' уровней · ' + stats.edges + ' швов');
} else {
  console.log('OK: ' + outputs.size + ' HTML → ' + rel(OUT) + ' · ' + stats.episodes + ' эпизода · ' + stats.levels + ' уровней · ' + stats.edges + ' швов');
  for (const name of outputs.keys()) console.log('  ' + name);
}
