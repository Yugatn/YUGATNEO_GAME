/* =========================================================
   ПИТОМЕЦ — Telegram Mini App (тамагочи)
   Пиксельный рендерер, уход, распорядок дня, рост, одежда
   ========================================================= */

const SAVE_KEY = 'tama_pet_v1';
const HOUR = 3600000;
const MINUTE = 60000;

/* ---------------- ПАЛИТРА ---------------- */
const PALETTE = [
  '#8ce38c', '#5bbf5b', '#6bc7ff', '#3d8fdb', '#c9a0ff', '#8b5cf6',
  '#ff9ecd', '#ff6b9d', '#ffd166', '#ffb347', '#ff8a65', '#f4f4f4',
  '#c7d2fe', '#8a5a34', '#2b2b3d', '#7ce3d8'
];

/* ---------------- ВИДЫ ПИТОМЦЕВ ---------------- */
const SPECIES = [
  { id: 'blob',  name: 'Слизень' },
  { id: 'cat',   name: 'Кот' },
  { id: 'dog',   name: 'Пёс' },
  { id: 'bunny', name: 'Заяц' },
  { id: 'dragon',name: 'Дракон' },
  { id: 'frog',  name: 'Жабка' },
  { id: 'bird',  name: 'Птенец' },
];

const EYES = [
  { id: 'open',  name: 'Круглые' },
  { id: 'sleepy',name: 'Сонные' },
  { id: 'star',  name: 'Звёзды' },
  { id: 'dot',   name: 'Точки' },
];

/* ---------------- ЭТАПЫ РОСТА ---------------- */
const STAGES = [
  { name: 'Малыш',     xp: 0,    age: 0,   emoji: '🥚' },
  { name: 'Ребёнок',   xp: 60,   age: 4,   emoji: '🐣' },
  { name: 'Подросток', xp: 170,  age: 20,  emoji: '🌱' },
  { name: 'Взрослый',  xp: 360,  age: 56,  emoji: '🌳' },
  { name: 'Мудрец',    xp: 660,  age: 130, emoji: '✨' },
  { name: 'Легенда',   xp: 1100, age: 260, emoji: '👑' },
  { name: 'Старость',  xp: 1600, age: 400, emoji: '🌙' },
];

/* ---------------- ОДЕЖДА ---------------- */
const SLOTS = [
  { id: 'hat',     name: 'Шляпа' },
  { id: 'shirt',   name: 'Верх' },
  { id: 'pants',   name: 'Низ' },
  { id: 'glasses', name: 'Очки' },
  { id: 'acc',     name: 'Аксессуар' },
];

const CLOTHES = [
  /* верх */
  { id: 'tee',     slot: 'shirt', name: 'Майка',        price: 0,   stage: 0, main: '#f4f4f4' },
  { id: 'hoodie',  slot: 'shirt', name: 'Худи',         price: 20,  stage: 0, main: '#ff6b9d' },
  { id: 'sweater', slot: 'shirt', name: 'Свитер',       price: 35,  stage: 1, main: '#7ce38b' },
  { id: 'robe',    slot: 'shirt', name: 'Мантия',       price: 70,  stage: 3, main: '#8b5cf6' },
  { id: 'space',   slot: 'shirt', name: 'Скафандр',     price: 110, stage: 4, main: '#6bc7ff' },
  /* низ */
  { id: 'shorts',  slot: 'pants', name: 'Шорты',        price: 0,   stage: 0, main: '#4b6cb7' },
  { id: 'jeans',   slot: 'pants', name: 'Джинсы',       price: 25,  stage: 0, main: '#2f4b8f' },
  { id: 'check',   slot: 'pants', name: 'Клетчатые',    price: 45,  stage: 2, main: '#c9542e' },
  { id: 'skirt',   slot: 'pants', name: 'Юбка',         price: 35,  stage: 1, main: '#ff9ecd' },
  /* шляпы */
  { id: 'cap',     slot: 'hat',   name: 'Кепка',        price: 15,  stage: 0, main: '#ff5252' },
  { id: 'beanie',  slot: 'hat',   name: 'Шапка',        price: 25,  stage: 1, main: '#7ce38b' },
  { id: 'witch',   slot: 'hat',   name: 'Шляпа',        price: 55,  stage: 2, main: '#5b21b6' },
  { id: 'crown',   slot: 'hat',   name: 'Корона',       price: 95,  stage: 4, main: '#ffd166' },
  /* очки */
  { id: 'glasses', slot: 'glasses', name: 'Очки',       price: 20,  stage: 1, main: '#2b2b3d' },
  { id: 'shades',  slot: 'glasses', name: 'Тёмные',     price: 40,  stage: 2, main: '#141420' },
  { id: 'monocle', slot: 'glasses', name: 'Монокль',    price: 60,  stage: 3, main: '#ffd166' },
  { id: 'round',   slot: 'glasses', name: 'Круглые',    price: 28,  stage: 3, main: '#d8c39a' },
  /* аксессуары */
  { id: 'scarf',   slot: 'acc',   name: 'Шарф',         price: 20,  stage: 0, main: '#ffb347' },
  { id: 'bow',     slot: 'acc',   name: 'Бабочка',      price: 30,  stage: 1, main: '#ffd166' },
  { id: 'backpack',slot: 'acc',   name: 'Рюкзак',       price: 45,  stage: 2, main: '#8a5a34' },
  { id: 'wings',   slot: 'acc',   name: 'Крылья',       price: 85,  stage: 3, main: '#bfe9ff' },
  { id: 'beard',   slot: 'acc',   name: 'Борода',       price: 30,  stage: 3, main: '#e8e8f0' },
  { id: 'mustache',slot: 'acc',   name: 'Усы',          price: 18,  stage: 2, main: '#c9a227' },
  { id: 'mat',     slot: 'acc',   name: 'Коврик для йоги', price: 25, stage: 1, main: '#7ce38b' },
  { id: 'track',   slot: 'shirt', name: 'Спортивка',    price: 22,  stage: 1, main: '#6b8cff' },
  { id: 'sportshorts', slot: 'pants', name: 'Спорт-шорты', price: 16, stage: 0, main: '#2f4b8f' },
];

/* ---------------- ЕДА ---------------- */
const FOODS = [
  { id: 'berry', name: 'Ягоды',   price: 5,  hunger: 18, mood: 2,  xp: 3 },
  { id: 'apple', name: 'Яблоко',  price: 7,  hunger: 22, mood: 3,  xp: 4 },
  { id: 'pie',   name: 'Пирожок', price: 12, hunger: 32, mood: 8,  xp: 6 },
  { id: 'fish',  name: 'Рыбка',   price: 16, hunger: 38, mood: 6,  xp: 8 },
  { id: 'soup',  name: 'Суп',     price: 20, hunger: 48, mood: 10, xp: 10 },
  { id: 'cake',  name: 'Тортик',  price: 28, hunger: 30, mood: 20, xp: 12, clean: -12 },
];

const FOOD_ICON = { berry: '🫐', apple: '🍎', pie: '🥧', fish: '🐟', soup: '🍲', cake: '🍰' };

/* ---------------- РАСПОРЯДОК ДНЯ ---------------- */
const ROUTINE = [
  { from: 0,    to: 7,    key: 'sleep',   label: 'Ночной сон',    wake: false },
  { from: 7,    to: 9.5,  key: 'morning', label: 'Просыпается, потягивается', wake: true },
  { from: 9.5,  to: 11,   key: 'breakfast', label: 'Завтрак и умывание', wake: true },
  { from: 11,   to: 13,   key: 'study',   label: 'Игры и учёба',  wake: true },
  { from: 13,   to: 15,   key: 'walk',    label: 'Прогулка',      wake: true },
  { from: 15,   to: 16.5, key: 'nap',     label: 'Тихий час',     wake: true },
  { from: 16.5, to: 19,   key: 'play',    label: 'Игры во дворе', wake: true },
  { from: 19,   to: 20.5, key: 'dinner',  label: 'Ужин',          wake: true },
  { from: 20.5, to: 21.5, key: 'wash',    label: 'Водные процедуры', wake: true },
  { from: 21.5, to: 24,   key: 'sleep',   label: 'Отбой',         wake: false },
];

const QUESTS = [
  { id: 'walk',  text: 'Погулять 3 раза',        need: 3, coins: 20, xp: 25 },
  { id: 'feed',  text: 'Покормить 4 раза',       need: 4, coins: 18, xp: 20 },
  { id: 'play',  text: 'Поиграть 3 раза',        need: 3, coins: 18, xp: 22 },
  { id: 'pet',   text: 'Погладить 5 раз',        need: 5, coins: 12, xp: 15 },
  { id: 'clean', text: 'Убрать 2 какашки',       need: 2, coins: 15, xp: 18 },
  { id: 'wash',  text: 'Помыть 2 раза',          need: 2, coins: 14, xp: 16 },
  { id: 'sleep', text: 'Уложить спать по режиму',need: 1, coins: 25, xp: 30 },
];

/* =========================================================
   ПИКСЕЛЬНЫЙ РЕНДЕРЕР
   ========================================================= */
function P(x, y, w, h, c) { return { x, y, w, h, c }; }

function dark(hex, k = 0.62) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k);
  const g = Math.round(((n >> 8) & 255) * k);
  const b = Math.round((n & 255) * k);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
function light(hex, k = 0.45) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) + (255 - ((n >> 16) & 255)) * k);
  const g = Math.round(((n >> 8) & 255) + (255 - ((n >> 8) & 255)) * k);
  const b = Math.round((n & 255) + (255 - (n & 255)) * k);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

function rectsToSvg(rects) {
  // группируем ТОЛЬКО подряд идущие прямоугольники одного цвета,
  // чтобы сохранить порядок наложения (z-order) спрайта
  let out = '';
  let i = 0;
  while (i < rects.length) {
    const color = rects[i].c;
    let d = '';
    while (i < rects.length && rects[i].c === color) {
      const r = rects[i];
      d += `M${r.x} ${r.y}h${r.w}v${r.h}h${-r.w}z`;
      i++;
    }
    out += `<path d="${d}" fill="${color}"/>`;
  }
  return out;
}

/* --- геометрия спрайта (viewBox 24x19) ---
   0..3  шляпы / уши
   4..11 голова (8 рядов)
   12..15 торс
   16..17 лапы
*/
const INK = '#191331';

function faceRects(pet, face, hideEyes) {
  const R = [];
  const eye = pet.eyes || 'open';
  const white = '#faf7ff';
  const f = face || 'idle';

  if (!hideEyes) {
    const closed = f === 'sleep' || f === 'yawn' || (eye === 'sleepy' && f !== 'happy' && f !== 'sad');
    if (f === 'love') {
      // глаза-сердечки
      R.push(P(8, 7, 1, 1, '#ff6b9d'), P(10, 7, 1, 1, '#ff6b9d'), P(9, 8, 1, 1, '#ff6b9d'));
      R.push(P(13, 7, 1, 1, '#ff6b9d'), P(15, 7, 1, 1, '#ff6b9d'), P(14, 8, 1, 1, '#ff6b9d'));
    }
    if (f === 'love') {
      // уже нарисовали
    } else if (closed) {
      R.push(P(8, 8, 3, 1, '#20203a'), P(13, 8, 3, 1, '#20203a'));
    } else if (f === 'bored') {
      R.push(P(8, 8, 3, 1, '#20203a'), P(13, 8, 3, 1, '#20203a')); // полуприкрытые
    } else if (f === 'sad') {
      R.push(P(7, 6, 5, 5, '#20203a'), P(12, 6, 5, 5, '#20203a'));
      R.push(P(8, 7, 3, 3, white), P(13, 7, 3, 3, white));
      R.push(P(9, 9, 2, 1, '#20203a'), P(14, 9, 2, 1, '#20203a'));
      R.push(P(8, 5, 3, 1, '#20203a'), P(13, 5, 3, 1, '#20203a'));
    } else if (f === 'happy') {
      R.push(P(8, 8, 1, 1, '#20203a'), P(9, 7, 1, 1, '#20203a'), P(10, 8, 1, 1, '#20203a'));
      R.push(P(13, 8, 1, 1, '#20203a'), P(14, 7, 1, 1, '#20203a'), P(15, 8, 1, 1, '#20203a'));
    } else if (eye === 'dot') {
      R.push(P(9, 7, 1, 2, '#20203a'), P(14, 7, 1, 2, '#20203a'));
    } else if (eye === 'star') {
      R.push(P(8, 7, 3, 2, '#ffe066'), P(13, 7, 3, 2, '#ffe066'));
      R.push(P(9, 7, 1, 1, '#20203a'), P(14, 7, 1, 1, '#20203a'));
      R.push(P(8, 8, 3, 1, '#ffc93c'), P(13, 8, 3, 1, '#ffc93c'));
    } else {
      // белок с тонкой обводкой — глаза читаются на любом цвете тела
      R.push(P(7, 6, 5, 5, '#20203a'), P(12, 6, 5, 5, '#20203a'));
      R.push(P(8, 7, 3, 3, white), P(13, 7, 3, 3, white));
      R.push(P(9, 7, 2, 2, '#20203a'), P(14, 7, 2, 2, '#20203a'));
      R.push(P(9, 7, 1, 1, '#ffffff'), P(14, 7, 1, 1, '#ffffff'));
    }
  }

  // рот
  if (f === 'sad') {
    R.push(P(10, 11, 4, 1, '#20203a'));
    R.push(P(10, 10, 1, 1, '#20203a'), P(13, 10, 1, 1, '#20203a')); // уголки вниз
  } else if (f === 'happy' || f === 'eat') {
    R.push(P(10, 9, 4, 1, '#20203a'), P(10, 10, 4, 1, f === 'eat' ? '#ff6b9d' : '#ff8fa3'));
    R.push(P(11, 11, 2, 1, '#c2185b')); // язык
  } else if (f === 'love') {
    // рот-сердечко + звёздочки в глазах
    R.push(P(11, 10, 2, 1, '#ff6b9d'), P(10, 11, 1, 1, '#ff6b9d'), P(13, 11, 1, 1, '#ff6b9d'));
    R.push(P(4, 6, 1, 1, '#ff9ecd'), P(19, 7, 1, 1, '#ff9ecd'));
  } else if (f === 'bored') {
    R.push(P(11, 10, 2, 1, '#20203a'));
    R.push(P(8, 6, 3, 1, '#20203a'), P(13, 6, 3, 1, '#20203a')); // брови
  } else if (f === 'yawn') {
    R.push(P(10, 10, 4, 2, '#7a1f3a'), P(11, 12, 2, 1, '#ff8fa3'));
  } else R.push(P(11, 10, 2, 1, '#20203a'));

  if (pet.blush && !hideEyes) R.push(P(6, 9, 2, 1, '#ff9ecd'), P(16, 9, 2, 1, '#ff9ecd'));
  if (pet.freckles) R.push(P(7, 10, 1, 1, dark(pet.colors.body, .68)), P(16, 10, 1, 1, dark(pet.colors.body, .68)));
  return R;
}

