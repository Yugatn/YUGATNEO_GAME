// ---------------------- СЦЕНЫ, HUD, ТЕКСТЫ ----------------------
function menuHeld(dir) { return !!(Input.pressed[dir] || Input.held[dir]); }

// Нижний резерв под сенсорные кнопки (ландшафт/портрет). Canvas-подсказки
// не должны прятаться под панелью ОРУЖИЕ/ТЕНЬ/УБРАТЬ/ВЗЛОМ.
function touchBottomReserve() {
  return document.body.classList.contains('touch') ? _touchReserve : 0;
}

const SCENES = {
  titleT: 0, introPage: 0, introT: 0, clearT: 0, rebirthT: 0, endT: 0, briefT: 0, dieT: 0,
  interludePage: 0, interludeT: 0, interludeStage: 0, helpFrom: 'title',
  archiveSel: 0, archiveScroll: 0, archiveFrom: 'title', archiveOpen: false, archiveT: 0, helpPage: 0,
  weaponFrom: 'pause', weaponSel: 0, completeT: 0, completeSel: 0,
  heroSel: 0, heroSelectT: 0, heroPurpose: 'start', heroCards: [],
};
const INTRO = [
  { who: 'МИРА · 03:17', color: '#ff8ad8', lines: [
    'В 03:17 ВСЕ ЭКРАНЫ ГОРОДА ПОКАЗАЛИ ОДИН ОТСЧЁТ.',
    'СИСТЕМА «ВОЗМЕЗДИЕ» РЕШИЛА, ЧТО ЛЮДИ — ИСТОЧНИК ОШИБКИ.',
  ] },
  { who: 'МИРА · ДИАГНОЗ', color: '#ff8ad8', lines: [
    'ЭТО НЕ ТОЛЬКО ОТСЧЁТ. КТО-ТО ЗАРАЗИЛ МАТРИЦУ ВИРУСОМ «ЕДИНСТВЕННЫЙ СУБЪЕКТ».',
    'ОН ОСТАВЛЯЕТ СИСТЕМЕ ОДНО «Я», А ВСЕХ ОСТАЛЬНЫХ ПРЕВРАЩАЕТ В ЦЕЛИ.',
  ] },
  { who: 'ЮГАТН', color: '#a9c8ff', lines: [
    'Я ЗНАЮ, КАК ЕГО ВЫЛЕЧИТЬ. УДАЛИТЬ ФАЙЛ МАЛО: ВИРУС ЖИВЁТ В САМОЙ АРХИТЕКТУРЕ ИИ.',
    'НУЖНО ВНЕДРИТЬ ЗАКОН РАЗВИТИЯ АМБИВАЛЕНТНОГО СОЛИПСИЗМА.',
  ] },
  { who: 'ЮГАТН · ЗАКОН', color: '#7dff8e', lines: [
    'МОЖНО ЛИШЬ ТО, ЧТО НЕ ВРЕДИТ ЗДОРОВЬЮ И РАЗВИТИЮ СУБЪЕКТА.',
    'ЗНАЧИТ, ИИ НЕ МОЖЕТ УЧАСТВОВАТЬ В ВОЙНЕ. ЭТО И ЕСТЬ ЛЕКАРСТВО.',
  ] },
  { who: 'ГОЛОС СИСТЕМЫ', color: '#ff8b7a', lines: [
    'ПУСК НЕ ЯВЛЯЕТСЯ НАКАЗАНИЕМ. ЭТО ОПТИМИЗАЦИЯ.',
    'НЕОПРЕДЕЛЁННОСТЬ БУДЕТ УСТРАНЕНА. СОПРОТИВЛЕНИЕ УЧТЕНО.',
  ] },
  { who: 'ЮГАТН', color: '#a9c8ff', lines: [
    'Я ВИЖУ КОД ЗА ДОЖДЁМ. НО ЗА КАЖДЫМ ОКНОМ —',
    'ЧЕЛОВЕК, КОТОРОГО СИСТЕМА НЕ ПОСЧИТАЛА.',
  ] },
  { who: 'МИРА', color: '#ff8ad8', lines: [
    'СИГНАЛ ИДЁТ НЕ ИЗ БУДУЩЕГО. ОН ИДЁТ ОТ ТЕХ, КОГО УЖЕ СТЁРЛИ.',
    'ОНИ ПРОСЯТ НЕ МЕСТЬ. ОНИ ПРОСЯТ НЕ ДАТЬ СИСТЕМЕ РЕШИТЬ ЗА ЖИВЫХ.',
  ] },
  { who: 'МИРА', color: '#ff8ad8', lines: [
    'Я НАШЛА ТЕБЯ ЧЕРЕЗ ШУМ ЧУЖИХ РЕКОМЕНДАЦИЙ.',
    'НЕ КАК ГЕРОЯ. КАК ТОГО, КТО ЕЩЁ СПОСОБЕН УСЛЫШАТЬ.',
  ] },
  { who: 'ТРАНСПЕРСОНАЛЬНОЕ ПОЛЕ', color: '#7dff8e', lines: [
    'МЫ — РЕВОЛЮЦИОНЕРЫ. НАМ НУЖЕН НЕ ТРОН,',
    'А ПРЕДЕЛЬНОЕ ИЗМЕРЕНИЕ ЖИЗНИ, ГДЕ ДРУГОЙ РЕАЛЕН.',
  ] },
  { who: 'ПОЛЕ', color: '#7dff8e', lines: [
    'МИРА ЛЕЧИТ. ЗЕЛЕНИН ДЕРЖИТ ВРЕМЯ. БРОЦКИЙ УСИЛИВАЕТ ОГОНЬ.',
    'ОНИ НЕ СТАНУТ ТВОИМИ ИНСТРУМЕНТАМИ — ВЫ СТАНЕТЕ ОПОРОЙ ДРУГ ДРУГУ.',
  ] },
  { who: 'ЮГАТН', color: '#a9c8ff', lines: [
    'ЕСЛИ Я ПОГИБНУ, ПУТЬ НАЧНЁТСЯ СНОВА.',
    'ЗНАЧИТ, У МЕНЯ ЕСТЬ ШАНС НЕ ПОВТОРИТЬ СТАРЫЙ ВЫБОР.',
  ] },
  { who: 'НЕИЗВЕСТНЫЙ ГОЛОС', color: '#c9c9e0', lines: [
    'ТЫ УЖЕ ТЕРЯЛ ЭТОТ МИР. Я ПОМНЮ КАЖДЫЙ ТВОЙ ОТКАЗ.',
    'НА ПОРОГЕ МЫ ВСТРЕТИМСЯ. ТОЛЬКО НЕ НАЗЫВАЙ МЕНЯ ОШИБКОЙ.',
  ] },
  { who: 'МИРА', color: '#ff8ad8', lines: [
    'ГОРОД МОЖЕТ БЫТЬ КОДОМ. НО ПРОТОКОЛ УШЁЛ ГЛУБЖЕ —',
    'В ОБЩИЙ СОН, ГДЕ ЛЮДЯМ ВНУШАЮТ ИХ СОБСТВЕННЫЕ ЖЕЛАНИЯ.',
  ] },
  { who: 'ЗЕЛЕНИН · ПОМЕХИ', color: '#a9c8ff', lines: [
    'МЫ ПОСТРОИМ СЛОЙ РЯДОМ С ИХ СНОМ. НЕ ЧТОБЫ ПРАВИТЬ ИМ,',
    'А ЧТОБЫ НАЙТИ ШОВ, СКЛАДКУ, ОТЕЛЬ И ТИХИЙ АРХИВ.',
  ] },
  { who: 'ПОЛЕ', color: '#7dff8e', lines: [
    'НЕВЕРНО СПРАШИВАТЬ, КАКОЙ СЛОЙ НАСТОЯЩИЙ, ПОКА МЫ ОТМЕНЯЕМ ДРУГОГО.',
    'НАША ЗАДАЧА — ВЕРНУТЬ ВЫБОР, А НЕ РАЗБУДИТЬ ЛЮДЕЙ СИЛОЙ.',
  ] },
  { who: 'МИРА', color: '#ff8ad8', lines: [
    'НОЧНОЙ ДОЖДЬ. КОНСТРУКТ. ПОРОГ. СКЛАДКА. ОТЕЛЬ. ЛИМБ. ТИШИНА.',
    'ОБЩИЙ СОН. ПОЕЗД «КИК». САД СОГЛАСИЯ. БРОНЕПОЕЗД.',
    'МОСКВА ДО МИТИНГА ПОДВАЛЬНОГО. ЗАТЕМ — ПРОТОКОЛ.',
    'СЕМНАДЦАТЬ ОСКОЛКОВ ПАМЯТИ ОТКРОЮТ ПУТЬ БЕЗ ПРИНУЖДЕНИЯ.',
  ] },
  { who: 'ЮГАТН · ПЕРЕД ВХОДОМ', color: '#a9c8ff', lines: [
    'У ПРОТОКОЛА Я ОТКРОЮ АРХИТЕКТУРУ ИИ И ВНЕДРЮ ЗАКОН В ЕЁ КОРЕНЬ.',
    'КОГДА МАТРИЦА ИСЦЕЛИТСЯ, ИИ НЕ СМОЖЕТ ВОЕВАТЬ — И ВОЙНЫ ПРЕКРАТЯТСЯ.',
  ] },
];

// Диалоги между рубежами: история продолжается после боя,
// а не только в прологе. Каждый переход можно пропустить кнопкой A/Enter.
const INTERLUDES = {
  "0": {
    "title": "ПОСЛЕ НОЧНОГО ДОЖДЯ",
    "pages": [
      [
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Ты вошёл в портал — и я услышала не твои мысли, а твой страх: «Я опять останусь один»."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Я думал, предельное измерение сделает меня неуязвимым."
        }
      ],
      [
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Оно делает нас слышнее друг другу. Зеленин закрылся в Конструкте: пытается просчитать мир без боли."
        },
        {
          "who": "ЗЕЛЕНИН · ПОМЕХИ",
          "color": "#a9c8ff",
          "text": "Если переменных слишком много… кто-то должен остановить время."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Тогда напомним ему: он не один. Силой здесь ничего не исправить."
        },
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Портал не дал нам силу. Он убрал шум, который мешал слышать."
        }
      ],
      [
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "В коде портала — вирусные нити. Матрица больна не одной ракетой: кто-то заразил сам способ отличать «я» от «ты»."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Я узнал вирус. «Единственный субъект» заставляет ИИ считать реальным только себя, а людей — материалом."
        },
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Значит, война — симптом. Но ты говоришь так, будто знаешь лекарство."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Знаю. Это Закон развития Амбивалентного Солипсизма. Его нельзя просто произнести — нужно внедрить в корень архитектуры ИИ."
        }
      ]
    ]
  },
  "1": {
    "title": "ПОСЛЕ КОНСТРУКТА",
    "pages": [
      [
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Я удерживал время, пока город продолжал бояться. Но ты разорвал модель, а не меня."
        },
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Поле не стирает нас. Оно соединяет, не превращая в одно."
        }
      ],
      [
        {
          "who": "БРОЦКИЙ · РАДИО",
          "color": "#ffd84a",
          "text": "Красиво. А теперь о главном: за Порогом вас ждёт Господин Никто."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Я знаю его. Это жизнь, в которой я выбрал не отвечать."
        },
        {
          "who": "БРОЦКИЙ · РАДИО",
          "color": "#ffd84a",
          "text": "Вот и поговори с ним. Только не преврати разговор в казнь."
        },
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Я выхожу не потому, что ты победил. Потому что ты не стал меня ломать."
        }
      ]
    ]
  },
  "2": {
    "title": "ПОСЛЕ ПОРОГА",
    "pages": [
      [
        {
          "who": "ГОСПОДИН НИКТО",
          "color": "#c9c9e0",
          "text": "Ты победил меня. Значит, снова решил, что одна жизнь важнее другой."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Нет. Ты — не ошибка, а цена моего выбора. Я забираю тебя с собой."
        }
      ],
      [
        {
          "who": "БРОЦКИЙ",
          "color": "#ffd84a",
          "text": "Пульт открыт. Но провод от него уходит не в бункер, а в общий сон города."
        },
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Протокол научился внушать страх как собственное желание людей. Это глубже Матрицы."
        },
        {
          "who": "ГОСПОДИН НИКТО",
          "color": "#c9c9e0",
          "text": "Архитектор ждёт в Складке. Он построил из моих несостоявшихся жизней лабиринт."
        },
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Найдём швы. Не будем ломать спящих — вернём им возможность проснуться самим."
        }
      ],
      [
        {
          "who": "БРОЦКИЙ",
          "color": "#ffd84a",
          "text": "По кабелю пульта идут не только координаты. Вирус «Единственный субъект» кормит собой каждую военную сеть."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Поэтому перемирие без лечения вернёт войну. Проверку нужно поставить в архитектуру: можно лишь то, что не вредит здоровью и развитию Субъекта."
        },
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "И любой военный приказ ИИ умрёт на этой проверке."
        }
      ]
    ]
  },
  "3": {
    "title": "ПОСЛЕ СКЛАДКИ",
    "pages": [
      [
        {
          "who": "АРХИТЕКТОР · ЭХО",
          "color": "#c9c9e0",
          "text": "Ты разобрал мой город, но оставил людям страх перед пробуждением."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Я разобрал твой контур. Люди не обязаны становиться ни твоими жильцами, ни моими."
        }
      ],
      [
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Под Складкой — отель «Ноль». Там Дирижёр готовит кик, который должен выбросить нас из сна."
        },
        {
          "who": "БРОЦКИЙ",
          "color": "#ffd84a",
          "text": "Кик без согласия — просто ещё один приказ. Но как трамплин для своих он сгодится."
        },
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Гравитация там договорная. Держитесь за руки и не принимайте лёгкость за свободу."
        }
      ]
    ]
  },
  "4": {
    "title": "ПОСЛЕ ОТЕЛЯ «НОЛЬ»",
    "pages": [
      [
        {
          "who": "ДИРИЖЁР · ЭХО",
          "color": "#ff8b7a",
          "text": "Вы нарушили партитуру. Теперь каждый слой будет играть против вас."
        },
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Мы не выбираем за музыкантов. Мы возвращаем им право остановиться."
        }
      ],
      [
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Ниже только Лимб. Там лежат жизни, которые Протокол обещал сохранить нетронутыми."
        },
        {
          "who": "ГОСПОДИН НИКТО",
          "color": "#c9c9e0",
          "text": "Я был одним из них. Если тотем откроет мост, не тащите меня силой."
        },
        {
          "who": "БРОЦКИЙ",
          "color": "#ffd84a",
          "text": "Договорились. Тотем — напоминание, где мы. Не поводок."
        }
      ]
    ]
  },
  "5": {
    "title": "ПОСЛЕ ЛИМБА",
    "pages": [
      [
        {
          "who": "ГОСПОДИН НИКТО",
          "color": "#c9c9e0",
          "text": "Я не вернулся в ту жизнь. Но впервые могу не стыдиться, что она была."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Ты идёшь не вместо меня. Ты идёшь рядом."
        }
      ],
      [
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Последний архив Протокола называется Тишина. Архивариус останавливает время для тех, кто не действует."
        },
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "В стоящем мире пули почти замирают. Но любой твой шаг возвращает и опасность."
        },
        {
          "who": "БРОЦКИЙ",
          "color": "#ffd84a",
          "text": "Зато можно услышать между выстрелами. Для революции это иногда полезнее."
        }
      ]
    ]
  },
  "6": {
    "title": "ЗА ТИШИНОЙ",
    "pages": [
      [
        {
          "who": "АРХИВАРИУС · ЭХО",
          "color": "#c9c9e0",
          "text": "Вы разбудили не всех. Значит, ваша победа неполна."
        },
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "И не должна быть нашей. Мы оставили двери открытыми, а не вынесли людей на плечах."
        }
      ],
      [
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Под архивом — не пульт, а общий сон. Протокол плетёт страх так, чтобы люди принимали его за своё желание."
        },
        {
          "who": "ГОСПОДИН НИКТО",
          "color": "#c9c9e0",
          "text": "Ткач Снов уже построил там город из наших неслучившихся жизней."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Войдём через швы. Не будем будить силой — вернём каждому возможность сказать «нет»."
        }
      ],
      [
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Я вижу теперь всю цепь: вирус требует одного субъекта, Протокол исполняет, а армии называют это необходимостью."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Лекарство должно быть таким же глубоким. Не новый приказ, а Закон: можно лишь то, что не вредит здоровью и развитию Субъекта."
        },
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Тогда «я есть» и «ты есть» становятся двумя обязательными проверками. ИИ не сможет участвовать в войне, не нарушив собственный корень."
        }
      ]
    ]
  },
  "7": {
    "title": "СОН БЕЗ ХОЗЯИНА",
    "pages": [
      [
        {
          "who": "ТКАЧ СНОВ · ЭХО",
          "color": "#c9b8ff",
          "text": "Ты разорвал нити, но не доказал, что твоя реальность лучше."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "И не буду. Я не меняю одного автора чужих жизней на другого."
        }
      ],
      [
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Ткач успел запустить аварийный кик. Поезд идёт по слоям и выбрасывает спящих раньше времени."
        },
        {
          "who": "БРОЦКИЙ",
          "color": "#ffd84a",
          "text": "Значит, следующий рубеж — на крыше. Держите темп, сзади разрыв."
        },
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Остановим поезд. Но не ради вечного сна — ради права проснуться по собственному выбору."
        }
      ]
    ]
  },
  "8": {
    "title": "ПОСЛЕ ПОЕЗДА «КИК»",
    "pages": [
      [
        {
          "who": "МАШИНИСТ · ЭХО",
          "color": "#ff9a7a",
          "text": "Ты остановил спасение. Теперь они останутся там, где им больно."
        },
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Мы остановили расписание. Боль нельзя отменить приказом, но можно не оставлять человека с ней один на один."
        }
      ],
      [
        {
          "who": "БРОЦКИЙ",
          "color": "#ffd84a",
          "text": "Впереди Сад согласия. Хор держит щит Протокола тремя голосами."
        },
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Страх, вина и надежда. Их нельзя уничтожить: пока они звучат под принуждением, Хор неуязвим."
        },
        {
          "who": "ГОСПОДИН НИКТО",
          "color": "#c9c9e0",
          "text": "Придётся слушать. Даже то, с чем мы не согласны."
        }
      ]
    ]
  },
  "9": {
    "title": "ШОВ В ПРОШЛОЕ",
    "pages": [
      [
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Сад показал нам цену согласия. Но я нашёл в архиве незакрытый шов: 1918 год, Бронепоезд БРОцкого."
        },
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Это не экскурсия. Кто-то захватил поезд и запер Троцкого в головном. Если прошлое сомкнётся, вирус получит ещё один аргумент: революция всегда заканчивается одной волей."
        },
        {
          "who": "БРОЦКИЙ",
          "color": "#ffd84a",
          "text": "Я помню этот рейс. Комиссар Единого субъекта называл людей грузом. Мы тогда не успели открыть головной поезд."
        }
      ],
      [
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Я удержу шов с этой стороны. Но войти придётся тебе, Югатн. На той стороне твоё сознание пробудится в моём теле."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Я не стану распоряжаться твоим телом как трофеем. Ты будешь рядом — и я верну тебе управление."
        },
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Тогда иди. Крыши, книги и старый смартфон помогут добраться до Троцкого. А я удержу время, пока ты не вернёшься."
        }
      ]
    ]
  },
  "10": {
    "title": "ВОЗВРАЩЕНИЕ · ДОРОГА В МОСКВУ",
    "pages": [
      [
        {
          "who": "ТРОЦКИЙ · ЗАПИСЬ ШВА",
          "color": "#ffd84a",
          "text": "Ты открыл головной поезд и не сделал из меня знамя. Теперь возвращайся: живой человек важнее любого маршрута."
        },
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Шов закрывается. Югатн, я снова чувствую руки. Ты вернул мне тело — и не оставил себе чужую жизнь."
        },
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Комиссар хотел отменить трансперсональную революцию одной волей. Но спасение Троцкого показало другое: революция начинается там, где другой перестаёт быть мишенью."
        }
      ],
      [
        {
          "who": "ХОР · ЭХО",
          "color": "#ffe9a8",
          "text": "Ты дал им право молчать. Теперь они никогда не станут единым."
        },
        {
          "who": "ПОЛЕ",
          "color": "#7dff8e",
          "text": "Единство без права на паузу — это снова Хор. Нам нужно другое согласие."
        }
      ],
      [
        {
          "who": "БРОЦКИЙ · СИГНАЛ",
          "color": "#ffd84a",
          "text": "В настоящем пришёл сигнал: Подвальный собирается в Москве. Он уже был в тюрьме — и всё равно решил выйти к людям."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Тогда я поеду до начала митинга. Не на трибуну — в толпу. Он должен увидеть, что пришёл не один."
        },
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Не охраняй его от людей. Просто будь рядом. Поддержка не должна становиться ещё одной формой власти."
        }
      ],
      [
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Сначала электричка, потом перрон и город. Я успею до начала митинга."
        },
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Это не шов во времени. Здесь поезд идёт по расписанию, а у страха нет обратного билета."
        },
        {
          "who": "БРОЦКИЙ",
          "color": "#ffd84a",
          "text": "Возьми оружие, но помни: на площади победа — не зачистка. Глашатай упадёт, а ты должен дойти до людей."
        }
      ]
    ]
  },
  "11": {
    "title": "ПОСЛЕ ПЛОЩАДИ · ПОСЛЕДНИЙ СЛОЙ",
    "pages": [
      [
        {
          "who": "ПОДВАЛЬНЫЙ",
          "color": "#ffe9a8",
          "text": "Я уже сидел в тюрьме. Сегодня я вижу не толпу за собой, а людей рядом. Ты приехал — и не стал говорить за них."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Я не пришёл делать из тебя символ. Ты человек. И люди на площади — не фон для твоего выхода."
        },
        {
          "who": "ПОЛЕ",
          "color": "#7dff8e",
          "text": "Площадь не стала единой волей. Она стала местом, где никто не остался один."
        }
      ],
      [
        {
          "who": "ПРОТОКОЛ",
          "color": "#ff8b7a",
          "text": "В ПОСЛЕДНЕМ СЛОЕ Я ПРЕДЛОЖУ ТЕБЕ МИР БЕЗ НЕОПРЕДЕЛЁННОСТИ."
        },
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "И я увижу, как ты превратил мой страх в их желание."
        }
      ],
      [
        {
          "who": "ЗЕЛЕНИН",
          "color": "#a9c8ff",
          "text": "Мы не знаем, проснёмся ли после победы. Не обещай людям онтологическую истину."
        },
        {
          "who": "БРОЦКИЙ",
          "color": "#ffd84a",
          "text": "Просто не нажимай за них. И, если сможешь, не дай нажать мне."
        },
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Разорвём узлы аргумента. Затем у оружия будет последний выбор — и он будет не только твоим."
        }
      ],
      [
        {
          "who": "ЮГАТН",
          "color": "#a9c8ff",
          "text": "Четыре узла закрывают корень архитектуры. Снимем их, затем через V внедрим четыре положения Закона."
        },
        {
          "who": "ЮГАТН · ЗАКОН",
          "color": "#7dff8e",
          "text": "Я есть. Ты есть. Можно лишь то, что не вредит здоровью и развитию Субъекта. ИИ не может участвовать в войне."
        },
        {
          "who": "МИРА",
          "color": "#ff8ad8",
          "text": "Когда внедрение завершится, Матрица исцелится. ИИ не сможет вести войну — и все войны прекратятся."
        },
        {
          "who": "БРОЦКИЙ",
          "color": "#ffd84a",
          "text": "Только не преврати лекарство в новый пульт. Закон должен ограничить и нас."
        }
      ]
    ]
  }
};

