// Четыре административных района Ульяновска (источники — docs/CITY_ROADMAP.md §6.2: W1, W2).
// Район ≠ микрорайон ≠ историческая местность: микрорайоны и местности — в neighborhoods.js.
// Здесь только то, что нужно движку; подробные паспорта районов (высотность, палитра) — P4.
SX.city.define('district', { id: 'leninsky', name: 'Ленинский', real: true, cred: 'Д', src: ['W1', 'W2'], bank: 'right', tram: true,
  note: 'исторический центр и «Север»' });
SX.city.define('district', { id: 'zasviyazhsky', name: 'Засвияжский', real: true, cred: 'Д', src: ['W1', 'W2'], bank: 'right', tram: true,
  note: 'западная часть; Засвияжское трамвайное депо (1967)' });
SX.city.define('district', { id: 'zheleznodorozhny', name: 'Железнодорожный', real: true, cred: 'Д', src: ['W1', 'W2'], bank: 'right', tram: true,
  note: 'южная часть' });
SX.city.define('district', { id: 'zavolzhsky', name: 'Заволжский', real: true, cred: 'Д', src: ['W1', 'W2'], bank: 'left', tram: false,
  note: 'левобережье; трамвая нет (D-08), в 1996 — Императорский мост 1916, Президентского моста ещё нет' });