function speciesExtras(pet) {
  const back = [], front = [];
  const body = pet.colors.body, acc = pet.colors.accent;

  switch (pet.species) {
    case 'cat':
      // уши-треугольники
      back.push(P(5, 0, 3, 4, body), P(6, -1, 1, 2, body));
      back.push(P(16, 0, 3, 4, body), P(17, -1, 1, 2, body));
      back.push(P(5, 1, 2, 3, INK), P(17, 1, 2, 3, INK));
      front.push(P(6, 2, 1, 1, '#ffb3c9'), P(17, 2, 1, 1, '#ffb3c9'));
      // нос + усы
      front.push(P(12, 10, 1, 1, '#ff8fa3'));
      front.push(P(4, 9, 2, 1, INK), P(18, 9, 2, 1, INK));
      // хвост
      front.push(P(16, 14, 2, 1, body), P(18, 10, 1, 5, body), P(18, 9, 1, 1, acc));
      break;
    case 'dog':
      back.push(P(5, 5, 2, 5, acc), P(17, 5, 2, 5, acc));
      back.push(P(5, 8, 2, 2, dark(acc, .8)), P(17, 8, 2, 2, dark(acc, .8)));
      front.push(P(10, 9, 3, 2, light(body, .42)));
      front.push(P(11, 9, 1, 1, '#20203a'));
      front.push(P(16, 14, 2, 1, body), P(18, 11, 1, 4, body));
      break;
    case 'bunny':
      back.push(P(8, 0, 2, 6, body), P(14, 0, 2, 6, body));
      back.push(P(8, 1, 1, 4, '#ffb3c9'), P(15, 1, 1, 4, '#ffb3c9'));
      back.push(P(8, 0, 2, 1, INK), P(14, 0, 2, 1, INK));
      front.push(P(11, 10, 2, 1, '#ffb3c9'));
      front.push(P(6, 10, 1, 1, INK), P(17, 10, 1, 1, INK));
      break;
    case 'dragon':
      back.push(P(6, 2, 1, 3, acc), P(7, 1, 1, 2, acc));
      back.push(P(17, 2, 1, 3, acc), P(16, 1, 1, 2, acc));
      back.push(P(18, 10, 1, 1, acc), P(19, 11, 1, 2, acc), P(20, 13, 1, 2, acc));
      back.push(P(2, 9, 2, 4, light(acc, .25)));
      front.push(P(10, 10, 1, 1, '#f4f4f4'), P(13, 10, 1, 1, '#f4f4f4'));
      front.push(P(12, 10, 1, 1, '#20203a'));
      break;
    case 'frog':
      back.push(P(5, 3, 4, 4, body), P(15, 3, 4, 4, body));
      back.push(P(5, 2, 2, 2, INK), P(17, 2, 2, 2, INK));
      back.push(P(6, 4, 2, 2, '#faf7ff'), P(16, 4, 2, 2, '#faf7ff'));
      back.push(P(6, 5, 1, 1, INK), P(17, 5, 1, 1, INK));
      front.push(P(7, 11, 4, 1, dark(body, .45)), P(13, 11, 4, 1, dark(body, .45)));
      break;
    case 'bird':
      back.push(P(9, 1, 1, 3, acc), P(12, 0, 1, 4, acc), P(15, 1, 1, 3, acc));
      back.push(P(3, 10, 2, 4, acc), P(19, 10, 2, 4, acc));
      front.push(P(10, 10, 3, 1, '#ffb347'), P(11, 11, 1, 1, '#e89a2e'));
      front.push(P(9, 16, 1, 1, '#ffb347'), P(14, 16, 1, 1, '#ffb347'));
      break;
    case 'blob':
    default:
      back.push(P(6, 2, 1, 3, body), P(17, 2, 1, 3, body));
      back.push(P(6, 1, 1, 1, acc), P(17, 1, 1, 1, acc));
      front.push(P(7, 12, 1, 1, light(body, .55)), P(16, 11, 1, 1, light(body, .55)));
      front.push(P(10, 10, 1, 1, dark(body, .75)), P(13, 10, 1, 1, dark(body, .75)));
      break;
  }
  return { back, front };
}

function clothRects(pet) {
  const R = [];
  const fit = id => CLOTHES.find(c => c.id === id);
  const o = pet.outfit || {};
  const body = pet.colors.body;

  if (o.acc === 'wings') {
    R.push(P(2, 8, 3, 6, '#e4f7ff'), P(1, 6, 2, 3, '#e4f7ff'),
           P(19, 8, 3, 6, '#e4f7ff'), P(21, 6, 2, 3, '#e4f7ff'));
    R.push(P(2, 10, 3, 1, '#bfe9ff'), P(19, 10, 3, 1, '#bfe9ff'));
  }
  if (o.acc === 'backpack') {
    R.push(P(16, 12, 3, 4, '#8a5a34'), P(16, 13, 3, 1, '#5e3c22'), P(17, 15, 1, 1, '#ffd166'));
  }

  // низ: 14..15
  const pants = fit(o.pants);
  if (pants) {
    const c = pants.main;
    if (pants.id === 'skirt') {
      R.push(P(7, 14, 10, 2, c), P(6, 16, 12, 1, c));
      R.push(P(8, 16, 1, 1, dark(c, .7)), P(15, 16, 1, 1, dark(c, .7)));
    } else {
      R.push(P(8, 14, 8, 2, c));
      R.push(P(8, 16, 3, 1, c), P(13, 16, 3, 1, c));
      if (pants.id === 'jeans') R.push(P(8, 14, 8, 1, light(c, .28)));
      if (pants.id === 'check') {
        R.push(P(10, 14, 1, 2, '#f2e2c4'), P(13, 14, 1, 2, '#f2e2c4'), P(8, 15, 8, 1, '#f2e2c4'));
      }
    }
  }

  // верх: 12..13
  const shirt = fit(o.shirt);
  if (shirt) {
    const c = shirt.main, d = dark(c, .78), lt = light(c, .35);
    R.push(P(8, 12, 8, 2, c));
    R.push(P(6, 12, 2, 2, c), P(16, 12, 2, 2, c));
    R.push(P(11, 12, 2, 2, lt));
    R.push(P(8, 12, 8, 1, light(c, .2)));
    if (shirt.id === 'hoodie') { R.push(P(8, 13, 8, 1, d)); R.push(P(11, 12, 2, 1, '#f4f4f4')); }
    if (shirt.id === 'sweater') { R.push(P(8, 13, 8, 1, d)); R.push(P(9, 12, 6, 1, lt)); }
    if (shirt.id === 'robe') {
      R.push(P(8, 14, 8, 1, c));
      R.push(P(11, 12, 2, 3, lt));
      R.push(P(10, 12, 1, 1, '#ffd166'), P(13, 12, 1, 1, '#ffd166'));
    }
    if (shirt.id === 'space') {
      R.push(P(10, 12, 2, 1, '#dff5ff'), P(14, 12, 1, 1, '#ffd166'));
      R.push(P(7, 13, 1, 1, '#ffd166'), P(16, 13, 1, 1, '#ffd166'));
    }
  }

  // шляпы: 0..3
  const hat = fit(o.hat);
  if (hat) {
    const c = hat.main;
    if (hat.id === 'crown') {
      R.push(P(7, 1, 10, 3, c));
      R.push(P(7, 0, 2, 1, c), P(11, 0, 2, 1, c), P(15, 0, 2, 1, c));
      R.push(P(9, 2, 1, 1, '#ff6b9d'), P(12, 2, 1, 1, '#6bc7ff'), P(14, 2, 1, 1, '#7ce38b'));
      R.push(P(7, 3, 10, 1, dark(c, .85)));
    } else if (hat.id === 'cap') {
      R.push(P(7, 1, 10, 3, c));
      R.push(P(5, 3, 12, 1, dark(c, .7)));
      R.push(P(11, 2, 1, 1, '#ffd166'));
    } else if (hat.id === 'beanie') {
      R.push(P(6, 1, 12, 3, c));
      R.push(P(6, 3, 12, 1, light(c, .3)));
      R.push(P(10, 0, 3, 1, '#f4f4f4'));
      R.push(P(8, 2, 1, 1, light(c, .5)), P(14, 2, 1, 1, light(c, .5)));
    } else if (hat.id === 'witch') {
      R.push(P(10, 0, 1, 2, c), P(9, 1, 3, 1, c), P(8, 2, 5, 1, c), P(7, 3, 7, 1, c));
      R.push(P(4, 4, 14, 1, dark(c, .85)));
      R.push(P(7, 3, 7, 1, '#ffd166'));
    }
  }

  // очки: 7..9
  const gl = fit(o.glasses);
  if (gl) {
    if (gl.id === 'monocle') {
      R.push(P(13, 6, 3, 1, gl.main), P(12, 7, 1, 2, gl.main), P(16, 7, 1, 2, gl.main), P(13, 9, 3, 1, gl.main));
      R.push(P(16, 10, 1, 2, gl.main));
    } else if (gl.id === 'round') {
      // круглые солнечные: два круга + перемычка + дужки
      R.push(P(7, 6, 1, 1), P(6, 7, 1, 1), P(7, 8, 3, 1));
      R.push(P(7, 6, 3, 1, '#d8c39a'), P(6, 7, 1, 2, '#d8c39a'), P(7, 9, 3, 1, '#d8c39a'), P(9, 7, 1, 2, '#d8c39a'));
      R.push(P(13, 6, 3, 1, '#d8c39a'), P(12, 7, 1, 2, '#d8c39a'), P(13, 9, 3, 1, '#d8c39a'), P(15, 7, 1, 2, '#d8c39a'));
      R.push(P(10, 7, 2, 1, '#d8c39a'));
      R.push(P(7, 7, 3, 2, '#2b2b3d'), P(13, 7, 3, 2, '#2b2b3d'));
      R.push(P(8, 7, 1, 1, '#ffffff88'), P(14, 7, 1, 1, '#ffffff88'));
      R.push(P(16, 7, 2, 1, '#d8c39a'));
    } else if (gl.id === 'shades') {
      R.push(P(7, 7, 4, 2, '#0b0b14'), P(13, 7, 4, 2, '#0b0b14'), P(11, 7, 2, 1, '#0b0b14'));
      R.push(P(8, 7, 1, 1, '#ffffff66'), P(14, 7, 1, 1, '#ffffff66'));
    } else {
      R.push(P(7, 7, 4, 1, gl.main), P(13, 7, 4, 1, gl.main), P(11, 7, 2, 1, gl.main));
      R.push(P(7, 8, 1, 1, gl.main), P(10, 8, 1, 1, gl.main), P(13, 8, 1, 1, gl.main), P(16, 8, 1, 1, gl.main));
      R.push(P(8, 8, 1, 1, '#ffffff77'), P(14, 8, 1, 1, '#ffffff77'));
    }
  }

  if (o.acc === 'beard') {
    // борода: подбородок 10..12
    R.push(P(8, 10, 8, 3, '#e8e8f0'));
    R.push(P(8, 12, 8, 1, '#c8c8d8'));
    R.push(P(9, 13, 6, 1, '#dcdce8'));
    R.push(P(9, 11, 1, 2, '#c8c8d8'), P(14, 11, 1, 2, '#c8c8d8'));
  }
  if (o.acc === 'mustache') {
    R.push(P(9, 11, 6, 1, '#c9a227'), P(11, 12, 2, 1, '#c9a227'));
  }
  if (o.acc === 'mat') {
    // коврик в руках-рулоне
    R.push(P(17, 12, 2, 5, '#7ce38b'), P(17, 12, 2, 1, '#b6ffce'), P(17, 16, 2, 1, '#4aa85f'));
  }
  if (o.acc === 'scarf') {
    R.push(P(6, 11, 12, 2, '#ffb347'));
    R.push(P(6, 11, 12, 1, '#ffc76b'));
    R.push(P(15, 13, 2, 3, '#ffb347'), P(15, 15, 2, 1, '#e08a2e'));
  }
  if (o.acc === 'bow') {
    R.push(P(10, 11, 2, 1, '#ffd166'), P(13, 11, 2, 1, '#ffd166'), P(12, 11, 1, 1, '#c99e00'));
  }

  return R;
}

function buildPet(pet, face) {
  const body = pet.colors.body;
  const ex = speciesExtras(pet);
  const R = [];

  ex.back.forEach(r => R.push(r));

  // обводка
  R.push(P(5, 3, 14, 14, INK));
  R.push(P(7, 11, 10, 3, INK));
  R.push(P(8, 15, 3, 3, INK), P(13, 15, 3, 3, INK));

  // голова 4..11
  R.push(P(6, 4, 12, 8, body));
  R.push(P(6, 4, 12, 1, light(body, .32)));
  R.push(P(7, 5, 3, 2, light(body, .16)));
  R.push(P(6, 11, 12, 1, dark(body, .93)));

  // тело 12..15
  R.push(P(8, 12, 8, 4, body));
  R.push(P(9, 12, 6, 3, light(body, .2)));
  R.push(P(11, 12, 1, 4, dark(body, .9)));
  // руки
  R.push(P(6, 12, 2, 3, body), P(16, 12, 2, 3, body));
  R.push(P(6, 14, 2, 1, dark(body, .84)), P(16, 14, 2, 1, dark(body, .84)));
  // лапы
  R.push(P(8, 15, 3, 2, body), P(13, 15, 3, 2, body));
  R.push(P(8, 16, 3, 1, dark(body, .84)), P(13, 16, 3, 1, dark(body, .84)));

  ex.front.forEach(r => R.push(r));
  faceRects(pet, face, pet.species === 'frog').forEach(r => R.push(r));
  clothRects(pet).forEach(r => R.push(r));

  return R;
}

function paint(svg, pet, face) {
  svg.setAttribute('viewBox', '0 0 24 19');
  svg.setAttribute('preserveAspectRatio', 'xMidYMax meet');
  svg.innerHTML = rectsToSvg(buildPet(pet, face));
}

/* =========================================================
   СОСТОЯНИЕ
   ========================================================= */
let pet = null;
let ui = { tab: 'home', face: 'idle', tempor: 0, lastRender: 0 };
let audioCtx = null;

function defaultPet() {
  const now = Date.now();
  return {
    v: 2,
    generation: 1,
    legacy: { coins: 0, skills: {}, items: [] },
    lastDeathAt: 0,
    name: '',
    born: now,
    xp: 0,
    coins: 40,
    weight: 100,
    stats: { hunger: 75, energy: 80, mood: 75, clean: 80 },
    species: 'blob',
    colors: { body: '#8ce38c', accent: '#5bbf5b' },
    eyes: 'open',
    blush: false,
    freckles: false,
    outfit: { hat: null, shirt: 'tee', pants: 'shorts', glasses: null, acc: null },
    owned: ['tee', 'shorts'],
    room: 'room',
    skills: { logic: 0, memory: 0, comm: 0, empathy: 0, creativity: 0, focus: 0 },
    friendCtx: { met: false, friend: null, invites: 0, callsTotal: 0, chatsTotal: 0 },
    gameLog: [],
    sleeping: false,
    sleepStart: 0,
    poops: [],
    poopTimer: 0,
    lastSeen: now,
    log: [],
    counters: {},
    quest: null,
    sound: true,
    created: false,
  };
}

function load() {
  const read = key => {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    try {
      const obj = JSON.parse(raw);
      return obj && typeof obj === 'object' ? obj : null;
    } catch (e) { return null; }
  };
  let saved = read(SAVE_KEY);
  let recovered = false;
  if (!saved) {
    // основной сейв битый — берём резервную копию
    saved = read(SAVE_KEY + '_backup');
    if (saved) recovered = true;
  }
  if (!saved) return defaultPet();
  const merged = Object.assign(defaultPet(), saved);
  if (recovered) {
    setTimeout(() => toast('Сохранение восстановлено из резервной копии 💾'), 1400);
  }
  return sanitize(merged);
}

