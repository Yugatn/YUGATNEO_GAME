/* =========================================================
   СОН: ночная сцена → питомца уносит → ЗАБЕГ В БЫСТРОЙ ФАЗЕ СНА
   window.SleepRitual.play({ onDone })
   window.DreamRun — сама мини-игра (canvas, раннер с порталами)
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;
  const el = id => document.getElementById(id);

  /* ================= ЗАБЕГ ================= */
  const DreamRun = (function () {
    let cv, ctx, raf = 0, running = false;
    let W = 320, Hh = 180, dpr = 1;
    let hero, obstacles, portals, coins, particles;
    let speed, distance, score, matrixLeft, matrixPortals, hits, over, startedAt, nextSpawnDist;
    let onEnd = null, lastTs = 0, jumpPressed = false;
    let bgMatrix = [];
    let audio = true;

    const GRAV = 1750, JUMP = 560, JUMP2 = 470;

    function resize() {
      const box = cv.parentElement.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(240, Math.round(box.width));
      Hh = Math.max(150, Math.round(box.height));
      cv.width = W * dpr; cv.height = Hh * dpr;
      cv.style.width = W + 'px'; cv.style.height = Hh + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
    }

    function reset() {
      hero = { x: W * 0.2, y: 0, vy: 0, w: 12, h: 16, jumps: 0, ground: 28 };
      obstacles = []; portals = []; coins = []; particles = [];
      nextSpawnDist = 200;
      speed = 145; distance = 0; score = 0; matrixLeft = 0; matrixPortals = 0; hits = 0; over = false;
      startedAt = performance.now();
      bgMatrix = Array.from({ length: 46 }, () => ({
        x: Math.random() * W, y: Math.random() * Hh, ch: '01アイ01'.charAt(Math.floor(Math.random()*7)) || '0',
        v: 26 + Math.random() * 46, s: Math.random() < .35 ? 'cc' : '66',
      }));
    }

    function spawnWave() {
      // спавним по пройденной дистанции, а не по позиции последнего препятствия
      if (distance < nextSpawnDist) return;
      nextSpawnDist = distance + 135 + Math.random() * 105;
      const r = Math.random();
      if (r < 0.30) {
        // низкое препятствие — перепрыгнуть
        obstacles.push({ x: W + 24, w: 10, h: 12, type: 'cactus' });
      } else if (r < 0.52) {
        obstacles.push({ x: W + 24, w: 14, h: 8, type: 'code' });
      } else if (r < 0.64) {
        // двойное
        obstacles.push({ x: W + 24, w: 9, h: 11, type: 'cactus' });
        obstacles.push({ x: W + 44, w: 9, h: 11, type: 'cactus' });
      }
      if (Math.random() < 0.34) {
        // портал в матрицу
        portals.push({ x: W + 90 + Math.random() * 90, y: Hh - hero.ground - (18 + Math.random() * 42), r: 13, used: false, spin: 0 });
      }
      if (Math.random() < 0.7) {
        coins.push({ x: W + 60 + Math.random() * 130, y: Hh - hero.ground - (10 + Math.random() * 52), r: 4, got: false, ph: Math.random() * 6 });
      }
    }

    function jump() {
      if (!running || over) return;
      if (hero.jumps === 0) {
        hero.vy = JUMP; hero.jumps = 1; sfx(520);
      } else if (hero.jumps === 1) {
        hero.vy = JUMP2; hero.jumps = 2; sfx(680);
        for (let i = 0; i < 5; i++) particles.push({ x: hero.x + 6, y: groundY() - hero.y, vx: (Math.random() - .5) * 90, vy: -Math.random() * 70, life: .4, c: '#7ce38b' });
      }
    }

    function groundY() { return Hh - hero.ground; }

    function hitObstacle(o) {
      if (matrixLeft > 0) {
        // в матрице способность «фазовый сдвиг»: препятствие разлетается в код
        o.x = -999;
        if (audio) H().beep(300, .08, 'sawtooth', .05);
        for (let i = 0; i < 8; i++) particles.push({ x: o.x + W * 0.2, y: groundY() - 4, vx: (Math.random() - .5) * 160, vy: -Math.random() * 160, life: .6, c: '#7ce38b' });
        score += 15;
        return;
      }
      hits++;
      over = true;
      finish();
    }

    function finish() {
      running = false;
      cancelAnimationFrame(raf);
      const res = {
        score, distance: Math.round(distance), portals: matrixPortals, coins: coins.filter(c => c.got).length,
        ms: Math.round(performance.now() - startedAt),
      };
      const cb = onEnd; onEnd = null;
      if (cb) cb(res);
      return res;
    }

    function step(ts) {
      if (!running) return;
      const dt = Math.min(0.05, (ts - (lastTs || ts)) / 1000);
      lastTs = ts;

      const boost = matrixLeft > 0 ? 1.45 : 1;
      speed = Math.min(420, 145 + distance * 0.06) * boost;
      distance += speed * dt;
      score += speed * dt * (matrixLeft > 0 ? 1.4 : 0.6);
      if (matrixLeft > 0) { matrixLeft -= dt; if (matrixLeft <= 0) matrixLeft = 0; }

      // физика героя
      // hero.y — высота над землёй (положительная вверх)
      hero.vy -= GRAV * dt;
      hero.y += hero.vy * dt;
      if (hero.y <= 0) { hero.y = 0; hero.vy = 0; hero.jumps = 0; }

      // препятствия
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.x -= speed * dt;
        if (o.x < -40) { obstacles.splice(i, 1); continue; }
        const hx = hero.x, hy = groundY() - hero.y - hero.h;
        if (o.x < hx + hero.w && o.x + o.w > hx && hy + hero.h > groundY() - o.h) {
          if (!o.hit) { o.hit = true; hitObstacle(o); if (over) { draw(); return; } }
        }
      }

      // порталы
      portals.forEach(p => {
        p.x -= speed * dt; p.spin += dt * 3;
        if (p.used || p.x < -40) return;
        const hx = hero.x + hero.w / 2, hy = groundY() - hero.y - hero.h / 2;
        if (Math.hypot(hx - p.x, hy - p.y) < p.r + 8) {
          p.used = true; matrixPortals++;
          matrixLeft = 6.5;
          score += 60;
          H().melody([523, 659, 784, 1046, 1318]);
          for (let i = 0; i < 18; i++) particles.push({ x: p.x, y: p.y, vx: (Math.random() - .5) * 240, vy: (Math.random() - .5) * 240, life: .8, c: '#7ce38b' });
        }
      });
      portals = portals.filter(p => p.x > -40 && !p.used);

      // монетки
      coins.forEach(c => {
        c.x -= speed * dt; c.ph += dt * 5;
        if (c.got || c.x < -20) return;
        const hx = hero.x + hero.w / 2, hy = groundY() - hero.y - hero.h / 2;
        if (Math.hypot(hx - c.x, hy - c.y) < 12) { c.got = true; score += 12; sfx(880, .04); }
      });
      coins = coins.filter(c => c.x > -20);

      spawnWave();

      // частицы
      particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.life -= dt; });
      particles = particles.filter(p => p.life > 0);

      bgMatrix.forEach(b => {
        b.y += b.v * dt * (matrixLeft > 0 ? 1.8 : 0.5);
        if (b.y > Hh + 8) { b.y = -8; b.x = Math.random() * W; }
      });

      draw();
      raf = requestAnimationFrame(step);
    }

    function sfx(f, d) { if (audio) H().beep(f, d || .05, 'square', .035); }

    function draw() {
      const m = matrixLeft > 0;
      // фон
      ctx.fillStyle = m ? '#020a05' : '#0b1030';
      ctx.fillRect(0, 0, W, Hh);

      // звёзды / матрица
      if (m) {
        ctx.font = '7px monospace';
        bgMatrix.forEach(b => {
          ctx.fillStyle = '#1eff7a' + b.s;
          ctx.fillText(b.ch, b.x, b.y);
          if (Math.random() < 0.06) b.ch = Math.random().toString(16)[1] || '1';
        });
      } else {
        ctx.fillStyle = '#ffffff55';
        for (let i = 0; i < 26; i++) {
          const x = (i * 97 % W), y = (i * 53 % (Hh * 0.6));
          ctx.fillRect(x, y, 1.5, 1.5);
        }
        // луна
        ctx.fillStyle = '#f4f4ff';
        ctx.beginPath(); ctx.arc(W - 32, 26, 9, 0, 7); ctx.fill();
        ctx.fillStyle = m ? '#020a05' : '#0b1030';
        ctx.beginPath(); ctx.arc(W - 36, 22, 8, 0, 7); ctx.fill();
      }

      // земля
      const gy = groundY();
      ctx.fillStyle = m ? '#0a2a14' : '#141a44';
      ctx.fillRect(0, gy, W, Hh - gy);
      ctx.fillStyle = m ? '#1eff7a44' : '#6bc7ff44';
      ctx.fillRect(0, gy, W, 1);
      // бегущие штрихи земли
      ctx.fillStyle = m ? '#1eff7a33' : '#ffffff22';
      for (let i = 0; i < 14; i++) {
        const x = (i * 40 - (distance * 0.9) % 40);
        ctx.fillRect(x, gy + 7 + (i % 3) * 5, 12, 2);
      }

      // препятствия
      obstacles.forEach(o => {
        if (o.x < -30) return;
        if (o.type === 'cactus') {
          ctx.fillStyle = m ? '#1eff7a' : '#7ce38b';
          ctx.fillRect(o.x, gy - o.h, o.w, o.h);
          ctx.fillRect(o.x - 2, gy - o.h + 3, 2, 4);
          ctx.fillRect(o.x + o.w, gy - o.h + 5, 2, 4);
        } else {
          ctx.fillStyle = m ? '#1eff7a' : '#c9a0ff';
          ctx.fillRect(o.x, gy - o.h, o.w, o.h);
          ctx.fillStyle = '#0b1030';
          ctx.fillRect(o.x + 2, gy - o.h + 2, 2, 2);
          ctx.fillRect(o.x + o.w - 4, gy - o.h + 2, 2, 2);
        }
      });

      // порталы
      portals.forEach(p => {
        if (p.x < -40) return;
        const pulse = 1 + Math.sin(p.spin * 2) * 0.12;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.strokeStyle = '#7ce38b';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, 0, p.r * pulse, p.r * 1.25 * pulse, 0, 0, 7); ctx.stroke();
        ctx.strokeStyle = '#1eff7a88';
        ctx.beginPath(); ctx.ellipse(0, 0, p.r * 0.6, p.r * 0.8, 0, 0, 7); ctx.stroke();
        ctx.fillStyle = '#1eff7a';
        ctx.font = '7px monospace';
        ctx.fillText('01', -6, 3);
        ctx.restore();
      });

      // монеты
      coins.forEach(c => {
        if (c.x < -10) return;
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(c.x - 3, c.y - 3 + Math.sin(c.ph) * 2, 6, 6);
      });

      // частицы
      particles.forEach(p => {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, 2, 2);
        ctx.globalAlpha = 1;
      });

      // герой
      const hx = hero.x, hy = groundY() - hero.y - hero.h;
      ctx.fillStyle = m ? '#1eff7a' : '#f4f4f4';
      ctx.fillRect(hx, hy, hero.w, hero.h);
      // голова
      ctx.fillStyle = m ? '#b6ffce' : '#ffe0c2';
      ctx.fillRect(hx + 2, hy - 6, hero.w - 4, 6);
      // глаза
      ctx.fillStyle = m ? '#020a05' : '#1b1b2b';
      ctx.fillRect(hx + 4, hy - 4, 2, 2);
      ctx.fillRect(hx + 8, hy - 4, 2, 2);
      // руки-ноги
      ctx.fillStyle = m ? '#1eff7a' : '#f4f4f4';
      const runPhase = Math.floor(distance / 14) % 2;
      ctx.fillRect(hx - 2, hy + 4 + (runPhase ? 0 : 2), 3, 5);
      ctx.fillRect(hx + hero.w - 1, hy + 4 + (runPhase ? 2 : 0), 3, 5);
      ctx.fillRect(hx + 2, hy + hero.h, 3, 4 + (hero.y < 1 ? 0 : 0));
      ctx.fillRect(hx + hero.w - 5, hy + hero.h, 3, 4);

      // аура матрицы
      if (m) {
        ctx.strokeStyle = '#1eff7a66';
        ctx.lineWidth = 1;
        ctx.strokeRect(hx - 4, hy - 9, hero.w + 8, hero.h + 15);
      }

      // HUD
      ctx.fillStyle = '#ffffffcc';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('ОЧКИ ' + Math.round(score), 8, 14);
      if (m) {
        ctx.fillStyle = '#1eff7a';
        ctx.fillText('МАТРИЦА ' + matrixLeft.toFixed(1) + 'с · x1.4', 8, 26);
      } else {
        ctx.fillStyle = '#9aa3c7';
        ctx.fillText('порталы: ' + matrixPortals, 8, 26);
      }
    }

    function start(opts) {
      opts = opts || {};
      cv = el('drCanvas');
      if (!cv) return;
      ctx = cv.getContext('2d');
      onEnd = opts.onEnd || null;
      audio = opts.audio !== false;
      resize();
      reset();
      running = true; lastTs = 0;
      window.removeEventListener('resize', resize);
      window.addEventListener('resize', resize);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(step);
    }

    function stop() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    }

    return {
      start, stop, jump,
      get isRunning() { return running; },
      _debug: () => ({ score: Math.round(score), matrix: matrixLeft, portals: matrixPortals, over, hits, hero, obstacles: obstacles.length, portals_: portals.length }),
      _forceMatrix: () => { matrixLeft = 6.5; matrixPortals++; },
      _spawn: () => spawnWave(),
    };
  })();

  /* ================= НОЧНАЯ СЦЕНА + РИТУАЛ ================= */
  let ov, sleepTimers = [], busy = false;

  function clearTimers() { sleepTimers.forEach(t => clearTimeout(t)); sleepTimers = []; }
  function later(fn, ms) { sleepTimers.push(setTimeout(fn, ms)); }

  function stars() {
    const box = el('srStars');
    if (!box) return;
    box.innerHTML = '';
    for (let i = 0; i < 34; i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%';
      s.style.top = Math.random() * 70 + '%';
      s.style.animationDelay = (Math.random() * 3) + 's';
      s.style.opacity = 0.35 + Math.random() * 0.6;
      const sz = 1 + Math.round(Math.random() * 2);
      s.style.width = sz + 'px'; s.style.height = sz + 'px';
      box.appendChild(s);
    }
    const z = el('srZzz');
    z.innerHTML = '';
  }

  function phase(name) {
    const stages = { night: el('srStageNight'), fly: el('srStageFly'), dream: el('srStageDream'), end: el('srStageEnd'), arcade: el('srStageArcade') };
    Object.entries(stages).forEach(([k, n]) => { if (n) n.classList.toggle('on', k === name); });
  }

  function openOverlay() {
    ov = el('sleepOverlay');
    ov.classList.add('on');
    document.body.classList.add('sleep-lock');
    stars();
    phase('night');
  }

  function closeOverlay() {
    const o = el('sleepOverlay');
    if (o) o.classList.remove('on');
    document.body.classList.remove('sleep-lock');
    DreamRun.stop();
    clearTimers();
    busy = false;
  }

  /* ночь → питомца уносит → забег */
  function play(opts) {
    opts = opts || {};
    if (busy) return;
    busy = true;
    openOverlay();
    const pet = H().getPet();
    const nameEl = el('srPetName');
    if (nameEl) nameEl.textContent = pet.name || 'Питомец';

    // 1) ночь, зевающий питомец
    let portrait = el('srPetSvg');
    if (portrait) H().paintTo(portrait, pet, 'sleep');

    later(() => {
      const z = el('srZzz');
      if (z) for (let i = 0; i < 4; i++) {
        const s = document.createElement('b');
        s.textContent = 'z';
        s.style.animationDelay = (i * 0.55) + 's';
        s.style.fontSize = (9 + i * 3) + 'px';
        z.appendChild(s);
      }
      H().beep(320, .16, 'sine', .03);
    }, 300);

    // 2) уносит прочь
    later(() => {
      phase('fly');
      const fly = el('srFlySvg');
      if (fly) H().paintTo(fly, pet, 'sleep');
      H().melody([392, 494, 587, 784]);
    }, 1900);

    // 3) быстрый сон — забег
    later(() => {
      phase('dream');
      startDream();
    }, 3900);

    const skip = el('srSkip');
    if (skip) skip.onclick = () => { skipToDream(); };
  }

  function skipToDream() {
    clearTimers();
    phase('dream');
    startDream();
  }

  function startDream() {
    // сон начинается с Мира сна: игра выбирается случайно (без меню)
    showArcade();
  }

  function showArcade() {
    clearTimers();
    DreamRun.stop();
    phase('arcade');
    if (window.DreamArcade) DreamArcade.open();
    else startRunner();
  }

  function startRunner() {
    const st = H().getState ? H().getState() : {};
    DreamRun.start({
      onEnd: (res) => endDream(res),
    });
    const t = el('drHint');
    if (t) t.textContent = 'тап / пробел — прыжок, второй тап — двойной прыжок';
  }

  function endDream(res) {
    DreamRun.stop();
    const pet = H().getPet();
    // награды
    const coins = Math.round(res.score / 14) + res.portals * 8;
    const xp = Math.round(6 + res.score / 40 + res.portals * 4);
    H().addCoins(coins);
    H().addXp(xp);
    H().addStat('mood', Math.min(12, 3 + res.portals * 2));
    if (window.Skills) {
      Skills.addSkill(pet, 'focus', 2 + res.portals * 1.5);
      Skills.addSkill(pet, 'memory', 2 + Math.min(4, res.portals));
      Skills.addSkill(pet, 'logic', 1 + res.portals * 0.5);
    }
    H().logSay(`Быстрый сон: забег ${Math.round(res.distance)} м, ${res.portals} портал(ов) — +${coins}◉.`);
    if (window.Strategy) Strategy.progress('rest');

    // экран итогов
    phase('end');
    const box = el('srEndBody');
    if (box) {
      box.innerHTML = `
        <div class="sr-end-score">${Math.round(res.score)}</div>
        <div class="sr-end-line">очков · ${Math.round(res.distance)} м · порталов: <b>${res.portals}</b></div>
        <div class="sr-end-line">+${coins}◉ &nbsp; +${xp} опыта</div>
        <div class="sr-end-chips">
          <span class="sr-chip">🧘 Саморегуляция</span>
          <span class="sr-chip">💡 Память</span>
          <span class="sr-chip">🧠 Логика</span>
        </div>
        <div class="sr-end-hint">Питомец спит дальше — энергия продолжит восстанавливаться по реальным часам.</div>
        <div class="sr-end-hint">${res.portals ? 'Матрица усиливала способности — так закаляется разум во сне.' : 'Попробуй влетать в порталы — в матрице мир становится медленнее.'}</div>`;
    }
    H().save(true);
    H().renderAll();
  }

  function finishAndClose() {
    const cb = play._onDone;
    play._onDone = null;
    closeOverlay();
    if (cb) cb();
  }

  /* ================= ПУБЛИЧНОЕ API ================= */
  window.DreamRun = DreamRun;
  window.SleepRitual = {
    play(opts) { play._onDone = (opts && opts.onDone) || null; play(opts); },
    skip: skipToDream,
    close: finishAndClose,
    newRun() { phase('dream'); startRunner(); },
    runner() { phase('dream'); startRunner(); },
    showArcade,
    isRunning() { return busy; },
  };

  // кнопки в оверлее
  document.addEventListener('DOMContentLoaded', () => {
    const again = el('srAgain');
    if (again) again.onclick = () => { phase('dream'); startRunner(); };
    const arcadeBtn = el('srArcadeBtn');
    if (arcadeBtn) arcadeBtn.onclick = () => showArcade();
    const done = el('srDone');
    if (done) done.onclick = () => finishAndClose();
    const skip = el('srSkip');
    if (skip) skip.onclick = () => skipToDream();
    const drJump = el('drJump');
    if (drJump) drJump.onclick = () => DreamRun.jump();
    const drClose = el('drClose');
    if (drClose) drClose.onclick = () => { DreamRun.stop(); showArcade(); };
    const canvas = el('drCanvas');
    if (canvas) canvas.addEventListener('pointerdown', e => { e.preventDefault(); DreamRun.jump(); });
    window.addEventListener('keydown', e => {
      if (!el('sleepOverlay') || !el('sleepOverlay').classList.contains('on')) return;
      if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); DreamRun.jump(); }
      if (e.code === 'Escape') finishAndClose();
    });
  });
})();