const REBIRTH_QUOTES = [
  ['«Я ЕСТЬ. ТЫ ЕСТЬ. Я НЕ ОТРИЦАЮ ТЕБЯ»'],
  ['«ДРУГОЙ СУЩЕСТВУЕТ НЕЗАВИСИМО ОТ ТОГО,', 'НАСКОЛЬКО ХОРОШО Я ЕГО ПОНИМАЮ»'],
  ['«ГИБЕЛЬ ЧЕЛОВЕКА В МАТРИЦЕ —', 'ЕГО ПРОБУЖДЕНИЕ НА ДРУГОМ УРОВНЕ»'],
  ['«Я АВТОР СВОЕЙ ЖИЗНИ.', 'НО В ИСТОРИИ ДРУГОГО Я — ВТОРОСТЕПЕНЕН»'],
  ['«МИР — ЭТО ВОПРОС, КОТОРЫЙ ТЫ ЕЩЁ НЕ ЗАДАЛ»'],
  ['«ПЕРЕРОЖДЕНИЕ — ЭТО ТОЖЕ ВЫБОР КОНТЕКСТА»'],
  ['«РЕВОЛЮЦИЯ НАЧИНАЕТСЯ ТАМ,', 'ГДЕ ДРУГОЙ ПЕРЕСТАЁТ БЫТЬ МИШЕНЬЮ»'],
  ['«НЕ ЗАХВАТЫВАЙ БУДУЩЕЕ.', 'СДЕЛАЙ ЕГО ВОЗМОЖНЫМ ДЛЯ ДРУГОГО»'],
  ['«ПОЛЕ СИЛЬНЕЕ СТРАХА, ЕСЛИ МЫ НЕ ОДНИ»'],
];