let saveTimer = 0;
function save(force) {
  if (!pet) return;
  pet.lastSeen = Date.now();
  const now = Date.now();
  if (!force && now - saveTimer < 4000) return;
  saveTimer = now;
  try {
    const raw = JSON.stringify(pet);
    localStorage.setItem(SAVE_KEY, raw);
    // страховка: обрезаем историю и держим резервную копию раз в 10 сохранений
    saveCount = (saveCount || 0) + 1;
    if (saveCount % 10 === 0) localStorage.setItem(SAVE_KEY + '_backup', raw);
  } catch (e) {
    // переполнение квоты — чистим историю и пробуем ещё раз
    try {
      pet.log = (pet.log || []).slice(-8);
      if (pet.friendCtx && pet.friendCtx.friend) {
        pet.friendCtx.friend.history = (pet.friendCtx.friend.history || []).slice(-12);
      }
      localStorage.setItem(SAVE_KEY, JSON.stringify(pet));
    } catch (e2) { console.warn('save failed', e2); }
  }
}

/* валидация состояния: чиним битые поля вместо падения */
function sanitize(p) {
  const num = (v, fallback, min, max) => {
    const n = Number(v);
    if (!isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  };
  p.stats = p.stats || {};
  ['hunger', 'energy', 'mood', 'clean'].forEach(k => {
    p.stats[k] = num(p.stats[k], 70, 0, 100);
  });
  p.xp = num(p.xp, 0, 0, 1e9);
  p.coins = num(p.coins, 40, 0, 1e9);
  p.poops = Array.isArray(p.poops) ? p.poops.slice(0, 12) : [];
  p.owned = Array.isArray(p.owned) ? p.owned.filter(x => typeof x === 'string') : ['tee', 'shorts'];
  p.log = Array.isArray(p.log) ? p.log.slice(-30) : [];
  p.skills = p.skills && typeof p.skills === 'object' ? p.skills : {};
  ['logic', 'memory', 'comm', 'empathy', 'creativity', 'focus'].forEach(k => {
    p.skills[k] = num(p.skills[k], 0, 0, 100);
  });
  p.outfit = p.outfit && typeof p.outfit === 'object' ? p.outfit : {};
  p.species = typeof p.species === 'string' ? p.species : 'blob';
  if (!p.colors || typeof p.colors !== 'object') p.colors = { body: '#7ce38b', accent: '#ff9ecd' };
  p.name = typeof p.name === 'string' ? p.name.slice(0, 14) : 'Питомец';
  p.sleeping = !!p.sleeping;
  p.poopTimer = num(p.poopTimer, 0, 0, 1e9);
  p.born = num(p.born, Date.now(), 0, Date.now() + 1000);
  p.created = !!p.created;
  return p;
}

/* ---------------- утилиты времени ---------------- */
function dayKey(d = new Date()) {
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
function hourNow() {
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
}
function routineAt(h) {
  return ROUTINE.find(r => h >= r.from && h < r.to) || ROUTINE[0];
}
function ageHours() {
  return (Date.now() - pet.born) / HOUR;
}
function stageIndex() {
  let idx = 0;
  for (let i = 0; i < STAGES.length; i++) {
    if (pet.xp >= STAGES[i].xp && ageHours() >= STAGES[i].age) idx = i;
  }
  return idx;
}
function clamp(v, a = 0, b = 100) { return Math.max(a, Math.min(b, v)); }

/* ---------------- лог ---------------- */
function logSay(text) {
  pet.log.unshift({ t: Date.now(), text });
  pet.log = pet.log.slice(0, 40);
}

/* ---------------- звук ---------------- */
function beep(freq = 440, dur = 0.07, type = 'square', vol = 0.05) {
  if (!pet.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.value = vol;
    o.connect(g); g.connect(audioCtx.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.stop(audioCtx.currentTime + dur);
  } catch (e) {}
}
window.__tamaBeep = function (f, d, type) { beep(f, d, type || 'square', 0.035); };

/* мост для модулей навыков и друзей */
window.TamaHooks = {
  paintTo: (svg, p, face) => {
    svg.setAttribute('viewBox', '0 0 24 19');
    svg.setAttribute('preserveAspectRatio', 'xMidYMax meet');
    svg.innerHTML = rectsToSvg(buildPet(p, face || 'idle'));
  },
  legacySkills: () => {
    const out = {};
    const ratio = window.Strategy ? Strategy.legacyRatio(pet) : 0.4;
    Object.keys(pet.skills || {}).forEach(k => {
      out[k] = Math.round((pet.skills[k] || 0) * ratio);
    });
    return out;
  },
  skillIcon: (id) => {
    const map = { logic: '🧠', memory: '💡', comm: '🗣', empathy: '🤝', creativity: '🎨', focus: '🧘' };
    return map[id] || '✨';
  },
  bornWith: (data) => bornWith(data),
  reincarnate: (data) => reincarnate(data),
  getPet: () => pet,
  strategyProgress: (id) => { if (window.Strategy) Strategy.progress(id); },
  addCoins, addXp, addStat, questProgress, logSay, toast, modal, melody, setFace,
  save: (f) => save(f), renderAll: () => renderAll(),
  stageIndex: () => stageIndex(),
  stageName: (i) => (STAGES[i] || STAGES[0]).name,
  beep: (f, d, t) => beep(f, d, t || 'square', 0.04),
  bubble: (t, ms) => bubble(t, ms),
  ageHours: () => ageHours(),
  funcToast: () => toast('ok'),
  setFace,
  dust: (ms) => dustPuff(ms),
  floatFxAt: (selector, symbol) => floatFxAt(selector, symbol),
  canPlay: () => !pet.sleeping && !ui.bathing,
  actions: {
    get play() { return actPlay; },
    get clean() { return actClean; },
    get walk() { return actWalk; },
    get feed() { return () => openFeedModal(); },
    get sleepPrompt() { return sleepPrompt; },
    get code() { return actCode; },
    get window() { return actWindow; },
    get dresser() { return actDresser; },
    get mirror() { return actMirror; },
    get sofa() { return actSofa; },
    get cook() { return actCook; },
    get table() { return actTable; },
    get snack() { return actSnack; },
    get pet() { return actPet; },
    get meditate() { return actMeditate; },
    get sleepToggle() { return actSleepToggle; },
    get yawn() { return actYawn; },
  },
};

function melody(notes) {
  notes.forEach((n, i) => setTimeout(() => beep(n, 0.09, 'square', 0.045), i * 90));
}

/* ---------------- всплывающие штуки ---------------- */
function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('on'), 2100);
}
function floatFx(symbol, colorX) {
  const layer = document.getElementById('fxLayer');
  const el = document.createElement('div');
  el.className = 'float';
  el.textContent = symbol;
  const stage = document.querySelector('.stage').getBoundingClientRect();
  el.style.left = (colorX != null ? colorX : stage.left + stage.width / 2 + (Math.random() * 60 - 30)) + 'px';
  el.style.top = (stage.top + stage.height * 0.45) + 'px';
  el.style.color = '#fff';
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}
function bubble(text, ms = 2600) {
  const b = document.getElementById('bubble');
  b.textContent = text;
  b.classList.add('on');
  clearTimeout(b._t);
  b._t = setTimeout(() => b.classList.remove('on'), ms);
}
function modal(title, text, actions) {
  const m = document.getElementById('modal');
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalText').innerHTML = text;
  const box = document.getElementById('modalActions');
  box.innerHTML = '';
  (actions || [{ label: 'Ок' }]).forEach(a => {
    const b = document.createElement('button');
    b.className = 'btn' + (a.primary ? ' primary' : '');
    b.textContent = a.label;
    b.onclick = () => { m.classList.remove('on'); if (a.onClick) a.onClick(); };
    box.appendChild(b);
  });
  m.classList.add('on');
}

/* =========================================================
   ПИТОМЕЦ: ЛОГИКА
   ========================================================= */
function addStat(key, v) {
  pet.stats[key] = clamp(pet.stats[key] + v);
}

function addXp(v) {
  const before = stageIndex();
  pet.xp += v;
  const after = stageIndex();
  if (after > before) evolution(after);
}

function addCoins(v) {
  pet.coins = Math.max(0, pet.coins + v);
}

function questProgress(id, inc = 1) {
  if (!pet.quest || pet.quest.id !== id || pet.quest.done) return;
  pet.quest.val = Math.min(pet.quest.need, pet.quest.val + inc);
  if (pet.quest.val >= pet.quest.need) {
    pet.quest.done = true;
    addCoins(pet.quest.coins);
    addXp(pet.quest.xp);
    melody([660, 880, 1046]);
    toast(`Задание дня выполнено! +${pet.quest.coins}◉ +${pet.quest.xp}xp`);
    logSay('Задание дня: «' + pet.quest.text + '» выполнено.');
  }
}

function evolution(idx) {
  const st = STAGES[idx];
  melody([523, 659, 784, 1046]);
  const unlocked = CLOTHES.filter(c => c.stage === idx);
  let extra = '';
  if (unlocked.length) {
    pet.owned = Array.from(new Set(pet.owned.concat(unlocked.map(c => c.id))));
    extra = '<br><br>Открыта одежда: ' + unlocked.map(c => c.name).join(', ') + ' 🎁';
  }
  addCoins(30);
  logSay('Новый этап роста: ' + st.name + '!');
  modal('Рост! ' + st.emoji, `Твой питомец вырос до этапа «<b>${st.name}</b>».<br>+30 монет.${extra}`,
    [{ label: 'Ура!', primary: true }]);
  renderAll();
}

function feedFood(food) {
  if (window.Growth) Growth.touchAttention(pet, 2);
  pet.lastAttention = Date.now();
  exitOutdoor();
  if (window.Rooms && Rooms.current !== 'kitchen') goRoom('kitchen');
  if (pet.coins < food.price) {
    beep(180, .12, 'sawtooth');
    if (window.NetJob && NetJob.canEarn(pet)) {
      modal('Мало монет', 'Можно заработать онлайн: сделать игру или полезное приложение.<br><span class="muted small">Это займёт минутку, зато монеты появятся.</span>',
        [{ label: 'Заработать', primary: true, onClick: () => NetJob.open() }, { label: 'Позже' }]);
    } else toast('Мало монет — погуляй с питомцем 🌳');
    return;
  }
  if (pet.stats.hunger >= 97) { toast('Питомец уже сыт 🙂'); return; }
  addCoins(-food.price);
  addStat('hunger', food.hunger);
  addStat('mood', food.mood);
  if (food.clean) addStat('clean', food.clean);
  if (window.Strategy) addStat('clean', -2 * Strategy.careBonus(pet).cleanKeep);
  addXp(food.xp);
  questProgress('feed');
  const fly = document.getElementById('foodFly');
  fly.textContent = FOOD_ICON[food.id] || '🍎';
  fly.classList.remove('fly');
  void fly.offsetWidth;
  fly.classList.add('fly');
  setTimeout(() => { setFace('happy', 900); }, 600);
  floatFx('🍽', null);
  beep(520, .06); setTimeout(() => beep(700, .06), 70);
  logSay('Съел(а) ' + food.name.toLowerCase() + ' (+' + food.hunger + ' сытость).');
  if (pet.sleeping) wake('проснулся перекусить');
  renderAll();
}

function actPlay() {
  if (window.Growth) Growth.touchAttention(pet, 2);
  pet.lastAttention = Date.now();
  exitOutdoor();
  if (window.Rooms && Rooms.current !== 'living') goRoom('living');
  if (pet.sleeping) { toast('Питомец спит 💤'); return; }
  if (ui.playing) { toast('Сначала закончи игру 🎮'); return; }
  if (pet.stats.energy < 12) { toast('Слишком устал — нужен сон 🌙'); beep(180, .12, 'sawtooth'); return; }
  openTetris();
}

/* ================= ТЕТРИС ================= */
let playInterval = 0;

function openTetris() {
  if (!window.TetrisGame) { toast('Игра не загрузилась'); return; }
  ui.playing = true;
  walkAnimStop();
  let lastBonus = 0;
  let seconds = 0;
  const ov = document.getElementById('gameOverlay');
  ov.classList.add('on');
  bubble('Тетрис! Помоги собрать линии 🎮', 2200);

  window.TetrisGame.open({
    onScore: (st) => {
      // каждые 100 очков — монета и опыт сразу
      const gain = Math.floor(st.score / 100);
      if (gain > lastBonus) {
        const d = gain - lastBonus;
        lastBonus = gain;
        addCoins(d);
        addXp(1);
        floatFx('+' + d + '◉', null);
      }
    },
    onEnd: (res) => finishTetris(res)
  });

  clearInterval(playInterval);
  playInterval = setInterval(() => {
    if (!ui.playing) { clearInterval(playInterval); return; }
    seconds++;
    // игра отнимает силы
    if (seconds % 25 === 0) {
      addStat('energy', -3);
      addStat('hunger', -1);
      renderBars();
    }
    if (pet.stats.energy < 8) {
      toast('Питомец совсем устал — заканчиваем 🥱');
      window.TetrisGame.close();
    }
  }, 1000);
}

function finishTetris(res) {
  if (!ui.playing) return;
  ui.playing = false;
  clearInterval(playInterval);
  document.getElementById('gameOverlay').classList.remove('on');

  const score = (res && res.score) || 0;
  const lines = (res && res.lines) || 0;
  const bonus = Math.floor(score / 50);

  if (bonus) addCoins(bonus);
  addXp(Math.min(45, 4 + Math.floor(score / 60) + lines * 2));
  addStat('mood', Math.min(28, 6 + Math.floor(score / 50)));
  addStat('hunger', -5);
  addStat('clean', -4);
  questProgress('play');

  if (score >= 300) { setFace('happy', 2200); melody([784, 1046, 1318]); }
  else { setFace('happy', 1400); melody([660, 880]); }

  logSay(`Тетрис: ${score} очков, ${lines} линий` + (bonus ? `, +${bonus}◉.` : '.'));
  toast(`Игра окончена: ${score} очков` + (bonus ? ` · +${bonus}◉` : ''));
  renderAll();
  save(true);
}

let walkTimer = 0;
function walkAnim() {
  const mover = document.getElementById('petMover');
  const dust = document.getElementById('dust');
  mover.style.transition = 'transform 2.6s ease-in-out';
  let dir = 1, step = 0;
  clearInterval(walkTimer);
  document.getElementById('petSvg').classList.add('walk');
  walkTimer = setInterval(() => {
    step++;
    if (step > 4) {
      clearInterval(walkTimer);
      mover.style.transform = 'translateX(0)';
      document.getElementById('petSvg').classList.remove('walk');
      return;
    }
    dir = dir * -1;
    mover.style.transform = `translateX(${dir * (26 + Math.random() * 18)}px) scaleX(${dir > 0 ? 1 : -1})`;
    document.getElementById('petSvg').classList.add('walk');
    // пыль из-под лап
    for (let i = 0; i < 3; i++) {
      const p = document.createElement('div');
      p.className = 'puff';
      p.style.left = (46 + Math.random() * 8) + '%';
      p.style.animationDelay = (i * 60) + 'ms';
      dust.appendChild(p);
      setTimeout(() => p.remove(), 800);
    }
  }, 620);
}

function walkAnimStop() {
  clearInterval(walkTimer);
  document.getElementById('petMover').style.transform = 'translateX(0)';
  document.getElementById('petSvg').classList.remove('walk');
}

function actWalk() {
  if (pet.sleeping) { toast('Питомец спит 💤'); return; }
  if (pet.stats.energy < 10) { toast('Устал гулять — сначала поспи 🌙'); beep(180, .12, 'sawtooth'); return; }

  const w = weatherOf();
  // в дождь и снег гулять можно, но меньше радости и больше грязи
  const bad = w === 'rain' || w === 'snow';
  const found = Math.random() < (bad ? 0.25 : 0.4) ? 2 + Math.floor(Math.random() * 7) : 0;
  const moodGain = bad ? 7 : 13;

  addStat('energy', -10);
  addStat('mood', moodGain);
  addStat('hunger', -6);
  addStat('clean', bad ? -13 : -7);
  addCoins(5 + found);
  addXp(8);
  questProgress('walk');
  if (window.Strategy) Strategy.progress('outside');
  if (window.Skills) Skills.addSkill(pet, 'creativity', 2);
  setFace('happy', 1800);
  walkAnim();
  enterOutdoor();
  if (window.Rooms && Rooms.current !== 'room') goRoom('room');
  floatFx('🌳', null);
  beep(600, .06); setTimeout(() => beep(800, .06), 80);

  logSay('Прогулка' + (bad ? (w === 'rain' ? ' под дождём' : ' по снегу') : '') +
    (found ? `, нашёл(ла) ${found}◉` : '.'));
  if (found) toast('Нашёл(ла) ' + found + '◉ на прогулке');
  if (bad) toast(w === 'rain' ? 'На улице дождь — промок и испачкался ☔' : 'На улице снег — замёрз ❄');
  renderAll();
}

/* ================= КУПАНИЕ ================= */
function actClean() {
  exitOutdoor();
  if (window.Planner) Planner.note('clean', { silent: true });
  if (window.Rooms && Rooms.current !== 'bath') goRoom('bath');
  if (pet.sleeping) { toast('Питомец спит 💤'); return; }
  if (ui.bathing) return;
  ui.bathing = true;

  const ov = document.getElementById('bathOverlay');
  ov.classList.add('on');
  paint(document.getElementById('bathSvg'), pet, 'happy');

  const foam = document.getElementById('foam');
  foam.innerHTML = '';
  spawnBathBubbles(foam, 18);

  const label = document.getElementById('bathLabel');
  const steps = ['намыливаем…', 'смываем пену…', 'вытираем полотенцем…', 'блестит! ✨'];
  let step = 0;
  label.textContent = steps[0];
  beep(700, .05); setTimeout(() => beep(900, .05), 120);

  const bubbleTimer = setInterval(() => spawnBathBubbles(foam, 3), 420);
  const tickTimer = setInterval(() => {
    step++;
    if (step < steps.length) {
      label.textContent = steps[step];
      if (step === steps.length - 1) melody([880, 1046, 1318]);
      return;
    }
    clearInterval(tickTimer);
    clearInterval(bubbleTimer);
    endBath(ov);
  }, 950);
}

function spawnBathBubbles(host, n) {
  for (let i = 0; i < n; i++) {
    const b = document.createElement('div');
    b.className = 'bub';
    const size = 5 + Math.random() * 11;
    b.style.width = size + 'px';
    b.style.height = size + 'px';
    b.style.left = (8 + Math.random() * 80) + '%';
    b.style.bottom = (6 + Math.random() * 40) + '%';
    b.style.animationDuration = (1.1 + Math.random() * 1.2) + 's';
    host.appendChild(b);
    setTimeout(() => b.remove(), 2400);
  }
  // редкие искорки
  if (Math.random() > .6) {
    const sp = document.createElement('div');
    sp.className = 'bath-spark';
    sp.textContent = Math.random() > .5 ? '🫧' : '✨';
    sp.style.left = (15 + Math.random() * 70) + '%';
    sp.style.bottom = '20%';
    host.appendChild(sp);
    setTimeout(() => sp.remove(), 1700);
  }
}

function endBath(ov) {
  ov.classList.remove('on');
  document.getElementById('foam').innerHTML = '';
  ui.bathing = false;
  addStat('clean', 45);
  addStat('mood', 6);
  addXp(4);
  questProgress('wash');
  if (window.Strategy) Strategy.progress('care');
  setFace('happy', 1500);
  sprayBubbles();
  logSay('Искупался(ась) и блестит.');
  toast('Чистота восстановлена 🫧');
  renderAll();
  save(true);
}

function actPet() {
  if (window.Growth) Growth.touchAttention(pet, 2);
  pet.lastAttention = Date.now();
  addStat('mood', 8); addXp(3);
  questProgress('pet');
  setFace('happy', 1400);
  floatFx('💗', null);
  beep(900, .05);
  logSay('Погладили — мурчит от счастья.');
  renderAll();
}

function actSleepToggle() {
  exitOutdoor();
  if (ui.playing) { window.TetrisGame.close(); }
  if (pet.sleeping) { wake('проснулся сам'); return; }
  if (window.Meditation && Meditation.isRunning()) Meditation.close();
  const h = hourNow();
  const inSleepWindow = h >= 21.5 || h < 7;
  pet.sleeping = true;
  pet.sleepStart = Date.now();
  if (inSleepWindow) {
    questProgress('sleep'); addXp(6); logSay('Уснул(а) по расписанию — молодец!');
    if (window.Strategy) Strategy.progress('rest');
  }
  else logSay('Уснул(а) днём — это не по режиму.');
  beep(420, .1, 'sine', .04);
  bubble('zzz… 💤');
  document.getElementById('scene')?.classList.add('sleeping');
  renderAll();
  // ночь → питомца уносит → быстрый сон (забег)
  if (window.SleepRitual) {
    SleepRitual.play({ onDone: () => { renderAll(); } });
  }
}

// кнопка «Помедитировать» на вкладке сна
function actMeditate() {
  exitOutdoor();
  if (pet.sleeping) { toast('Питомец спит 💤 — разбуди, чтобы медитировать'); return; }
  if (ui.playing) { toast('Сначала закончи игру 🎮'); return; }
  if (window.Meditation) Meditation.open();
}

function wake(reason) {
  if (!pet.sleeping) return;
  const slept = (Date.now() - pet.sleepStart) / MINUTE;
  pet.sleeping = false;
  const bonus = Math.round(Math.min(30, slept * 0.6));
  if (bonus) addCoins(bonus);
  addXp(4);
  addStat('mood', 6);
  document.getElementById('scene').classList.remove('sleeping');
  logSay('Проснулся(ась) (' + Math.round(slept) + ' мин сна)' + (bonus ? `, +${bonus}◉` : '') + '.');
  setFace('happy', 1600);
  renderAll();
}

function removePoop(id, el) {
  const i = pet.poops.findIndex(p => p.id === id);
  if (i < 0) return;
  pet.poops.splice(i, 1);
  addStat('clean', 4); addCoins(1); addXp(1);
  questProgress('clean');
  if (el) el.remove();
  beep(300, .05);
  if (window.Praise) Praise.fire('poop', pet, { force: true });
  renderAll();
}

function setFace(face, ms) {
  ui.face = face;
  renderStage();
  clearTimeout(ui.tempor);
  ui.tempor = setTimeout(() => { ui.face = 'idle'; renderStage(); }, ms || 1500);
}

function currentFace() {
  if (ui.face !== 'idle') return ui.face;
  if (pet.sleeping) return 'sleep';
  if (pet.stats.hunger < 18) return 'sad';
  if (pet.stats.energy < 16) return 'yawn';
  if (pet.stats.mood < 28) return 'sad';
  if (pet.stats.mood < 45) return 'bored';
  if (pet.stats.mood > 88) return 'happy';
  return 'idle';
}

/* ---------------- погода ---------------- */
function weatherOf(d = new Date()) {
  const seed = (d.getDate() * 31 + d.getMonth() * 7 + d.getFullYear()) % 10;
  if (seed < 5) return 'clear';
  if (seed < 8) return 'rain';
  return 'snow';
}

/* ---------------- ПОШАГОВОЕ ВРЕМЯ ---------------- */
function tickOffline(fromTs) {
  const dtH = Math.min((Date.now() - fromTs) / HOUR, 14);
  if (dtH < 0.02) return;
  // если питомец был уложен спать — часть времени он спал, а не «уставал»
  const sleptH = pet.sleeping ? dtH : 0;
  const awakePart = Math.max(0, Math.min(dtH - sleptH, 6));
  addStat('hunger', -6.5 * dtH);
  addStat('energy', pet.sleeping ? 8 * sleptH - 4.5 * awakePart : -4.5 * awakePart);
  if (pet.sleeping && dtH >= 3) {
    pet.sleeping = false;
    pet.sleepStart = 0;
    addStat('mood', 4);
    logSay('Пока тебя не было, питомец выспался.');
  }
  addStat('mood', -4 * dtH);
  addStat('clean', -3 * dtH);
  // вес: голод отощает, сытость восстанавливает (питомец не умирает — худеет)
  if (pet.weight == null) pet.weight = 100;
  pet.weight = Math.max(45, Math.min(125,
    pet.weight - dtH * (pet.stats.hunger < 25 ? 2.4 : 0.3) + (pet.stats.hunger > 65 ? dtH * 1.1 : 0)));
  checkWeightBand();
  const poops = Math.floor(dtH / 2.4);
  for (let i = 0; i < Math.min(poops, 4); i++) spawnPoop(true);
  if (pet.stats.hunger < 20 || pet.stats.clean < 20) addStat('mood', -8);
  const mins = Math.round(dtH * 60);
  logSay(`Тебя не было ${mins < 60 ? mins + ' мин' : Math.round(dtH) + ' ч'} — питомец держался.`);
}

function spawnPoop(silent) {
  if (pet.poops.length >= 5) return;
  pet.poops.push({ id: Math.random().toString(36).slice(2, 8), x: 10 + Math.random() * 70 });
  if (!silent) addStat('clean', -6);
}

/* ---------- ВЕС: голод худеет, но не убивает ---------- */
function weightBand() {
  const w = pet.weight == null ? 100 : pet.weight;
  return w < 65 ? 'thin' : w > 115 ? 'chubby' : 'norm';
}

function checkWeightBand() {
  const band = weightBand();
  if (pet._wBand === undefined) { pet._wBand = band; return; }
  if (pet._wBand === band) return;
  const prev = pet._wBand;
  pet._wBand = band;
  if (band === 'thin' && prev !== 'thin') {
    logSay('Питомец заметно похудел от голода — пора покормить!');
    if (window.Journal) Journal.add('Питомец похудел от голода — нужно кормить чаще', { icon: '⚠️' });
    bubble('я похудел… покорми меня 🥺');
    addStat('mood', -3);
  } else if (band === 'norm' && prev === 'thin') {
    logSay('Питомец снова в нормальной форме — откормился.');
    if (window.Journal) Journal.add('Питомец откормился и снова в форме', { icon: '🍽' });
    bubble('я снова в форме! 🍖');
    setFace('happy', 2000);
  } else if (band === 'chubby' && prev !== 'chubby') {
    logSay('Питомец немного растолстел — самое время для зарядки.');
    if (window.Journal) Journal.add('Питомец растолстел — поможет зарядка', { icon: '💪' });
    bubble('кажется, я пышный… 💪');
  } else if (band === 'norm' && prev === 'chubby') {
    logSay('Питомец пришёл в форму.');
  }
  renderAll();
}

/* ---------- СМЕНА ЭТАПА: заметные изменения ---------- */
function stageUpFx(newIdx) {
  const st = STAGES[newIdx] || { name: 'новый этап' };
  melody([523, 659, 784, 1046, 1318]);
  setFace('happy', 2800);
  toast(`🎉 Новый этап: «${st.name}»!`);
  bubble('Я расту! 🎉');
  logSay(`Питомец вырос — новый этап: «${st.name}».`);
  floatFxAt('#petMover', '🎉');
  floatFxAt('#petMover', '⭐');
  floatFxAt('#petMover', '🌟');
  if (window.Journal) Journal.add(`Новый этап развития: «${st.name}»`, { icon: '🌟' });
  if (window.Praise) Praise.fire('growth', pet);
}

function checkStageChange() {
  const sIdx = stageIndex();
  if (pet._stage === undefined) { pet._stage = sIdx; return; }
  if (sIdx === pet._stage) return;
  const up = sIdx > pet._stage;
  pet._stage = sIdx;
  if (up) stageUpFx(sIdx);
  renderAll();
}

function tick() {
  const now = Date.now();
  if (document.hidden) { pet._lastTick = now; return; }
  const dt = Math.min((now - (pet._lastTick || now)) / 1000, 120);
  pet._lastTick = now;
  if (dt <= 0) return;
  const h = hourNow();
  const routine = routineAt(h);
  const perMin = dt / 60;

  addStat('hunger', -0.11 * perMin);            // ~6.6 в час
  addStat('clean', -0.05 * perMin);             // ~3 в час

  // вес: голод худеет (питомец не умирает — худеет), сытость восстанавливает
  if (pet.weight == null) pet.weight = 100;
  if (pet.stats.hunger < 25) pet.weight = Math.max(45, pet.weight - 4.5 * dt / 3600);
  else if (pet.stats.hunger > 65) pet.weight = Math.min(125, pet.weight + 2.2 * dt / 3600);
  checkWeightBand();
  checkStageChange();
  if (weatherOf() === 'rain' && outdoorOn() && !pet.sleeping) addStat('mood', -0.06 * perMin);

  if (pet.sleeping) {
    addStat('energy', 0.42 * perMin);           // ~25 в час
    addStat('hunger', -0.04 * perMin);
    if (pet.stats.energy >= 99) wake('выспался');
    else if (routine.key !== 'sleep' && (now - pet.sleepStart) > 3 * HOUR) wake('хватит днём спать');
  } else {
    addStat('energy', -0.09 * perMin);          // ~5.4 в час
    addStat('mood', -0.05 * perMin);
    if (routine.key === 'sleep' && pet.stats.energy < 55) {
      if (!pet._sleepNag || now - pet._sleepNag > 6 * MINUTE) {
        pet._sleepNag = now;
        bubble('пора спать… 🌙');
        logSay('Пора спать, но ещё гуляет.');
        addStat('mood', -1.5);
      }
    }
  }

  if (pet.stats.hunger < 20) addStat('mood', -0.05 * perMin);
  if (pet.stats.clean < 25) addStat('mood', -0.04 * perMin);

  // какашки
  pet.poopTimer = (pet.poopTimer || 0) + dt;
  if (!pet.sleeping && pet.poopTimer > 5400) { pet.poopTimer = 0; spawnPoop(false); }
  if (pet.poops.length) addStat('clean', -0.02 * perMin * pet.poops.length);

  // здоровье, привычки, склад характера
  if (window.Balance) Balance.tickBalance(pet);
  if (window.Panel) Panel.tickCare(pet, dt);
  if (window.House) House.tickHouse(pet, dt);
  if (window.Hints && Math.random() < 0.02) Hints.maybeBubble();
  if (window.Growth) {
    Growth.tickHealth(pet, dt);
    Growth.tickLoneliness(pet, dt);
    autoHabitActions(dt);
  }

  // самостоятельное поведение и подсказки предметов
  if (window.Life) Life.tick();

  // планировщик: питомец сам выполняет дела по расписанию (Этап 5)
  if (window.PlannerSchedule) PlannerSchedule.tick();

  // пассивные эффекты жилища и семьи (ТЗ §18–19)
  if (window.Housing && Housing.applyTick) Housing.applyTick();
  if (window.Family && Family.applyTick) Family.applyTick();

  // старость и перерождение
  checkOldAge();

  // задания дня
  ensureQuest();

  save();
  renderHud();
  renderBars();
  renderPoops();
  if (Math.floor(now / 1000) % 6 === 0) renderStage();
}

function ensureQuest() {
  const dk = dayKey();
  if (!pet.quest || pet.quest.day !== dk) {
    const q = QUESTS[Math.floor(Math.random() * QUESTS.length)];
    pet.quest = { day: dk, id: q.id, text: q.text, need: q.need, val: 0, coins: q.coins, xp: q.xp, done: false };
    renderHome();
  }
}

/* =========================================================
   ЖИЗНЕННЫЙ ЦИКЛ: РОЖДЕНИЕ, СТАРОСТЬ, ПЕРЕРОЖДЕНИЕ
   ========================================================= */
const OLD_AGE_STAGE = 6; // индекс этапа «Старость»

function bornWith(data) {
  applyAppearance(data);
  pet.created = true;
  pet.born = Date.now();
  pet.generation = 1;
  pet.fullLives = 0;
  pet.stats = { hunger: 82, energy: 88, mood: 90, clean: 88 };
  pet.xp = 0;
  pet.coins = 40;
  pet.skills = { logic: 0, memory: 0, comm: 0, empathy: 0, creativity: 0, focus: 0 };
  pet.friendCtx = { met: false, friend: null, invites: 0, callsTotal: 0, chatsTotal: 0 };
  pet.poops = [];
  pet.sleeping = false;
  pet.room = 'room';
  pet.log = [];
  pet.quest = null;
  logSay('Появился на свет: ' + pet.name + '.');
  setFace('happy', 2600);
  melody([523, 659, 784, 1046]);
  ensureQuest();
  if (window.Strategy) Strategy.ensureStrategy(pet);
  if (window.Growth) { Growth.ensureHealth(pet); Growth.ensureTemperament(pet); Growth.teachHarm(); }
  if (window.Career) { Career.ensureCareer(pet); Career.ensureFood(pet); }
  renderAll();
  save(true);
  if (window.Rooms && Rooms.current !== 'room') goRoom('room');
  setTimeout(() => bubble('Привет! Я родился 🐣'), 800);
  if (window.Helper) setTimeout(() => Helper.suggestTour(), 1400);
}

function reincarnate(data) {
  // что переходит в новое поколение
  const keep = {
    coins: Math.round(pet.coins * 0.5) + 20,
    skills: {},
    items: pet.owned.slice(),
    generation: (pet.generation || 1) + 1,
    fullLives: (pet.fullLives || 0) + 1,
  };
  const ratio = window.Strategy ? Strategy.legacyRatio(pet) : 0.4;
  Object.keys(pet.skills || {}).forEach(k => {
    keep.skills[k] = Math.round((pet.skills[k] || 0) * ratio);
  });

  // память о друге (доверие переносится частично)
  const oldFriend = pet.friendCtx && pet.friendCtx.friend
    ? Object.assign({}, pet.friendCtx.friend, { trust: Math.round(pet.friendCtx.friend.trust * 0.6) })
    : null;

  pet.generation = keep.generation;
  pet.fullLives = keep.fullLives;
  pet.legacy = { coins: keep.coins, skills: keep.skills, items: keep.items };
  applyAppearance(data);
  pet.born = Date.now();
  pet.xp = 0;
  pet.coins = keep.coins;
  pet.skills = Object.assign({ logic: 0, memory: 0, comm: 0, empathy: 0, creativity: 0, focus: 0 }, keep.skills);
  pet.friendCtx = oldFriend
    ? { met: true, friend: Object.assign({}, oldFriend, { lastTalk: 0 }), invites: 0, callsTotal: 0, chatsTotal: 0 }
    : { met: false, friend: null, invites: 0, callsTotal: 0, chatsTotal: 0 };
  pet.stats = { hunger: 85, energy: 90, mood: 95, clean: 90 };
  pet.poops = [];
  pet.sleeping = false;
  pet.room = 'room';
  pet.log = [];
  pet.quest = null;
  pet.sleepStart = 0;
  // путь развития остаётся с родом, а план и серия — начинаются заново
  const keptPath = (pet.strategy && pet.strategy.path) || null;
  pet.strategy = null;
  if (window.Strategy) {
    Strategy.ensureStrategy(pet);
    if (keptPath) pet.strategy.path = keptPath;
  }

  logSay(`Перерождение! Поколение ${pet.generation}. Наследие: ${keep.coins}◉ и навыки.`);
  melody([392, 523, 659, 784, 1046, 1318]);
  setFace('happy', 3000);
  ensureQuest();
  if (window.Strategy) Strategy.ensureStrategy(pet);
  if (window.Growth) { Growth.ensureHealth(pet); Growth.ensureTemperament(pet); Growth.teachHarm(); }
  if (window.Career) { Career.ensureCareer(pet); Career.ensureFood(pet); }
  renderAll();
  save(true);
  if (window.Rooms && Rooms.current !== 'room') goRoom('room');
  setTimeout(() => bubble('Новая жизнь, поколение ' + pet.generation + ' 🌱'), 700);
}

function applyAppearance(data) {
  if (data.name) pet.name = data.name;
  if (data.species) pet.species = data.species;
  if (data.colors) pet.colors = { body: data.colors.body, accent: data.colors.accent };
  if (data.eyes) pet.eyes = data.eyes;
  pet.blush = !!data.blush;
  pet.freckles = !!data.freckles;
}

function isOld() {
  return stageIndex() >= OLD_AGE_STAGE;
}

/* старость: показываем итоги жизни, предлагаем перерождение */
let oldShown = false;
function checkOldAge() {
  if (!isOld() || oldShown || !pet.created) return;
  oldShown = true;
  logSay('Прожита жизнь. Можно переродиться.');
  showLifeSummary();
}

function lifeTotals() {
  const sk = pet.skills || {};
  const ls = window.Strategy ? Strategy.lifeScore(pet) : { score: 0, rank: '—' };
  const path = window.Strategy ? Strategy.pathOf(Strategy.ensureStrategy(pet).path) : null;
  const best = Object.entries(sk).sort((a, b) => b[1] - a[1])[0] || ['logic', 0];
  const icon = { logic: '🧠', memory: '💡', comm: '🗣', empathy: '🤝', creativity: '🎨', focus: '🧘' };
  return {
    generation: pet.generation || 1,
    days: Math.floor(ageHours() / 24),
    coins: pet.coins,
    items: pet.owned.length,
    friend: pet.friendCtx && pet.friendCtx.friend ? pet.friendCtx.friend.name : null,
    bestSkill: (icon[best[0]] || '') + ' ' + Math.round(best[1]),
    score: ls.score,
    rank: ls.rank,
    path: path ? path.icon + ' ' + path.name : 'путь не выбран',
    streak: window.Strategy ? Strategy.ensureStrategy(pet).streak || 0 : 0,
  };
}

function showLifeSummary() {
  const t = lifeTotals();
  modal('🌙 Старость', `
    Питомец прожил долгую жизнь.<br><br>
    Поколение: <b>${t.generation}</b><br>
    Возраст: <b>${t.days} дн.</b> · Опыт: <b>${Math.round(pet.xp)}</b><br>
    Путь развития: <b>${t.path}</b><br>
    Лучший навык: <b>${t.bestSkill}</b><br>
    Друзей рядом: <b>${t.friend || '—'}</b><br>
    Очки жизни: <b>${t.score}</b> · звание <b>${t.rank}</b><br>
    Серия планов: <b>${t.streak}</b> дн.<br><br>
    <b>Перерождение</b> начнёт новую жизнь с новой внешностью: перейдёт половина монет,
    40% навыков, весь гардероб — и друг будет помнить о вас.
  `, [
    { label: 'Позже' },
    { label: 'Переродиться 🔄', primary: true, onClick: () => openRebirth() },
  ]);
}

let pendingOverlay = null;

function openRebirth() {
  if (!window.Birth) return;
  // закрываем возможные оверлеи игры
  if (window.Skills) Skills.close();
  document.getElementById('gameOverlay')?.classList.remove('on');
  document.getElementById('bathOverlay')?.classList.remove('on');

  // сначала — траурный кадр с прошлым питомцем
  let ov = document.getElementById('passingOverlay');
  if (ov) ov.remove();
  ov = document.createElement('div');
  ov.id = 'passingOverlay';
  ov.className = 'overlay passing';
  const t = lifeTotals();
  ov.innerHTML = `
    <div class="passing-box fadein">
      <div class="passing-stars">✦ ✧ ✦</div>
      <div class="passing-name">${pet.name || 'Питомец'}</div>
      <div class="passing-line">прожил(а) ${t.days} дн. и оставил(а) след</div>
      <div class="passing-svg" id="passingSvg"></div>
      <div class="passing-line small">поколение ${t.generation} завершено</div>
      <button class="btn primary" id="passingNext">Продолжить →</button>
    </div>`;
  document.getElementById('app').appendChild(ov);
  requestAnimationFrame(() => ov.classList.add('on'));

  const holder = ov.querySelector('#passingSvg');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 19');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('class', 'passing-pet');
  holder.appendChild(svg);
  paint(svg, pet, 'sleep');

  ov.querySelector('#passingNext').onclick = () => {
    ov.classList.remove('on');
    setTimeout(() => ov.remove(), 400);
    Birth.open('rebirth', { draft: Birth.random(), onDone: () => { oldShown = false; } });
  };
}

function openBirth() {
  if (!window.Birth) return;
  Birth.open('birth', { onDone: () => { oldShown = false; } });
}



/* =========================================================
   ПРИВЫЧКИ: питомец сам занимается тем, к чему привык
   ========================================================= */
let nextHabitAt = 0;
function autoHabitActions(dt) {
  const now = Date.now();
  if (now < nextHabitAt) return;
  nextHabitAt = now + 45000 + Math.random() * 40000;
  if (pet.sleeping || ui.bathing || ui.playing) return;
  if (document.body.classList.contains('sleep-lock')) return;
  const h = pet.habits || {};
  const habitAct = [
    { id: 'fitness', min: 80, face: 'happy', bubble: 'сам делает зарядку 💪', mood: 3, energy: -3, hp: 2 },
    { id: 'yoga',    min: 80, face: 'happy', bubble: 'дышит в позе дерева 🧘', mood: 4, energy: 1, stress: -4 },
    { id: 'reading', min: 80, face: 'idle',  bubble: 'читает книжку 📚', mood: 2, energy: -1, xp: 3 },
  ];
  const ready = habitAct.filter(a => (h[a.id] || 0) >= a.min);
  if (!ready.length) return;
  const a = ready[Math.floor(Math.random() * ready.length)];
  if (window.Balance) {
    const bal = Balance.ensure(pet);
    bal.addiction = Math.max(0, bal.addiction - 1.5);
  }
  setFace(a.face, 2200);
  bubble(a.bubble);
  floatFxAt('#petMover', a.id === 'fitness' ? '💪' : a.id === 'yoga' ? '🧘' : '📚');
  if (a.mood) addStat('mood', a.mood);
  if (a.energy) addStat('energy', a.energy);
  if (a.xp) addXp(a.xp);
  if (window.Growth) Growth.healthy(pet, a.hp || 0, a.stress || 0);
  if (a.id === 'reading' && window.Skills) Skills.addSkill(pet, 'memory', 1);
  if (a.id === 'fitness' && window.Skills) Skills.addSkill(pet, 'focus', 1);
  if (a.id === 'yoga' && window.Skills) Skills.addSkill(pet, 'focus', 1);
  logSay('Привычка: ' + a.bubble.replace(/[^Ѐ-ӿa-z ]/gi, '').trim() + '.');
}

/* =========================================================
   УЮТ: кастомизация комнаты
   ========================================================= */
const DECOR_ITEMS = [
  { id: 'plant',  name: 'Растение',   icon: '🪴' },
  { id: 'lamp',   name: 'Гирлянда',   icon: '✨' },
  { id: 'poster', name: 'Постер',     icon: '🖼' },
  { id: 'rug',    name: 'Коврик',     icon: '🟪' },
];

function ensureDecor() {
  if (!pet.decor || typeof pet.decor !== 'object') {
    pet.decor = { plant: true, lamp: true, poster: false, rug: true };
  }
  DECOR_ITEMS.forEach(d => { if (typeof pet.decor[d.id] !== 'boolean') pet.decor[d.id] = d.id !== 'poster'; });
  return pet.decor;
}

function applyDecor() {
  const stage = document.querySelector('.stage');
  if (!stage) return;
  const d = ensureDecor();
  DECOR_ITEMS.forEach(it => stage.classList.toggle('decor-' + it.id, !!d[it.id]));
}

function renderWorkGrid() {
  const host = document.getElementById('workGrid');
  if (!host) return;
  const petState = pet;
  if (window.Career) Career.ensureCareer(petState);
  if (window.Career) Career.ensureFood(petState);
  if (window.Career) Career.ensureCareer(petState);
  if (window.Growth) Growth.ensureHealth(petState);
  const job = petState.career && petState.career.job ? Career.jobById(petState.career.job) : null;
  const stock = petState.food ? petState.food.stock : 0;
  const pantry = window.Food ? Food.ensurePantry(petState) : {};
  const canCook = Object.values(pantry).some(v => v > 0);
  const lvl = window.Career ? Career.levels[petState.career.level || 0] : '';
  host.innerHTML = `
    <button class="btn" id="wgJob">${job ? job.icon + ' ' + job.name + ' · ' + lvl : '💼 Выбрать профессию'}</button>
    <button class="btn primary" id="wgWork">💼 Смена на работе</button>
    <button class="btn" id="wgShop">🛒 Магазин · еды ${stock}</button>
    <button class="btn" id="wgDelivery">📦 Доставка (18◉)</button>
    <button class="btn" id="wgLessons">📚 Уроки здоровья</button>`;
  const on = (id, fn) => { const b = document.getElementById(id); if (b) b.onclick = fn; };
  on('wgJob', () => Career.openCareerChoice());
  on('wgWork', () => Career.startWork());
  on('wgShop', () => Career.openShop());
  on('wgDelivery', () => Career.orderDelivery());
  on('wgLessons', () => Lessons.open());
}

function renderDecor() {
  const host = document.getElementById('decorGrid');
  if (!host) return;
  const d = ensureDecor();
  host.innerHTML = DECOR_ITEMS.map(it =>
    `<button class="decor-item${d[it.id] ? ' on' : ''}" data-decor="${it.id}">
       <span class="decor-ic">${it.icon}</span><span class="decor-name">${it.name}</span>
       <span class="decor-state">${d[it.id] ? '✓' : ''}</span>
     </button>`).join('');
  host.querySelectorAll('[data-decor]').forEach(b => {
    b.onclick = () => {
      const id = b.dataset.decor;
      d[id] = !d[id];
      applyDecor();
      renderDecor();
      beep(d[id] ? 780 : 480, .06);
      toast(d[id] ? 'Добавили уют ✨' : 'Убрали');
      save(true);
    };
  });
}

/* =========================================================
   ДЕЙСТВИЯ ПРЕДМЕТОВ
   ========================================================= */
function dustPuff(ms) {
  const dust = document.getElementById('dust');
  if (!dust) return;
  const n = Math.max(2, Math.min(8, Math.round((ms || 600) / 180)));
  for (let i = 0; i < n; i++) setTimeout(() => {
    const p = document.createElement('div');
    p.className = 'puff';
    p.style.left = (48 + Math.random() * 6) + '%';
    dust.appendChild(p);
    setTimeout(() => p.remove(), 800);
  }, i * 90);
}

function floatFxAt(selector, symbol) {
  const node = typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (!node) { floatFx(symbol, null); return; }
  const r = node.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'float';
  el.textContent = symbol;
  el.style.left = (r.left + r.width / 2) + 'px';
  el.style.top = (r.top + r.height * 0.4) + 'px';
  document.getElementById('fxLayer').appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

function actYawn() {
  setFace('sleep', 2200);
  bubble('а-а-ах… 💤');
  floatFxAt('#petMover', '💤');
  beep(300, .22, 'sine', .03);
  addStat('energy', -1);
  logSay('Зевнул(а) — пора отдохнуть.');
  renderAll();
}

function sleepPrompt() {
  modal('🛏 Пора спать?', 'Питомец зевнул и забрался на кровать. Уложить его спать?',
    [{ label: 'Не сейчас' }, { label: 'Уложить 💤', primary: true, onClick: () => actSleepToggle() }]);
}

function actCode() {
  if (pet.sleeping) return;
  const gain = 3 + Math.round((pet.skills.logic || 0) / 25);
  addXp(gain); addStat('mood', 2); addStat('energy', -3);
  if (window.Skills) { Skills.addSkill(pet, 'logic', 2.5); Skills.addSkill(pet, 'focus', 1.5); }
  setFace('happy', 1600);
  addCoins(3);
  const lines = ['пишет код…', 'ищет багу…', 'запушил(а) коммит', 'читает документацию'];
  bubble(lines[Math.floor(Math.random() * lines.length)]);
  floatFxAt('.r-desk', '💻');
  beep(660, .05); setTimeout(() => beep(880, .05), 90);
  logSay('Посидел(а) за ноутбуком: +' + gain + ' опыта, логика растёт.');
  questProgress('train');
  renderAll();
}

function actWindow() {
  if (pet.sleeping) return;
  const w = weatherOf();
  const hrs = hourNow();
  const night = hrs >= 21 || hrs < 6.5;
  const texts = {
    rain: 'дождь стучит по стеклу 🌧',
    snow: 'снежинки кружатся ❄',
    clear: night ? 'звёзды такие яркие ✨' : 'облака плывут ☁',
  };
  bubble(texts[w] || texts.clear);
  setFace('happy', 2200);
  addStat('mood', 4);
  floatFxAt('.r-window', night ? '✨' : '☁');
  if (window.Skills) Skills.addSkill(pet, 'creativity', 2);
  logSay('Посмотрел(а) в окно: ' + (texts[w] || texts.clear));
  renderAll();
}

function actDresser() {
  if (pet.sleeping) return;
  bubble('выбирает наряд…');
  floatFxAt('.r-dresser', '👕');
  const tab = document.querySelector('.tab[data-tab="style"]');
  if (tab) tab.click();
  addStat('mood', 3);
  renderAll();
}

function actMirror() {
  if (pet.sleeping) return;
  bubble(pet.stats.mood > 60 ? 'я сегодня милаха ✨' : 'надо бы причесаться…');
  setFace('happy', 2000);
  addStat('mood', 4);
  addStat('clean', 3);
  floatFxAt('.r-mirror', '🪞');
  if (window.Skills) Skills.addSkill(pet, 'empathy', 1.5);
  renderAll();
}

function actSofa() {
  if (pet.sleeping) return;
  addStat('energy', 8); addStat('mood', 5);
  setFace('happy', 2400);
  bubble('уютно… 🛋');
  floatFxAt('.r-sofa', '💤');
  beep(420, .1, 'sine', .03);
  logSay('Повалялся(ась) на диване (+8 энергии).');
  renderAll();
}

function actCook() {
  if (pet.sleeping) return;
  addStat('mood', 3); addXp(3);
  bubble('пахнет вкусно 🍲');
  floatFxAt('.r-stove', '🍲');
  if (Math.random() < .3) { addCoins(-2); toast('Потратил 2◉ на продукты'); }
  logSay('Понюхал(а) еду на плите.');
  renderAll();
}

function actTable() {
  if (pet.sleeping) return;
  addStat('mood', 3); addXp(2);
  bubble('сидит за столом');
  floatFxAt('.r-table', '🍽');
  logSay('Посидел(а) за столом, глядя в окно.');
  renderAll();
}

function actSnack() {
  if (pet.sleeping) return;
  if (pet.coins < 3) { toast('Нужно 3◉ на попкорн'); return; }
  addCoins(-3);
  addStat('hunger', 6); addStat('mood', 4);
  bubble('хруст-хруст 🍿');
  floatFxAt('.r-coffee', '🍿');
  logSay('Хрустнул(а) попкорном.');
  renderAll();
}

/* =========================================================
   КОМНАТЫ
   ========================================================= */
let roomAnimTimer = 0;

function initRooms() {
  const host = document.getElementById('roomsHost');
  const tabs = document.getElementById('roomTabs');
  if (!host || !window.Rooms) return;

  // вкладки комнат
  if (tabs) {
    tabs.innerHTML = '';
    Rooms.list
      .filter(r => !r.generic || (window.Housing && Housing.isOwned && Housing.isOwned(r.id)))
      .forEach(r => {
      const b = document.createElement('button');
      b.className = 'room-tab' + (r.id === pet.room ? ' on' : '');
      b.dataset.room = r.id;
      b.textContent = r.icon;
      b.title = r.name;
      b.onclick = () => goRoom(r.id);
      tabs.appendChild(b);
    });
  }

  Rooms.mount(host, { onChange: () => { renderRoomHint(); save(true); } });
  if (pet.room && pet.room !== Rooms.current) Rooms.set(pet.room, true);
  renderRoomHint();

  const prev = document.getElementById('roomPrev');
  const next = document.getElementById('roomNext');
  if (prev) prev.onclick = () => goRoom(Rooms.next(-1).id);
  if (next) next.onclick = () => goRoom(Rooms.next(1).id);

  // свайп по сцене переключает комнаты, если питомец не спит
  const stage = document.querySelector('.stage');
  let sx = null;
  stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx;
    sx = null;
    if (Math.abs(dx) > 60 && !pet.sleeping && !ui.playing && !ui.bathing) {
      goRoom(Rooms.next(dx < 0 ? 1 : -1).id);
    }
  }, { passive: true });

  // жизнь в комнатах: мигание экранов, пар
  clearInterval(roomAnimTimer);
  roomAnimTimer = setInterval(() => {
    if (document.hidden) return;
    document.querySelectorAll('.r-monitor-ui').forEach(n => {
      n.style.filter = Math.random() > .5 ? 'brightness(1.25)' : 'brightness(.92)';
    });
    document.querySelectorAll('.r-tv-game').forEach(n => {
      const px = n.querySelectorAll('.r-pixel');
      px.forEach(p => { p.style.left = (12 + Math.random() * 68) + '%'; });
    });
  }, 1400);
}

