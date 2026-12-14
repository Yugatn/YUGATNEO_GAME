// Город (P3): вход в вертикальный срез VS-1. kind:'city' — геометрии run-and-gun нет;
// сцена собирается из локации SX.city (src/content/city/locations/*).
SX.levels.register('city96-01', {
  kind: 'city', location: 'vs1-street', entry: 'west', theme: 'city', width: 640, grounds: [[0, 640, 11]],
  name: 'УЛИЦА У ТРАМВАЙНОЙ ЛИНИИ', sub: 'ЗАСВИЯЖЬЕ · 1996 · ВЕРТИКАЛЬНЫЙ СРЕЗ',
  objective: 'ПОХОДИ ПО УЛИЦЕ. ЗАГЛЯНИ ВО ДВОР. ПОСМОТРИ, КАК МЕНЯЕТСЯ СВЕТ.',
  tip: 'СТРЕЛКИ — ХОДЬБА · Z — ДЕЙСТВИЕ · T — ПРОПУСТИТЬ ЧАС · ESC — МЕНЮ',
});