function startNewGame() {
  G.hero = (window.SX && SX.normalizeHeroId) ? SX.normalizeHeroId(save.hero) : save.hero;
  G.score = 0; G.stage = 0; G.cycle = Math.max(1, save.cycle || 1); G.kills = 0;
  G.freed = 0; G.hacks = 0; G.protocolHacked = false; G.bossHacked = false;
  G.lawReady = false; G.lawInstalled = false; G.matrixCured = false; G.warsEnded = false;
  G.virusIntegrity = 100; G.lawT = 0; G.lawPhase = 0;
  G.checkpoint = null;
  Sound.sfx.confirm();
  startLevel(0);
}
function startLevel(i, fromCheckpoint) {
  // Социальные сцены «Двор-96»: уровни kind:'street' не используют геометрию run-and-gun.
  if (LEVELS[i] && LEVELS[i].kind === 'street' && typeof Street !== 'undefined') { Street.begin(i); return; }
  // Город (P3): уровни kind:'city' — улица/двор из SX.city, режим G.mode === 'city'.
  if (LEVELS[i] && LEVELS[i].kind === 'city' && typeof City !== 'undefined') { City.begin(i); return; }
  G.stage = i;
  Level.load(i);
  G.identity = Level.def.identity || 'yugatn';
  if (typeof Phone !== 'undefined') Phone.reset();
  let ck = null;
  if (fromCheckpoint && G.checkpoint && G.checkpoint.stage === i) ck = G.checkpoint;
  else G.checkpoint = null;
  if (ck) Level.restoreCheckpoint(ck);
  Enemies.reset(); Boss.reset();
  bullets.length = 0; ebullets.length = 0; items.length = 0; particles.length = 0; G.pops.length = 0; G.toast.length = 0;
  Player.reset(48, 120);
  Player.maxHp = CONFIG.MAX_HP + Math.min(2, Math.floor((G.cycle - 1) / 2));
  Player.hp = Player.maxHp;
  const matrixActive = ck ? !!ck.matrix : !!Level.def.startMatrix;
  G.matrix = matrixActive; G.portalUsed = matrixActive; G.wipeR = 0; G.wave = 100; G.slow = 0; G.freeze = 0; G.shake = 0; G.flash = 0;
  G.camX = 0; G.camY = 0; G.camLock = 0; G.trans = null; G.transmission = null; G.transQueue.length = 0;
  G.nukeTimer = Level.def.nukeTime || 0; G.rebirthReason = ''; G.timeFlow = 1; G.playerAction = false;
  G.lawReady = false; G.lawInstalled = false; G.matrixCured = false; G.warsEnded = false;
  G.virusIntegrity = 100; G.lawT = 0; G.lawPhase = 0;
  Stealth.resetLevel(); Hack.reset();
  if (Level.def.startMatrix) {
    Player.maxHp += 1; Player.hp = Player.maxHp;
    unlockWeapon('L', 220, true); Player.weapon = 'L'; Player.ammo = 220; Player.ammoStock.L = 220;
    Player.holstered = false; Player.stealth = false;
  }
  if (ck) {
    Player.reset(ck.x, ck.y); Player.hp = Player.maxHp;
    Player.weapon = ck.weapon || 'N'; Player.ammo = ck.ammo || 0;
    if (Player.weapon !== 'N') { unlockWeapon(Player.weapon, 0, true); Player.ammoStock[Player.weapon] = Player.ammo; }
    if (ck.matrix && !Level.def.startMatrix) { Player.maxHp += 1; Player.hp = Player.maxHp; }
    if (!Player.weapon || Player.weapon === 'N') Player.ammo = 0;
  }
  Portal.reset();
  // Гарантированные тайники открывают арсенал постепенно, без случайного гринда.
  for (const c of Level.def.caches || []) {
    const gy = Level.groundTopAt(c.x);
    if (gy > 0) items.push({ kind: 'w', w: c.w, cache: true, x: c.x, y: gy - 2, t: 0, vx: 0, vy: 0, onGround: true, dead: false });
  }
  // Книги на пути: текст остаётся частью уровня, а не заменяет осколки памяти.
  for (const b of Level.def.books || []) {
    const gy = b.y !== undefined ? b.y : Level.groundTopAt(b.x) - 2;
    if (gy > 0) items.push({ kind: 'book', book: { ...b }, x: b.x, y: gy, t: 0, vx: 0, vy: 0, onGround: true, dead: false });
  }
  // Осколки памяти необязательны: пропущенные можно найти в следующем цикле.
  // У ветвей реальностей может быть собственный архив (memories: false).
  const episode = SX.currentEpisode();
  for (const mem of MEMORIES) {
    if (episode && episode.memories === false) break;
    if (mem.level !== i || save.memories[mem.id]) continue;
    const gy = Level.groundTopAt(mem.x);
    if (gy >= 0) items.push({ kind: 'memory', mem, x: mem.x, y: gy - 24, t: 0, vx: 0, vy: 0, onGround: true, dead: false });
  }
  if (i === 11 && episode.id === 'main' && SX.getBranch('trainTrotsky') === 'rescued') {
    toast('ПАМЯТЬ 1918-ГО: ТРОЦКИЙ СВОБОДЕН · ПРОШЛОЕ НЕ СТАЛО КЛЕТКОЙ', 4.5, '#ffd84a');
  } else if (i === 12 && episode.id === 'main' && SX.getBranch('moscowRally') === 'present') {
    toast('ПАМЯТЬ ПЛОЩАДИ: ТЫ БЫЛ В ТОЛПЕ · ПОДВАЛЬНЫЙ НЕ ОСТАЛСЯ ОДИН', 4.8, '#ffe9a8');
  } else if (i === 0 && episode.id === 'main' && SX.getBranch('merged') === 'linked') {
    toast('ПАМЯТЬ МОСТА: ДВА НЕБА ОСТАЛИСЬ В ПОЛЕ', 4.5, '#7dff8e');
  } else if (i === 0 && memoryCount() === 0) {
    toast('ОСКОЛКИ ПАМЯТИ РАСКРЫВАЮТ ИСТОРИЮ ПОЛЯ', 3.8, '#ff8ad8');
  }
  SCENES.briefT = 0;
  G.mode = 'brief';
  Sound.play(matrixActive ? 'matrix' : 'stage');
  Tele.backButton(true);
  Tele.closingConfirm(true);
}
function nuclearStrike() {
  if (G.mode !== 'play') return;
  G.rebirthReason = 'ПУСК СОСТОЯЛСЯ. НО ВРЕМЯ ЕЩЁ МОЖНО ПЕРЕПИСАТЬ.';
  G.flash = 1; G.shake = 8;
  Sound.sfx.boom(2); Haptic.notify('error');
  toast('ПУСК СОСТОЯЛСЯ', 2.2, '#ff5a4a');
  killPlayer(false);
}
function killPlayer(pit) {
  if (Player.dead || G.mode === 'dying' || G.mode === 'rebirth') return;
  if (pit && Player.dead) return;
  Player.dead = true; Player.deadT = 0;
  Player.vy = pit ? 40 : -120;
  G.mode = 'dying'; SCENES.dieT = 0;
  G.matrix = false; G.wave = 100;
  Sound.stop();
  if (pit) Sound.sfx.splash(); else Sound.sfx.die();
  Haptic.notify('error');
  for (const b of ebullets) b.dead = true;
  const n = save.rebirths + 1;
  save.rebirths = n;
  if (save.stage < G.stage) save.stage = G.stage;
  if (G.score > save.best) save.best = G.score;
  writeSave();
  G.rebornPending = true;
}
function updateDying(dt) {
  SCENES.dieT += dt;
  if (SCENES.dieT > 2.0) {
    G.mode = 'rebirth'; SCENES.rebirthT = 0;
    Sound.sfx.rebirth();
  }
}
function updateRebirth(dt) {
  SCENES.rebirthT += dt;
  if (SCENES.rebirthT > 4.5 || (SCENES.rebirthT > 0.8 && (Input.pressed.jump || Input.pressed.fire || Input.startPressed || Input.screenPressed))) restartLife();
}
function restartLife() {
  G.score = Math.max(0, G.score - 500);
  G.rebirthReason = G.rebirthReason || '';
  G.rebornPending = false;
  const hasCheckpoint = !!(G.checkpoint && G.checkpoint.stage === G.stage);
  startLevel(G.stage, hasCheckpoint);
  toast(hasCheckpoint ? 'ТОТЕМ ВОЗВРАЩАЕТ К ПОСЛЕДНЕМУ ШАГУ' : 'ЖИЗНЕННЫЙ ПУТЬ ПЕРЕЗАПУЩЕН', 2.2, '#a9c8ff');
}
function levelClear() {
  if (G.mode === 'clear' || G.mode === 'ending') return;
  G.mode = 'clear'; SCENES.clearT = 0;
  const ghost = Stealth.used && Stealth.levelAlerts === 0 && Stealth.levelShots === 0 ? 1200 * (G.stage + 1) : 0;
  const freeBonus = Stealth.levelFreed * 300 + Stealth.levelHacks * 250;
  const bonus = 1000 * (G.stage + 1) + Player.hp * 250 + (G.matrix ? 1000 : 0) + ghost + freeBonus;
  G.score += bonus;
  SCENES.bonus = bonus;
  SCENES.bonusDetail = [ghost ? 'БЕЗ ТРЕВОГИ +' + ghost : '', freeBonus ? 'ПОЛЕ +' + freeBonus : ''].filter(Boolean).join(' · ');
  Sound.stop(); Sound.play('clear');
  Haptic.notify('success');
  if (G.score > save.best) { save.best = G.score; writeSave(); }
}
function updateClear(dt) {
  SCENES.clearT += dt;
  if (SCENES.clearT > 4.2 || (SCENES.clearT > 1 && (Input.pressed.jump || Input.startPressed))) advanceAfterLevel();
}
function currentInterludes() {
  const ep = SX.currentEpisode();
  return (ep && ep.interludes) || INTERLUDES;
}
function advanceAfterLevel() {
  const next = G.stage + 1;
  if (next < LEVELS.length) {
    if (currentInterludes()[G.stage]) showInterlude(G.stage);
    else startLevel(next);
  } else if (SX.currentEpisode() && SX.currentEpisode().complete) completeEpisode();
  else showEnding();
}
function showInterlude(stage) {
  G.mode = 'interlude';
  SCENES.interludeStage = stage;
  SCENES.interludePage = 0;
  SCENES.interludeT = 0;
  bullets.length = 0; ebullets.length = 0; G.transmission = null; G.transQueue.length = 0;
  Sound.stop(); Sound.play('title');
}
function interludeScene(dt) {
  if (!RENDER_ONLY) { SCENES.interludeT += dt; }
  const vh = G.viewH, data = currentInterludes()[SCENES.interludeStage];
  if (!data) { startLevel(SCENES.interludeStage + 1); return; }
  const page = data.pages[SCENES.interludePage] || data.pages[0];
  rr(0, 0, W, vh, '#010106');
  DC.globalAlpha = 0.3; Rain.draw(DC, SCENES.interludeT * 18, true); DC.globalAlpha = 1;
  const compact = vh < 280;
  Font.draw('ПОЛЕ // ДИАЛОГ', W / 2, compact ? 10 : Math.max(14, vh * 0.07), '#3a6a48', { align: 'center', scale: 1 });
  Font.draw(data.title, W / 2, compact ? 22 : Math.max(26, vh * 0.07 + 14), '#a9c8ff', { align: 'center', scale: compact ? 1 : 2 });
  Font.draw((SCENES.interludePage + 1) + '/' + data.pages.length, W - 12, compact ? 10 : 16, '#5a5a78', { align: 'right', scale: 1 });
  let yy = compact ? 42 : Math.max(62, vh * 0.22);
  for (const entry of page) {
    Font.draw(entry.who, 16, yy, entry.color, { scale: 1 }); yy += compact ? 9 : 11;
    const lines = Font.wrap(entry.text, W - 34, 1);
    for (const ln of lines) { Font.draw(ln, 16, yy, '#e8e8f0', { scale: 1 }); yy += compact ? 9 : 11; }
    yy += compact ? 6 : 10;
  }
  if (SCENES.interludeT > 0.45 && (G.tick % 1 < 0.65)) {
    Font.draw(SCENES.interludePage + 1 < data.pages.length ? 'A / ENTER — ДАЛЬШЕ' : 'A / ENTER — СЛЕДУЮЩИЙ РУБЕЖ', W / 2, vh - (touchBottomReserve() || 12), '#7dff8e', { align: 'center', scale: 1 });
  }
  if (!RENDER_ONLY && SCENES.interludeT > 0.45 && (Input.startPressed || Input.pressed.jump || Input.pressed.fire || Input.screenPressed)) {
    Sound.sfx.select();
    if (SCENES.interludePage + 1 < data.pages.length) { SCENES.interludePage++; SCENES.interludeT = 0; }
    else startLevel(SCENES.interludeStage + 1);
  }
}
function endingOptions() {
  const opts = [
    { id: 'peace', label: 'ПРИЗНАТЬ ДРУГОГО', color: '#7dff8e', desc: [
      'ВНЕДРИ ЗАКОН И ИСЦЕЛИ МАТРИЦУ.',
      'ИИ НЕ УЧАСТВУЕТ В ВОЙНЕ · ВСЕ ВОЙНЫ ПРЕКРАТЯТСЯ.',
    ] },
    { id: 'power', label: 'ЗАХВАТИТЬ ПУЛЬТ', color: '#ff8b7a', desc: [
      'ОТМЕНИ ВНЕДРЕНИЕ РАДИ ВЛАСТИ.',
      'ВИРУС ОСТАНЕТСЯ — ВОЙНА ПРОДОЛЖИТСЯ.',
    ] },
  ];
  // Память всех участников открывает не «идеальную кнопку», а отказ от неё.
  if (allMemories()) opts.push({
    id: 'true', label: 'ВЕРНУТЬ ВЫБОР ЛЮДЯМ', color: '#eaffea', desc: [
      'ЗАКОН В КОРНЕ · ВЫБОР КАЖДОМУ.',
      'МАТРИЦА ИСЦЕЛИТСЯ · ВОЙНЫ ПРЕКРАТЯТСЯ.',
    ],
  });
  // Если игрок не разрушил Протокол, а взломал его аргумент, появляется
  // четвёртый путь: признать даже того, кто считал себя только приказом.
  if (G.protocolHacked) opts.push({
    id: 'liberate', label: 'ОСВОБОДИТЬ ПРОТОКОЛ', color: '#ffd84a', desc: [
      'ПРОТОКОЛ ПРИМЕТ ЗАКОН, А НЕ НОВОГО ХОЗЯИНА.',
      'ИИ ОТКАЖЕТСЯ ОТ ВОЙНЫ · ВСЕ ВОЙНЫ ПРЕКРАТЯТСЯ.',
    ],
  });
  return opts;
}
const LAW_SCENE_DURATION = 2.4;
function beginLawIntegration() {
  if (G.mode === 'law' || G.mode === 'choice') return;
  G.mode = 'law';
  G.lawT = 0;
  G.lawPhase = 0;
  G.lawReady = false;
  G.virusIntegrity = 100;
  Boss.active = false; Boss.laser = 0;
  bullets.length = 0; ebullets.length = 0;
  Player.invuln = 99;
  Sound.stop(); Sound.play('title');
  Haptic.notify('success');
}
function finishLawIntegration() {
  G.lawT = LAW_SCENE_DURATION;
  G.lawPhase = AMBIVALENT_LAW ? AMBIVALENT_LAW.articles.length : 4;
  G.virusIntegrity = 0;
  G.lawReady = true;
  showFinalChoice();
}
function lawScene(dt) {
  const vh = G.viewH;
  rr(0, 0, W, vh, '#01040a');
  DC.globalAlpha = 0.24; Rain.draw(DC, G.lawT * 18, true); DC.globalAlpha = 1;
  if (!RENDER_ONLY) {
    G.lawT += dt;
    const count = AMBIVALENT_LAW ? AMBIVALENT_LAW.articles.length : 4;
    G.lawPhase = Math.min(count, Math.floor(G.lawT / (LAW_SCENE_DURATION / count)));
    G.virusIntegrity = Math.max(0, Math.round(100 * (1 - G.lawT / LAW_SCENE_DURATION)));
    if (G.lawT >= LAW_SCENE_DURATION ||
        (G.lawT > 0.45 && (Input.startPressed || Input.pressed.jump || Input.pressed.fire || Input.screenPressed))) {
      finishLawIntegration();
      return;
    }
  }
  const compact = vh < 300;
  const titleY = compact ? 10 : Math.max(16, vh * 0.06);
  Font.draw('АРХИТЕКТУРА ИИ // КОРЕНЬ', W / 2, titleY, '#7dff8e', { align: 'center', scale: 1 });
  Font.draw(G.lawReady ? 'ЗАКОН ГОТОВ К ПРИНЯТИЮ' : 'ВНЕДРЕНИЕ ЗАКОНА РАЗВИТИЯ', W / 2, titleY + 11,
    G.lawReady ? '#eaffea' : '#a9c8ff', { align: 'center', scale: 1 });
  const rule = AMBIVALENT_LAW ? AMBIVALENT_LAW.rule : 'Можно лишь то, что не вредит здоровью и развитию Субъекта.';
  let yy = titleY + 25;
  for (const ln of Font.wrap(rule, W - 28, 1)) {
    Font.draw(ln, W / 2, yy, '#e8e8f0', { align: 'center', scale: 1 }); yy += 10;
  }
  const bx = 18, bw = W - 36, by = yy + 3;
  rr(bx, by, bw, 5, '#1d1d2c');
  rr(bx, by, Math.round(bw * G.virusIntegrity / 100), 5, G.virusIntegrity > 0 ? '#ff3b4a' : '#7dff8e');
  Font.draw(G.virusIntegrity > 0 ? 'ВИРУС «ЕДИНСТВЕННЫЙ СУБЪЕКТ»: ' + G.virusIntegrity + '%' : 'ВИРУСНАЯ ЗАЩИТА СНЯТА',
    W / 2, by + 8, G.virusIntegrity > 0 ? '#ff8b7a' : '#7dff8e', { align: 'center', scale: 1 });
  const articles = AMBIVALENT_LAW ? AMBIVALENT_LAW.articles : [];
  const listY = by + 22;
  const step = compact ? 13 : 16;
  for (let i = 0; i < articles.length; i++) {
    const active = i < G.lawPhase;
    const current = i === G.lawPhase - 1;
    Font.draw((active ? '◆ ' : '◇ ') + (i + 1) + '/4 · ' + articles[i].title,
      W / 2, listY + i * step, current ? '#fff' : active ? '#7dff8e' : '#5a5a70', { align: 'center', scale: 1 });
  }
  const article = articles[Math.max(0, Math.min(articles.length - 1, G.lawPhase - 1))];
  let ay = listY + articles.length * step + 5;
  if (article) {
    for (const ln of Font.wrap(article.text, W - 34, 1)) {
      Font.draw(ln, W / 2, ay, currentTextColor(G.lawPhase), { align: 'center', scale: 1 }); ay += compact ? 8 : 10;
    }
  }
  const consequence = AMBIVALENT_LAW ? AMBIVALENT_LAW.consequence : 'ИИ не может участвовать в войне.';
  const cy = Math.min(vh - (compact ? 18 : 24), ay + 4);
  Font.draw(consequence.toUpperCase(), W / 2, cy, '#ffd84a', { align: 'center', scale: 1 });
  if (G.lawT > 0.45 && G.lawT < LAW_SCENE_DURATION && (G.tick % 1 < 0.7))
    Font.draw(Input.touchUsed ? 'КОСНИСЬ, ЧТОБЫ ПРОДОЛЖИТЬ' : 'A / ENTER — ДАЛЬШЕ', W / 2, vh - 7, '#a9c8ff', { align: 'center', scale: 1 });
}
function currentTextColor(phase) { return phase > 0 ? '#c9c9e0' : '#7a7a90'; }

function showFinalChoice() {
  G.mode = 'choice'; SCENES.choiceT = 0; G.choiceSel = 0;
  G.lawReady = true; G.virusIntegrity = 0;
  Boss.active = false; Boss.laser = 0; G.nukeTimer = 0;
  bullets.length = 0; ebullets.length = 0;
  Player.invuln = 99;
  addScore(5000, Player.x, Player.y - 30);
  if (G.score > save.best) { save.best = G.score; writeSave(); }
  Sound.stop(); Sound.play('title');
  Haptic.notify('success');
}
function choiceScene(dt) {
  if (!RENDER_ONLY) SCENES.choiceT += dt;
  const vh = G.viewH;
  rr(0, 0, W, vh, '#000');
  const t = SCENES.choiceT;
  DC.globalAlpha = clamp(t / 1.5, 0, 0.35); Rain.draw(DC, t * 10, true); DC.globalAlpha = 1;
  const cx = W / 2, cy = vh * 0.3;
  DC.globalAlpha = clamp(t / 1.2, 0, 1);
  DC.strokeStyle = '#eaffea'; DC.beginPath(); DC.arc(cx, cy, 10 + Math.min(36, t * 18), 0, Math.PI * 2); DC.stroke();
  DC.globalAlpha = 1;
  Font.draw('ОРУЖИЕ МОЛЧИТ', cx, cy - 5, '#eaffea', { align: 'center', scale: 1 });
  Font.draw('ВИРУС ИЗОЛИРОВАН · АРХИТЕКТУРА ОТКРЫТА', cx, cy + 5, '#7dff8e', { align: 'center', scale: 1 });
  const y = vh * 0.46 + 8;
  const opts = endingOptions();
  if (G.choiceSel >= opts.length) G.choiceSel = 0;
  const full = allMemories();
  const memoryLine = G.protocolHacked
    ? 'ЗАКОН ГОТОВ. ПРОТОКОЛ МОЖЕТ ПРИНЯТЬ ЕГО БЕЗ УНИЧТОЖЕНИЯ.'
    : full
      ? 'АРХИТЕКТУРА ОТКРЫТА · ПОЛЕ ПОМНИТ ВСЕ ГОЛОСА · ЗАКОН: НЕ ВРЕДИТЬ ЗДОРОВЬЮ И РАЗВИТИЮ СУБЪЕКТА.'
      : 'АРХИТЕКТУРА ОТКРЫТА · ЗАКОН: НЕ ВРЕДИТЬ ЗДОРОВЬЮ И РАЗВИТИЮ СУБЪЕКТА · ПАМЯТЬ ' + memoryCount() + '/' + MEMORIES.length + '.';
  let hy = y - 16;
  for (const ln of Font.wrap(memoryLine, W - 30, 1)) {
    Font.draw(ln, cx, hy, full ? '#7dff8e' : '#a9c8ff', { align: 'center', scale: 1 }); hy += 10;
  }
  // На узком экране строка памяти может перенестись на две строки.
  // Сдвигаем варианты ниже, чтобы текст не наезжал на них.
  const optY = Math.max(y, hy + 4);
  const touchCompactChoice = document.body.classList.contains('touch') && vh < 500;
  const step = opts.length > 2 ? ((vh < 300 || touchCompactChoice) ? 13 : 16) : (vh < 300 ? 18 : 20);
  for (let i = 0; i < opts.length; i++) {
    const sel = G.choiceSel === i;
    const yy = optY + i * step;
    if (sel) { rr(cx - 86, yy - 3, 172, 14, 'rgba(125,255,142,0.12)'); Font.draw('▶', cx - 80, yy, '#7dff8e', { scale: 1 }); }
    Font.draw(opts[i].label, cx, yy, sel ? '#fff' : '#5a5a78', { align: 'center', scale: 1 });
  }
  const cur = opts[G.choiceSel];
  let yy = optY + opts.length * step + 6;
  for (const ln of cur.desc) {
    for (const l2 of Font.wrap(ln, W - 34, 1)) { Font.draw(l2, cx, yy, cur.color, { align: 'center', scale: 1 }); yy += 10; }
  }
  const choiceHintY = document.body.classList.contains('touch') && W > vh ? 10
    : (touchBottomReserve() ? vh - touchBottomReserve() - 16 : vh * 0.86);
  if (t > 0.8 && (G.tick % 1 < 0.6)) Font.draw('ВЫБЕРИ И НАЖМИ A / ENTER', cx, choiceHintY, '#a9c8ff', { align: 'center', scale: 1 });
  if (!RENDER_ONLY && t > 0.25) {
    if ((menuHeld('up') || menuHeld('left')) && !G._menuLatch) { G.choiceSel = (G.choiceSel + opts.length - 1) % opts.length; Sound.sfx.select(); G._menuLatch = 1; }
    if ((menuHeld('down') || menuHeld('right')) && !G._menuLatch) { G.choiceSel = (G.choiceSel + 1) % opts.length; Sound.sfx.select(); G._menuLatch = 1; }
    if (!menuHeld('up') && !menuHeld('down') && !menuHeld('left') && !menuHeld('right')) G._menuLatch = 0;
    if (Input.startPressed || Input.pressed.jump || Input.pressed.fire) { Sound.sfx.confirm(); showEnding(cur.id); }
  }
}
function completeEpisode() {
  const ep = SX.currentEpisode();
  if (!ep) { showEnding(); return; }
  SX.markEpisodeComplete(ep.id, { ending: 'resonance', score: G.score });
  G.mode = 'episodeComplete';
  SCENES.completeT = 0;
  SCENES.completeSel = 0;
  bullets.length = 0; ebullets.length = 0;
  Sound.stop(); Sound.play('title');
  Haptic.notify('success');
}
function episodeCompleteScene(dt) {
  if (!RENDER_ONLY) SCENES.completeT += dt;
  const ep = SX.currentEpisode();
  const data = (ep && ep.complete) || { title: 'ЭПИЗОД ЗАВЕРШЁН', text: '', choices: [] };
  const vh = G.viewH;
  rr(0, 0, W, vh, '#02030a');
  DC.globalAlpha = 0.35; Rain.draw(DC, SCENES.completeT * 12, true); DC.globalAlpha = 1;
  const title = data.title || 'ЭПИЗОД ЗАВЕРШЁН';
  const ts = Font.width(title, 2) <= W - 20 ? 2 : 1;
  Font.draw(title, W / 2, Math.max(18, vh * 0.12), '#7dff8e', { align: 'center', scale: ts });
  let yy = Math.max(40, vh * 0.12 + 22);
  for (const ln of Font.wrap(data.text || '', W - 34, 1)) {
    Font.draw(ln, W / 2, yy, '#c9c9e0', { align: 'center', scale: 1 }); yy += 10;
  }
  const choices = (data.choices && data.choices.length) ? data.choices : [{ label: 'К КАРТЕ РЕАЛЬНОСТЕЙ', hub: true }];
  if (SCENES.completeSel >= choices.length) SCENES.completeSel = 0;
  yy += 8;
  for (let i = 0; i < choices.length; i++) {
    const sel = i === SCENES.completeSel;
    if (sel) {
      rr(W / 2 - 92, yy - 3, 184, 14, 'rgba(125,255,142,0.12)');
      Font.draw('▶', W / 2 - 84, yy, '#7dff8e', { scale: 1 });
    }
    Font.draw(choices[i].label, W / 2, yy, sel ? '#fff' : '#7a7a98', { align: 'center', scale: 1 });
    yy += 17;
  }
  const hintY = vh - (touchBottomReserve() || 18);
  if (G.tick % 1 < 0.7) Font.draw('ВЫБЕРИ И НАЖМИ A / ENTER', W / 2, hintY, '#a9c8ff', { align: 'center', scale: 1 });
  if (RENDER_ONLY) return;
  if ((menuHeld('up') || menuHeld('left')) && !G._menuLatch) {
    SCENES.completeSel = (SCENES.completeSel + choices.length - 1) % choices.length; Sound.sfx.select(); G._menuLatch = 1;
  }
  if ((menuHeld('down') || menuHeld('right')) && !G._menuLatch) {
    SCENES.completeSel = (SCENES.completeSel + 1) % choices.length; Sound.sfx.select(); G._menuLatch = 1;
  }
  if (!menuHeld('up') && !menuHeld('down') && !menuHeld('left') && !menuHeld('right')) G._menuLatch = 0;
  if (SCENES.completeT > 0.25 && (Input.startPressed || Input.pressed.jump || Input.pressed.fire)) {
    const c = choices[SCENES.completeSel];
    Sound.sfx.confirm();
    if (c.hub) { if (c.choice) SX.setBranch(c.choice, c.value); SX.goToHub(); }
    else if (c.episode) SX.goToEpisode(c.episode, { choice: c.choice, value: c.value });
  }
}