function transitionVeil() {
  const v = document.getElementById('roomVeil');
  if (!v) return;
  v.classList.remove('on');
  void v.offsetWidth;
  v.classList.add('on');
  setTimeout(() => v.classList.remove('on'), 520);
}

function goRoom(id) {
  if (!window.Rooms) return;
  const changed = id !== Rooms.current;
  Rooms.set(id);
  pet.room = id;
  if (changed) {
    if (window.Life) { Life.resetPosition(); Life.clearSpot(); }
    transitionVeil();
  }
  const info = Rooms.info(id);
  if (changed) {
    beep(620, .05);
    bubble(info ? info.name + ' — ' + (info.hint || '') : '', 2400);
  }
  renderRoomHint();
  save(true);
}

function renderRoomHint() {
  const info = window.Rooms ? Rooms.info() : null;
  const hint = document.getElementById('roomHint');
  const name = document.getElementById('roomName');
  if (name && info) name.textContent = info.name;
  if (hint && info) hint.textContent = info.hint || '';
  document.querySelectorAll('.room-tab').forEach(b =>
    b.classList.toggle('on', b.dataset.room === (info ? info.id : 'room')));
}

/* какая комната подходит действию */
function roomFor(action) {
  return { feed: 'kitchen', clean: 'bath', play: 'living', walk: 'room', sleep: 'room', pet: 'room' }[action] || 'room';
}

