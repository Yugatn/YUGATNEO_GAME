/* Service worker: офлайн-кеш и установка как приложение.
   Стратегия: сеть прежде кэша — обновления доходят сразу,
   офлайн работает из кэша. */
const CACHE = 'pixel-pet-v17';
const FILES = [
  './', './index.html', './styles.css', './rooms.css', './skills.css', './birth.css',
  './strategy.css', './sleep.css', './meditation.css', './life.css', './growth.css',
  './food.css', './extras.css', './journal.css', './sidebar.css', './praise.css',
  './drawers.css', './dream.css',
  './rooms.js', './skills.js', './birth.js', './strategy.js', './sleep.js',
  './meditation.js', './life.js', './growth.js', './fitness.js', './career.js',
  './food.js', './clean.js', './netjob.js', './planner.js', './hints.js', './journal.js',
  './textbook.js', './panel.js', './praise.js', './drawers.js', './dream.js',
  './game.js', './app.js', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png',
  './core/pixel-core.css', './core/event-types.js', './core/event-bus.js',
  './core/module-api.js', './core/module-manager.js',
  './shared/module-protocol.js',
  './modules/games/tic-tac-toe/index.html', './modules/games/tic-tac-toe/ttt.js', './modules/games/tic-tac-toe/ttt.css',
  './modules/games/chess/index.html', './modules/games/chess/chess.js', './modules/games/chess/chess.css',
  './modules/games/chess/ai-worker.js', './modules/games/chess/vendor/chess.js', './modules/games/chess/vendor/chess-LICENSE.txt',
  './modules/games/checkers/index.html', './modules/games/checkers/checkers.js', './modules/games/checkers/checkers.css',
  './modules/games/checkers/checkers-rules.js', './modules/games/checkers/ai-worker.js',
  './modules/games/color-balls/index.html', './modules/games/color-balls/balls.js', './modules/games/color-balls/balls.css',
  './calendar-grid.js', './calendar-grid.css',
  './planner-ext.js', './backup.js',
  './planner-actions.js',
  './planner-schedule.js',
  './housing.js', './housing.css', './data/furniture.json',
  './family.js', './family.css',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // внешние ресурсы — как есть
  // сеть прежде кэша: свежая версия всегда побеждает
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() =>
      caches.match(e.request).then(hit => hit || caches.match('./index.html'))
    )
  );
});