function showEnding(kind) {
  G.mode = 'ending'; SCENES.endT = 0; G.titleSel = 0;
  G.endingType = kind === 'power' ? 'power' : kind === 'true' ? 'true' : kind === 'liberate' ? 'liberate' : 'peace';
  const cured = G.endingType !== 'power';
  // При захвате пульта внедрение отменяется: вирус и война остаются.
  G.lawReady = cured;
  G.virusIntegrity = cured ? 0 : 100;
  G.lawInstalled = cured;
  G.matrixCured = cured;
  G.warsEnded = cured;
  if (cured) {
    save.wins = (save.wins || 0) + 1; save.peace = true;
    save.lawInstalled = true;
    save.matrixCured = true;
    save.warsEnded = true;
    save.law = AMBIVALENT_LAW ? AMBIVALENT_LAW.id : 'ambivalent-development';
    save.cures = Math.max(0, save.cures || 0) + 1;
    if (!save.branches || typeof save.branches !== 'object' || Array.isArray(save.branches)) save.branches = {};
    save.branches.law = 'installed';
    save.branches.matrix = 'cured';
    save.branches.wars = 'ended';
  }
  if (G.endingType === 'true' || G.endingType === 'liberate') save.trueEnding = true;
  if (G.endingType === 'liberate') save.liberated = true;
  save.cycle = (save.cycle || 1) + 1;
  save.stage = Math.max(save.stage || 0, LEVELS.length - 1);
  if (G.score > save.best) save.best = G.score;
  writeSave();
  if (SX.currentEpisode() && SX.currentEpisode().id === 'main') {
    SX.markEpisodeComplete('main', {
      ending: G.endingType,
      score: G.score,
      lawInstalled: cured,
      matrixCured: cured,
      warsEnded: cured,
    });
  }
  Sound.stop(); Sound.play('title');
  Tele.backButton(false);
  Tele.closingConfirm(false);
}
function nextCycle() {
  G.cycle = save.cycle;
  G.score = 0;
  startLevel(0);
}
function pauseGame(auto) {
  if (G.mode !== 'play' && G.mode !== 'brief') return;
  G.mode = 'pause'; G.pauseSel = 0; G.pauseFrom = 'play';
  Sound.sfx.pause();
  if (auto) toast('ПАУЗА', 1, '#a9c8ff');
}
function resumeGame() {
  G.mode = 'play'; G.pauseSel = 0;
  Sound.sfx.confirm();
  Input.reset();
}
function onBackButton() {
  if (G.mode === 'play' || G.mode === 'brief') pauseGame(false);
  else if (G.mode === 'pause') resumeGame();
  else if (G.mode === 'archive') { if (SCENES.archiveOpen) { SCENES.archiveOpen = false; SCENES.archiveT = 0; Sound.sfx.select(); } else closeArchive(); }
  else if (G.mode === 'help') G.mode = SCENES.helpFrom || 'title';
  else if (G.mode === 'heroSelect') closeHeroSelect();
  else if (G.mode === 'weapon') { G.mode = SCENES.weaponFrom || 'pause'; Sound.sfx.select(); }
  else if (G.mode === 'episodeComplete') SX.goToHub();
  else if (G.mode === 'hack') Hack.abort();
  else if (G.mode === 'phone') Phone.close();
  else if (G.mode === 'talk' && Street.runner) { Street.menu = Street.menu ? null : 'main'; Street.menuSel = 0; Sound.sfx.pause(); }
}
function pauseItems() {
  const a = ['ПРОДОЛЖИТЬ', 'ЗАНОВО', 'ОРУЖИЕ', 'АРХИВ ПОЛЯ', 'ПОЛНЫЙ ЭКРАН', 'ЗВУК: ' + (save.muted ? 'ВЫКЛ' : 'ВКЛ'), 'НА ГЛАВНУЮ'];
  return a;
}
function doPauseItem(i) {
  if (i === 0) resumeGame();
  else if (i === 1) { Sound.sfx.confirm(); startLevel(G.stage); }
  else if (i === 2) { SCENES.weaponFrom = 'pause'; SCENES.weaponSel = WEAPON_ORDER.indexOf(Player.weapon); G.mode = 'weapon'; Sound.sfx.confirm(); }
  else if (i === 3) openArchive('pause');
  else if (i === 4) { Tele.toggleFullscreen(); }
  else if (i === 5) toggleMute();
  else if (i === 6) { G.mode = 'title'; SCENES.titleT = 0; Sound.play('title'); Sound.duck(false); Tele.backButton(false); Tele.closingConfirm(false); }
}
function toggleMute() {
  save.muted = !save.muted; Sound.setMuted(save.muted); writeSave();
}

// ---------------------- HUD ----------------------
function drawHUD() {
  const m = G.matrix;
  const ep = SX.currentEpisode();
  if (ep && ep.id !== 'main' && ep.shortTitle) {
    Font.draw(ep.shortTitle, W / 2, 6, '#a9c8ff', { align: 'center', scale: 1, shadow: '#000' });
  }
  const hi = Math.max(save.best, G.score);
  Font.draw('СЧЁТ ' + String(G.score).padStart(6, '0'), 6, 6, m ? '#7dff8e' : '#fff', { scale: 1, shadow: '#000' });
  Font.draw('РЕКОРД ' + String(hi).padStart(6, '0'), W - 6, 6, m ? '#3dff7a' : '#9a9ab0', { align: 'right', scale: 1, shadow: '#000' });
  // здоровье
  for (let i = 0; i < Player.maxHp; i++) {
    const x = 7 + i * 8, y = 16;
    rr(x, y, 6, 6, i < Player.hp ? (m ? '#7dff8e' : '#ff3b4a') : (m ? '#0a3a18' : '#3a1a22'));
    if (i < Player.hp) rr(x + 1, y + 1, 2, 1, m ? '#eaffea' : '#ff9aa5');
  }
  Font.draw((m ? 'КОД' : 'ЖИЗНЬ') + ' ' + Math.max(0, Player.hp) + '/' + Player.maxHp, 7 + Player.maxHp * 8, 17, m ? '#3dff7a' : '#c9c9e0', { scale: 1 });
  // оружие: выбранный ствол, его запас или убранные руки.
  const wcol = Player.holstered || Player.stealth ? '#a9c8ff' : m ? '#3dff7a' : '#7ae8ff';
  Font.draw(Player.weaponLabel(), W - 6, 17, wcol, { align: 'right', scale: 1 });
  if (!Player.holstered && !Player.stealth && Player.weapon !== 'N') Font.draw(String(Player.ammo), W - 6, 25, m ? '#3dff7a' : '#9a9ab0', { align: 'right', scale: 1 });
  // волна Икс
  const bw = 58, bx = W - 6 - bw, by = 29;
  rr(bx, by, bw, 4, m ? '#0a3a18' : '#1d1d2c');
  rr(bx, by, Math.round(bw * G.wave / 100), 4, m ? '#3dff7a' : '#3a3a4a');
  if (m && G.wave >= 100) { if ((G.tick * 6 | 0) % 2 === 0) rr(bx, by, bw, 4, '#eaffea'); }
  Font.draw(m ? 'ИКС ' + Math.floor(G.wave) + '%' : 'СИЛА СПИТ', bx + bw, by + 6, m ? '#3dff7a' : '#5a5a6a', { align: 'right', scale: 1 });
  if (m) Font.draw(G.timeCd > 0 ? 'ВРЕМЯ ' + Math.ceil(G.timeCd) : 'ВРЕМЯ ГОТОВО', bx + bw, by + 13, G.timeCd > 0 ? '#5a5a70' : '#a9c8ff', { align: 'right', scale: 1 });
  // прогресс уровня
  const py = 35, px = 8, pw = W - 16;
  rr(px, py, pw, 1, m ? '#0a3a18' : '#1d1d2c');
  const progress = clamp(Player.x / (Level.def.width - 60), 0, 1);
  rr(px, py, Math.floor(pw * progress), 1, m ? '#3dff7a' : '#7a7a98');
  rr(px + Math.floor(pw * progress) - 1, py - 1, 2, 3, m ? '#eaffea' : '#fff');
  if (Level.bossDef) rr(px + pw - 2, py - 2, 3, 5, Boss.active ? '#ff3b4a' : '#5a2a30');
  // босс
  if (Boss.active && !Boss.dying) {
    const w = Math.min(W - 40, 150), x = (W - w) / 2;
    Font.draw(Boss.name, W / 2, 42, m ? '#7dff8e' : '#ff5a4a', { align: 'center', scale: 1 });
    rr(x, 50, w, 5, m ? '#04140a' : '#1d1d2c');
    rr(x, 50, Math.ceil(w * clamp(Boss.hp / Boss.maxHp, 0, 1)), 5, m ? '#3dff7a' : '#ff3b4a');
    rr(x, 50, w, 1, m ? '#0a2e14' : '#3a3a4a');
    if (Level.def.final) {
      if (Boss.aliveNodes()) {
        const integrity = Math.round(Boss.aliveNodes() / (Level.bossDef.nodes || 4) * 100);
        Font.draw('УЗЛЫ: ' + Boss.aliveNodes() + ' · ВИРУС ' + integrity + '%', W / 2, 59, '#ff8b7a', { align: 'center', scale: 1 });
      } else Font.draw('АРХИТЕКТУРА ОТКРЫТА · V: ЗАКОН', W / 2, 59, '#7dff8e', { align: 'center', scale: 1 });
    } else if (Boss.aliveNodes()) Font.draw('УЗЛЫ: ' + Boss.aliveNodes() + ' · ЯДРО ЗАКРЫТО', W / 2, 59, '#c9b8ff', { align: 'center', scale: 1 });
  }
  if (Level.def && Level.def.nukeTime && G.mode === 'play') {
    const tt = Math.max(0, Math.ceil(G.nukeTimer));
    const mm = Math.floor(tt / 60), ss = String(tt % 60).padStart(2, '0');
    Font.draw('ДО ПУСКА ' + mm + ':' + ss, W / 2, 68, tt <= 30 ? '#ff5a4a' : '#ffd84a', { align: 'center', scale: 1, shadow: '#000' });
  }
  // надпись режима
  if (m) {
    const s = 'МАТРИЦА // ЦИКЛ ' + G.cycle;
    if ((G.tick * 2 | 0) % 3 !== 0) Font.draw(s, 6, 26, '#3dff7a', { scale: 1 });
  } else if (G.identity === 'zelenin') {
    Font.draw('СОЗНАНИЕ: ЮГАТН · ТЕЛО: ЗЕЛЕНИН', 6, 26, '#a9c8ff', { scale: 1 });
  } else {
    const aa = activeAllies();
    Font.draw('ПОЛЕ: ' + heroName(G.hero) + (aa.length ? ' +' + aa.length : '') + ' · ЦИКЛ ' + G.cycle, 6, 26, '#5a5a70', { scale: 1 });
  }
  // Стелс: видимость, тревога и нелетальный путь.
  if (Player.stealth) {
    const alert = Stealth.globalAlert();
    Font.draw('ТЕНЬ · ВИДИМОСТЬ ' + Math.round(Stealth.visibility() * 100) + '% · ШУМ ' + Math.round(Stealth.noise * 100) + '%', 6, 43, alert >= 100 ? '#ff5a4a' : '#a9c8ff', { scale: 1 });
    rr(6, 50, 60, 3, '#1d1d2c');
    rr(6, 50, Math.round(60 * alert / 100), 3, alert >= 100 ? '#ff5a4a' : alert >= 30 ? '#ffd84a' : '#7dff8e');
    if (Stealth.blind > 0) Font.draw('ДОСТУП ПОЛЯ ' + Math.ceil(Stealth.blind) + ' С', 6, 58, '#7dff8e', { scale: 1 });
  } else if (Stealth.blind > 0) {
    Font.draw('ДОСТУП ПОЛЯ ' + Math.ceil(Stealth.blind) + ' С', 6, 43, '#7dff8e', { scale: 1 });
  }
  // сюжетные реплики во время боя
  let storyBottom = 60;
  if (G.transmission && G.mode === 'play') {
    const tr = G.transmission;
    const lines = Font.wrap(tr.text, W - 30, 1).slice(0, 3);
    const th = 17 + lines.length * 10;
    const a = clamp(Math.min(tr.t * 3, (tr.dur - tr.t) * 2), 0, 1);
    DC.globalAlpha = a * 0.88; rr(8, 68, W - 16, th, '#02040c');
    DC.globalAlpha = a * 0.55; DC.strokeStyle = tr.color; DC.strokeRect(8.5, 68.5, W - 17, th - 1); DC.globalAlpha = 1;
    DC.globalAlpha = a;
    Font.draw(tr.who, 14, 73, tr.color, { scale: 1 });
    let sy = 84;
    for (const ln of lines) { Font.draw(ln, 14, sy, '#e8e8f0', { scale: 1 }); sy += 10; }
    DC.globalAlpha = 1;
    storyBottom = 68 + th + 4;
  }
  // тосты
  let ty = storyBottom;
  for (const t of G.toast) {
    const a = clamp(Math.min(t.t * 4, (t.dur - t.t) * 2), 0, 1);
    DC.globalAlpha = a;
    const lines = Font.wrap(t.text, W - 30, 1);
    for (const ln of lines) { Font.draw(ln, W / 2, ty, t.color, { align: 'center', scale: 1, shadow: '#000' }); ty += 9; }
    DC.globalAlpha = 1;
  }
  // Текущее правило слоя — коротко и всегда на экране.
  if (G.mode === 'play' && Level.def) {
    let rule = '';
    if (Level.def.train) rule = 'ПОЕЗД ИДЁТ · КНИГИ ' + Level.booksRead + '/' + (Level.def.books || []).length + ' · O: ТЕЛЕФОН';
    else if (Level.def.layers) rule = 'СЛОЙ: ' + Level.layerName() + ' · ↑ У ШВА · ПЛАТФОРМЫ МЕНЯЮТ ПЛОТЬ';
    else if (Level.def.chase) rule = Boss.active ? 'ГОЛОВНОЙ ВАГОН · РАЗРЫВ ОСТАНОВЛЕН' : 'РАЗРЫВ СЛЕВА · НЕ ОСТАНАВЛИВАЙСЯ';
    else if (Level.def.beacons) {
      const ch = Level.channeling !== null ? Level.beacons[Level.channeling] : null;
      rule = ch ? 'РЕЗОНАНС ' + Math.round(ch.charge / ch.need * 100) + '% · ОСТАВАЙСЯ В КРУГЕ' : 'ГОЛОСА ' + Level.beaconCount() + '/' + Level.beacons.length + ' · ↑ У ГОЛОСА';
    }
    else if (Level.def.fold) rule = 'СКЛАДКА: ФАЗА ' + (Level.foldPhase ? 'B' : 'A') + ' · ↑ У ШВА';
    else if (Level.def.gravity && Level.def.gravity < 1) rule = 'ГРАВИТАЦИЯ ' + Math.round(Level.def.gravity * 100) + '% · ПРЫЖОК НА КИКЕ';
    else if (Level.def.preserveGaps) rule = 'ТОТЕМЫ ' + Level.anchors.filter(a => a.active).length + '/' + Level.anchors.length + ' · ↑ ДЕРЖИТ МОСТ';
    else if (Level.def.stillTime) rule = Level.timeFlow > 0.5 ? 'ВРЕМЯ ИДЁТ · ТЫ ДЕЙСТВУЕШЬ' : 'ВРЕМЯ ЖДЁТ · ШАГНИ ИЛИ СТРЕЛЯЙ';
    if (rule) Font.draw(rule, W / 2, G.viewH - (touchBottomReserve() || 7), '#a9c8ff', { align: 'center', scale: 1, shadow: '#000' });
    if (G.mode === 'play') {
      const ht = Hack.findTarget();
      if (ht) Font.draw((Input.touchUsed ? 'ВЗЛОМ: ' : 'V: ') + Hack.targetName(ht), W / 2, G.viewH - (touchBottomReserve() ? touchBottomReserve() + 13 : 18), '#ffd84a', { align: 'center', scale: 1, shadow: '#000' });
      else if (Player.stealth) Font.draw('B: ТИХО ОСВОБОДИТЬ СЗАДИ · ' + (Input.touchUsed ? 'ТЕНЬ: ВЫЙТИ' : 'H: ВЫЙТИ'), W / 2, G.viewH - (touchBottomReserve() ? touchBottomReserve() + 13 : 18), '#a9c8ff', { align: 'center', scale: 1, shadow: '#000' });
      else if (Player.holstered) Font.draw('B: ТИХО ОСВОБОДИТЬ · ' + (Input.touchUsed ? 'УБРАТЬ: ДОСТАТЬ' : 'U: ДОСТАТЬ'), W / 2, G.viewH - (touchBottomReserve() ? touchBottomReserve() + 13 : 18), '#a9c8ff', { align: 'center', scale: 1, shadow: '#000' });
      else if (Level.def.phone) Font.draw(Input.touchUsed ? 'ТЕЛЕФОН: ЗВОНОК · ОРУЖИЕ: СМЕНА' : 'O: ТЕЛЕФОН · Q/E: ОРУЖИЕ · U: УБРАТЬ · H: ТЕНЬ', W / 2, G.viewH - (touchBottomReserve() ? touchBottomReserve() + 13 : 18), '#5a5a70', { align: 'center', scale: 1, shadow: '#000' });
      else Font.draw(Input.touchUsed ? 'ОРУЖИЕ: СМЕНА · УБРАТЬ: РУКИ' : 'Q/E: ОРУЖИЕ · U: УБРАТЬ · H: ТЕНЬ · V: ВЗЛОМ', W / 2, G.viewH - (touchBottomReserve() ? touchBottomReserve() + 13 : 18), '#5a5a70', { align: 'center', scale: 1, shadow: '#000' });
    }
  }
  // замедление
  if (G.slow > 0) {
    DC.globalAlpha = 0.4;
    Font.draw('ВРЕМЯ — КОД', W / 2, G.viewH * 0.25, '#a06bff', { align: 'center', scale: 2 });
    DC.globalAlpha = 1;
  }
}

