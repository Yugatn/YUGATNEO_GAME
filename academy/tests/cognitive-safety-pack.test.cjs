const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const registry = read('registry.json');
const faculty = read('content/faculties/cognitive-safety/1.0.0/pack.json');
const course = read('content/courses/parenting-safe-environment/1.0.0/pack.json');
const program = read('content/programs/cognitive-safety/1.0.0/pack.json');
const rewardMap = read('gamification-lessons.json');
const byType = (pack, type) => pack.items.filter((item) => item.type === type);
const mapById = (pack) => new Map(pack.items.map((item) => [item.id, item]));

test('registry hashes and sizes match the added package files', () => {
  for (const id of ['pack.faculty.cognitive-safety', 'pack.course.parenting-safe-environment', 'pack.program.cognitive-safety', 'pack.shared.base']) {
    const record = registry.packs.find((pack) => pack.id === id);
    assert.ok(record, `registry record ${id}`);
    const bytes = fs.readFileSync(path.join(root, record.path));
    assert.equal(bytes.length, record.bytes, `${id} byte size`);
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), record.sha256, `${id} SHA-256`);
  }
});

test('faculty, direction, course and program relations resolve', () => {
  assert.ok(byType(faculty, 'faculty').some((item) => item.id === 'faculty.cognitive-safety'));
  assert.ok(byType(faculty, 'direction').some((item) => item.id === 'direction.cognitive-safety' && item.facultyId === 'faculty.cognitive-safety'));
  assert.ok(byType(course, 'course').some((item) => item.id === 'course.parenting.safe-environment' && item.directionId === 'direction.cognitive-safety'));
  assert.deepEqual(byType(program, 'program')[0].courseIds, ['course.parenting.safe-environment']);
  assert.equal(byType(course, 'module').length, 9);
  assert.equal(byType(course, 'lesson').length, 18);
});

test('course item IDs are unique and all module/section/lesson/control links resolve', () => {
  const ids = course.items.map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate course item IDs');
  const items = mapById(course);
  for (const module of byType(course, 'module')) {
    assert.ok(module.sectionIds.length > 0);
    for (const sectionId of module.sectionIds) assert.equal(items.get(sectionId)?.type, 'section');
    for (const controlId of module.controlIds) assert.equal(items.get(controlId)?.type, 'control');
  }
  for (const section of byType(course, 'section')) {
    for (const lessonId of section.lessonIds) assert.equal(items.get(lessonId)?.type, 'lesson');
  }
  for (const lesson of byType(course, 'lesson')) {
    assert.equal(items.get(lesson.checkId)?.type, 'control');
    for (const activityId of [...lesson.exerciseIds, ...lesson.practiceIds]) assert.equal(items.get(activityId)?.type, 'activity');
    for (const resourceId of lesson.resourceIds) assert.equal(items.get(resourceId)?.type, 'resource');
  }
  for (const control of byType(course, 'control')) {
    assert.ok(control.activityIds.length > 0);
    for (const activityId of control.activityIds) assert.equal(items.get(activityId)?.type, 'activity');
  }
});

test('all new lessons have a one-time gamification mapping with real unit IDs', () => {
  const lessons = byType(course, 'lesson');
  const byLesson = new Map(rewardMap.map((entry) => [entry.id, entry]));
  for (const lesson of lessons) {
    const entry = byLesson.get(lesson.id);
    assert.ok(entry, `reward mapping missing ${lesson.id}`);
    assert.equal(entry.courseId, 'course.parenting.safe-environment');
    assert.ok(entry.requiredUnits.includes(lesson.id));
    assert.ok(entry.requiredUnits.includes(lesson.checkId));
    assert.ok(entry.requiredUnits.includes(lesson.practiceIds[0]));
  }
});

test('interactive trainer payloads and practice briefs are internally consistent', () => {
  for (const activity of byType(course, 'activity')) {
    if (activity.trainer === 'choice@1') {
      const keys = new Set(activity.config.options.map((option) => option.key));
      assert.ok(activity.config.correctKeys.length > 0, `${activity.id} correctKeys`);
      for (const key of activity.config.correctKeys) assert.ok(keys.has(key), `${activity.id} unknown correct key ${key}`);
    } else if (activity.trainer === 'sequence@1') {
      const keys = new Set(activity.config.options.map((option) => option.key));
      assert.ok(activity.config.validOrders.length > 0, `${activity.id} validOrders`);
      for (const order of activity.config.validOrders) for (const key of order) assert.ok(keys.has(key), `${activity.id} unknown sequence key ${key}`);
      assert.ok(activity.brief?.criteria?.length > 0, `${activity.id} practice criteria`);
    } else {
      assert.fail(`unsupported trainer ${activity.trainer} in ${activity.id}`);
    }
  }
});

test('age guide covers all requested bands and states it is not a diagnostic norm', () => {
  const resource = byType(course, 'resource').find((item) => item.id === 'resource.parenting.safe.l3.1');
  for (const band of ['0–1 год', '1–3 года', '3–7 лет', '7–11 лет', '11–15 лет', '15–18 лет', '18 лет и старше']) assert.ok(resource.body.includes(band), `missing ${band}`);
  assert.match(resource.body, /не нормы и не диагностические критерии/);
});

test('catalog covers and service worker precache assets exist', () => {
  const facultyItem = byType(faculty, 'faculty')[0];
  const courseItem = byType(course, 'course')[0];
  for (const cover of [facultyItem.cover, courseItem.cover]) {
    const asset = `assets/${cover}.webp`;
    assert.ok(fs.existsSync(path.join(root, asset)), `missing ${asset}`);
    assert.ok(fs.readFileSync(path.join(root, 'sw.js'), 'utf8').includes(asset), `not precached: ${asset}`);
  }
});
