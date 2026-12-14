// VS-1 · двор (композит). Заглушка. Не связан с «Двор-96» и не привязан к реальной школе/двору (D-15):
// социальный слой «Ты откуда?» сюда подключается только как вымышленный двор, отдельным решением.
// Дорожки: 0 — у подъездов, 1 — двор, 2 — у гаражей.
SX.city.define('location', {
  id: 'vs1-yard', name: 'Двор', district: 'zasviyazhsky', neighborhood: 'vs1-composite',
  cred: 'Р', era: { from: 1993, to: 1998 }, geoRef: 'vs1-kamyshinskaya-composite',
  toVerify: ['дворовый инвентарь 1996 (качели, турник, песочница, лавки)', 'гаражи-«ракушки» и их расположение'],
  size: { w: 960, lanes: 3 },
  start: 'arch', entries: { arch: { x: 140, lane: 1 } },
  scene: {
    skyline: [ { type: 'block9', x: 520, w: 160, floors: 9, k: 0.25 } ],
    facades: [
      { type: 'block5', x: 0, w: 380, floors: 5, tone: 'panel' },
      { type: 'block5', x: 440, w: 400, floors: 5, tone: 'brick' },
    ],
    trees: [420, 860],
  },
  objects: [
    { id: 'swing', type: 'swing', x: 360, lane: 1, label: 'КАЧЕЛИ', action: { say: 'Качели. Цепи скрипят на ветру.' } },
    { id: 'sandbox', type: 'sandbox', x: 520, lane: 1, label: 'ПЕСОЧНИЦА', action: { say: 'Песочница. Кто-то оставил ведёрко.' } },
    { id: 'bench', type: 'bench', x: 680, lane: 0, label: 'ЛАВКА', action: { say: 'Лавка у подъезда.' } },
    { id: 'garages', type: 'garages', x: 820, lane: 2, label: 'ГАРАЖИ', action: { say: 'Гаражи. Замки, ржавые ворота.' } },
    { id: 'arch', type: 'arch', x: 70, lane: 0, label: 'АРКА НА УЛИЦУ' },
  ],
  exits: [
    { id: 'to-street', at: { x: 70, lane: 0, w: 40, laneSpan: 1 }, to: { loc: 'vs1-street', entry: 'arch' }, label: 'НА УЛИЦУ' },
  ],
  lights: [ { x: 300, y: 118, r: 60, color: '#ffb35a' }, { x: 760, y: 118, r: 60, color: '#ffb35a' } ],
  ambient: 'yard', music: 'yard',
});
