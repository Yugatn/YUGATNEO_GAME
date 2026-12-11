/* Хаб не загружает игровой движок: только манифесты, граф и сохранение. */
(function () {
  'use strict';

  const campaign = SX.campaign();
  if (!campaign) throw new Error('Не зарегистрирован граф кампании');
  const save = SX.readSave() || {};
  const episodes = save.episodes && typeof save.episodes === 'object' ? save.episodes : {};
  const branches = save.branches && typeof save.branches === 'object' ? save.branches : {};
  const byId = id => SX.getEpisode(id);
  const titleOf = id => (byId(id) && byId(id).title) || id;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function episodeCard(id, index) {
    const ep = byId(id);
    if (!ep) return null;
    const available = SX.isEpisodeAvailable(id);
    const done = !!(episodes[id] && episodes[id].completed);
    const card = el('article', 'card' + (available ? '' : ' locked'));
    card.style.setProperty('--accent', ep.accent || (index === 0 ? '#7dff8e' : index === 1 ? '#ff8ad8' : '#a9c8ff'));

    const top = el('div', 'cardTop');
    top.append(el('span', '', 'HTML // ' + String(index + 1).padStart(2, '0')));
    top.append(el('span', 'badge', done ? 'ПРОЙДЕНО' : available ? 'ДОСТУПНО' : 'ШОВ ЗАКРЫТ'));
    card.append(top);
    card.append(el('h3', '', ep.title));
    card.append(el('div', 'reality', ep.reality || ep.id));
    card.append(el('p', 'summary', ep.summary || ''));
    const meta = el('div', 'meta');
    meta.append(el('span', '', 'УРОВНЕЙ: ' + ep.levels.length));
    meta.append(el('span', '', 'ID: ' + ep.id));
    card.append(meta);

    const link = el('a', 'enter', available ? 'ВОЙТИ В РЕАЛЬНОСТЬ →' : 'НУЖЕН ВЫБОР В ПРЕДЫДУЩЕЙ ВЕТВИ');
    if (available) {
      const url = SX.episodeUrl(id);
      url.searchParams.set('from', 'hub');
      link.href = url.href;
    } else link.setAttribute('aria-disabled', 'true');
    card.append(link);
    return card;
  }

  const grid = document.getElementById('episodes');
  campaign.episodes.forEach((id, index) => {
    const card = episodeCard(id, index);
    if (card) grid.append(card);
  });

  const edgesRoot = document.getElementById('edges');
  SX.campaignEdges().forEach(edge => {
    const open = SX.conditionMet(edge.when);
    const row = el('div', 'edge ' + (edge.kind || '') + (open ? ' open' : ''));
    const from = el('div', 'from');
    from.append(el('b', '', titleOf(edge.from)));
    from.append(el('small', '', edge.from));
    const arrow = el('div', 'arrow');
    arrow.append(el('i', '', edge.kind === 'return' ? '↺' : '→'));
    arrow.append(el('span', 'kind', edge.kind || 'link'));
    const to = el('div', 'to');
    to.append(el('b', '', titleOf(edge.to)));
    to.append(el('small', '', edge.to));
    row.append(from, arrow, to);
    const condition = el('div', 'condition' + (open ? ' met' : ''));
    const state = edge.when
      ? (open ? 'ШОВ ОТКРЫТ · ' : 'УСЛОВИЕ · ') + edge.when.key + '=' + edge.when.value
      : 'ОТКРЫТЫЙ ШОВ';
    condition.textContent = edge.label + ' // ' + state;
    row.append(condition);
    edgesRoot.append(row);
  });

  const doneCount = campaign.episodes.filter(id => episodes[id] && episodes[id].completed).length;
  const cured = (typeof SX.isCuredSave === 'function')
    ? SX.isCuredSave(save)
    : save.matrixCured === true && save.warsEnded === true;
  const active = [
    cured ? 'МАТРИЦА ИСЦЕЛЕНА · ВСЕ ВОЙНЫ ПРЕКРАЩЕНЫ' : '',
    branches.echoA === 'opened' ? 'ЭХО-А УСЛЫШАНО' : '',
    branches.bridge === 'linked' ? 'ВЕТВИ СВЯЗАНЫ' : '',
    branches.merged === 'linked' ? 'ПАМЯТЬ ВЕРНУЛАСЬ В R-00' : '',
  ].filter(Boolean);
  document.getElementById('saveStatus').textContent =
    'ПОЛЕ: ' + doneCount + '/' + campaign.episodes.length + ' ЭПИЗОДОВ' +
    (active.length ? ' · ' + active.join(' · ') : ' · ЧИСТЫЙ ЦИКЛ');
})();