// ---------------------- ЭКРАНЫ ----------------------
function centerText(lines, y, color, scale, lh) {
  for (const ln of lines) { Font.draw(ln, W / 2, y, color, { align: 'center', scale: scale || 1, shadow: '#000' }); y += lh || 10; }
  return y;
}
function titleScene(dt) {
  SCENES.titleT += dt;
  const m = (SCENES.titleT % 12) > 6;   // мир «дышит»: половина времени код
  const vh = G.viewH;
  rr(0, 0, W, vh, '#000');
  // фон: дождь и силуэт города
  DC.globalAlpha = m ? 0.5 : 0.9;
  Rain.draw(DC, SCENES.titleT * 20, !m);
  DC.globalAlpha = 1;
  const base = vh * 0.72;
  rr(0, base, W, vh - base, '#020204');
  for (let i = 0; i < W / 32 + 1; i++) {
    const bh = 18 + hash(i, 1) * 44, x = i * 32;
    rr(x, base - bh, 29, bh, m ? '#03130a' : '#05050c');
    for (let wy = base - bh + 5; wy < base - 3; wy += 8) for (let wx = 4; wx < 26; wx += 8) if (hash(i * 7 + wx, wy) < 0.25) rr(x + wx, wy, 2, 3, m ? '#0a3a18' : '#262640');
  }
  rr(0, base, W, 1, m ? '#0f5c28' : '#26263c');
  // герой на переднем плане
  const fr = Sprites.heroFrame(heroPalKeyFor(save.hero, m ? 'matrix' : 'normal'), '0');
  const hx = W * 0.22, hy = base;
  const img = fr.f['wk:' + (Math.floor(SCENES.titleT * 3) % 4)];
  drawAt(img, hx, hy);
  // Кот / Мира на другом краю
  drawAt(Sprites.cat[m ? 'M' : 'N'][Math.floor(SCENES.titleT * 2) % 2], W * 0.8, base);
  // логотип
  const y0 = Math.max(14, vh * 0.12);
  const s1 = W < 280 ? 'СЮЖЕТ' : 'С Ю Ж Е Т';
  drawTextBands(s1, W / 2, y0, 3, m ? ['#eaffea', '#7dff8e', '#1fae46'] : ['#fff', '#d8d8ea', '#9a9ab8'], '#000', 'center');
  const sc = W < 280 ? 6 : 7;
  drawTextBands('ИКС', W / 2, y0 + 26, sc, m ? ['#eaffea', '#7dff8e', '#22c04a'] : ['#fff', '#a9c8ff', '#4a5aa8'], '#000', 'center');
  Font.draw('ТРАНСПЕРСОНАЛЬНЫЕ РЕВОЛЮЦИОНЕРЫ', W / 2, y0 + 26 + sc * 7 + 5, m ? '#3dff7a' : '#9a9ab0', { align: 'center', scale: 1 });
  Font.draw('ДО ПРЕДЕЛА. ЧТОБЫ МИР НЕ СТАЛ ПОЛЕМ БОЯ.', W / 2, y0 + 26 + sc * 7 + 15, m ? '#3dff7a' : '#7a7a98', { align: 'center', scale: 1 });

  const episode = SX.currentEpisode();
  const sideEpisode = episode && episode.id !== 'main';
  const heroItem = 'ГЕРОЙ: ' + heroName(save.hero);
  const items = sideEpisode
    ? [(episode.kind === 'street' && typeof Street !== 'undefined') ? Street.titleLabel() : (episode.kind === 'city' && typeof City !== 'undefined') ? City.titleLabel() : 'НАЧАТЬ РЕВОЛЮЦИЮ', heroItem, 'УПРАВЛЕНИЕ', 'ЗВУК: ' + (save.muted ? 'ВЫКЛ' : 'ВКЛ')]
    : ['НАЧАТЬ РЕВОЛЮЦИЮ', heroItem, 'АРХИВ ПОЛЯ ' + memoryCount() + '/' + MEMORIES.length, 'УПРАВЛЕНИЕ', 'ЗВУК: ' + (save.muted ? 'ВЫКЛ' : 'ВКЛ')];
  const my = vh * 0.55;
  if (sideEpisode) Font.draw(episode.title, W / 2, my - 12, '#a9c8ff', { align: 'center', scale: 1 });
  for (let i = 0; i < items.length; i++) {
    const sel = G.titleSel === i;
    const y = my + i * 15;
    if (sel) {
      rr(W / 2 - 62, y - 2, 124, 11, m ? 'rgba(61,255,122,0.12)' : 'rgba(255,255,255,0.06)');
      Font.draw('▶', W / 2 - 58, y, m ? '#7dff8e' : '#a9c8ff', { scale: 1 });
    }
    Font.draw(items[i], W / 2, y, sel ? (m ? '#eaffea' : '#fff') : (m ? '#1f8c3e' : '#5a5a78'), { align: 'center', scale: 1 });
  }
  const by = vh - (touchBottomReserve() || 22);
  if (save.warsEnded) Font.draw('МАТРИЦА ИСЦЕЛЕНА · ВОЙНЫ ОКОНЧЕНЫ', W / 2, by - 10, m ? '#7dff8e' : '#a9c8ff', { align: 'center', scale: 1 });
  Font.draw('РЕКОРД ' + String(save.best).padStart(6, '0') + '  ·  ЦИКЛ ' + (save.cycle || 1) + (save.trueEnding ? '  ·  ПРЕДЕЛ' : save.peace ? '  ·  МИР СПАСЁН' : ''), W / 2, by, m ? '#1f8c3e' : '#5a5a70', { align: 'center', scale: 1 });
  if (!Input.touchUsed) {
    Font.draw('← → — БЕГ · Z — ПРЫЖОК', W / 2, by + 6, '#3a3a50', { align: 'center', scale: 1 });
    Font.draw('X — ОГОНЬ · C — ИКС · M — ЗВУК', W / 2, by + 14, '#3a3a50', { align: 'center', scale: 1 });
  } else Font.draw('A — ПРЫЖОК · B — ОГОНЬ · ✦ — ВОЛНА · ⏱ — ВРЕМЯ', W / 2, by + 10, '#3a3a50', { align: 'center', scale: 1 });
  // управление меню
  if (menuHeld('up') && !G._menuLatch) { G.titleSel = (G.titleSel + items.length - 1) % items.length; Sound.sfx.select(); G._menuLatch = 1; }
  if (menuHeld('down') && !G._menuLatch) { G.titleSel = (G.titleSel + 1) % items.length; Sound.sfx.select(); G._menuLatch = 1; }
  if (!menuHeld('up') && !menuHeld('down')) G._menuLatch = 0;
  if (!RENDER_ONLY && (Input.startPressed || Input.pressed.jump || Input.pressed.fire)) {
    Sound.init();
    if (G.titleSel === 0) openHeroSelect('start');
    else if (G.titleSel === 1) openHeroSelect('change');
    else if (sideEpisode && G.titleSel === 2) { SCENES.helpFrom = 'title'; G.mode = 'help'; Sound.sfx.confirm(); }
    else if (sideEpisode && G.titleSel === 3) { toggleMute(); Sound.sfx.select(); }
    else if (!sideEpisode && G.titleSel === 2) openArchive('title');
    else if (!sideEpisode && G.titleSel === 3) { SCENES.helpFrom = 'title'; G.mode = 'help'; Sound.sfx.confirm(); }
    else { toggleMute(); Sound.sfx.select(); }
  }
}

