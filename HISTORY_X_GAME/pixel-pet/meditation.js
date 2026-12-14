/* =========================================================
   МЕДИТАЦИЯ: дыхание 4-4-4, восстановление, навыки, разблокировка
   window.Meditation.open()
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;
  const el = id => document.getElementById(id);

  const PHASES = [
    { key: 'in',  label: 'вдох',  sec: 4 },
    { key: 'hold', label: 'задержка', sec: 4 },
    { key: 'out', label: 'выдох', sec: 4 },
  ];
  const TOTAL_BREATHS = 5;

  let ring, numberEl, labelEl, tipEl, ov;
  let phaseIdx = 0, breath = 0, left = 0, timer = 0, running = false, startedAt = 0, started = false;

  function open() {
    const pet = H().getPet();
    if (pet.sleeping) { H().toast('Сначала разбуди питомца'); return; }
    ov = el('medOverlay');
    if (!ov) return;
    ring = el('medRing');
    numberEl = el('medNumber');
    labelEl = el('medPhase');
    tipEl = el('medTip');
    phaseIdx = 0; breath = 1; left = PHASES[0].sec; running = true; started = false;
    startedAt = 0;
    ov.classList.add('on');
    document.body.classList.add('sleep-lock');
    setRing(1);
    numberEl.textContent = PHASES[0].sec;
    labelEl.textContent = 'вдох';
    tipEl.textContent = 'Сядь поудобнее и дыши вместе с питомцем';
    H().logSay('Питомец начал(а) медитацию.');
    H().beep(440, .12, 'sine', .03);
    clearInterval(timer);
    timer = setInterval(step, 1000);
  }

  function setRing(dur) {
    if (!ring) return;
    ring.style.transition = 'none';
    ring.style.transform = 'scale(.62)';
    void ring.offsetWidth;
    ring.style.transition = 'transform ' + dur + 's linear';
    ring.style.transform = 'scale(1)';
  }

  function step() {
    if (!running) return;
    if (!started) { started = true; startedAt = Date.now(); }
    left--;
    if (left > 0) {
      if (numberEl) numberEl.textContent = left;
      return;
    }
    phaseIdx++;
    if (phaseIdx >= PHASES.length) {
      phaseIdx = 0;
      breath++;
      if (breath > TOTAL_BREATHS) { finish(); return; }
    }
    const ph = PHASES[phaseIdx];
    left = ph.sec;
    if (numberEl) numberEl.textContent = left;
    if (labelEl) labelEl.textContent = ph.label;
    setRing(ph.sec);
    const tip = {
      in: 'вдыхай медленно через нос · ' + breath + ' / ' + TOTAL_BREATHS,
      hold: 'задержи дыхание, плечи расслаблены',
      out: 'выдыхай плавно, как будто гасишь свечу',
    }[ph.key];
    if (tipEl) tipEl.textContent = tip;
    H().beep(ph.key === 'in' ? 520 : ph.key === 'out' ? 380 : 460, .08, 'sine', .025);
  }

  function stop() {
    running = false;
    clearInterval(timer);
    const o = el('medOverlay');
    if (o) o.classList.remove('on');
    document.body.classList.remove('sleep-lock');
  }

  function finish() {
    running = false;
    clearInterval(timer);
    const pet = H().getPet();
    const mins = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
    const energy = 14, mood = 10;

    H().addStat('energy', energy);
    H().addStat('mood', mood);
    H().addXp(14);
    H().addCoins(10);
    if (window.Skills) {
      Skills.addSkill(pet, 'focus', 7);
      Skills.addSkill(pet, 'empathy', 3);
      Skills.addSkill(pet, 'memory', 2);
    }
    if (window.Strategy) Strategy.progress('rest');
    pet.meditations = (pet.meditations || 0) + 1;
    H().logSay(`Медитация ${mins} мин: +${energy} энергии, +${mood} настроения. Всего сеансов: ${pet.meditations}.`);

    stop();
    H().modal('🧘 Медитация завершена',
      `Спокойное дыхание 4-4-4 успокоило и восстановило силы.<br><br>` +
      `Энергия +${energy} · настроение +${mood} · опыт +14<br>` +
      `Навыки: 🧘 +7 · 🤝 +3 · 💡 +2<br><br>` +
      `<span class="muted small">Сеансов за жизнь: <b>${pet.meditations}</b>. ` +
      `Медитация — самый быстрый способ прокачать саморегуляцию без трат энергии.</span>`,
      [{ label: 'Спасибо 🧘', primary: true }]);
    H().melody([523, 659, 784, 1046]);
    H().setFace('happy', 2000);
    H().save(true);
    H().renderAll();
  }

  function cancel() {
    if (!running) { stop(); return; }
    running = false;
    clearInterval(timer);
    const o = el('medOverlay');
    if (o) o.classList.remove('on');
    document.body.classList.remove('sleep-lock');
    H().toast('Медитация прервана — прогресс дыхания сброшен');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const c = el('medClose');
    if (c) c.onclick = cancel;
    window.addEventListener('keydown', e => {
      if (e.code === 'Escape' && el('medOverlay') && el('medOverlay').classList.contains('on')) cancel();
    });
  });

  window.Meditation = {
    open,
    close: cancel,
    isRunning: () => running,
    _state: () => ({ phase: PHASES[phaseIdx] && PHASES[phaseIdx].key, breath, left, running }),
  };
})();
