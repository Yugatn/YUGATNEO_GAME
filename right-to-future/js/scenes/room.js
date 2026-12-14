/* room.js — универсальная сцена-помещение. Рисует любую локацию из манифеста:
 *   RTF.registerLocation({ id, title, entry:'inline'|'page', width, room:{wall,floor,draw}, objects:[...], exits:[...], onEnter })
 * Объект: { id, kind, x, y, label, interact(ctx), draw(g,o,ctx) } — kind выбирает отрисовку из RTF.props.kinds. */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, U = RTF.util, clamp = U.clamp, dist = U.dist, D = RTF.draw, ui = RTF.ui, E = RTF.engine, $ = RTF.$, W = RTF.W;
  var objs = [], loc = null;
  var Room = RTF.Room = {
    objects: function () { return objs; },
    width: function () { return (loc && loc.width) || W; },

    enter: function (l, opts) {
      opts = opts || {}; loc = l; S.loc = l; S.sceneId = l.id; S.training = null; S.conflict = null; S.notice = 0;
      var raw = typeof l.objects === 'function' ? l.objects({ opts: opts, S: S }) : (l.objects || []);
      objs = raw.map(function (o) { return Object.assign({ y: 320 }, o); });
      var exits = (l.exits === undefined ? [{ id: 'exit', kind: 'door', x: 65, y: 320, label: 'Выход', to: l.exitTo || 'street' }] : l.exits).map(function (o) { return Object.assign({ kind: 'door', y: 320, isExit: true }, o); });
      objs = exits.concat(objs);
      var sp = opts.spawn || l.spawn || { x: 85, y: 320 }, p = S.p;
      Object.assign(p, { x: sp.x, y: sp.y == null ? 320 : sp.y, z: 0, vz: 0, jumpHeld: false, pose: 'idle', moving: false }); S.cam = 0;
      E.setScene('room'); S.state = 'playing'; ui.hide(); RTF.input.clearAll();
      if (l.onEnter) l.onEnter({ opts: opts, loc: l });
      ui.msg('Ты вошёл: ' + (l.title || l.id) + '. Можно свободно выйти.'); RTF.events.emit('location:enter', l); ui.hud();
    },
    near: function () {
      var p = S.p; var c = objs.map(function (o) { return { o: o, d: dist(p, o) }; }).filter(function (a) { return a.d < 76; }).sort(function (a, b) { return a.d - b.d; })[0];
      return c ? c.o : null;
    },
    interact: function () {
      var o = Room.near(); if (!o) { ui.msg('Подойди к двери или предмету.'); return; }
      if (o.isExit) { Room.useExit(o); return; }
      if (o.kind === 'tv') { RTF.tv.interact(o); return; }
      if (o.interact) { o.interact({ obj: o, loc: loc }); return; }
      ui.msg(o.label || '');
    },
    help: function () { ui.msg('Подойди к предмету и нажми «Действие». Телефон — для звонка близким.'); },
    useExit: function (o) {
      if (o.requires && !o.requires()) { ui.msg(o.lockedMessage || 'Сюда пока нельзя.'); return; }
      S.training = null;
      if (o.route) { RTF.travel.board(o.route); return; }
      if (o.to === 'street') { E.returnToStreet(o.spawnAt ? { spawnAt: o.spawnAt } : {}); return; }
      E.openLocation(o.to, { spawn: o.spawn, from: loc.id });
    },

    update: function (dt) {
      var p = S.p; if (S.orcMode) return;
      if (S.training) return;                                   // подход ведёт система training
      var h = function () { return RTF.input.held.apply(null, arguments); };
      var dx = Number(h('ArrowRight')) - Number(h('ArrowLeft')), dy = Number(h('ArrowDown')) - Number(h('ArrowUp')), len = Math.hypot(dx, dy) || 1, k = RTF.tv.speedMul * (S.impair > 0 ? .72 : 1);
      S.impair = Math.max(0, S.impair - dt); S.t += dt;
      p.x = clamp(p.x + dx / len * 150 * k * dt, 28, Room.width() - 30); p.y = clamp(p.y + dy / len * 100 * k * dt, 220, 375);
      p.moving = !!(dx || dy); RTF.motion.updateJump(dt); p.pose = p.z > 0 ? 'jump' : p.moving ? 'walk' : 'idle'; if (dx) p.dir = Math.sign(dx);
      S.anim += dt * 8; S.stamina = clamp(S.stamina + dt * 12, 0, 100);
      S.cam = clamp(p.x - W * .42, 0, Math.max(0, Room.width() - W));
      if (loc.update) loc.update(dt, { loc: loc });
      var o = Room.near(), n = $('near'), txt = o ? o.label + ' · ' + RTF.labelKey('f') + ' / действие' : ''; if (n.textContent !== txt) n.textContent = txt;
      ui.hud();
    },

    draw: function (g) {
      D.g = g; var cam = S.cam, w = Room.width(), r = loc.room || {};
      var ctx = { t: S.t, loc: loc, tvState: RTF.tv.stateOf };
      g.save();
      if (r.draw) r.draw(g, ctx); else {
        D.rect(0, 0, W, H0, r.ceil || '#202a2b');
        D.rect(0, 45, W, 170, r.wall || '#84695b'); D.rect(0, 215, W, 185, r.floor || '#4e4a40');
        for (var i = -1; i < w / 56 + 1; i++) { var x = i * 56 - cam % 56; if (i * 56 - cam > -60 && i * 56 - cam < W + 60) D.rect(i * 56 - cam, 218, 2, 182, r.line || '#605b4f'); }
        D.rect(0, 210, W, 7, r.base || '#302f2b');
        if (r.deco) r.deco(g, ctx);
      }
      objs.forEach(function (o) { if (o.kind === 'tv') RTF.tv.drawZone(g, o); });
      objs.forEach(function (o) {
        var sx = o.x - cam; if (sx < -130 || sx > W + 130) return;
        var c = Object.assign({}, o, { x: sx }); RTF.props.draw(g, c, ctx);
        if (o.label && !o.hideLabel && !(S.training && S.training.obj && S.training.obj.id === o.id)) D.txt(o.label, sx, o.labelY || 239, '#f1ebd2', 12, 'center');
      });
      if (S.training) RTF.training.draw(g);
      else RTF.Character.sprite(g, { x: S.p.x - cam, y: S.p.y, dir: S.p.dir, scale: 1.12 + Math.min(S.level.age - 12, 20) * .014, pose: S.p.pose, frame: S.anim, z: S.p.z, moving: S.p.moving, look: RTF.heroLook() });
      D.rect(0, 0, W, 28, '#0c1715d9'); D.txt((loc.title || loc.id) + (loc.noArea ? '' : ' · ' + S.level.area), 12, 19, '#e4eedb', 16);
      g.restore();
    }
  };
  var H0 = RTF.H;
  E.registerScene('room', Room);
})();
