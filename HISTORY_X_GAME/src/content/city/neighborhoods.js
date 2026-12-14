// Микрорайоны и местности. Реальные пока не вводятся (список — CITY_ROADMAP §6.4, «К ПРОВЕРКЕ»).
// Для среза VS-1 — только композитный квартал (cred «Р»): типовой, без реальных домов и людей (D-15).
SX.city.define('neighborhood', { id: 'vs1-composite', name: 'Квартал у трамвайной линии (композит)', district: 'zasviyazhsky',
  cred: 'Р', geoRef: 'vs1-kamyshinskaya-composite',
  note: 'Типовая застройка Засвияжья; не копия конкретного квартала. Ориентир географии — docs/CITY_GEO.md.' });
