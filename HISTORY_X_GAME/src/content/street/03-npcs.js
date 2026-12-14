// Профили NPC. Все персонажи вымышленные. Поле profile — один из девяти социальных профилей
// (SX.street.PROFILES); tier — место в возрастной иерархии: малые → молодые → старшие.
SX.street.define({
  npcs: [
    { id: 'vitya',   name: 'ВИТЁК',    group: 'ostanovka', tier: 'молодые', profile: 'aggressive',  age: 17, color: '#e07060', note: 'Заводится быстро; при старшем затихает.' },
    { id: 'kostya',  name: 'КОСТЯ',    group: 'ostanovka', tier: 'молодые', profile: 'provocateur', age: 17, color: '#e0a060', note: 'Смеётся первым, чтобы другие не смеялись над ним.' },
    { id: 'malyj',   name: 'МАЛОЙ',    group: 'ostanovka', tier: 'малые',   profile: 'novice',      age: 14, color: '#c9a0d0', note: 'Повторяет за старшими, чтобы его считали своим.' },
    { id: 'shtyr',   name: 'ШТЫРЬ',    group: 'ostanovka', tier: 'старшие', profile: 'elder',       age: 22, color: '#d8c06a', note: 'Бывший борец. Говорит тихо, не повторяет.' },
    { id: 'ryzhy',   name: 'РЫЖИЙ',    group: 'garazhi',   tier: 'старшие', profile: 'elder',       age: 21, color: '#e09050', note: 'Работает в гаражном кооперативе, считает деньги и людей.' },
    { id: 'gosha',   name: 'ГОША',     group: 'garazhi',   tier: 'молодые', profile: 'cautious',    age: 18, color: '#7ab0a0', note: 'Спрашивает не чтобы задеть, а чтобы не ошибиться.' },
    { id: 'sanyok',  name: 'САНЁК',    group: null, claims: 'garazhi', tier: 'нет', profile: 'pretender', age: 16, color: '#b0b070', note: 'Ходит рядом с гаражными и говорит «мы». Не состоит.' },
    { id: 'chalyj',  name: 'ЧАЛЫЙ',    group: 'podval',    tier: 'старшие', profile: 'elder',       age: 23, color: '#b08860', note: 'Держит подвал. Требует работы, а не разговоров.' },
    { id: 'seryoga', name: 'СЕРЁГА',   group: 'podval',    tier: 'молодые', profile: 'peaceful',    age: 19, color: '#c8a070', note: 'Большой и спокойный. Считает, что сила нужна, чтобы не драться.' },
    { id: 'kirill',  name: 'КИРИЛЛ',   group: 'shkolnye',  tier: 'старшие', profile: 'cautious',    age: 17, color: '#7a90d8', note: 'Старшеклассник; отвечает за «своих» и боится за них.' },
    { id: 'tema',    name: 'ТЁМА',     group: 'shkolnye',  tier: 'малые',   profile: 'novice',      age: 16, color: '#90a8e8', note: 'Одноклассник. Состоит в школьной компании недавно.' },
    { id: 'mihalych', name: 'МИХАЛЫЧ', group: null, formerOf: 'ostanovka', tier: 'нет', profile: 'former', age: 26, color: '#a09080', note: 'Когда-то стоял у остановки. Теперь торгует запчастями с лотка.' },
    { id: 'nina',    name: 'БАБА НИНА', group: null, tier: 'нет', profile: 'resident', age: 68, color: '#8f8f9f', note: 'Первый этаж, окно во двор. Знает всех по именам и по матерям.' },
    { id: 'lida',    name: 'ТЁТЯ ЛИДА', group: null, tier: 'нет', profile: 'resident', age: 45, color: '#b08f9f', note: 'Продаёт молоко и хлеб в ларьке у рынка.' },
    { id: 'dlinnyj', name: 'ДЛИННЫЙ',  group: 'novye',     tier: 'старшие', profile: 'aggressive',  age: 18, color: '#b07090', note: 'Из новых домов. Проверяет всех на краю района.' },
  ],
});
