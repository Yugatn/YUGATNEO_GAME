// Город «Сюжет Икс · Ульяновск 16-bit» (P3, технический эпизод). Не входит в граф кампании (dev:true):
// открывается по прямой ссылке episodes/city96/index.html. Добавление в граф и хаб — отдельный шаг (A-10).
SX.registerEpisode({
  id: 'city96',
  title: 'ГОРОД · УЛЬЯНОВСК-96',
  shortTitle: 'ГОРОД-96',
  reality: 'R-96 · ВЕРТИКАЛЬНЫЙ СРЕЗ',
  summary: 'Технический срез городской игры: улица в Засвияжье, двор, время суток. Эпизод в разработке, в граф кампании пока не включён.',
  url: 'episodes/city96/index.html',
  kind: 'city',
  dev: true,
  accent: '#ffb35a',
  intro: false,
  levels: ['city96-01'],
  memories: false,
  complete: { title: 'СРЕЗ ПРОЙДЕН', text: 'Технический эпизод.', choices: [{ label: 'ВЕРНУТЬСЯ К КАРТЕ', hub: true }] },
});
