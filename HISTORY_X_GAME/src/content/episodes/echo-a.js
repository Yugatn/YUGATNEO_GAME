// Параллельная жизнь А: отдельный HTML, но общий runtime, арсенал и save.
SX.registerEpisode({
  id: 'echo-a',
  title: 'ЭХО-А · ЖИЗНЬ БЕЗ ОТВЕТА',
  shortTitle: 'ЭХО-А',
  reality: 'R-01 · ТИШИНА',
  summary: 'Мира не вышла на связь. Это не доказательство одиночества: пройти город можно, не заменяя Другого собственной моделью.',
  url: 'episodes/echo-a/index.html',
  intro: false,
  levels: ['echo-a-01'],
  memories: false,
  hackStory: [{
    who: 'МИРА · ЭХО', color: '#ff8ad8',
    prompt: 'ОНА НЕ ОТВЕТИЛА. НЕ ЗАМЕНЯЙ ЕЁ ОБРАЗОМ. ПРИЗНАЙ ТОГО, КТО РЯДОМ.',
    done: 'Я не заполнил тишину собой. В ней появился другой — и я его услышал.',
  }],
  complete: {
    title: 'ЭХО-А УСЛЫШАНО',
    text: 'Югатн не доказал, что Мира существует. Он сделал больше: не превратил её молчание в разрешение говорить за неё. Теперь шов ведёт в соседнюю жизнь.',
    choices: [
      { label: 'ОТКРЫТЬ ПУТЬ В ЭХО-Б', episode: 'echo-b', choice: 'echoA', value: 'opened' },
      { label: 'ВЕРНУТЬСЯ К КАРТЕ', hub: true, choice: 'echoA', value: 'opened' },
    ],
  },
});