/* =========================================================
   РЕНДЕР
   ========================================================= */
function renderHud() {
  document.getElementById('petName').textContent = pet.name || 'Питомец';
  const st = STAGES[stageIndex()];
  const sp = SPECIES.find(s => s.id === pet.species);
  document.getElementById('petSub').textContent =
    `${st.name} · ${sp ? sp.name : ''}` + (pet.generation > 1 ? ` · пок. ${pet.generation}` : '');
  document.getElementById('coins').textContent = pet.coins;
  const d = new Date();
  document.getElementById('clock').textContent =
    String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function renderBars() {
  document.querySelectorAll('.bar').forEach(b => {
    const k = b.dataset.key;
    const v = Math.round(pet.stats[k]);
    b.querySelector('b').style.width = Math.max(2, v) + '%';
    b.classList.toggle('low', v < 28);
  });
}

function initStars() {
  const box = document.getElementById('stars');
  if (box.dataset.init === '1') return;
  box.dataset.init = '1';
  box.innerHTML = '';
  for (let i = 0; i < 26; i++) {
    const st = document.createElement('div');
    st.className = 'star';
    st.style.left = Math.random() * 100 + '%';
    st.style.top = Math.random() * 68 + '%';
    st.style.animationDelay = (Math.random() * 2.4).toFixed(2) + 's';
    if (Math.random() > .8) { st.style.width = '3px'; st.style.height = '3px'; }
    box.appendChild(st);
  }
}

function renderStage() {
  const svg = document.getElementById('petSvg');
  if (!svg) return;
  paint(svg, pet, currentFace());

  // визуальный рост: этап увеличивает питомца, голод — худеет (но не исчезает)
  const sIdx = Math.min(stageIndex(), 9);
  const stageScale = [0.58, 0.68, 0.78, 0.88, 1, 1.05, 1.09, 1.12, 1.14, 1.15][sIdx];
  const w = pet.weight == null ? 100 : pet.weight;
  const thin = Math.max(0, Math.min(1, (w - 45) / 55));       // 0 — худой, 1 — норма/пышный
  const base = 108;
  svg.style.width = Math.round(base * stageScale * (0.8 + 0.2 * thin)) + 'px';
  svg.style.height = Math.round(base * stageScale * (1 + 0.12 * (1 - thin))) + 'px';

  svg.classList.toggle('walk', !pet.sleeping && ui.face === 'idle' && !document.hidden);
  svg.classList.toggle('sleeping', pet.sleeping);
  svg.classList.toggle('sad', !pet.sleeping && (pet.stats.mood < 28 || pet.stats.hunger < 20));
  const veil = document.getElementById('sleepVeil');
  if (veil) veil.classList.toggle('on', pet.sleeping);
  const sceneEl = document.getElementById('scene');
  if (sceneEl) sceneEl.classList.toggle('sleeping', pet.sleeping);
  if (pet.sleeping) { walkAnimStop(); exitOutdoor(); }

  // освещение комнаты: день / вечер / ночь
  const h = hourNow();
  const night = h >= 21 || h < 6.5;
  const evening = h >= 18 && h < 21;
  const lit = pet.sleeping || night;
  document.documentElement.style.setProperty('--room-dim',
    lit ? '.52' : evening ? '.76' : '1');

  document.querySelectorAll('.r-window').forEach(w => w.classList.toggle('night', lit));
  // телевизор и мониторы включаются вечером и ночью
  document.querySelectorAll('.r-tv, .r-monitor').forEach(n => n.classList.toggle('off', !(evening || lit)));

  const stars = document.getElementById('stars');
  if (stars) stars.style.opacity = lit ? .55 : 0;

  const badge = document.getElementById('statusBadge');
  if (badge) badge.textContent = statusText();
  renderWeather();
}

function statusText() {
  if (pet.sleeping) return 'спит 💤';
  if (pet.stats.hunger < 20) return 'голоден 🍖';
  if (pet.stats.clean < 22) return 'грязный 🫧';
  if (pet.stats.mood < 28) return 'грустит 😢';
  if (pet.stats.energy < 20) return 'устал 😴';
  if (window.Rooms && Rooms.current !== 'room') return (Rooms.info().name || '').toLowerCase() + ' 🏠';
  const r = routineAt(hourNow());
  if (r.key === 'walk') return 'гуляет 🌳';
  if (r.key === 'play' || r.key === 'study') return 'играет 🎾';
  if (r.key === 'sleep') return 'гуляет (пора спать)';
  return 'гуляет 🐾';
}

function renderPoops() {
  const box = document.getElementById('poops');
  const ids = pet.poops.map(p => p.id).join(',');
  if (box.dataset.ids === ids) return;
  box.dataset.ids = ids;
  box.innerHTML = '';
  pet.poops.forEach(p => {
    const el = document.createElement('div');
    el.className = 'poop';
    el.style.left = p.x + '%';
    el.onclick = () => removePoop(p.id, el);
    box.appendChild(el);
  });
}

function outdoorOn() {
  const n = document.getElementById('outdoorScene');
  return !!n && n.classList.contains('on');
}

function renderWeather() {
  // 1) дождь и снег — ТОЛЬКО на улице, в квартире их быть не может
  const box = document.getElementById('weatherFx');
  if (box) {
    const w = weatherOf();
    if (!outdoorOn() || pet.sleeping) {
      if (box.dataset.w !== 'off') { box.dataset.w = 'off'; box.innerHTML = ''; }
    } else {
      const key = w + (pet.sleeping ? 's' : '');
      if (box.dataset.w !== key) {
        box.dataset.w = key;
        box.innerHTML = '';
        if (w === 'rain') {
          for (let i = 0; i < 30; i++) {
            const el = document.createElement('div');
            el.className = 'drop';
            el.style.left = Math.random() * 100 + '%';
            el.style.top = '-12px';
            el.style.animationDuration = (0.45 + Math.random() * 0.5) + 's';
            el.style.animationDelay = (Math.random() * 1.5) + 's';
            box.appendChild(el);
          }
        } else if (w === 'snow') {
          for (let i = 0; i < 26; i++) {
            const el = document.createElement('div');
            el.className = 'snow';
            el.style.left = Math.random() * 100 + '%';
            el.style.top = '-10px';
            el.style.animationDuration = (3 + Math.random() * 3) + 's';
            el.style.animationDelay = (Math.random() * 3) + 's';
            box.appendChild(el);
          }
        }
      }
    }
  }

  // 2) капли/снежинки на стекле — видно, что на улице непогода, но в комнате сухо
  const w2 = weatherOf();
  document.querySelectorAll('.r-window-glass').forEach(g => {
    const want = w2;
    if (g.dataset.w === want) return;
    g.dataset.w = want;
    g.querySelectorAll('.w-drop,.w-flake').forEach(n => n.remove());
    if (want === 'rain') {
      for (let i = 0; i < 5; i++) {
        const d = document.createElement('div');
        d.className = 'w-drop';
        d.style.left = (10 + Math.random() * 78) + '%';
        d.style.top = (Math.random() * 20) + '%';
        d.style.animationDuration = (1.6 + Math.random() * 1.6) + 's';
        d.style.animationDelay = (Math.random() * 1.5) + 's';
        g.appendChild(d);
      }
    } else if (want === 'snow') {
      for (let i = 0; i < 6; i++) {
        const f = document.createElement('div');
        f.className = 'w-flake';
        f.style.left = (8 + Math.random() * 82) + '%';
        f.style.top = (Math.random() * 25) + '%';
        f.style.animationDuration = (3 + Math.random() * 2) + 's';
        f.style.animationDelay = (Math.random() * 2) + 's';
        g.appendChild(f);
      }
    }
  });

  // 3) улица: небо, солнце, ночь
  const out = document.getElementById('outdoorScene');
  if (out) {
    const h = hourNow();
    const night = h >= 21 || h < 6.5;
    out.classList.toggle('night', night);
    out.classList.toggle('rain', w2 === 'rain');
    out.classList.toggle('snow', w2 === 'snow');
    const badge = document.getElementById('outBadge');
    if (badge) badge.textContent = { clear: 'на прогулке', rain: 'дождь ☔', snow: 'снег ❄' }[w2];
  }
}

/* прогулка: выходим на улицу */
let walkTimerOut = 0;
function enterOutdoor() {
  const out = document.getElementById('outdoorScene');
  if (!out) return;
  out.classList.add('on');
  document.querySelector('.stage')?.classList.add('outside');
  // питомец гуляет по улице: переносим спрайт в уличную сцену
  const scene = document.getElementById('scene');
  if (scene) scene.classList.add('outside');
  renderWeather();
  clearTimeout(walkTimerOut);
  walkTimerOut = setTimeout(() => {
    const s2 = document.getElementById('scene');
    if (s2) s2.classList.remove('outside');
    out.classList.remove('on');
    document.querySelector('.stage')?.classList.remove('outside');
    renderWeather();
  }, 9000);
}

function exitOutdoor() {
  clearTimeout(walkTimerOut);
  const out = document.getElementById('outdoorScene');
  if (out) out.classList.remove('on');
  const scene = document.getElementById('scene');
  if (scene) scene.classList.remove('outside');
  document.querySelector('.stage')?.classList.remove('outside');
  renderWeather();
}

function renderHome() {
  const r = routineAt(hourNow());
  document.getElementById('routineLine').textContent = r.label + ' · ' + routineRange(r);
  const idx = stageIndex();
  const cur = STAGES[idx];
  const next = STAGES[idx + 1];
  document.getElementById('stageName').textContent = 'Этап: ' + cur.name;
  const progress = next
    ? Math.min(100, (pet.xp - cur.xp) / (next.xp - cur.xp) * 100)
    : 100;
  document.getElementById('xpFill').style.width = Math.max(2, progress) + '%';
  document.getElementById('xpText').textContent = next
    ? `${Math.round(pet.xp)} / ${next.xp} xp · возраст ${Math.floor(ageHours())} ч`
    : `${Math.round(pet.xp)} xp · максимум`;

  if (pet.quest) {
    document.getElementById('questLine').textContent =
      pet.quest.done
        ? `✅ «${pet.quest.text}» — +${pet.quest.coins}◉`
        : `${pet.quest.text} (${pet.quest.val}/${pet.quest.need}) → +${pet.quest.coins}◉ +${pet.quest.xp}xp`;
    document.getElementById('questFill').style.width =
      Math.max(2, pet.quest.val / pet.quest.need * 100) + '%';
  }
}

function routineRange(r) {
  const f = h => (Math.floor(h) === 24 ? '24:00' : String(Math.floor(h)).padStart(2, '0') + ':' + (h % 1 ? '30' : '00'));
  return f(r.from) + '–' + f(r.to);
}

function renderCare() {
  const shop = document.getElementById('foodShop');
  shop.innerHTML = '';
  FOODS.forEach(f => {
    const card = document.createElement('div');
    card.className = 'itemcard';
    card.innerHTML = `<div class="nm">${f.name}</div>
      <div class="pr">+${f.hunger} сытость · ${f.price}◉</div>
      <button class="btn primary" data-food="${f.id}">Съесть</button>`;
    card.querySelector('button').onclick = () => feedFood(f);
    shop.appendChild(card);
  });

  const list = document.getElementById('statsList');
  const st = pet.stats;
  const rows = [
    ['Возраст', Math.floor(ageHours()) + ' ч'],
    ['Вес', (pet.weight == null ? 100 : Math.round(pet.weight)) + ' · ' +
      ({ thin: 'худой', norm: 'норма', chubby: 'пышный' }[weightBand()])],
    ['Сытость', Math.round(st.hunger) + '%'],
    ['Энергия', Math.round(st.energy) + '%'],
    ['Настроение', Math.round(st.mood) + '%'],
    ['Чистота', Math.round(st.clean) + '%'],
    ['Опыт', Math.round(pet.xp) + ' xp'],
    ['Монеты', pet.coins + '◉'],
    ['Сон', pet.sleeping ? 'спит с ' + new Date(pet.sleepStart).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : 'бодрствует'],
    ['Погода за окном', { clear: 'ясно', rain: 'дождь', snow: 'снег' }[weatherOf()]],
    ['Какашек на полу', pet.poops.length],
  ];
  list.innerHTML = rows.map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join('');

  const log = document.getElementById('logList');
  log.innerHTML = pet.log.slice(0, 20).map(l => {
    const d = new Date(l.t);
    const t = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    return `<li><b>${t}</b> ${l.text}</li>`;
  }).join('') || '<li>Пока тихо…</li>';
}

function renderDay() {
  const tl = document.getElementById('timeline');
  const nowH = hourNow();
  const cur = routineAt(nowH);
  tl.innerHTML = '';

  // одна 24-часовая полоса + маркер «сейчас»
  const strip = document.createElement('div');
  strip.className = 'daystrip';
  ROUTINE.forEach(r => {
    const seg = document.createElement('div');
    seg.className = 'seg' + (r.key === 'sleep' ? ' night' : '') + (r === cur ? ' now' : '');
    seg.style.width = ((r.to - r.from) / 24 * 100) + '%';
    seg.title = routineRange(r) + ' · ' + r.label;
    strip.appendChild(seg);
  });
  const mk = document.createElement('div');
  mk.className = 'nowmk';
  mk.style.left = (nowH / 24 * 100) + '%';
  strip.appendChild(mk);
  tl.appendChild(strip);

  const hours = document.createElement('div');
  hours.className = 'dayhours';
  ['00', '06', '12', '18', '24'].forEach(h => { hours.innerHTML += `<span>${h}</span>`; });
  tl.appendChild(hours);

  ROUTINE.forEach(r => {
    const row = document.createElement('div');
    row.className = 'rowline' + (r === cur ? ' on' : '');
    row.innerHTML = `<span class="ico">${r.key === 'sleep' ? '🌙' : r.key === 'nap' ? '💤' : r.key === 'dinner' || r.key === 'breakfast' ? '🍽' : r.key === 'wash' ? '🫧' : r.key === 'walk' ? '🌳' : '🎈'}</span>
      <span class="tm">${routineRange(r)}</span>
      <span class="nm">${r.label}</span>
      ${r === cur ? '<span class="tag">сейчас</span>' : ''}`;
    tl.appendChild(row);
  });

  const r = routineAt(nowH);
  document.getElementById('dayHint').textContent =
    r.key === 'sleep'
      ? 'Сейчас время сна. Если питомец не спит — он устанет и расстроится.'
      : `Сейчас по режиму: ${r.label}. Отбой — в 21:30.`;
}

/* --------- редактор внешности --------- */
function renderStyle() {
  paint(document.getElementById('previewSvg'), pet, 'happy');

  const box = document.getElementById('creator');
  // внешность (вид, цвет, глаза) фиксируется при рождении — после него меняем только одежду
  const born = !!pet.created;
  const lock = document.getElementById('lookLock');
  if (lock) lock.classList.toggle('show', born);
  if (box) box.classList.toggle('locked', born);

  if (born) {
    // заблокированный вид: только имя и краткая справка
    box.innerHTML = `
      <div class="look-fixed">
        <div class="look-fixed-t">🔒 Внешность зафиксирована при рождении</div>
        <div class="muted small">Вид, цвет тела, глаза и детали выбираются на экране рождения и больше не меняются.
        Здесь можно поменять имя и одежду — она покупается в гардеробе ниже.</div>
        <div class="field">
          <div class="lbl">Имя питомца</div>
          <input type="text" id="nameInput" maxlength="14" value="${(pet.name || '').replace(/"/g, '&quot;')}">
        </div>
      </div>`;
    const ni = document.getElementById('nameInput');
    ni.addEventListener('input', e => {
      pet.name = e.target.value.trim().slice(0, 14);
      renderHud(); save(true);
    });
    renderWardrobe();
    return;
  }

  if (box.dataset.init !== '1') {
    box.dataset.init = '1';
    box.innerHTML = `
      <div class="field">
        <div class="lbl">Имя питомца</div>
        <input type="text" id="nameInput" maxlength="14" placeholder="Например: Пиксель">
      </div>
      <div class="field">
        <div class="lbl">Вид</div>
        <div class="pills" id="speciesPills"></div>
      </div>
      <div class="field">
        <div class="lbl">Цвет тела</div>
        <div class="swatches" id="bodySw"></div>
      </div>
      <div class="field">
        <div class="lbl">Цвет акцента <b id="accLabel"></b></div>
        <div class="swatches" id="accSw"></div>
      </div>
      <div class="field">
        <div class="lbl">Глаза</div>
        <div class="pills" id="eyePills"></div>
      </div>
      <div class="field">
        <div class="lbl">Детали</div>
        <div class="pills">
          <button class="pill" id="blushBtn">Румянец</button>
          <button class="pill" id="freckBtn">Веснушки</button>
        </div>
      </div>`;

    document.getElementById('nameInput').addEventListener('input', e => {
      pet.name = e.target.value.trim().slice(0, 14);
      renderHud(); save(true);
    });

    const sp = document.getElementById('speciesPills');
    SPECIES.forEach(s => {
      const b = document.createElement('button');
      b.className = 'pill'; b.textContent = s.name; b.dataset.sp = s.id;
      b.onclick = () => { pet.species = s.id; beep(700, .05); renderStyle(); save(true); };
      sp.appendChild(b);
    });

    const bs = document.getElementById('bodySw');
    PALETTE.forEach(c => {
      const d = document.createElement('div');
      d.className = 'sw'; d.style.background = c; d.dataset.c = c;
      d.onclick = () => { pet.colors.body = c; beep(620, .04); renderStyle(); save(true); };
      bs.appendChild(d);
    });

    const as = document.getElementById('accSw');
    PALETTE.forEach(c => {
      const d = document.createElement('div');
      d.className = 'sw'; d.style.background = c; d.dataset.c = c;
      d.onclick = () => { pet.colors.accent = c; beep(660, .04); renderStyle(); save(true); };
      as.appendChild(d);
    });

    const ep = document.getElementById('eyePills');
    EYES.forEach(e => {
      const b = document.createElement('button');
      b.className = 'pill'; b.textContent = e.name; b.dataset.eye = e.id;
      b.onclick = () => { pet.eyes = e.id; beep(740, .04); renderStyle(); save(true); };
      ep.appendChild(b);
    });

    document.getElementById('blushBtn').onclick = () => { pet.blush = !pet.blush; renderStyle(); save(true); };
    document.getElementById('freckBtn').onclick = () => { pet.freckles = !pet.freckles; renderStyle(); save(true); };
  }

  document.getElementById('nameInput').value = pet.name || '';
  document.querySelectorAll('#speciesPills .pill').forEach(b =>
    b.classList.toggle('on', b.dataset.sp === pet.species));
  document.querySelectorAll('#bodySw .sw').forEach(d =>
    d.classList.toggle('on', d.dataset.c === pet.colors.body));
  document.querySelectorAll('#accSw .sw').forEach(d =>
    d.classList.toggle('on', d.dataset.c === pet.colors.accent));
  document.querySelectorAll('#eyePills .pill').forEach(b =>
    b.classList.toggle('on', b.dataset.eye === pet.eyes));
  document.getElementById('blushBtn').classList.toggle('on', pet.blush);
  document.getElementById('freckBtn').classList.toggle('on', pet.freckles);
  document.getElementById('accLabel').textContent = '';

  renderWardrobe();
}

let currentSlot = 'hat';

function renderWardrobe() {
  const slots = document.getElementById('slots');
  slots.innerHTML = '';
  SLOTS.forEach(s => {
    const id = pet.outfit[s.id];
    const item = CLOTHES.find(c => c.id === id);
    const d = document.createElement('div');
    d.className = 'slot' + (currentSlot === s.id ? ' on' : '');
    d.innerHTML = `<span class="sl">${s.name}</span><span class="sv">${item ? item.name : '—'}</span>`;
    d.onclick = () => { currentSlot = s.id; renderWardrobe(); beep(500, .03); };
    slots.appendChild(d);
  });

  const grid = document.getElementById('itemGrid');
  grid.innerHTML = '';
  const st = stageIndex();
  const items = CLOTHES.filter(c => c.slot === currentSlot);

  // кнопка "снять"
  const none = document.createElement('div');
  none.className = 'it' + (!pet.outfit[currentSlot] ? ' on' : '');
  none.innerHTML = `<span style="font-size:13px">∅</span><span>снять</span>`;
  none.onclick = () => {
    pet.outfit[currentSlot] = null;
    beep(380, .04); renderStyle(); renderStage(); save(true);
  };
  grid.appendChild(none);

  items.forEach(c => {
    const owned = pet.owned.includes(c.id);
    const locked = st < c.stage;
    const d = document.createElement('div');
    d.className = 'it' + (pet.outfit[currentSlot] === c.id ? ' on' : '') + (locked ? ' locked' : '');
    d.innerHTML = `<div style="width:16px;height:16px;background:${c.main};border:1px solid #0006;border-radius:3px"></div>
      <span>${c.name}</span>
      ${locked ? `<div class="lk">ур.${c.stage}</div>` : (!owned ? `<div class="lk">${c.price}◉</div>` : '')}`;
    d.onclick = () => {
      if (locked) { toast('Откроется на этапе «' + STAGES[c.stage].name + '»'); beep(180, .1, 'sawtooth'); return; }
      if (!owned) {
        if (pet.coins < c.price) { toast('Мало монет: нужно ' + c.price + '◉'); beep(180, .1, 'sawtooth'); return; }
        addCoins(-c.price);
        pet.owned.push(c.id);
        toast('Куплено: ' + c.name + ' (−' + c.price + '◉)');
        logSay('Купил(а) одежду: ' + c.name + '.');
        melody([800, 1000]);
      }
      pet.outfit[currentSlot] = pet.outfit[currentSlot] === c.id ? null : c.id;
      beep(620, .05);
      renderAll(); save(true);
    };
    grid.appendChild(d);
  });
}

function renderAll() {
  ensureQuest();
  renderHud();
  renderBars();
  renderStage();
  renderPoops();
  renderHome();
  renderCare();
  renderStyle();
  applyDecor();
  renderDecor();
  renderDay();
  if (window.Balance) Balance.renderBalanceBlock();
  if (window.Growth) Growth.renderProfile();
  if (window.House) House.renderBadge();
  if (window.Panel && Panel.state.open) Panel.render();
  if (window.Hints) Hints.render();
  if (window.Feelings) Feelings.renderCard();
  if (window.Badges) Badges.check(pet);
  if (window.Journal) renderLifePanel();
  if (window.Planner) Planner.renderHomeCard();
  renderWorkGrid();
  if (window.Strategy) { Strategy.ensurePlan(pet); Strategy.checkGoals(); Strategy.renderStrategyPanel(); }
  if (window.Balance) Balance.renderBalanceBlock();
  if (window.Growth) Growth.renderProfile();
  renderWorkGrid();
  if (window.Strategy) { Strategy.ensurePlan(pet); Strategy.checkGoals(); Strategy.renderStrategyPanel(); }
  renderPlanPanel();
  if (window.Skills) Skills.renderSkillsPanel();
  if (window.Friend) Friend.renderFriendPanel();
  applyDecor();
}

/* --------- панель «Дневник» --------- */
function renderLifePanel() {
  if (window.Journal) Journal.renderPanel();
  if (window.Badges) Badges.renderBadges();
}

/* --------- панель «План» --------- */
function renderPlanPanel() {
  if (!window.Planner) return;
  const disc = (pet.habits && pet.habits.discipline) || 0;
  const ws = Planner.weekStats();
  const c = Planner.completion(0);
  const dw = document.getElementById('discWrap');
  if (dw) {
    const h = window.House ? House.ensure(pet) : null;
    dw.innerHTML = `
      <div class="disc-row"><span>🧹 Дисциплинированность</span><b style="margin-left:auto">${Math.round(disc)}</b></div>
      <div class="disc-bar"><b style="width:${disc}%"></b></div>
      <div class="muted small">${disc >= 80 ? 'Привычка закреплена: питомец сам следит за порядком'
        : disc >= 40 ? 'Привычка формируется — продолжай убираться регулярно'
        : 'Растёт от уборок и от выполненных дел в плане'}</div>
      <div class="disc-row" style="margin-top:8px"><span>🗓 План на сегодня</span><b style="margin-left:auto">${c.done}/${c.total}</b></div>
      <div class="disc-row"><span>📈 За неделю</span><b style="margin-left:auto">${ws.pct}%</b></div>
      ${h ? `<div class="disc-row"><span>🧽 Грязь в доме</span><b style="margin-left:auto">${House.dirtLevel(pet)}%</b></div>` : ''}`;
  }
  const tp = document.getElementById('timerPresetsPanel');
  if (tp && !tp.dataset.init) {
    tp.dataset.init = '1';
    tp.innerHTML = Planner.timers.map(t =>
      `<button class="pill-s" data-panel-timer="${t.id}">${t.icon} ${t.name} ${t.mins} мин</button>`).join('');
    tp.querySelectorAll('[data-panel-timer]').forEach(b => {
      b.onclick = () => Planner.openTimer(b.dataset.panelTimer);
    });
  }
}

/* =========================================================
   ВЗАИМОДЕЙСТВИЕ
   ========================================================= */
function sprayBubbles() {
  for (let i = 0; i < 6; i++) setTimeout(() => floatFx('🫧', null), i * 90);
}

function bindUI() {
  document.querySelectorAll('.tab').forEach(t => {
    t.onclick = () => {
      document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
      document.querySelectorAll('.panel').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      document.getElementById('panel-' + t.dataset.tab).classList.add('active');
      beep(560, .04);
      if (t.dataset.tab === 'style') { renderStyle(); }
      if (t.dataset.tab === 'day') { renderDay(); }
      if (t.dataset.tab === 'care') { renderCare(); }
      if (t.dataset.tab === 'skills' && window.Skills) { Skills.renderSkillsPanel(); }
      if (t.dataset.tab === 'strategy' && window.Strategy) { Strategy.renderStrategyPanel(); }
      if (t.dataset.tab === 'profile' && window.Growth) { Growth.renderProfile(); }
      if (t.dataset.tab === 'friend' && window.Friend) { Friend.renderFriendPanel(); }
      if (t.dataset.tab === 'plan') { renderPlanPanel(); }
      if (t.dataset.tab === 'life') { renderLifePanel(); }
    };
  });

  document.querySelectorAll('[data-act]').forEach(b => {
    b.onclick = () => {
      const a = b.dataset.act;
      if (a === 'feed') openFeedModal();
      if (a === 'play') actPlay();
      if (a === 'walk') actWalk();
      if (a === 'clean') actClean();
      if (a === 'sleep') actSleepToggle();
      if (a === 'pet') actPet();
      if (a === 'meditate') actMeditate();
      if (a === 'cook' && window.Food) Food.openCook();
      if (a === 'cleanup' && window.House) { House.open(); if (window.Journal) Journal.touch('cleanup'); }
      if (a === 'netjob' && window.NetJob) NetJob.open();
      if (a === 'planner' && window.Planner) Planner.open();
      if (a === 'fitness' && window.Fitness) Fitness.open();
      if (a === 'yoga' && window.Fitness) Fitness.openYoga();
      if (a === 'school' && window.School) School.open();
      if (a === 'internet' && window.School) School.openInternet();
      if (a === 'work' && window.Career) Career.startWork();
      if (a === 'family' && window.Family) Family.open();
      if (a === 'meet') { if (window.Friend) Friend.meet(); }
      if (a === 'study') { if (window.Skills) Skills.startGame('riddle'); }
    };
  });

  const tapZone = document.getElementById('scene');
  tapZone.style.cursor = 'pointer';
  tapZone.addEventListener('click', (e) => {
    if (tapZone.classList.contains('outside')) return;

    // 1) попали по самому питомцу?
    const petBox = document.getElementById('petSvg').getBoundingClientRect();
    const hitPet = e && e.clientX >= petBox.left && e.clientX <= petBox.right &&
      e.clientY >= petBox.top && e.clientY <= petBox.bottom;

    if (!hitPet) {
      // тап по комнате — питомец идёт в это место
      if (pet.sleeping) return;
      const scene = tapZone.getBoundingClientRect();
      const pct = Math.round((e.clientX - scene.left) / scene.width * 100);
      if (window.Life) Life.walkTo(pct);
      return;
    }

    if (pet.sleeping) { wake('разбудили поглаживанием'); return; }
    tapPetReaction(e);
  });

  // три реакции на тап по питомцу, чередуются
  let petTapKind = 0;
  function tapPetReaction(e) {
    petTapKind = (petTapKind + 1) % 3;
    const scene = document.getElementById('scene');
    scene.classList.add('petted');
    setTimeout(() => scene.classList.remove('petted'), 520);
    if (petTapKind === 0) {
      actPet();
      for (let i = 0; i < 3; i++) setTimeout(() => floatFxAt('#petMover', ['💗', '💖', '💕'][i % 3]), i * 120);
    } else if (petTapKind === 1) {
      // подбросить
      const svg = document.getElementById('petSvg');
      svg.classList.add('tossed');
      setTimeout(() => svg.classList.remove('tossed'), 620);
      addStat('mood', 10); addStat('energy', -2); addXp(3);
      setFace('happy', 1600);
      bubble('уи-и! 🎉');
      melody([784, 988, 1175]);
      logSay('Подбросили питомца — визжит от восторга.');
      questProgress('play');
      renderAll();
    } else {
      // пощекотать / поиграть
      addStat('mood', 7); addXp(2);
      setFace('happy', 1800);
      bubble('хи-хи, щекотно!');
      floatFxAt('#petMover', '✨');
      beep(1050, .05); setTimeout(() => beep(1250, .05), 80);
      logSay('Пощекотали питомца.');
      renderAll();
    }
  }

  document.getElementById('notifyToggle').onchange = e => {
    const tg = window.Telegram && window.Telegram.WebApp;
    if (e.target.checked) {
      if (tg && tg.requestWriteAccess) {
        tg.requestWriteAccess().catch(() => toast('Telegram не дал доступ к уведомлениям'));
      } else {
        toast('Напоминания работают в самом приложении');
      }
      toast('Напоминания включены: следи за пузырём питомца');
    }
  };

  document.getElementById('soundToggle').onchange = e => {
    pet.sound = e.target.checked; save(true);
    if (pet.sound) beep(700, .06);
  };

  const helpBtn = document.getElementById('helpBtn');
  if (helpBtn) helpBtn.onclick = () => window.Helper && Helper.openHelp('tour');
  const glossBtn = document.getElementById('glossBtn');
  if (glossBtn) glossBtn.onclick = () => window.Helper && Helper.openHelp('glossary');

  const installBtn = document.getElementById('installBtn');
  if (installBtn) {
    installBtn.onclick = async () => {
      const p = window.__installPrompt;
      if (p) { p.prompt(); window.__installPrompt = null; installBtn.style.display = 'none'; }
      else toast('Откройте меню браузера → «Установить приложение»');
    };
    if (window.__installPrompt) installBtn.style.display = 'inline-block';
  }

  document.getElementById('resetBtn').onclick = () => {
    modal('Сбросить питомца?', 'Весь прогресс, одежда и внешность будут потеряны.', [
      { label: 'Отмена' },
      { label: 'Сбросить', primary: true, onClick: () => {
          const nm = pet.name;
          localStorage.removeItem(SAVE_KEY);
          const gen = pet.generation || 1;
          pet = defaultPet();
          pet.generation = 1;
          pet.name = '';
          pet.created = false;
          save(true);
          renderAll();
          setTimeout(() => openBirth(), 300);
          toast('Выбери, кто появится на свет');
        } }
    ]);
  };

  const outHome = document.getElementById('outHome');
  if (outHome) outHome.onclick = () => { exitOutdoor(); bubble('Вернулся домой 🏠'); beep(560, .06); renderAll(); };

  const rb = document.getElementById('rebirthBtn');
  if (rb) rb.onclick = () => {
    if (stageIndex() < OLD_AGE_STAGE) {
      modal('Перерождение', `Переродиться можно в старости (этап «${STAGES[OLD_AGE_STAGE].name}»).<br>
        Сейчас питомец на этапе «${STAGES[stageIndex()].name}».<br><br>
        Прогресс идёт от опыта и времени: до старости нужно ${STAGES[OLD_AGE_STAGE].xp} xp и ${STAGES[OLD_AGE_STAGE].age} ч возраста.`,
        [{ label: 'Понятно', primary: true }]);
      return;
    }
    showLifeSummary();
  };

  const finishBtn = document.getElementById('tgFinish');
  if (finishBtn) finishBtn.onclick = () => {
    if (window.TetrisGame && ui.playing) window.TetrisGame.close();
  };

  document.getElementById('soundToggle').checked = pet.sound;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { save(true); }
    else {
      tickOffline(pet.lastSeen);
      pet._lastTick = Date.now();
      renderAll();
    }
  });
  window.addEventListener('beforeunload', () => save(true));
}

