import test from 'node:test';
import assert from 'node:assert/strict';
import { newState, finishRound, parseBackup, bestKey, roundsFor } from '../js/state.js';
import { trainPlan } from '../js/round.js';
import { makeRng } from '../js/rng.js';

const LEVELS = [
  { skills: ['tal.addsub'] },
  { skills: ['tal.mult', 'tal.div', 'tal.order'] },
];
const mistake = (id, skill) => ({ id, skill, grade: 1, text: id, answer: { n: 1, d: 1 }, stage: 'same', okDays: [] });
const DUE = [mistake('m1', 'tal.mult'), mistake('m2', 'tal.div'), mistake('m3', 'tal.mult'), mistake('m4', 'tal.addsub'),
  mistake('m5', 'tal.mult'), mistake('m6', 'tal.order'), mistake('m7', 'tal.mult')];
const skillOf = x => x.kind === 'mistake' ? x.mistake.skill : x.skill;

test('vald färdighet: alla uppgifter därifrån, även misstagen, och ingen repetition', () => {
  for (let seed = 1; seed < 30; seed++) {
    const p = trainPlan({ levels: LEVELS, level: 2, focus: 'tal.div', due: DUE, count: 10, rng: makeRng(seed) });
    assert.equal(p.length, 10);
    assert.ok(p.every(x => skillOf(x) === 'tal.div'), JSON.stringify(p));
    assert.equal(p.filter(x => x.kind === 'review').length, 0);
    assert.equal(p.filter(x => x.kind === 'mistake').length, 1);
  }
});
test('vald färdighet tar misstag från samma färdighet', () => {
  const p = trainPlan({ levels: LEVELS, level: 2, focus: 'tal.mult', due: DUE, count: 10, rng: makeRng(1) });
  assert.equal(p.filter(x => x.kind === 'mistake').length, 3);
  assert.ok(p.every(x => skillOf(x) === 'tal.mult'));
});
test('blandat fungerar som förut: nivåns färdigheter, misstag och repetition', () => {
  const p = trainPlan({ levels: LEVELS, level: 2, focus: null, due: DUE, count: 10, rng: makeRng(1) });
  const c = k => p.filter(x => x.kind === k).length;
  assert.deepEqual([c('new'), c('mistake'), c('review')], [6, 3, 1]);
  assert.ok(p.filter(x => x.kind === 'mistake').every(x => x.mistake.skill !== 'tal.addsub'));
  assert.ok(p.filter(x => x.kind === 'review').every(x => x.skill === 'tal.addsub'));
});
test('en vald färdighet som inte finns på nivån räknas som blandat', () => {
  const p = trainPlan({ levels: LEVELS, level: 2, focus: 'tal.addsub', due: [], count: 10, rng: makeRng(1) });
  assert.ok(new Set(p.map(skillOf)).size > 1);
});

const R = { level: 1, mode: 'train', count: 10, ok: 9, ms: 60000, medianMs: 5000, clock: true, paused: false, at: 1 };
test('personbästa hålls isär för blandat och varje färdighet', () => {
  const s = newState();
  assert.equal(bestKey(R), '1:10');
  assert.equal(bestKey({ ...R, skill: 'tal.mult' }), 'tal.mult:10');
  assert.equal(finishRound(s, R).best, true);
  assert.equal(finishRound(s, { ...R, skill: 'tal.mult', ms: 90000 }).best, true, 'långsammare men egen nyckel');
  assert.equal(finishRound(s, { ...R, skill: 'tal.div', ms: 95000 }).best, true);
  assert.equal(finishRound(s, { ...R, skill: 'tal.mult', ms: 91000 }).best, false);
  assert.deepEqual(s.best, { '1:10': 60000, 'tal.mult:10': 90000, 'tal.div:10': 95000 });
});
test('historiken blandar aldrig blandat och en färdighet', () => {
  const s = newState();
  finishRound(s, { ...R, at: 1 }); finishRound(s, { ...R, skill: 'tal.mult', at: 2 });
  finishRound(s, { ...R, mode: 'mistakes', at: 3 }); finishRound(s, { ...R, skill: 'tal.div', at: 4 });
  assert.deepEqual(roundsFor(s, null).map(r => r.at), [1]);
  assert.deepEqual(roundsFor(s, 'tal.mult').map(r => r.at), [2]);
  assert.deepEqual(roundsFor(s, 'tal.div').map(r => r.at), [4]);
});
test('valet sparas i inställningarna och följer med säkerhetskopian', () => {
  const s = newState(); assert.equal(s.settings.focus, null);
  s.settings.focus = 'tal.mult'; finishRound(s, { ...R, skill: 'tal.mult' });
  assert.deepEqual(parseBackup(JSON.stringify(s)), s);
});

// Exakt så som version 0.1 sparade: v 1, inget val av färdighet, omgångar utan skill.
const V01 = '{"app":"huvudrakning","v":1,"nextId":3,"skills":{"tal.mult":{"grade":2,"window":[{"ok":true,"ms":3000}],"recent":[{"ok":false,"ms":5000},{"ok":true,"ms":3000}]}},'
  + '"mistakes":[{"id":"m2","skill":"tal.mult","grade":1,"text":"7 × 8","answer":{"n":56,"d":1},"stage":"same","okDays":[]}],'
  + '"rounds":[{"level":1,"mode":"train","count":10,"ok":8,"ms":61000,"medianMs":5200,"clock":true,"paused":false,"at":1765360000000},'
  + '{"level":1,"mode":"mistakes","count":1,"ok":1,"ms":4000,"medianMs":4000,"clock":false,"paused":false,"at":1765360100000}],'
  + '"best":{"1:10":61000},"settings":{"level":1,"count":10,"clock":true,"installHidden":false}}';
test('sparade data från version 0.1 går att läsa och räknas som blandat', () => {
  const s = parseBackup(V01);
  assert.ok(s, 'avvisades');
  assert.equal(s.settings.focus, null);
  assert.equal(s.rounds.length, 2); assert.equal(s.mistakes.length, 1); assert.equal(s.skills['tal.mult'].grade, 2);
  assert.deepEqual(s.best, { '1:10': 61000 });
  assert.deepEqual(roundsFor(s, null).map(r => r.ok), [8]);
  assert.equal(roundsFor(s, 'tal.mult').length, 0);
  assert.deepEqual(parseBackup(JSON.stringify(s)), s, 'går att spara och läsa igen');
});
test('felaktigt val av färdighet avvisas', () => {
  const good = () => { const s = newState(); finishRound(s, { ...R, skill: 'tal.mult' }); return s; };
  for (const f of [s => s.settings.focus = 'finns.inte', s => s.settings.focus = 5, s => s.rounds[0].skill = 'finns.inte',
    s => s.best['finns.inte:10'] = 1, s => s.best['tal.mult:11'] = 1, s => s.best['__proto__:10'] = 1]) {
    const s = good(); f(s); assert.equal(parseBackup(JSON.stringify(s)), null, f.toString());
  }
  const old = JSON.parse(V01); old.rounds[0].skill = 'tal.mult';
  assert.equal(parseBackup(JSON.stringify(old)), null, 'version 0.1 hade inga omgångar per färdighet');
});