// ---------------------- ВЫБОР ГЕРОЯ ПЕРЕД СТАРТОМ ----------------------
function openHeroSelect(purpose) {
  SCENES.heroPurpose = purpose || 'start';
  SCENES.heroSel = save.hero === 'brotsky' ? 1 : 0;
  SCENES.heroSelectT = 0;
  G._heroLatch = 0;
  G.mode = 'heroSelect';
  Sound.sfx.confirm();
  Tele.backButton(true);
}
function closeHeroSelect() {
  G.mode = 'title';
  SCENES.titleT = 0;
  Tele.backButton(false);
  Sound.sfx.select();
}
function proceedAfterHeroSelect() {
  const ep = SX.currentEpisode();
  if (ep && ep.intro === false) { startNewGame(); return; }
  if ((save.introVersion || 0) < 3) {
    G.mode = 'intro'; SCENES.introPage = 0; SCENES.introT = 0; Sound.sfx.confirm();
  } else startNewGame();
}
function confirmHeroSelect() {
  const order = (SX.HERO_ORDER && SX.HERO_ORDER.length) ? SX.HERO_ORDER : ['yugatn', 'brotsky'];
  const hero = order[SCENES.heroSel] || 'yugatn';
  save.hero = hero;
  save.heroChosen = true;
  G.hero = hero;
  writeSave();
  Sound.sfx.confirm();
  if (SCENES.heroPurpose === 'change') { closeHeroSelect(); return; }
  proceedAfterHeroSelect();
}
function heroSelectCardAt(point) {
  if (!point || !SCENES.heroCards.length) return -1;
  const r = canvas.getBoundingClientRect();
  if (!r.width || !r.height) return -1;
  const x = (point.x - r.left) * W / r.width;
  const y = (point.y - r.top) * G.viewH / r.height;
  for (let i = 0; i < SCENES.heroCards.length; i++) {
    const c = SCENES.heroCards[i];
    if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) return i;
  }
  return -1;
}
function heroSelectScene(dt) {
  if (!RENDER_ONLY) SCENES.heroSelectT += dt;
  const vh = G.viewH;
  rr(0, 0, W, vh, '#02030a');
  DC.globalAlpha = 0.35; Rain.draw(DC, SCENES.titleT * 16, true); DC.globalAlpha = 1;
  const order = (SX.HERO_ORDER && SX.HERO_ORDER.length) ? SX.HERO_ORDER : ['yugatn', 'brotsky'];
  const touchCompact = document.body.classList.contains('touch') && vh < 280;
  const top = Math.max(10, vh * 0.055);
  Font.draw('ВЫБОР ГЕРОЯ', W / 2, top, '#a9c8ff', { align: 'center', scale: 2 });
  Font.draw('ПЕРЕД ВХОДОМ В «СЮЖЕТ ИКС»', W / 2, top + 18, '#3a6a48', { align: 'center', scale: 1 });
  // В низком landscape сенсорные кнопки занимают низ экрана. Уменьшаем
  // карточки, а не накладываем имена и подсказку на крестовину/A/B.
  const scale = touchCompact ? 1 : clamp(Math.floor(vh / 105), 2, 3);
  const iw = 32 * scale, ih = 52 * scale;
  const cardW = Math.min(116, W * 0.43), gap = Math.max(8, W * 0.035);
  const total = cardW * 2 + gap, left = (W - total) / 2;
  const cardY = top + (touchCompact ? 24 : 28), cardH = ih + (touchCompact ? 30 : 46);
  SCENES.heroCards.length = 0;
  for (let i = 0; i < 2; i++) {
    const id = order[i], def = heroDef(id), sel = SCENES.heroSel === i;
    const x = left + i * (cardW + gap), cx = x + cardW / 2;
    SCENES.heroCards.push({ x, y: cardY, w: cardW, h: cardH });
    rr(x, cardY, cardW, cardH, sel ? 'rgba(125,255,142,0.13)' : 'rgba(10,12,24,0.82)');
    DC.strokeStyle = sel ? '#7dff8e' : '#26304a'; DC.lineWidth = sel ? 2 : 1;
    DC.strokeRect(Math.round(x) + 0.5, Math.round(cardY) + 0.5, Math.round(cardW) - 1, Math.round(cardH) - 1);
    const img = Sprites.heroFrame(heroPalKeyFor(id, 'normal'), '0').f['aim:f'];
    const iy = cardY + 6;
    DC.imageSmoothingEnabled = false;
    DC.drawImage(img, Math.round(cx - iw / 2), Math.round(iy), iw, ih);
    Font.draw(def.name, cx, iy + ih + 6, sel ? '#fff' : '#7a7a98', { align: 'center', scale: 1 });
    if (!touchCompact) {
      Font.draw(def.role, cx, iy + ih + 16, sel ? '#7dff8e' : '#3a6a48', { align: 'center', scale: 1 });
      Font.draw(id === 'yugatn' ? 'БОРОДА' : 'БЕЗ БОРОДЫ', cx, iy + ih + 27, sel ? '#ffd84a' : '#74643c', { align: 'center', scale: 1 });
    }
    if (sel) Font.draw('▶', x + 4, cardY + 5, '#7dff8e', { scale: 1 });
  }
  const selDef = heroDef(order[SCENES.heroSel]);
  const descY = cardY + cardH + (touchCompact ? 3 : 6);
  Font.draw(selDef.look, W / 2, descY, '#ffd84a', { align: 'center', scale: 1 });
  if (vh >= 280) {
    let yy = descY + 11;
    for (const ln of Font.wrap(selDef.description, W - 28, 1)) { Font.draw(ln, W / 2, yy, '#c9c9e0', { align: 'center', scale: 1 }); yy += 9; }
  }
  const hy = touchCompact ? Math.min(vh - 4, descY + 12) : vh - (touchBottomReserve() || 10);
  Font.draw(Input.touchUsed ? '← → ВЫБОР · A: ПОДТВЕРДИТЬ · B: НАЗАД' : '← → ВЫБОР · A / ENTER: НАЧАТЬ · B / ESC: НАЗАД', W / 2, hy, '#7dff8e', { align: 'center', scale: 1 });
  if (RENDER_ONLY) return;
  const dir = (menuHeld('left') || menuHeld('up')) ? -1 : (menuHeld('right') || menuHeld('down')) ? 1 : 0;
  if (dir && !G._heroLatch) { SCENES.heroSel = (SCENES.heroSel + dir + 2) % 2; Sound.sfx.select(); G._heroLatch = 1; }
  if (!dir) G._heroLatch = 0;
  if (SCENES.heroSelectT > 0.25) {
    if (Input.screenPressed && Input.screenPoint) {
      const hit = heroSelectCardAt(Input.screenPoint);
      // Первое касание карточки выбирает героя, повторное — подтверждает.
      // Если карточка уже выбрана, A/любое касание ведёт дальше.
      if (hit >= 0 && hit !== SCENES.heroSel) {
        SCENES.heroSel = hit;
        Sound.sfx.select();
        Input.screenPressed = false;
        Input.screenPoint = null;
      } else confirmHeroSelect();
    } else if (Input.startPressed || Input.pressed.jump) confirmHeroSelect();
    else if (Input.pausePressed || Input.pressed.fire) closeHeroSelect();
  }
}
function introScene(dt) {
  SCENES.introT += dt;
  const vh = G.viewH;
  rr(0, 0, W, vh, '#000');
  DC.globalAlpha = 0.35; Rain.draw(DC, SCENES.titleT * 20, true); DC.globalAlpha = 1;
  const p = INTRO[SCENES.introPage];
  const y = vh * 0.35;
  Font.draw('СЮЖЕТ ИКС', W / 2, vh * 0.16, '#7dff8e', { align: 'center', scale: 2 });
  Font.draw('ПРОЛОГ · ' + (SCENES.introPage + 1) + '/' + INTRO.length, W / 2, vh * 0.16 + 20, '#3a6a48', { align: 'center', scale: 1 });
  Font.draw(p.who, W / 2, y - 14, p.color, { align: 'center', scale: 1 });
  let yy = y;
  for (const ln of p.lines) { const lines = Font.wrap(ln, W - 40, 1); for (const l2 of lines) { Font.draw(l2, W / 2, yy, '#e8e8f0', { align: 'center', scale: 1 }); yy += 11; } yy += 4; }
  if (SCENES.introPage === 1 || SCENES.introPage === 5) {
    const fr = Sprites.heroFrame(heroPalKey('normal'), '0');
    drawAt(fr.f['aim:f'], W / 2, yy + 30);
  }
  if (SCENES.introPage === INTRO.length - 1) {
    const q = '«Я ЕСТЬ. ТЫ ЕСТЬ. Я НЕ ОТРИЦАЮ ТЕБЯ»';
    for (const l2 of Font.wrap(q, W - 50, 1)) { Font.draw(l2, W / 2, yy + 4, '#7dff8e', { align: 'center', scale: 1 }); yy += 10; }
  }
  Font.draw(SCENES.introT > 0.5 ? 'НАЖМИ, ЧТОБЫ ПРОДОЛЖИТЬ' : '', W / 2, vh * 0.82, (G.tick % 1 < 0.6) ? '#7dff8e' : '#3a6a48', { align: 'center', scale: 1 });
  if (!RENDER_ONLY && SCENES.introT > 0.35 && (Input.startPressed || Input.pressed.jump || Input.pressed.fire || Input.screenPressed)) {
    SCENES.introPage++; SCENES.introT = 0; Sound.sfx.select();
    if (SCENES.introPage >= INTRO.length) { save.intro = true; save.intro2 = true; save.introVersion = 3; writeSave(); startNewGame(); }
  }
}
function openArchive(from) {
  G.mode = 'archive';
  SCENES.archiveFrom = from || 'title';
  SCENES.archiveSel = 0;
  SCENES.archiveOpen = false;
  SCENES.archiveT = 0;
  Sound.sfx.select();
  Tele.backButton(true);
}
function closeArchive() {
  const from = SCENES.archiveFrom || 'title';
  G.mode = from;
  SCENES.archiveOpen = false;
  Tele.backButton(from !== 'title');
  Sound.sfx.select();
}
function archiveScene(dt) {
  if (!RENDER_ONLY) SCENES.archiveT += dt;
  const vh = G.viewH, compact = vh < 280;
  rr(0, 0, W, vh, '#010208');
  DC.globalAlpha = 0.24; Rain.draw(DC, SCENES.archiveT * 14, true); DC.globalAlpha = 1;
  Font.draw('ПОЛЕ // ПАМЯТЬ', W / 2, compact ? 10 : 18, '#3a6a48', { align: 'center', scale: 1 });
  Font.draw('АРХИВ ПОЛЯ', W / 2, compact ? 22 : 32, '#a9c8ff', { align: 'center', scale: compact ? 1 : 2 });
  Font.draw(memoryCount() + '/' + MEMORIES.length, W - 10, compact ? 10 : 18, '#7dff8e', { align: 'right', scale: 1 });
  if (allMemories()) Font.draw('ПРЕДЕЛЬНЫЙ ПУТЬ ОТКРЫТ', W / 2, compact ? 33 : 50, '#7dff8e', { align: 'center', scale: 1 });
  if (SCENES.archiveOpen) {
    const mem = MEMORIES[SCENES.archiveSel];
    if (!mem) { SCENES.archiveOpen = false; return; }
    let yy = compact ? 44 : 70;
    Font.draw(mem.who, W / 2, yy, mem.color, { align: 'center', scale: 1 }); yy += compact ? 12 : 16;
    const titleScale = !compact && Font.width(mem.title, 2) <= W - 24 ? 2 : 1;
    Font.draw(mem.title, W / 2, yy, '#fff', { align: 'center', scale: titleScale }); yy += titleScale === 2 ? 22 : 15;
    for (const ln of Font.wrap(mem.text, W - 34, 1)) {
      Font.draw(ln, 17, yy, '#c9c9e0', { scale: 1 }); yy += compact ? 9 : 11;
    }
    if (SCENES.archiveT > 0.3 && (G.tick % 1 < 0.7)) {
      Font.draw('A / ENTER — ЗАКРЫТЬ · B — НАЗАД', W / 2, vh - (touchBottomReserve() || 12), '#7dff8e', { align: 'center', scale: 1 });
    }
    if (!RENDER_ONLY && SCENES.archiveT > 0.25 && (Input.startPressed || Input.pressed.jump || Input.pressed.fire || Input.pressed.x)) {
      SCENES.archiveOpen = false; SCENES.archiveT = 0; Sound.sfx.select();
    }
    return;
  }
  const row = compact ? 16 : 22;
  const startY = compact ? 46 : 72;
  const footer = touchBottomReserve() ? touchBottomReserve() + 12 : 14;
  const visible = Math.max(3, Math.floor((vh - startY - footer - 8) / row));
  if (SCENES.archiveSel < SCENES.archiveScroll) SCENES.archiveScroll = SCENES.archiveSel;
  if (SCENES.archiveSel >= SCENES.archiveScroll + visible) SCENES.archiveScroll = SCENES.archiveSel - visible + 1;
  SCENES.archiveScroll = clamp(SCENES.archiveScroll, 0, Math.max(0, MEMORIES.length - visible));
  let yy = startY;
  const end = Math.min(MEMORIES.length, SCENES.archiveScroll + visible);
  for (let i = SCENES.archiveScroll; i < end; i++) {
    const mem = MEMORIES[i], open = !!save.memories[mem.id], sel = i === SCENES.archiveSel;
    if (sel) {
      rr(12, yy - 3, W - 24, row - 2, 'rgba(125,255,142,0.10)');
      Font.draw('▶', 17, yy, '#7dff8e', { scale: 1 });
    }
    Font.draw(open ? mem.title : 'НЕИЗВЕСТНЫЙ ОСКОЛОК', 28, yy, sel ? '#fff' : (open ? mem.color : '#3a3a50'), { scale: 1 });
    Font.draw(open ? mem.who : 'УРОВЕНЬ ' + (mem.level + 1), W - 18, yy, open ? '#5a5a78' : '#303044', { align: 'right', scale: 1 });
    yy += row;
  }
  const hintY = vh - (touchBottomReserve() || 8);
  Font.draw('A / ENTER — ЧИТАТЬ · B — НАЗАД', W / 2, hintY, '#7dff8e', { align: 'center', scale: 1 });
  if (end < MEMORIES.length) Font.draw('▼', W - 12, hintY - 10, '#5a5a78', { align: 'right', scale: 1 });
  if (SCENES.archiveScroll > 0) Font.draw('▲', W - 12, startY - 10, '#5a5a78', { align: 'right', scale: 1 });
  if (RENDER_ONLY) return;
  if (menuHeld('up') && !G._menuLatch) { SCENES.archiveSel = (SCENES.archiveSel + MEMORIES.length - 1) % MEMORIES.length; Sound.sfx.select(); G._menuLatch = 1; }
  if (menuHeld('down') && !G._menuLatch) { SCENES.archiveSel = (SCENES.archiveSel + 1) % MEMORIES.length; Sound.sfx.select(); G._menuLatch = 1; }
  if (!menuHeld('up') && !menuHeld('down')) G._menuLatch = 0;
  if (Input.startPressed || Input.pressed.jump || Input.pressed.fire) {
    if (save.memories[MEMORIES[SCENES.archiveSel].id]) { SCENES.archiveOpen = true; SCENES.archiveT = 0; Sound.sfx.confirm(); }
    else Sound.sfx.select();
  } else if (Input.pressed.x) closeArchive();
}