function openFeedModal() {
  const m = document.getElementById('modal');
  document.getElementById('modalTitle').textContent = 'Чем покормить?';
  document.getElementById('modalText').innerHTML =
    `Монет: <b>${pet.coins}◉</b> · Сытость: ${Math.round(pet.stats.hunger)}%`;
  const box = document.getElementById('modalActions');
  box.innerHTML = '';
  box.style.flexWrap = 'wrap';
  FOODS.forEach(f => {
    const b = document.createElement('button');
    b.className = 'btn' + (f.price <= pet.coins ? ' primary' : '');
    b.style.flex = '1 1 45%';
    b.innerHTML = `${f.name}<br><span class="small">${f.price}◉ +${f.hunger}</span>`;
    b.onclick = () => { m.classList.remove('on'); feedFood(f); };
    box.appendChild(b);
  });
  const close = document.createElement('button');
  close.className = 'btn';
  close.style.flex = '1 1 100%';
  close.textContent = 'Закрыть';
  close.onclick = () => m.classList.remove('on');
  box.appendChild(close);
  m.classList.add('on');
}

/* =========================================================
   СТАРТ
   ========================================================= */
function initTelegram() {
  const tg = window.Telegram && window.Telegram.WebApp;
  if (!tg) return;
  try {
    tg.ready();
    tg.expand();
    if (tg.setHeaderColor) tg.setHeaderColor('#120f28');
    if (tg.setBackgroundColor) tg.setBackgroundColor('#120f28');
    if (tg.enableClosingConfirmation) tg.enableClosingConfirmation();
    tg.BackButton && tg.BackButton.hide && tg.BackButton.hide();
  } catch (e) {}
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && pet && pet.created) {
    if (pet._hiddenAt && Date.now() - pet._hiddenAt > 60000) tickOffline(pet._hiddenAt);
    pet._lastTick = Date.now();
    pet._hiddenAt = 0;
    renderAll();
  } else if (document.hidden) {
    pet._hiddenAt = Date.now();
    save(true);
  }
});

