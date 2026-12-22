const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../assets/core.js');
const short = (t) => Core.parse(t).ex.map((e) => `${e.n} ${e.s}x${e.r}${e.u}`);

test('erkennt Übungen in Texten und TikTok-Beschreibungen', () => {
  assert.deepEqual(short('Liegestütze 3x10\nKniebeugen 4 x 15\nPlank 3x30 Sek'), ['Liegestütze 3x10x', 'Kniebeugen 4x15x', 'Plank 3x30s']);
  assert.deepEqual(short('10 push ups 20 squats 30 sec plank'), ['Liegestütze 3x10x', 'Kniebeugen 3x20x', 'Plank 3x30s']);
  assert.deepEqual(short('push-ups 3x10 squats 3x15'), ['Liegestütze 3x10x', 'Kniebeugen 3x15x']);
  assert.deepEqual(short('Full body 🔥 #pushups #squats #calisthenics #fyp'), ['Liegestütze 3x8x', 'Kniebeugen 3x15x']);
  assert.deepEqual(short('4 rounds: 10 diamond push-ups, 8 pull-ups, 1 min wall sit'), ['Enge Liegestütze 4x10x', 'Klimmzüge 4x8x', 'Wandsitzen 4x60s']);
  assert.deepEqual(short('3 sets of 12 lunges'), ['Ausfallschritte 3x12x']);
  assert.deepEqual(short('Archer Push-offs 3x5'), ['Archer Push offs 3x5x']);
  assert.deepEqual(short('Core Workout\n3 Runden\nHollow Hold 20s\nLeg raises 12'), ['Hollow Hold 3x20s', 'Beinheben 3x12x']);
  assert.deepEqual(short('Das beste Training für dich #fitness'), []);
  assert.deepEqual(short('dipsy crunchy l situation'), []);
});
test('Titel und Link', () => {
  const p = Core.parse('Upper body killer #pushups\nhttps://vm.tiktok.com/ZMabc123/');
  assert.equal(p.url, 'https://vm.tiktok.com/ZMabc123/');
  assert.equal(p.title, 'Upper body killer');
  assert.equal(Core.parse('https://evil.com/tiktok.com/x').url, '');
  assert.equal(Core.parse('https://tiktok.com.evil.com/x').url, '');
});
test('Workouts wechseln sich ab, Wahl hat Vorrang', () => {
  const s = Core.initial(); s.workouts.forEach((w) => { w.active = w.src === 'start'; });
  let d = new Date(2026, 11, 22);
  const ids = [];
  for (let i = 0; i < 7; i++) { const k = Core.day(d); const w = Core.pick(s, k); ids.push(w.id); s.log[k] = { id: w.id }; d = Core.addDays(d, 1); }
  assert.equal(new Set(ids.slice(0, 5)).size, 5);
  assert.equal(ids[5], ids[0]);
  s.override = { date: Core.day(d), id: 'start-bauch' };
  assert.equal(Core.pick(s, Core.day(d)).id, 'start-bauch');
  assert.equal(Core.streak(s, d), 7);
});
test('Punkte des Sporttests', () => {
  for (const t of Core.TEST) { assert.equal(t.at.length, 25, t.id); assert.deepEqual([...t.at].sort((a, b) => a - b), t.at, t.id); }
  const row = (i) => Core.TEST.map((t) => t.at[i - 1]);
  assert.deepEqual(row(5), [185, 450, 23, 25, 276, 202]);
  assert.deepEqual(row(10), [210, 550, 35, 70, 509, 447]);
  assert.deepEqual(row(15), [235, 650, 45, 120, 787, 598]);
  assert.deepEqual(row(20), [260, 750, 58, 190, 998, 735]);
  assert.deepEqual(row(25), [285, 850, 100, 290, 1182, 930]);
  assert.equal(Core.points('jump', 209), 9);
  assert.equal(Core.points('jump', undefined), 0);
  assert.equal(Core.testTotal({ jump: 285, ball: 850, balance: 120, core: 290, run: 1182, shuttle: 100 }), 125);
});
test('Update behält Haken, eigene Workouts und das angefangene Workout', () => {
  const s = { v: 1, workouts: [{ id: 'mein', title: 'Meins', src: 'eigen', active: true, ex: [] }, { id: 'start-ganz', src: 'start', active: true, ex: [] }], log: { '2026-12-21': { id: 'start-ganz' } }, ticks: { date: '2026-12-22', id: 'start-ganz', on: { '0-0': true } }, reminders: [] };
  assert.equal(Core.upgrade(s, '2026-12-22'), true);
  assert.equal(Core.upgrade(s, '2026-12-22'), false);
  assert.equal(Core.pick(s, '2026-12-22').id, 'start-ganz');
  assert.equal(Core.pick(s, '2026-12-23').id, 'test-sprung');
  assert.equal(s.v, 3);
  assert.equal(s.workouts.length, 7);
  assert.ok(s.log['2026-12-21'] && s.workouts.find((w) => w.id === 'mein').active);
  for (const w of Core.initial().workouts) for (const e of w.ex) assert.ok(e.n && e.s && e.r && e.u);
  assert.deepEqual(Core.parse('Standweitsprung 4x4\nLanghantel-Kniebeugen 3x8\nLockerer Dauerlauf 25 min').ex.map((e) => e.n + e.r), ['Standweitsprung4', 'Langhantel-Kniebeugen8', 'Lockerer Dauerlauf1500']);
});
test('Update von 1.2 behält Resultate und bringt den Krafttest', () => {
  const s = { v: 2, workouts: [], log: {}, tests: [{ d: '2026-12-22', v: { jump: 212 } }], stepGoal: 9000 };
  assert.equal(Core.upgrade(s, '2026-12-23'), true);
  assert.deepEqual([s.v, s.tests.length, s.stepGoal, s.lifts.length, Core.liftDue(s, '2026-12-23')], [3, 1, 9000, 0, true]);
});
test('Krafttest: Versuche, Maximum und Trainingsgewicht', () => {
  const squat = Core.LIFTS[0];
  assert.deepEqual(Core.afterTry(squat, [{ kg: 60, r: 5 }]), { kg: 60, r: 5, max: 70 });
  assert.equal(Core.afterTry(squat, [{ kg: 60, r: 1 }]).max, 60);
  assert.deepEqual(Core.afterTry(squat, [{ kg: 40, r: 15 }]), { kg: 52.5 });
  assert.deepEqual(Core.afterTry(squat, [{ kg: 60, r: 0 }]), { kg: 55 });
  assert.deepEqual(Core.afterTry(squat, [{ kg: 60, r: 0 }, { kg: 55, r: 0 }, { kg: 50, r: 0 }]), { failed: true });
  assert.equal(Core.afterTry(squat, [{ kg: 40, r: 12 }, { kg: 60, r: 0 }, { kg: 55, r: 0 }]).kg, 40);
  for (const l of Core.LIFTS) for (const r of [9, 12, 40]) assert.ok(Core.afterTry(l, [{ kg: 1, r }]).kg > 1);
  const s = Core.initial();
  Core.saveLift(s, '2026-12-22', squat, { kg: 60, r: 5, max: 70 });
  assert.equal(s.kg['Langhantel-Kniebeugen'], 52.5);
  assert.equal(s.nextLift, '2027-01-19');
  assert.equal(Core.liftDue(s, '2027-01-18'), false);
  assert.equal(Core.liftDue(s, '2027-01-19'), true);
});
test('Rückblick rechnet Tage, Serie, Kilos und Zuwachs', () => {
  const s = Core.initial();
  Core.saveLift(s, '2026-11-20', Core.LIFTS[0], { kg: 60, r: 5, max: 70 });
  Core.saveLift(s, '2026-12-20', Core.LIFTS[0], { kg: 65, r: 5, max: 76 });
  s.kg = { 'Langhantel-Kniebeugen': 50, 'Hantel-Ausfallschritte': 10 };
  const ex = Core.performed(s, s.workouts[0].ex);
  for (const d of ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-05']) s.log[d] = { id: 'test-sprung', ts: 1, ex };
  s.log['2026-12-06'] = { id: '', title: 'Nachgetragen', ts: 1 };
  const r = Core.review(s, '2026-12-01', '2026-12-31');
  assert.equal(r.days.length, 4);
  assert.equal(r.best, 2);
  assert.equal(r.kilos, 3 * (3 * 8 * 50 + 3 * 8 * 10 * 4));
  assert.deepEqual([r.lifts[0].max, r.lifts[0].gain], [76, 6]);
  assert.equal(r.sets, 3 * 13);
  assert.equal(Core.review(s, '2027-01-01', '2027-01-31').days.length, 0);
  assert.equal(Core.heavyAs(6480), 'ein Elefant');
  assert.equal(Core.heavyAs(2500), '2 Kleinwagen');
});
