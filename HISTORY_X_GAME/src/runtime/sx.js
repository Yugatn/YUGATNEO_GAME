/* СЮЖЕТ ИКС · общий runtime эпизодов.
 * Классические script-теги, а не ES-modules: игра работает на GitHub Pages,
 * обычном static hosting и при локальном HTTP-сервере без сборщика.
 * Каждый HTML подключает этот файл и только нужные ему content-модули.
 */
(function (global) {
  'use strict';

  const SX = global.SX = global.SX || {};
  const levelDefs = new Map();
  const episodeDefs = new Map();
  let campaignDef = null;

  SX.VERSION = '2.0.0';
  SX.SAVE_SCHEMA = 2;
  SX.SAVE_KEY = 'syuzhet_x_v1';
  SX.normalizeHeroId = function (value) { return value === 'brotsky' ? 'brotsky' : 'yugatn'; };

  function object(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  }

  SX.levels = {
    register(id, def) {
      if (!id || !def || typeof def !== 'object') throw new Error('SX.levels.register: нужен id и объект уровня');
      if (levelDefs.has(id)) throw new Error('Уровень уже зарегистрирован: ' + id);
      levelDefs.set(id, Object.assign({}, def, { id }));
      return id;
    },
    has: id => levelDefs.has(id),
    get: id => levelDefs.get(id),
    ids: () => Array.from(levelDefs.keys()),
  };

  SX.registerEpisode = function (def) {
    if (!def || !def.id || !Array.isArray(def.levels) || !def.levels.length) {
      throw new Error('SX.registerEpisode: нужны id и непустой levels[]');
    }
    if (episodeDefs.has(def.id)) throw new Error('Эпизод уже зарегистрирован: ' + def.id);
    if (!def.url || /^(?:[a-z]+:)?\/\//i.test(def.url) || def.url.startsWith('/')) {
      throw new Error('URL эпизода должен быть относительным путём от корня сайта: ' + def.id);
    }
    episodeDefs.set(def.id, def);
    return def.id;
  };

  SX.getEpisode = id => episodeDefs.get(id) || null;
  SX.episodeIds = () => Array.from(episodeDefs.keys());
  SX.currentEpisode = function () {
    return episodeDefs.get(global.SX_EPISODE_ID) || episodeDefs.get('main') ||
      episodeDefs.values().next().value || null;
  };

  SX.resolveLevels = function (ids) {
    const ep = SX.currentEpisode();
    const list = ids || (ep && ep.levels) || [];
    return list.map(id => {
      const def = levelDefs.get(id);
      if (!def) throw new Error('Эпизод ' + (ep && ep.id) + ': не найден уровень ' + id);
      return def;
    });
  };

  SX.registerCampaign = function (def) {
    if (!def || !def.id || !Array.isArray(def.episodes) || !def.episodes.length) {
      throw new Error('SX.registerCampaign: нужны id и episodes[]');
    }
    campaignDef = def;
    return def.id;
  };
  SX.campaign = () => campaignDef;
  SX.campaignEdges = () => (campaignDef && campaignDef.edges) || [];

  // Пути в манифестах задаются от корня сайта: index.html,
  // episodes/echo-a/index.html. SX_ROOT — относительный путь к корню
  // из текущего HTML (для episodes/*/* это ../../).
  SX.resolveUrl = function (path) {
    const base = new URL(global.SX_ROOT || './', global.location.href);
    return new URL(path, base);
  };
  SX.episodeUrl = function (id) {
    const ep = episodeDefs.get(id);
    if (!ep || !ep.url) throw new Error('Нет URL эпизода: ' + id);
    return SX.resolveUrl(ep.url);
  };
  SX.hubUrl = function () { return SX.resolveUrl('episodes/index.html'); };

  // В игровых HTML движок объявляет const save и writeSave(). В хабе движок
  // не загружается, поэтому читаем тот же версионируемый снимок напрямую.
  SX.readSave = function () {
    try {
      const raw = global.localStorage && global.localStorage.getItem(SX.SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch (e) { return null; }
  };
  SX.savedState = function () {
    if (typeof save !== 'undefined' && save) return save;
    return SX.readSave() || {};
  };
  // Единое чтение канона исцеления для движка и хаба. Старые мирные финалы
  // считаются исцелением: в новой версии мир без внедрённого Закона невозможен.
  SX.isCuredSave = function (value) {
    const s = object(value);
    return s.lawInstalled === true || s.matrixCured === true || s.warsEnded === true ||
      s.peace === true || s.trueEnding === true || s.liberated === true;
  };

  // Движок объявляет const save и writeSave() позже. Эти функции вызываются
  // только во время игры, поэтому безопасно обращаются к общему сохранению.
  SX.persist = function (mutate) {
    if (typeof save === 'undefined' || !save) return false;
    mutate(save);
    if (typeof writeSave === 'function') writeSave();
    return true;
  };

  SX.markEpisodeComplete = function (id, result) {
    const epId = id || (SX.currentEpisode() && SX.currentEpisode().id);
    if (!epId) return;
    SX.persist(s => {
      if (!s.episodes || typeof s.episodes !== 'object' || Array.isArray(s.episodes)) s.episodes = {};
      s.episodes[epId] = Object.assign({}, object(s.episodes[epId]), {
        completed: true,
        at: Date.now(),
        cycle: s.cycle || 1,
      }, object(result));
      s.lastEpisode = epId;
    });
  };

  SX.setBranch = function (key, value) {
    if (!key) return;
    SX.persist(s => {
      if (!s.branches || typeof s.branches !== 'object' || Array.isArray(s.branches)) s.branches = {};
      s.branches[key] = value;
    });
  };

  SX.getBranch = function (key, fallback) {
    const s = SX.savedState();
    const branches = object(s.branches);
    return branches[key] === undefined ? fallback : branches[key];
  };

  SX.isEpisodeComplete = function (id) {
    const s = SX.savedState();
    const episodes = object(s.episodes);
    return !!(episodes[id] && episodes[id].completed);
  };

  SX.conditionMet = function (condition) {
    if (!condition) return true;
    const actual = SX.getBranch(condition.key);
    if (Object.prototype.hasOwnProperty.call(condition, 'value')) return actual === condition.value;
    if (Object.prototype.hasOwnProperty.call(condition, 'not')) return actual !== condition.not;
    return actual !== undefined && actual !== null && actual !== false;
  };
  SX.isEpisodeAvailable = function (id) {
    const ep = episodeDefs.get(id);
    if (!ep) return false;
    if (ep.available === false) return false;
    return !ep.unlock || SX.conditionMet(ep.unlock) || SX.isEpisodeComplete(id);
  };

  SX.goToEpisode = function (id, options) {
    const opts = options || {};
    const ep = episodeDefs.get(id);
    if (!ep) throw new Error('Неизвестный эпизод: ' + id);
    if (opts.choice) SX.setBranch(opts.choice, opts.value);
    SX.persist(s => { s.lastEpisode = id; });
    const url = SX.episodeUrl(id);
    const current = SX.currentEpisode();
    if (current) url.searchParams.set('from', current.id);
    global.location.href = url.href;
  };

  SX.goToHub = function () {
    SX.persist(s => { s.lastEpisode = (SX.currentEpisode() || {}).id || s.lastEpisode; });
    global.location.href = SX.hubUrl().href;
  };
})(window);
