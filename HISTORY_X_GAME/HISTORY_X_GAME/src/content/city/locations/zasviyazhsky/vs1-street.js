// VS-1 · улица у трамвайной линии (композит). Заглушка кодовой графики: форма и ритм,
// не финальный арт (визуальная библия — P4). Реальные адреса, магазины и люди не используются.
// Дорожки (lane): 0 — тротуар у домов, 1 — проезд, 2 — трамвайные пути, 3 — ближний тротуар (остановка, ларёк).
SX.city.define('location', {
  id: 'vs1-street', name: 'Улица у трамвайной линии', district: 'zasviyazhsky', neighborhood: 'vs1-composite',
  cred: 'Р', era: { from: 1993, to: 1998 }, geoRef: 'vs1-kamyshinskaya-composite',
  toVerify: ['этажность и серии домов вокруг (фото/OSM building:levels)', 'вид остановочного павильона и ларьков в 1996', 'есть ли высотка на дальнем плане'],
  size: { w: 1800, lanes: 4 },
  start: 'west', entries: { west: { x: 90, lane: 3 }, arch: { x: 280, lane: 1 } },
  scene: {
    skyline: [ // дальний план: силуэты (не интерактивны)
      { type: 'tower', x: 1180, w: 46, floors: 16, k: 0.25 },
      { type: 'block9', x: 380, w: 150, floors: 9, k: 0.25 },
      { type: 'block9', x: 1500, w: 170, floors: 9, k: 0.25 },
    ],
    facades: [ // средний план: фасады вдоль тротуара
      { type: 'block5', x: 40, w: 420, floors: 5, tone: 'panel' },
      { type: 'block5', x: 520, w: 380, floors: 5, tone: 'brick' },
      { type: 'block5', x: 960, w: 420, floors: 5, tone: 'panel' },
      { type: 'block5', x: 1440, w: 340, floors: 5, tone: 'brick' },
    ],
    trees: [150, 480, 940, 1400, 1700],
  },
  objects: [
    { id: 'kiosk', type: 'kiosk', x: 700, lane: 3, label: 'ЛАРЁК',
      action: { say: 'Ларёк. За стеклом — жвачка, батарейки, лимонад, кассеты. Торговля — позже (P7).' } },
    { id: 'stop', type: 'stop', x: 1260, lane: 3, label: 'ОСТАНОВКА',
      action: { say: 'Остановка. Трамвая пока не видно. Поездка — этап P10.' } },
    { id: 'bench', type: 'bench', x: 980, lane: 3, label: 'СКАМЕЙКА', action: { say: 'Скамейка. Можно посидеть, пока темнеет.' } },
    { id: 'door1', type: 'door', x: 300, lane: 0, label: 'ПОДЪЕЗД', action: { say: 'Подъезд. Дверь закрыта.' } },
    { id: 'door2', type: 'door', x: 1090, lane: 0, label: 'ПОДЪЕЗД', action: { say: 'Подъезд. Дверь на пружине.' } },
    { id: 'arch', type: 'arch', x: 210, lane: 0, label: 'АРКА ВО ДВОР' },
  ],
  exits: [
    { id: 'to-yard', at: { x: 210, lane: 0, w: 40, laneSpan: 1 }, to: { loc: 'vs1-yard', entry: 'arch' }, label: 'ВО ДВОР' },
  ],
  lights: [ // фонари (P6: свет); x, y — экранные, r — радиус, color — тёплый натрий
    { x: 200, y: 118, r: 70, color: '#ffb35a' }, { x: 560, y: 118, r: 70, color: '#ffb35a' },
    { x: 920, y: 118, r: 70, color: '#ffb35a' }, { x: 1280, y: 118, r: 70, color: '#ffb35a' },
    { x: 1640, y: 118, r: 70, color: '#ffb35a' },
  ],
  ambient: 'street', music: 'yard',
});
