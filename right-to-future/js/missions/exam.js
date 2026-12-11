/* exam.js — миссия-экзамен (3 вопроса, нужно ≥ 2 верных). */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, ui = RTF.ui, E = RTF.engine;
  function quiz() {
    var base = RTF.quizzes.base[S.level.quiz], a = RTF.careers.track(), extra = a && RTF.quizzes.field[a.field];
    return extra && S.level.quiz !== 'applicant' ? [base[0], extra[0], extra[1]] : base;
  }
  var exam = {
    create: function () { return { kind: 'exam', index: 0, correct: 0, passed: false, result: null }; },
    ready: function (m) { return m.passed; },
    hint: function (m) { return m.passed ? 'Задание сдано. Дойди до выхода справа.' : 'Зайди в учебный класс. Ответь правильно минимум на 2 из 3 вопросов.'; },
    hud: function (m) { return ' · Ответы: ' + m.correct + '/' + m.index; },
    menu: function () {
      var m = S.mission; if (!m || m.kind !== 'exam') { ui.msg('Сейчас экзамена нет.'); return; } S.state = 'activity';
      if (!S.life.route) { RTF.careers.chooseSchool(exam.menu); return; }
      if (m.passed) { ui.show('Экзамен сдан', 'Ты уже выполнил задание.', [['Продолжить', E.resume]]); return; }
      if (m.index >= 3) { m.index = 0; m.correct = 0; }
      var q = quiz()[m.index], t = RTF.careers.track();
      ui.show((t ? t.schoolName : 'Учебный класс') + ' · Задание ' + (m.index + 1) + ' из 3', q[0], q[1].map(function (label, i) { return [label, function () { exam.answer(i); }]; }).concat([['Сделать перерыв', E.resume]]));
    },
    answer: function (i) {
      var m = S.mission, q = quiz()[m.index], ok = i === q[2]; if (ok) m.correct++; m.index++; ui.hud();
      if (m.index === 3) {
        m.passed = m.correct >= 2; m.result = m.correct;
        if (m.passed) E.once('exam-pass', function () { S.life.education += 8; S.life.focus += 3; S.life.credits = Math.min(3, S.life.credits + 1); S.points += 75; });
        ui.show(m.passed ? 'Экзамен сдан' : 'Нужна дополнительная подготовка', 'Правильных ответов: ' + m.correct + ' из 3. ' + (m.passed ? 'Можно завершить миссию.' : 'Можно повторить попытку без штрафа.'), [[m.passed ? 'Продолжить' : 'Попробовать снова', m.passed ? E.resume : exam.menu], ['Вернуться в класс', E.resume]]);
      } else ui.show(ok ? 'Верно' : 'Разберём ответ', 'Правильный вариант: ' + q[1][q[2]], [['Следующий вопрос', exam.menu]]);
    }
  };
  RTF.registerMission('exam', exam);
})();
