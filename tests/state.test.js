import test from 'node:test';
import assert from 'node:assert/strict';
import { newState, recordAnswer, dueMistakes, finishRound, parseBackup, weakest } from '../js/state.js';
import { planRound, makeQuestion } from '../js/round.js';
import { makeRng } from '../js/rng.js';
import { SKILLS } from '../js/skills.js';

const L1 = ['tal.addsub', 'tal.mult', 'tal.div', 'tal.order'];
const Q = { skill: 'tal.mult', grade: 1, text: '7 × 8', answer: { n: 56, d: 1 } };
const rec = (s, o) => recordAnswer(s, { question: Q, ok: true, ms: 1000, clock: true, day: '2026-12-10', ...o });

test('utan misstag och lägre nivå kommer allt från vald nivå, jämnt fördelat', () => {
  const p = planRound({ count: 10, skills: L1, lower: [], mistakes: [], rng: makeRng(1) });
  assert.equal(p.length, 10);
  for (const s of L1) assert.ok(p.filter(x => x.skill === s).length >= 2);
});
test('10 uppgifter blir 6 nya, 3 misstag, 1 repetition', () => {
  const m = Array.from({ length: 5 }, (_, i) => ({ id: 'm' + i }));
  const p = planRound({ count: 10, skills: L1, lower: ['tal.x'], mistakes: m, rng: makeRng(1) });
  const c = k => p.filter(x => x.kind === k).length;
  assert.deepEqual([c('new'), c('mistake'), c('review')], [6, 3, 1]);
});
test('samma uppgift kommer inte två gånger i en omgång', () => {
  for (let seed = 1; seed < 40; seed++) {
    const rng = makeRng(seed), s = newState(), used = new Set();
    for (const slot of planRound({ count: 30, skills: L1, lower: [], mistakes: [], rng })) {
      const q = makeQuestion(slot, s, rng, used); assert.ok(!used.has(q.text)); used.add(q.text);
    }
  }
});
test('fel svar blir misstag, sedan nya tal, och stryks efter två olika dagar', () => {
  const s = newState();
  rec(s, { ok: false });
  assert.equal(s.mistakes.length, 1);
  const id = s.mistakes[0].id, slot = () => ({ kind: 'mistake', mistake: s.mistakes[0] });
  assert.equal(makeQuestion(slot(), s, makeRng(1), new Set()).text, '7 × 8');
  rec(s, { mistakeId: id, day: '2026-12-10' });
  assert.equal(dueMistakes(s, '2026-12-10').length, 0, 'klar för idag');
  assert.equal(dueMistakes(s, '2026-12-11').length, 1);
  const q2 = makeQuestion(slot(), s, makeRng(3), new Set());
  assert.equal(q2.skill, 'tal.mult'); assert.notEqual(q2.text, '7 × 8');
  rec(s, { mistakeId: id, question: q2, day: '2026-12-11' });
  assert.equal(s.mistakes.length, 0);
});
test('fel på ett misstag börjar om utan dubblett', () => {
  const s = newState(); rec(s, { ok: false }); const id = s.mistakes[0].id;
  rec(s, { mistakeId: id }); rec(s, { mistakeId: id, ok: false, day: '2026-12-11' });
  assert.equal(s.mistakes.length, 1); assert.deepEqual(s.mistakes[0].okDays, []);
  rec(s, { ok: false }); assert.equal(s.mistakes.length, 1);
});
test('svårighetsgrad höjs och fönstret börjar om', () => {
  const s = newState(); for (let i = 0; i < 5; i++) rec(s);
  assert.equal(s.skills['tal.mult'].grade, 2); assert.equal(s.skills['tal.mult'].window.length, 0);
  assert.equal(s.skills['tal.mult'].recent.length, 5);
});
test('svar på lättare repetition flyttar inte nuvarande grad', () => {
  const s = newState(); for (let i = 0; i < 5; i++) rec(s);
  for (let i = 0; i < 5; i++) rec(s); // grad 1-uppgifter när eleven är på grad 2
  assert.equal(s.skills['tal.mult'].grade, 2);
});
const R = { level: 1, mode: 'train', count: 10, ok: 8, ms: 60000, medianMs: 5000, clock: true, paused: false, at: 1 };
test('personbästa kräver 80 %, klocka och ingen paus', () => {
  const s = newState();
  assert.equal(finishRound(s, { ...R, ok: 7 }).best, false);
  assert.equal(finishRound(s, { ...R, paused: true }).best, false);
  assert.equal(finishRound(s, { ...R, clock: false }).best, false);
  assert.equal(finishRound(s, { ...R, mode: 'mistakes' }).best, false);
  assert.equal(finishRound(s, R).best, true);
  assert.equal(finishRound(s, { ...R, ms: 70000 }).best, false);
  assert.equal(finishRound(s, { ...R, ms: 50000 }).previous, 60000);
  assert.equal(s.rounds.length, 7);
});
test('svagaste färdigheten räknas på minst fem svar', () => {
  const s = newState(); rec(s, { ok: false }); assert.equal(weakest(s, L1), null);
  for (let i = 0; i < 4; i++) rec(s, { ok: i > 1 });
  assert.equal(weakest(s, L1), 'tal.mult');
});
test('säkerhetskopia går att läsa tillbaka', () => {
  const s = newState(); rec(s, { ok: false }); finishRound(s, R);
  assert.deepEqual(parseBackup(JSON.stringify(s)), s);
});
test('trasig säkerhetskopia avvisas', () => {
  const ok = () => { const s = newState(); rec(s, { ok: false }); finishRound(s, R); return s; };
  const bad = ['', '{', 'null', '[]', '{"v":1}', JSON.stringify({ ...newState(), v: 99 }), JSON.stringify({ ...newState(), app: 'annat' })];
  for (const f of [s => s.mistakes[0].skill = 'finns.inte', s => s.mistakes[0].answer = { n: 1.5, d: 1 }, s => s.mistakes[0].answer.d = 0,
    s => s.skills['tal.mult'].grade = 9, s => s.rounds[0].ms = 'x', s => s.settings.count = 1e9, s => s.mistakes[0].text = 5,
    s => s.skills.__x = {}, s => s.best['1:10'] = 'snabb', s => s.mistakes[0].okDays = 'nej']) { const s = ok(); f(s); bad.push(JSON.stringify(s)); }
  for (const b of bad) assert.equal(parseBackup(b), null, b.slice(0, 80));
});
test('alla färdigheter har måltid för tre grader', () => {
  for (const k of Object.values(SKILLS)) assert.equal(k.target.length, 3);
});
