// «Двор-96»: вымышленный микрорайон на стыке Железнодорожного и Засвияжского районов Ульяновска.
// Типы мест — типовые для города (пятиэтажки, панельки, остановка, рынок, школа, гаражи-«ракушки»,
// подвал-«качалка», железнодорожная тропа). Конкретные адреса и номера домов НЕ используются:
// точная привязка к реальным дворам проверяется отдельно (docs/STREET_HISTORY.md, раздел «География»).
SX.street.define({
  territories: [
    { id: 't_home', name: 'Свой подъезд', kind: 'yard', district: 'mkr', owner: null, bg: 'home',
      note: 'Пятый дом, второй подъезд. Жильё — не принадлежность.', cred: 'fiction' },
    { id: 't_stop', name: 'Двор у остановки', kind: 'stop', district: 'mkr', owner: 'ostanovka', bg: 'stop',
      note: 'Лавка, фонарь, трамвайное кольцо, пятиэтажки и две панельки.', cred: 'fiction' },
    { id: 't_market', name: 'Рынок у остановки', kind: 'market', district: 'mkr', owner: 'ostanovka', contested: ['garazhi'], bg: 'market',
      note: 'Палатки, ларьки, кассеты и картошка. Место делят.', cred: 'fiction' },
    { id: 't_school', name: 'Школьный двор', kind: 'school', district: 'mkr', owner: 'shkolnye', bg: 'school',
      note: 'За школой — забор, за забором — чужое.', cred: 'fiction' },
    { id: 't_cellar', name: 'Подвал-«качалка»', kind: 'cellar', district: 'mkr', owner: 'podval', bg: 'cellar',
      note: 'Подвал девятиэтажки: железо, зеркало, самодельные гири.', cred: 'fiction' },
    { id: 't_garages', name: 'Гаражи за путями', kind: 'garages', district: 'rails', owner: 'garazhi', bg: 'garages',
      note: 'Ряды «ракушек» вдоль железной дороги.', cred: 'fiction' },
    { id: 't_path', name: 'Тропа через пути', kind: 'path', district: 'rails', owner: null, shared: true, bg: 'path',
      note: 'Ничья земля: каждый проходит, и каждого видно.', cred: 'fiction' },
    { id: 't_novye', name: 'Новые дома', kind: 'yard', district: 'novye', owner: 'novye', bg: 'novye',
      note: 'Девятиэтажки на краю района: застройка середины 80-х.', cred: 'fiction' },
  ],
});