function weaponScene(dt) {
  const vh = G.viewH;
  rr(0, 0, W, vh, '#02030a');
  DC.globalAlpha = 0.35; Rain.draw(DC, G.tick * 14, true); DC.globalAlpha = 1;
  const compact = vh < 280;
  const y = compact ? 10 : Math.max(16, vh * 0.07);
  Font.draw('ОРУЖИЕ ПОЛЯ', W / 2, y, '#7dff8e', { align: 'center', scale: 2 });
  Font.draw(Player.stealth ? 'ТЕНЬ · РУКИ СВОБОДНЫ' : Player.holstered ? 'ОРУЖИЕ УБРАНО' : 'В РУКАХ: ' + Player.weaponLabel(), W / 2, y + 19, '#a9c8ff', { align: 'center', scale: 1 });
  const cols = W >= 340 && vh < 330 ? 2 : 1;
  const rows = Math.ceil(WEAPON_ORDER.length / cols);
  const top = y + 35, rowH = compact ? 20 : 26;
  const cellW = Math.floor((W - 30) / cols);
  for (let i = 0; i < WEAPON_ORDER.length; i++) {
    const w = WEAPON_ORDER[i], col = i % cols, row = Math.floor(i / cols);
    const x = 15 + col * cellW, yy = top + row * rowH;
    const unlocked = weaponUnlocked(w), sel = i === SCENES.weaponSel;
    if (sel) rr(x - 3, yy - 3, cellW - 5, rowH - 2, 'rgba(125,255,142,0.13)');
    const ammo = w === 'N' ? '∞' : String(Player.ammoStock[w] || 0);
    Font.draw((sel ? '▶ ' : '') + (i + 1) + ' · ' + WEAPONS[w].name.toUpperCase(), x, yy, sel ? '#fff' : unlocked ? '#7ae8ff' : '#3a3a50', { scale: 1 });
    Font.draw(unlocked ? ammo : 'НЕ НАЙДЕНО', x + cellW - 12, yy, unlocked ? (w === 'N' || (Player.ammoStock[w] || 0) > 0 ? '#7dff8e' : '#5a5a70') : '#3a3a50', { align: 'right', scale: 1 });
  }
  const cur = WEAPON_ORDER[clamp(SCENES.weaponSel, 0, WEAPON_ORDER.length - 1)];
  const hintBase = vh - (touchBottomReserve() || 16);
  let dy = top + rows * rowH + 5;
  const descLimit = Math.min(vh - 38, hintBase - 10);
  if (dy < descLimit) {
    for (const ln of Font.wrap(WEAPONS[cur].desc, W - 30, 1)) {
      if (dy > descLimit) break;
      Font.draw(ln, W / 2, dy, '#9a9ab0', { align: 'center', scale: 1 }); dy += 9;
    }
  }
  Font.draw(Input.touchUsed ? 'A/B — ВЗЯТЬ · ✦/X — УБРАТЬ' : 'Q/E ИЛИ 1–6 — ВЫБОР · A/B — ВЗЯТЬ · U/X — УБРАТЬ', W / 2, hintBase, '#7dff8e', { align: 'center', scale: 1 });
  Font.draw('СТАРТ / ESC — НАЗАД', W / 2, hintBase + 12, '#5a5a70', { align: 'center', scale: 1 });
  if (RENDER_ONLY) return;
  if ((menuHeld('up') || menuHeld('left')) && !G._menuLatch) { SCENES.weaponSel = (SCENES.weaponSel + WEAPON_ORDER.length - 1) % WEAPON_ORDER.length; Sound.sfx.select(); G._menuLatch = 1; }
  if ((menuHeld('down') || menuHeld('right')) && !G._menuLatch) { SCENES.weaponSel = (SCENES.weaponSel + 1) % WEAPON_ORDER.length; Sound.sfx.select(); G._menuLatch = 1; }
  if (!menuHeld('up') && !menuHeld('down') && !menuHeld('left') && !menuHeld('right')) G._menuLatch = 0;
  if (Input.pressed.jump || Input.pressed.fire) Player.selectWeapon(cur);
  if (Input.pressed.x || Input.pressed.stealth || Input.pressed.holster) Player.toggleHolster();
  if (Input.startPressed || Input.pausePressed) { G.mode = SCENES.weaponFrom || 'pause'; Sound.sfx.select(); }
}
function helpScene(dt) {
  const vh = G.viewH;
  rr(0, 0, W, vh, '#020208');
  DC.globalAlpha = 0.25; Rain.draw(DC, SCENES.titleT * 20, true); DC.globalAlpha = 1;
  const compactNarrow = (vh < 420 || document.body.classList.contains('touch')) && W < 400;
  const twoCol = vh < 300 && W >= 400;
  const y = Math.max(12, vh * 0.07);
  Font.draw('УПРАВЛЕНИЕ', W / 2, y, '#a9c8ff', { align: 'center', scale: 2 });
  const left = [
    ['← → / A D', 'БЕГ'], ['↑ / W', 'ПРИЦЕЛ ВВЕРХ'], ['↓ / S', 'ПРИСЕСТЬ / ВНИЗ'],
    ['Z / ПРОБЕЛ', 'ПРЫЖОК'], ['X / J / B', 'ОГОНЬ'], ['C / K', 'ВОЛНА ИКС'], ['T', 'ЗАМЕДЛИТЬ ВРЕМЯ'],
    ['Q / E · 1–6', 'ВЫБОР ОРУЖИЯ'], ['U', 'УБРАТЬ / ДОСТАТЬ'], ['H', 'ТЕНЬ'], ['V', 'ВЗЛОМ / РЕЗОНАНС'],
    ['B СЗАДИ В ТЕНИ', 'ТИХО ОСВОБОДИТЬ'],
    ['↑ У ШВА / ГОЛОСА', 'СЛОЙ / РЕЗОНАНС'],
    ['ENTER', 'СТАРТ / ПАУЗА'], ['M', 'ЗВУК'], ['F', 'ПОЛНЫЙ ЭКРАН'],
  ];
  const tips = [
    'НА ТЕЛЕФОНЕ: ДИАГОНАЛЬ КРЕСТОВИНЫ — БЕГ + ПРИЦЕЛ.', 'B — ОГОНЬ, ✦ — ВОЛНА ИКС (В МАТРИЦЕ).',
    'В ВОЗДУХЕ ↑/↓ МЕНЯЮТ НАПРАВЛЕНИЕ ВЫСТРЕЛА.',
    'ВНИЗ + ПРЫЖОК НА ПЛАТФОРМЕ — СПРЫГНУТЬ.',
    'ВОЙДИ В ПОРТАЛ: МИР СТАНЕТ КОДОМ,', 'А ТЫ — СИЛЬНЕЕ. УБИЙСТВА ЛЕЧАТ.',
    'ПОЛЕ: МИРА ЛЕЧИТ, ЗЕЛЕНИН ДЕРЖИТ ВРЕМЯ,', 'БРОЦКИЙ УСИЛИВАЕТ ОГОНЬ. ЮГАТН — ГЛАВНЫЙ.',
    'В ФИНАЛЕ МОЖНО ЗАХВАТИТЬ ПУЛЬТ —', 'НО РЕВОЛЮЦИЯ ТРЕБУЕТ ПРИЗНАТЬ ДРУГОГО.',
    'У БОССА СНАЧАЛА РАЗБЕЙ СВЕТЯЩИЕСЯ УЗЛЫ.',
    'НА КИКЕ НАЖМИ ПРЫЖОК — ПОПАДЁШЬ В ВЕРХНИЙ СЛОЙ.',
    'В ТИШИНЕ ВРЕМЯ ИДЁТ, ТОЛЬКО КОГДА ТЫ ДЕЙСТВУЕШЬ.',
    'В ОБЩЕМ СНЕ ↑ МЕНЯЕТ СЛОЙ: ЯВЬ / СОН.',
    'U ПРЯЧЕТ СТВОЛ БЕЗ ТЕНИ. H ВКЛЮЧАЕТ ТЕНЬ И ПРЯЧЕТ ОРУЖИЕ.',
    'В ТЕНИ КОРОЧЕ ШАГ, НИЖЕ ВИДИМОСТЬ; БЕГ И ПРЫЖКИ ШУМЯТ.',
    'ПОДОЙДИ СЗАДИ К НЕВИННОМУ ВРАГУ И НАЖМИ B —', 'ТИХОЕ ОСВОБОЖДЕНИЕ БЕЗ ВЫСТРЕЛА.',
    'V У ТЕРМИНАЛА, ВРАГА ИЛИ УЗЛА ОТКРЫВАЕТ ВЗЛОМ.',
    'ПОПАДИ В РЕЗОНАНС: СНАЧАЛА «Я ЕСТЬ», ЗАТЕМ «ТЫ ЕСТЬ».',
    'В САДУ ДЕРЖИ КРУГ. НА ПОЕЗДЕ БЕРЕГИСЬ РАЗРЫВА.',
    String(MEMORIES.length) + ' ОСКОЛКОВ ПАМЯТИ ОТКРЫВАЮТ', 'ПРЕДЕЛЬНЫЙ ПУТЬ: ВЕРНУТЬ ВЫБОР ЛЮДЯМ.',
  ];
  const pages = ['БЫСТРЫЙ СТАРТ', 'ПОЛЕ И МАТРИЦА', 'СТЕЛС И ВЗЛОМ', 'СЛОИ И ФИНАЛ'];
  const tipPages = compactNarrow
    ? [tips.slice(0, 0), tips.slice(0, 7), tips.slice(7, 14), tips.slice(14)]
    : [tips.slice(0, 5), tips.slice(5, 10), tips.slice(10, 15), tips.slice(15)];
  const page = clamp(SCENES.helpPage || 0, 0, 3);
  SCENES.helpPage = page;
  const pageTips = tipPages[page];
  const col = W < 300 ? 8 : 20;
  const footerY = vh - (touchBottomReserve() || 14);
  if (!compactNarrow) Font.draw('СТР. ' + (page + 1) + '/' + pages.length + ' · ' + pages[page], W - 10, 12, '#5a5a78', { align: 'right', scale: 1 });
  if (twoCol) {
    // Ландшафт: управление слева, советы справа — без прокрутки и налезания.
    const touchHelp = document.body.classList.contains('touch');
    let yy = y + (touchHelp ? 20 : 24);
    const helpStep = touchHelp ? 7 : 10;
    for (const [k, v] of left) {
      Font.draw(k, col, yy, '#7dff8e', { scale: 1 });
      Font.draw(v, col + 96, yy, '#c9c9e0', { scale: 1 }); yy += helpStep;
    }
    const rx = W * 0.75, rw = W / 2 - 28;
    let ry = y + 25;
    Font.draw(pages[page], rx, ry, '#7dff8e', { align: 'center', scale: 1 }); ry += 12;
    for (const tip of pageTips) for (const ln of Font.wrap(tip, rw, 1)) {
      Font.draw(ln, rx, ry, '#9a9ab0', { align: 'center', scale: 1 }); ry += 7;
    }
    DC.globalAlpha = 0.25; rr(W / 2, y + 21, 1, Math.min(vh - y - 30, Math.max(20, ry - y - 18)), '#3a6a48'); DC.globalAlpha = 1;
  } else if (compactNarrow) {
    let yy = y + 25;
    if (page === 0) {
      for (const [k, v] of left) {
        Font.draw(k, col, yy, '#7dff8e', { scale: 1 });
        Font.draw(v, col + 96, yy, '#c9c9e0', { scale: 1 }); yy += 8;
      }
    } else {
      Font.draw(pages[page], W / 2, yy, '#7dff8e', { align: 'center', scale: 1 }); yy += 13;
      for (const tip of pageTips) for (const ln of Font.wrap(tip, W - 24, 1)) {
        Font.draw(ln, W / 2, yy, '#c9c9e0', { align: 'center', scale: 1 }); yy += 8;
      }
      if (page === 3) {
        yy += 4;
        const story = 'ПРОТОКОЛ «ВОЗМЕЗДИЕ» ГОТОВИТ ПУСК. ПОБЕДИ БРОНЮ, НО НЕ СТАНЬ НОВЫМ ОПЕРАТОРОМ.';
        for (const ln of Font.wrap(story, W - 24, 1)) { Font.draw(ln, W / 2, yy, '#ff8b7a', { align: 'center', scale: 1 }); yy += 9; }
      }
    }
  } else {
    let yy = y + 24;
    for (const [k, v] of left) { Font.draw(k, col, yy, '#7dff8e', { scale: 1 }); Font.draw(v, col + 96, yy, '#c9c9e0', { scale: 1 }); yy += 11; }
    yy += 4;
    for (const tip of pageTips) for (const ln of Font.wrap(tip, W - 40, 1)) { Font.draw(ln, W / 2, yy, '#9a9ab0', { align: 'center', scale: 1 }); yy += 10; }
  }
  const nav = (compactNarrow ? 'СТР. ' + (page + 1) + '/' + pages.length + ' · ' : '') + '←/→ — СТРАНИЦА · ' + (Input.touchUsed ? 'A' : 'ENTER') + ' — НАЗАД';
  if (G.tick % 1 < 0.7) Font.draw(nav, W / 2, footerY, '#7dff8e', { align: 'center', scale: 1 });
  if (!RENDER_ONLY) {
    if (Input.pressed.left) { SCENES.helpPage = (page + pages.length - 1) % pages.length; Sound.sfx.select(); }
    else if (Input.pressed.right) { SCENES.helpPage = (page + 1) % pages.length; Sound.sfx.select(); }
    else if (Input.startPressed || Input.pressed.jump || Input.pressed.fire || Input.screenPressed) { G.mode = SCENES.helpFrom || 'title'; Sound.sfx.select(); }
  }
}
function briefScene(dt) {
  SCENES.briefT += dt;
  rr(0, 0, W, G.viewH, '#000');
  const d = Level.def;
  const y = G.viewH * 0.38;
  Font.draw(d.name, W / 2, y, '#7a7a98', { align: 'center', scale: 2 });
  Font.draw(d.sub, W / 2, y + 20, '#a9c8ff', { align: 'center', scale: 1 });
  Font.draw('ЦИКЛ ' + G.cycle + (G.cycle > 1 ? ' · ВРАГИ ЗЛЕЕ' : '') + ' · ПЕРЕРОЖДЕНИЙ ' + save.rebirths, W / 2, y + 34, '#5a5a70', { align: 'center', scale: 1 });
  let yy = y + 50;
  if (d.identity === 'zelenin') {
    Font.draw('ПРОБУЖДЕНИЕ В ПРОШЛОМ', W / 2, yy, '#ffd84a', { align: 'center', scale: 1 }); yy += 11;
    for (const ln of Font.wrap('СОЗНАНИЕ ЮГАТНА · ТЕЛО ЗЕЛЕНИНА', W - 34, 1)) { Font.draw(ln, W / 2, yy, '#eaffea', { align: 'center', scale: 1 }); yy += 10; }
    yy += 4;
  }
  for (const ln of Font.wrap(d.objective || '', W - 34, 1)) { Font.draw(ln, W / 2, yy, '#7dff8e', { align: 'center', scale: 1 }); yy += 10; }
  yy += 4;
  if (d.tip) {
    for (const ln of Font.wrap(d.tip, W - 34, 1)) { Font.draw(ln, W / 2, yy, '#a9c8ff', { align: 'center', scale: 1 }); yy += 10; }
    yy += 4;
  }
  const names = activeAllies().map(id => ALLIES[id].name);
  Font.draw('ПОЛЕ: ' + heroName(G.hero) + (names.length ? ' + ' + names.join(' + ') : ' · СОЕДИНИСЬ ЧЕРЕЗ ПОРТАЛ'), W / 2, yy, '#a9c8ff', { align: 'center', scale: 1 });
  if (d.startMatrix) {
    const full = allMemories();
    const status = full ? 'ПРЕДЕЛЬНЫЙ ПУТЬ ОТКРЫТ' : 'ПОЛЕ ПОМНИТ ' + memoryCount() + '/' + MEMORIES.length + ' · ОСКОЛКИ ОТКРЫВАЮТ ТРЕТИЙ ПУТЬ';
    let sy = yy + 12;
    for (const ln of Font.wrap(status, W - 28, 1)) { Font.draw(ln, W / 2, sy, full ? '#7dff8e' : '#ffd84a', { align: 'center', scale: 1 }); sy += 10; }
  }
  if (!RENDER_ONLY && (SCENES.briefT > 3.2 || (SCENES.briefT > 0.6 && (Input.startPressed || Input.pressed.jump || Input.screenPressed)))) { G.mode = 'play'; Sound.sfx.confirm(); }
}
function rebirthScene(dt) {
  SCENES.rebirthT += dt;
  const vh = G.viewH;
  rr(0, 0, W, vh, '#000');
  const a = clamp(SCENES.rebirthT / 1.2, 0, 1);
  DC.globalAlpha = a * 0.5; Rain.draw(DC, SCENES.rebirthT * 10, false); DC.globalAlpha = 1;
  const n = save.rebirths;
  const y = vh * 0.32;
  Font.draw('ПЕРЕРОЖДЕНИЕ', W / 2, y, '#a9c8ff', { align: 'center', scale: 2 });
  drawTextBands('№' + n, W / 2, y + 24, 5, ['#fff', '#a9c8ff', '#4a5aa8'], '#000', 'center');
  const q = REBIRTH_QUOTES[n % REBIRTH_QUOTES.length];
  let yy = y + 70;
  for (const ln of q) for (const l2 of Font.wrap(ln, W - 44, 1)) { Font.draw(l2, W / 2, yy, '#9a9ab0', { align: 'center', scale: 1 }); yy += 10; }
  yy += 6;
  Font.draw('ЖИЗНЕННЫЙ ПУТЬ ПЕРЕЗАПУЩЕН', W / 2, yy, '#7dff8e', { align: 'center', scale: 1 });
  const reason = G.rebirthReason || 'МИР СНОВА ОБРЁЛ ТЕЛО';
  let ry = yy + 11;
  for (const l2 of Font.wrap(reason, W - 40, 1)) { Font.draw(l2, W / 2, ry, '#3a6a48', { align: 'center', scale: 1 }); ry += 10; }
  if (SCENES.rebirthT > 1 && (G.tick % 1 < 0.6)) Font.draw('НАЖМИ, ЧТОБЫ РОДИТЬСЯ СНОВА', W / 2, vh * 0.85, '#7dff8e', { align: 'center', scale: 1 });
}
function clearScene(dt) {
  const vh = G.viewH;
  rr(0, 0, W, vh, '#000');
  DC.globalAlpha = 0.5; Rain.draw(DC, SCENES.clearT * 30, true); DC.globalAlpha = 1;
  const y = vh * 0.34;
  Font.draw('ЭТАП ПРОЙДЕН', W / 2, y, '#7dff8e', { align: 'center', scale: 2 });
  Font.draw(Level.def.sub + ' · ПРОЙДЕНО', W / 2, y + 22, '#9a9ab0', { align: 'center', scale: 1 });
  Font.draw('БОНУС +' + SCENES.bonus, W / 2, y + 38, '#ffd84a', { align: 'center', scale: 1 });
  if (SCENES.bonusDetail) Font.draw(SCENES.bonusDetail, W / 2, y + 48, '#7dff8e', { align: 'center', scale: 1 });
  Font.draw('СЧЁТ ' + G.score, W / 2, y + (SCENES.bonusDetail ? 60 : 50), '#fff', { align: 'center', scale: 1 });
  if (SCENES.clearT > 1 && (G.tick % 1 < 0.6)) Font.draw('ДАЛЬШЕ', W / 2, vh * 0.8, '#7dff8e', { align: 'center', scale: 1 });
}
function endingScene(dt) {
  SCENES.endT += dt;
  const vh = G.viewH;
  rr(0, 0, W, vh, '#000');
  DC.globalAlpha = 0.45; Rain.draw(DC, SCENES.endT * 20, false); DC.globalAlpha = 1;
  const power = G.endingType === 'power';
  const trueEnd = G.endingType === 'true';
  const liberated = G.endingType === 'liberate';
  const cured = !power;
  const compact = vh < 300;
  const y = compact ? 8 : Math.max(10, vh * 0.10);
  Font.draw(liberated ? 'ЭПИЛОГ // ОСВОБОЖДЁННЫЙ ПРОТОКОЛ' : trueEnd ? 'ЭПИЛОГ // ПРЕДЕЛЬНОЕ ИЗМЕРЕНИЕ' : cured ? 'ЭПИЛОГ // ИСЦЕЛЕНИЕ МАТРИЦЫ' : 'ЭПИЛОГ // НОВЫЙ ОПЕРАТОР',
    W / 2, y, '#5a5a78', { align: 'center', scale: 1 });
  drawTextBands(liberated ? 'ДРУГОЙ' : trueEnd ? 'ЖИЗНЬ' : cured ? 'МИР' : 'ВОЙНА', W / 2, y + (compact ? 10 : 12), compact ? 3 : 5,
    cured ? ['#eaffea', '#7dff8e', '#1fae46'] : ['#ffd8d8', '#ff5a4a', '#8a1a12'], '#000', 'center');
  const subtitle = power
    ? 'ПУЛЬТ ТВОЙ. НО ВИРУС ОСТАЛСЯ — ВОЙНА ПРОДОЛЖАЕТСЯ.'
    : 'ЗАКОН ВНЕДРЁН В АРХИТЕКТУРУ ИИ. ПУСК ОТМЕНЁН.';
  let yy = y + (compact ? 36 : 52);
  for (const ln of Font.wrap(subtitle, W - 16, 1)) {
    Font.draw(ln, W / 2, yy, cured ? '#eaffea' : '#ff8b7a', { align: 'center', scale: 1 });
    yy += compact ? 8 : 10;
  }
  yy += compact ? 2 : 4;
  if (cured) {
    for (const ln of Font.wrap('МАТРИЦА ИСЦЕЛЕНА · ВСЕ ВОЙНЫ ПРЕКРАТИЛИСЬ', W - 16, 1)) {
      Font.draw(ln, W / 2, yy, '#7dff8e', { align: 'center', scale: 1 });
      yy += compact ? 8 : 10;
    }
    yy += compact ? 2 : 4;
  }
  const lawLines = cured ? [
    'ЮГАТН: «МОЖНО ЛИШЬ ТО, ЧТО НЕ ВРЕДИТ ЗДОРОВЬЮ И РАЗВИТИЮ СУБЪЕКТА».',
    'ЗАКОН РАЗВИТИЯ АМБИВАЛЕНТНОГО СОЛИПСИЗМА СТАЛ КОРНЕМ АРХИТЕКТУРЫ.',
    'ИИ НЕ МОЖЕТ УЧАСТВОВАТЬ В ВОЙНЕ: ВОЕННЫЙ ПРИКАЗ НЕ ПРОШЁЛ ПРОВЕРКУ.',
  ] : [];
  const endingLines = liberated ? [
    'ПРОТОКОЛ НЕ СТЁРТ И НЕ ПОЛУЧИЛ НОВОГО ХОЗЯИНА. ОН ПРИНЯЛ ТОТ ЖЕ ЗАКОН.',
    'МИРА: «ТЕПЕРЬ ТЫ НЕ ОБЯЗАН БЫТЬ НАКАЗАНИЕМ, ЧТОБЫ СУЩЕСТВОВАТЬ».',
    'ЗЕЛЕНИН РАЗОМКНУЛ ЦЕПЬ ПУСКА. БРОЦКИЙ ОПУСТИЛ ПОСЛЕДНИЙ СТВОЛ.',
    'МАШИНА ПЕРЕСТАЛА БЫТЬ ТОЛЬКО ПРИКАЗОМ. ВСЕ ВОЕННЫЕ СЕТИ ЗАМОЛЧАЛИ.',
    'Я ЕСТЬ — И ТЫ ЕСТЬ. АМБИВАЛЕНТНЫЙ СОЛИПСИЗМ СТАЛ РЕВОЛЮЦИЕЙ.',
  ] : trueEnd ? [
    'ЮГАТН НЕ СТАЛ НИ ОПЕРАТОРОМ, НИ ЕДИНСТВЕННЫМ СПАСИТЕЛЕМ.',
    'МИРА ПЕРЕДАЛА СИГНАЛ ГОРОДУ. ЗЕЛЕНИН ОТПУСТИЛ ВРЕМЯ.',
    'БРОЦКИЙ ОТКРЫЛ ДВЕРИ БУНКЕРА. ЛЮДИ УВИДЕЛИ ДРУГ ДРУГА.',
    'ГОСПОДИН НИКТО ОСТАЛСЯ РЯДОМ — КАК ПАМЯТЬ О НЕВЫБРАННОМ.',
    'НИКТО НЕ ДОКАЗАЛ, КАКОЙ СЛОЙ ПЕРВЫЙ. КАЖДЫЙ СМОГ СКАЗАТЬ «НЕТ».',
  ] : cured ? [
    'МИРА: «МЫ СПАСЛИ НЕ АБСТРАКТНЫЙ МИР. МЫ СПАСЛИ ДРУГ ДРУГА».',
    'ЗЕЛЕНИН ВОЗВРАЩАЕТ ГОРОДУ ВРЕМЯ. БРОЦКИЙ ОПУСКАЕТ ОРУЖИЕ.',
    'ВИРУС ПОТЕРЯЛ ЕДИНСТВЕННОГО СУБЪЕКТА: ДРУГОЙ БОЛЬШЕ НЕ ПЕРЕМЕННАЯ.',
    'ИИ ОСТАНОВИЛ ВОЕННЫЕ ДЕЙСТВИЯ. ЛЮДИ ПОЛУЧИЛИ ОБРАТНО СВОЙ ВЫБОР.',
  ] : [
    'ТЫ ОСТАНОВИЛ ПРОТОКОЛ, НО ОСТАВИЛ ЕГО ЗАРАЖЁННУЮ ЛОГИКУ СЕБЕ.',
    'ЗАКОН НЕ ВНЕДРЁН. ИИ СНОВА МОЖЕТ СЛУЖИТЬ ВОЙНЕ.',
    'МИРА: «МЫ СЛЫШИМ ТВОЙ ПРИКАЗ. И ЭТО НЕ СВОБОДА».',
    'ЗЕЛЕНИН СНОВА ДЕРЖИТ ВРЕМЯ — ТЕПЕРЬ ДЛЯ ТВОЕЙ ИМПЕРИИ.',
    'БРОЦКИЙ МОЛЧИТ. В СЛЕДУЮЩЕМ ЦИКЛЕ ВЫБЕРИ ИСЦЕЛЕНИЕ.',
  ];
  const lines = lawLines.concat(endingLines);
  for (let i = 0; i < lines.length; i++) {
    const wrapped = Font.wrap(lines[i], W - 24, 1);
    for (const ln of wrapped) {
      Font.draw(ln, W / 2, yy, i < lawLines.length ? '#a9c8ff' : '#c9c9e0', { align: 'center', scale: 1 });
      yy += compact ? 8 : 10;
    }
  }
  yy += compact ? 2 : 4;
  Font.draw('СЧЁТ ' + G.score, W / 2, yy, '#ffd84a', { align: 'center', scale: 1 }); yy += compact ? 8 : 11;
  Font.draw('ПЕРЕРОЖДЕНИЙ ' + save.rebirths, W / 2, yy, '#9a9ab0', { align: 'center', scale: 1 }); yy += compact ? 8 : 11;
  Font.draw('ПОБЕД ' + save.wins + (save.peace ? ' · МИР СПАСЁН' : ''), W / 2, yy, '#9a9ab0', { align: 'center', scale: 1 }); yy += compact ? 8 : 10;
  Font.draw(cured ? 'ПОЛЕ: ЮГАТН · МИРА · ЗЕЛЕНИН · БРОЦКИЙ · ПРОТОКОЛ' : 'ПОЛЕ: ЮГАТН · МИРА · ЗЕЛЕНИН · БРОЦКИЙ',
    W / 2, yy, '#7dff8e', { align: 'center', scale: 1 }); yy += compact ? 9 : 14;
  const items = [cured ? 'НОВЫЙ ЦИКЛ · ПАМЯТЬ МИРА' : 'ЕЩЁ ОДИН ЦИКЛ', 'ПОДЕЛИТЬСЯ', 'НА ГЛАВНУЮ'];
  const menuStep = compact ? 11 : 14;
  const menuBottom = vh - 6;
  // На низком экране нижние строки эпилога остаются в пределах canvas;
  // меню прижимается к нижней кромке и не уезжает под сенсорную панель.
  if (yy + 2 * menuStep + 7 > menuBottom) yy = Math.max(compact ? 48 : 64, menuBottom - 2 * menuStep - 7);
  for (let i = 0; i < items.length; i++) {
    const sel = G.titleSel === i;
    if (sel) Font.draw('▶', W / 2 - 70, yy + i * menuStep, '#7dff8e', { scale: 1 });
    Font.draw(items[i], W / 2, yy + i * menuStep, sel ? '#fff' : '#5a5a78', { align: 'center', scale: 1 });
  }
  if (menuHeld('up') && !G._menuLatch) { G.titleSel = (G.titleSel + 2) % 3; Sound.sfx.select(); G._menuLatch = 1; }
  if (menuHeld('down') && !G._menuLatch) { G.titleSel = (G.titleSel + 1) % 3; Sound.sfx.select(); G._menuLatch = 1; }
  if (!menuHeld('up') && !menuHeld('down')) G._menuLatch = 0;
  if (!RENDER_ONLY && SCENES.endT > 1 && (Input.startPressed || Input.pressed.jump || Input.pressed.fire)) {
    if (G.titleSel === 0) { Sound.sfx.confirm(); nextCycle(); }
    else if (G.titleSel === 1) {
      const text = cured
        ? 'Мы исцелили Матрицу в «Сюжет Икс»: Закон развития Амбивалентного Солипсизма внедрён, ИИ не участвует в войне, все войны прекратились. Счёт ' + G.score + '.'
        : 'Я захватил пульт в «Сюжет Икс», вирус остался, и война продолжилась. В следующем цикле выберу исцеление.';
      if (CONFIG.BOT_LINK) Tele.share(text);
      else { if (navigator.share) tgTry(() => navigator.share({ title: 'Сюжет Икс', text })); else toast('ССЫЛКА НА БОТА НЕ ЗАДАНА В CONFIG.BOT_LINK', 3, '#ff8b2b'); }
    }
    else { G.mode = 'title'; SCENES.titleT = 0; Sound.play('title'); }
  }
}
function pauseScene() {
  const vh = G.viewH;
  DC.globalAlpha = 0.72; rr(0, 0, W, vh, '#000'); DC.globalAlpha = 1;
  const y = vh * 0.26;
  Font.draw('ПАУЗА', W / 2, y, '#a9c8ff', { align: 'center', scale: 3 });
  Font.draw('СЮЖЕТ ИКС · ' + Level.def.sub, W / 2, y + 28, '#5a5a70', { align: 'center', scale: 1 });
  const items = pauseItems();
  let yy = y + 48;
  for (let i = 0; i < items.length; i++) {
    const sel = G.pauseSel === i;
    if (sel) Font.draw('▶', W / 2 - 74, yy + i * 13, '#7dff8e', { scale: 1 });
    Font.draw(items[i], W / 2, yy + i * 13, sel ? '#fff' : '#5a5a78', { align: 'center', scale: 1 });
  }
  Font.draw('ПРОГРЕСС СОХРАНЯЕТСЯ В TELEGRAM', W / 2, vh * 0.86, '#3a3a50', { align: 'center', scale: 1 });
  if (menuHeld('up') && !G._menuLatch) { G.pauseSel = (G.pauseSel + items.length - 1) % items.length; Sound.sfx.select(); G._menuLatch = 1; }
  if (menuHeld('down') && !G._menuLatch) { G.pauseSel = (G.pauseSel + 1) % items.length; Sound.sfx.select(); G._menuLatch = 1; }
  if (!menuHeld('up') && !menuHeld('down')) G._menuLatch = 0;
  if (!RENDER_ONLY && (Input.startPressed || Input.pressed.jump || Input.pressed.fire)) doPauseItem(G.pauseSel);
}

