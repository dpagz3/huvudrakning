import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, equal, isReduced, format } from '../js/rational.js';
import { makeRng } from '../js/rng.js';
import { SKILLS, generate } from '../js/skills.js';
import { TRACKS } from '../js/tracks.js';
import { nextGrade, needsPrereq, median } from '../js/adapt.js';

test('svar tolkas exakt', () => {
  assert.ok(equal(parse('6/8'), parse('3/4')));
  assert.ok(equal(parse('0,75'), parse('3/4')));
  assert.ok(!equal(parse('0,33'), parse('1/3')));
  assert.ok(equal(parse('0,1'), { n: 1, d: 10 }));
  assert.ok(equal(parse('-3/4'), parse('−0,75')));
  assert.ok(equal(parse('007'), parse('7')));
});
test('ogiltiga svar blir null', () => {
  for (const s of ['', '-', '3/', '/4', '3/0', '1,2,3', 'abc', ',']) assert.equal(parse(s), null, s);
});
test('förkortat bråk känns igen', () => {
  assert.equal(isReduced({ n: 3, d: 4 }), true);
  assert.equal(isReduced({ n: 6, d: 8 }), false);
});
test('tal visas på svenska', () => {
  assert.equal(format({ n: 12, d: 1 }), '12');
  assert.equal(format({ n: -3, d: 4 }), '−3/4');
});

// Oberoende facit: uppgiftens TEXT räknas ut av JavaScripts egen tolk.
const evalText = t => Function(`return ${t.replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-')}`)();
for (const id of Object.keys(SKILLS)) for (const grade of [1, 2, 3]) {
  test(`${id} grad ${grade}: 1000 uppgifter har rätt facit`, () => {
    const rng = makeRng(42 + grade), seen = new Set();
    for (let i = 0; i < 1000; i++) {
      const q = generate(id, grade, rng);
      assert.equal(q.answer.d, 1);
      assert.equal(evalText(q.text), q.answer.n, q.text);
      assert.ok(q.answer.n >= 0 && q.answer.n <= 9999, q.text);
      assert.doesNotMatch(q.text, /(^|\D)[01] ×|× [01](\D|$)|÷ 1(\D|$)|[+−] 0(\D|$)/, `trivial: ${q.text}`);
      seen.add(q.text);
    }
    assert.ok(seen.size >= 30, `bara ${seen.size} olika`);
  });
}
test('samma frö ger samma uppgifter', () => {
  const a = makeRng(7), b = makeRng(7);
  assert.deepEqual(generate('tal.mult', 2, a), generate('tal.mult', 2, b));
});
test('spåret pekar på färdigheter som finns och förkunskaper finns', () => {
  for (const l of TRACKS.hp.levels) for (const s of l.skills) assert.ok(SKILLS[s], s);
  for (const s of Object.values(SKILLS)) for (const p of s.prereq) assert.ok(SKILLS[p], p);
  assert.equal(TRACKS.hp.levels.length, 5);
});

const w = (s, ms = 1000) => [...s].map(c => ({ ok: c === 'r', ms }));
test('svårigheten höjs vid 4 av 5 inom måltid', () => {
  assert.equal(nextGrade({ grade: 1, window: w('rfrrr'), target: 2000, clock: true }), 2);
  assert.equal(nextGrade({ grade: 1, window: w('rrrr'), target: 2000, clock: true }), 1);
});
test('långsamt höjer inte med klocka, men gör det utan', () => {
  assert.equal(nextGrade({ grade: 1, window: w('rrrrr', 9000), target: 2000, clock: true }), 1);
  assert.equal(nextGrade({ grade: 1, window: w('rrrrr', 9000), target: 2000, clock: false }), 2);
});
test('svårigheten sänks vid 2 fel av 3 och stannar inom 1–3', () => {
  assert.equal(nextGrade({ grade: 2, window: w('frf'), target: 2000, clock: true }), 1);
  assert.equal(nextGrade({ grade: 1, window: w('fff'), target: 2000, clock: true }), 1);
  assert.equal(nextGrade({ grade: 3, window: w('rrrrr'), target: 2000, clock: true }), 3);
});
test('förkunskap föreslås efter 3 fel av 5', () => {
  assert.equal(needsPrereq(w('rfffr')), true);
  assert.equal(needsPrereq(w('rfrfr')), false);
  assert.equal(needsPrereq(w('fff')), true);
});
test('median', () => { assert.equal(median([3, 1, 2]), 2); assert.equal(median([4, 1, 2, 3]), 2.5); assert.equal(median([]), null); });