function boot() {
  initTelegram();
  pet = load();
  pet._lastTick = Date.now();
  ensureQuest();

  if (!pet.created) {
    setTimeout(() => openBirth(), 400);
  } else {
    // защита от двойного распада: считаем оффлайн только до текущей загрузки
    const lastSeen = Number(pet.lastSeen) || Date.now();
    if (lastSeen > Date.now() - 12 * HOUR) tickOffline(lastSeen);
    pet.lastSeen = Date.now();
    save(true);
  }

  initStars();
  initRooms();
  if (pet.room && window.Rooms) { Rooms.set(pet.room, true); }
  if (window.Skills) Skills.ensureSkills(pet);
  if (window.Friend) Friend.ensureFriendData(pet);
  bindUI();
  renderAll();
  renderStyle();
  setInterval(tick, 1000);
  if (window.Life) Life.start();
  // перерисовка рассвета/заката
  setInterval(() => { renderStage(); renderHome(); renderDay(); }, 30000);
  save(true);
  setTimeout(() => bubble('Привет! Я твой питомец 🐣'), 900);
}

function askName() {
  modal('Как зовут питомца?', 'Имя можно поменять в любой момент на вкладке «Вид».',
    [{ label: 'Позже' }]);
  const box = document.getElementById('modalActions');
  const inp = document.createElement('input');
  inp.type = 'text'; inp.placeholder = 'Имя'; inp.maxLength = 14;
  inp.style.marginBottom = '10px';
  const t = document.getElementById('modalText');
  t.appendChild(document.createElement('br'));
  t.appendChild(inp);
  inp.focus();
  box.innerHTML = '';
  const ok = document.createElement('button');
  ok.className = 'btn primary'; ok.textContent = 'Готово';
  ok.onclick = () => {
    pet.name = (inp.value || 'Пиксель').trim().slice(0, 14);
    document.getElementById('modal').classList.remove('on');
    renderAll(); save(true);
    melody([660, 880, 1046]);
  };
  box.appendChild(ok);
}

document.addEventListener('DOMContentLoaded', boot);