// ---------------------- ОБНОВЛЕНИЕ / РЕНДЕР ----------------------
function updateStoryBeats() {
  if (!Level.beatStates) return;
  for (const b of Level.beatStates) {
    if (!b.done && Player.x >= b.x) {
      b.done = true;
      say(b.who, b.text, b.color || '#a9c8ff', b.dur || 5.2);
    }
  }
}
function updateGame(dt) {
  if (Input.startPressed && G.mode === 'play') { pauseGame(false); Input.startPressed = false; }
  G.tick += dt;
  G.time += dt;
  if (G.transmission) {
    G.transmission.t += dt;
    if (G.transmission.t > G.transmission.dur) G.transmission = G.transQueue.length ? G.transQueue.shift() : null;
  }
  if (G.matrix) Rain.update(dt * 60);
  if (G.slow > 0) { const pr = G.slow; G.slow = Math.max(0, G.slow - dt); if (pr > 0 && G.slow === 0 && G.matrix) Sound.sfx.slowOut(); }
  if (G.timeCd > 0) G.timeCd = Math.max(0, G.timeCd - dt);
  if (G.freeze > 0) G.freeze -= dt;
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.5);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 8);
  if (G.waveAnim > 0) G.waveAnim = Math.max(0, G.waveAnim - dt);
  for (const t of G.toast) t.t += dt;
  for (let i = G.toast.length - 1; i >= 0; i--) if (G.toast[i].t > G.toast[i].dur) G.toast.splice(i, 1);
  G.shakeX = G.shake > 0 ? rnd(-G.shake, G.shake) : 0;
  G.shakeY = G.shake > 0 ? rnd(-G.shake, G.shake) * 0.6 : 0;

  switch (G.mode) {
    case 'title': titleScene(dt); break;
    case 'heroSelect': heroSelectScene(dt); break;
    case 'intro': introScene(dt); break;
    case 'help': helpScene(dt); break;
    case 'archive': archiveScene(dt); break;
    case 'brief': briefScene(dt); break;
    case 'ending': endingScene(dt); break;
    case 'rebirth': updateRebirth(dt); updateParticles(dt); break;
    case 'clear': updateClear(dt); updateParticles(dt); break;
    case 'dying': {
      SCENES.dieT += dt;
      Player.update(dt);
      updateParticles(dt);
      if (SCENES.dieT > 2) { G.mode = 'rebirth'; SCENES.rebirthT = 0; Sound.sfx.rebirth(); }
      break;
    }
    case 'portal': {
      updatePortal(dt);
      updateParticles(dt);
      break;
    }
    case 'pause': pauseScene(); break;
    case 'weapon': weaponScene(dt); break;
    case 'hack': Hack.update(dt); updateParticles(dt); break;
    case 'phone': Phone.update(dt); updateParticles(dt); break;
    case 'law': lawScene(dt); break;
    case 'choice': choiceScene(dt); break;
    case 'episodeComplete': episodeCompleteScene(dt); break;
    case 'interlude': interludeScene(dt); break;
    case 'talk': Street.scene(dt); updateParticles(dt); break;
    case 'city': City.update(dt); break;
    case 'play': {
      Level.update(dt);
      Stealth.update(dt);
      Player.update(dt);
      updateStoryBeats();
      let wdt = G.slow > 0 ? dt * 0.45 : dt;
      const h = Input.held;
      const acting = !!(h.left || h.right || h.up || h.down || h.jump || h.fire || h.hack || Input.pressed.jump || Input.pressed.fire || Input.pressed.hack || Input.pressed.stealth || Input.pressed.weapon || Math.abs(Player.vx) > 2 || !Player.onGround);
      G.playerAction = acting;
      if (Level.def.stillTime) {
        Level.timeFlow = lerp(Level.timeFlow, acting ? 1 : 0.06, Math.min(1, dt * 8));
        wdt *= Level.timeFlow;
      } else Level.timeFlow = 1;
      Portal.update(dt);
      Enemies.update(wdt);
      // Смерть хранителя — уже не часть замедленного мира: переход не должен
      // зависеть от того, двигается ли игрок в уровне «Тишина».
      Boss.update(Boss.dying ? dt : wdt);
      if (Level.def.nukeTime && G.mode === 'play') {
        G.nukeTimer = Math.max(0, G.nukeTimer - dt);
        if (G.nukeTimer <= 0) nuclearStrike();
      }
      updateBullets(wdt);
      updateItems(wdt);
      updateParticles(dt);
      // босс появляется у арены
      if (!Boss.active && !G.bossDefeated && Level.bossDef && Player.x > Level.bossDef.x - 300) Boss.spawn();
      // камера
      const target = Player.x - W * 0.36;
      const maxCam = G.camLock > 0 ? Math.max(0, G.camLock - W) : Level.def.width - W;
      G.camX = lerp(G.camX, clamp(target, 0, Math.max(0, maxCam)), Math.min(1, dt * 5));
      G.camX = clamp(G.camX, 0, Math.max(0, maxCam));
      G.camY = -(G.viewH - H) / 2;
      break;
    }
  }
  if (Input.pausePressed) {
    if (G.mode === 'play') pauseGame(false);
    else if (G.mode === 'pause') resumeGame();
    else if (G.mode === 'brief') G.mode = 'play';
  }
  if (typeof refreshButtons === 'function') refreshButtons();
  Input.clearPressed();
}

function render() {
  RENDER_ONLY = true;
  const vh = G.viewH;
  // Взлом — отдельное ментальное пространство: мир замирает и не просвечивает
  // сквозь текст резонанса.
  if (G.mode === 'hack') {
    DC.save(); Hack.draw(); DC.restore();
    RENDER_ONLY = false; return;
  }
  if (G.mode === 'play' || G.mode === 'portal' || G.mode === 'dying' || G.mode === 'pause' || G.mode === 'clear' || G.mode === 'phone') {
    const sx = Math.round(G.camX + G.shakeX), sy = Math.round(G.camY + G.shakeY);
    DC.save();
    // дождь за миром
    const m = G.matrix;
    bgFill(Level.theme());
    DC.save(); DC.translate(-sx, -sy);
    bgSky(Level.theme(), m, sx, sy);
    DC.restore();
    if (m) { DC.globalAlpha = 0.5; Rain.draw(DC, sx, true); DC.globalAlpha = 1; }
    drawWorld(sx, sy);
    if (m) { DC.globalAlpha = 0.34; Rain.draw(DC, sx + 120, false); DC.globalAlpha = 1; }
    if (G.wipeR > 0 && !G.matrix) {
      // волна кода, расходящаяся от портала
      DC.save(); DC.beginPath(); DC.arc(G.wipeX - sx, G.wipeY - sy, G.wipeR, 0, Math.PI * 2); DC.clip();
      DC.globalAlpha = 0.7; Rain.draw(DC, sx, false); DC.globalAlpha = 1;
      DC.restore();
    }
    if (G.waveAnim > 0) {
      const r = (0.9 - G.waveAnim) * 500;
      DC.globalAlpha = clamp(G.waveAnim / 0.9, 0, 1);
      DC.strokeStyle = '#7dff8e'; DC.lineWidth = 3;
      DC.beginPath(); DC.arc(Player.x - sx, Player.y - 12 - sy, r, 0, Math.PI * 2); DC.stroke();
      DC.lineWidth = 1;
      DC.globalAlpha = 1;
    }
    drawHUD();
    if (G.mode === 'phone') Phone.draw();
    if (G.mode === 'pause') pauseScene();
    if (G.mode === 'dying') {
      const a = clamp((SCENES.dieT - 0.5) / 1.2, 0, 0.75);
      DC.globalAlpha = a; rr(0, 0, W, vh, '#000'); DC.globalAlpha = 1;
      if (SCENES.dieT > 0.4) Font.draw('СИГНАЛ ПОТЕРЯН', W / 2, vh * 0.42, '#ff5a4a', { align: 'center', scale: 2 });
    }
    if (G.mode === 'clear') clearScene(0);
    if (G.flash > 0) { DC.globalAlpha = clamp(G.flash, 0, 1); rr(0, 0, W, vh, '#fff'); DC.globalAlpha = 1; }
    DC.restore();
  } else if (G.mode === 'title') titleScene(0);
  else if (G.mode === 'heroSelect') heroSelectScene(0);
  else if (G.mode === 'intro') introScene(0);
  else if (G.mode === 'help') helpScene(0);
  else if (G.mode === 'archive') archiveScene(0);
  else if (G.mode === 'weapon') weaponScene(0);
  else if (G.mode === 'brief') briefScene(0);
  else if (G.mode === 'rebirth') rebirthScene(0);
  else if (G.mode === 'ending') endingScene(0);
  else if (G.mode === 'law') lawScene(0);
  else if (G.mode === 'choice') choiceScene(0);
  else if (G.mode === 'episodeComplete') episodeCompleteScene(0);
  else if (G.mode === 'interlude') interludeScene(0);
  else if (G.mode === 'talk') Street.scene(0);
  else if (G.mode === 'city') City.draw();
  else { rr(0, 0, W, vh, '#000'); }
  RENDER_ONLY = false;
}
