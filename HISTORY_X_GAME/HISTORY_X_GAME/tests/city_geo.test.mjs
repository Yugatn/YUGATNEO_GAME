// Городская география (P2): проверка данных среза VS-1 «Засвияжье, Камышинская».
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const G = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/content/city/geo-zasviyazhye-slice.json'), 'utf8'));
const hav = (a, b) => {
  const R = 6371000, r = x => x * Math.PI / 180;
  const h = Math.sin(r(b[0] - a[0]) / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(r(b[1] - a[1]) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const records = () => [G.district, G.street, ...G.landmarks, G.tramCorridor, ...G.stopsModern];

test('у каждой записи есть достоверность и известные источники', () => {
  for (const r of records()) {
    assert.ok(['Д', 'В', 'Р', 'В!'].includes(r.cred), 'cred: ' + JSON.stringify(r).slice(0, 80));
    assert.ok(Array.isArray(r.src) && r.src.length, 'нет src');
    for (const s of r.src) assert.ok(G.sources[s], 'неизвестный источник ' + s);
  }
});
test('реальные названия — только при cred=Д', () => {
  for (const l of G.landmarks) if (l.realName) assert.equal(l.cred, 'Д');
  for (const s of G.stopsModern) assert.equal(s.cred, 'Д');
});
test('школа №61: координаты внутри bbox Nominatim, адрес и год основания', () => {
  const s = G.landmarks.find(l => l.id === 'school-61');
  assert.ok(s.lat >= 54.2789957 && s.lat <= 54.2797119 && s.lon >= 48.2836153 && s.lon <= 48.2846863);
  assert.equal(s.addr, 'ул. Камышинская, 51');
  assert.equal(s.founded, '1976-09-01');
});
test('расстояния до остановок согласованы с координатами (±15 м)', () => {
  const s = G.landmarks.find(l => l.id === 'school-61');
  for (const st of G.stopsModern) {
    const d = hav([s.lat, s.lon], [st.lat, st.lon]);
    assert.ok(Math.abs(d - st.distFromSchoolM) <= 15, `${st.name}: ${Math.round(d)} vs ${st.distFromSchoolM}`);
  }
  const min = Math.min(...G.stopsModern.map(x => x.distFromSchoolM));
  assert.equal(G.slice.distanceSchoolToNearestTramStopM, min);
});
test('современные/анахроничные остановки не используются как игровые названия для 1996', () => {
  for (const st of G.stopsModern) {
    if (st.era1996 !== 'confirmed') assert.equal(st.gameName, null, st.name + ': название не подтверждено для 1996');
  }
  const ban = new Set(G.anachronismBan.map(b => b.word));
  for (const st of G.stopsModern) if (st.era1996 === 'anachronism') assert.ok([...ban].some(w => st.name.includes(w)), st.name + ' должен быть в списке запретов');
});
test('срез помечен композитом и не привязывает вымысел к реальной школе', () => {
  assert.equal(G.slice.composite, true);
  assert.equal(G.slice.cred, 'Р');
  assert.match(G.landmarks[0].usePolicy, /НЕ привязываются/);
});
test('у данных есть список «К ПРОВЕРКЕ» и хронология трамвая с источниками', () => {
  assert.ok(G.toVerify.length >= 5);
  for (const h of G.tramCorridor.history) { assert.ok(h.year >= 1954 && h.year <= 1996); assert.ok(h.src.length); }
  assert.ok(G.tramCorridor.history.some(h => h.year === 1992 && /Камышинская/.test(h.fact)));
});
