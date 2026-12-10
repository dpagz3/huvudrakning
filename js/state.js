import { SKILLS } from './skills.js';
import { nextGrade } from './adapt.js';

// Version 2 (app 0.2): val av färdighet. Data från version 1 (app 0.1) läses och räknas som blandat.
const VERSION = 2, APP = 'huvudrakning';
export const newState = () => ({
  app: APP, v: VERSION, nextId: 1, skills: {}, mistakes: [], rounds: [], best: {},
  settings: { level: 1, count: 10, clock: true, installHidden: false, focus: null },
});
export const gradeOf = (s, id) => s.skills[id]?.grade ?? 1;

/** Sparar ett svar: svårighetsgrad, statistik och misstag. day är 'ÅÅÅÅ-MM-DD' i lokal tid. */
export function recordAnswer(s, { question: q, ok, ms, clock, day, mistakeId }) {
  const k = (s.skills[q.skill] ??= { grade: 1, window: [], recent: [] });
  k.recent = [...k.recent, { ok, ms }].slice(-20);
  if (q.grade === k.grade) {
    k.window = [...k.window, { ok, ms }].slice(-5);
    const g = nextGrade({ grade: k.grade, window: k.window, target: SKILLS[q.skill].target[k.grade - 1] * 1000, clock });
    if (g !== k.grade) { k.grade = g; k.window = []; }
  }
  const m = s.mistakes.find(x => x.id === mistakeId) ?? s.mistakes.find(x => !ok && x.skill === q.skill && x.text === q.text);
  if (ok) {
    if (!m) return;
    m.stage = 'new';
    if (!m.okDays.includes(day)) m.okDays.push(day);
    if (m.okDays.length >= 2) s.mistakes = s.mistakes.filter(x => x !== m);
  } else {
    const fields = { skill: q.skill, grade: q.grade, text: q.text, answer: q.answer, stage: 'same', okDays: [] };
    if (m) Object.assign(m, fields);
    else s.mistakes = [...s.mistakes, { id: 'm' + s.nextId++, ...fields }].slice(-200);
  }
}
export const dueMistakes = (s, day) => s.mistakes.filter(m => !m.okDays.includes(day));

/** Personbästa gäller per nivå och antal för blandat, per färdighet och antal annars. */
export const bestKey = r => `${r.skill ?? r.level}:${r.count}`;
/** Träningsomgångar för blandat (focus null) eller en färdighet. Omgångar utan skill är blandade. */
export const roundsFor = (s, focus) => s.rounds.filter(r => r.mode === 'train' && (r.skill ?? null) === focus);

/** Sparar omgången. best är true vid nytt personbästa, previous är det förra i ms. */
export function finishRound(s, r) {
  s.rounds = [...s.rounds, r].slice(-200);
  const key = bestKey(r), previous = s.best[key] ?? null;
  const counts = r.mode === 'train' && r.clock && !r.paused && r.ok / r.count >= 0.8;
  const best = counts && (previous === null || r.ms < previous);
  if (best) s.best[key] = r.ms;
  return { best, previous };
}

const share = k => k.recent.filter(x => x.ok).length / k.recent.length;
/** Färdigheten med lägst träffsäkerhet, eller null om underlaget är tunt eller allt är rätt. */
export function weakest(s, ids) {
  const c = ids.filter(id => s.skills[id]?.recent.length >= 5 && share(s.skills[id]) < 1);
  return c.sort((a, b) => share(s.skills[a]) - share(s.skills[b]))[0] ?? null;
}

// Säkerhetskopian kan komma från vem som helst. Allt kontrolleras innan något skrivs över.
const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
const num = x => Number.isFinite(x) && x >= 0;
const bool = x => typeof x === 'boolean';
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const list = (x, max, f) => Array.isArray(x) && x.length <= max && x.every(f);
const ans = x => obj(x) && bool(x.ok) && num(x.ms);
const known = id => typeof id === 'string' && Object.hasOwn(SKILLS, id);
const day = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d);
const skill = x => obj(x) && int(x.grade, 1, 3) && list(x.window, 5, ans) && list(x.recent, 20, ans);
const mistake = m => obj(m) && typeof m.id === 'string' && known(m.skill) && int(m.grade, 1, 3)
  && typeof m.text === 'string' && m.text.length <= 60 && obj(m.answer)
  && int(m.answer.n, -1e7, 1e7) && int(m.answer.d, 1, 1e7) && ['same', 'new'].includes(m.stage) && list(m.okDays, 2, day);
const focus = x => x === null || known(x);
const round = v => r => obj(r) && (v === 1 ? !('skill' in r) : r.skill === undefined || known(r.skill)) && int(r.level, 1, 5) && ['train', 'mistakes'].includes(r.mode) && int(r.count, 1, 30)
  && int(r.ok, 0, r.count) && num(r.ms) && num(r.medianMs) && bool(r.clock) && bool(r.paused) && num(r.at);
const settings = v => x => obj(x) && int(x.level, 1, 5) && [10, 20, 30].includes(x.count) && bool(x.clock) && bool(x.installHidden)
  && (v === 1 ? !('focus' in x) : focus(x.focus));
const bestOk = v => ([k, x]) => { const [a, n] = k.split(':'); return /^(10|20|30)$/.test(n ?? '') && num(x) && (/^[1-5]$/.test(a) || (v > 1 && known(a))); };

export function parseBackup(json) {
  let s;
  try { s = JSON.parse(json); } catch { return null; }
  const v = obj(s) && [1, VERSION].includes(s.v) ? s.v : 0;
  const ok = v && s.app === APP && int(s.nextId, 1, 1e9) && settings(v)(s.settings)
    && obj(s.skills) && Object.entries(s.skills).every(([id, x]) => known(id) && skill(x))
    && list(s.mistakes, 200, mistake) && list(s.rounds, 200, round(v))
    && obj(s.best) && Object.entries(s.best).every(bestOk(v));
  if (!ok) return null;
  const { app, nextId, skills, mistakes, rounds, best } = s, { level, count, clock, installHidden } = s.settings;
  return { app, v: VERSION, nextId, skills, mistakes, rounds, best, settings: { level, count, clock, installHidden, focus: s.settings.focus ?? null } };
}
