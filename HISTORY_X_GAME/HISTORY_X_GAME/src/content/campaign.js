// Граф кампании: узлы — самостоятельные HTML-эпизоды, рёбра — швы реальностей.
// unlock/when проверяются по save.branches; сами HTML остаются доступны для
// deep link и отладки, а хаб показывает, какие переходы открыты сюжетно.
SX.registerCampaign({
  id: 'syuzhet-x',
  title: 'СЮЖЕТ ИКС · ГРАФ РЕАЛЬНОСТЕЙ',
  start: 'main',
  episodes: ['main', 'echo-a', 'echo-b', 'echo-bridge', 'yard96'],
  edges: [
    { from: 'main', to: 'echo-a', label: 'Шов после финала · жизнь без ответа', kind: 'fork' },
    { from: 'main', to: 'echo-b', label: 'Соседний контур · жизнь с пультом', kind: 'parallel', when: { key: 'echoA', value: 'opened' } },
    { from: 'echo-a', to: 'echo-b', label: 'Услышать, а не заполнить тишину', kind: 'fork', when: { key: 'echoA', value: 'opened' } },
    { from: 'echo-b', to: 'echo-bridge', label: 'Согласие соединяет разные небеса', kind: 'merge', when: { key: 'bridge', value: 'linked' } },
    { from: 'main', to: 'yard96', label: 'Шов в 1996 · «Ты откуда?»', kind: 'fork' },
    { from: 'echo-bridge', to: 'main', label: 'Память связи возвращается в кампанию', kind: 'return', when: { key: 'merged', value: 'linked' } },
  ],
});
