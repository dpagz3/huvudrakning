import { generate } from './skills.js';
import { gradeOf } from './state.js';

/** Bestämmer vad varje uppgift i omgången ska vara, innan den börjar. */
export function planRound({ count, skills, lower, mistakes, rng }) {
  const m = rng.shuffle(mistakes).slice(0, Math.round(count * 0.3)).map(mistake => ({ kind: 'mistake', mistake }));
  const rev = lower.length ? Array.from({ length: Math.round(count * 0.1) }, () => ({ kind: 'review', skill: rng.pick(lower) })) : [];
  const order = rng.shuffle(skills);
  const fresh = Array.from({ length: count - m.length - rev.length }, (_, i) => ({ kind: 'new', skill: order[i % order.length] }));
  return rng.shuffle([...fresh, ...m, ...rev]);
}

/** Skapar uppgiften när den ska visas, så att svårigheten hinner anpassas under omgången. */
export function makeQuestion(slot, state, rng, used) {
  const m = slot.mistake;
  if (m?.stage === 'same') return { skill: m.skill, grade: m.grade, text: m.text, answer: m.answer };
  const skill = m ? m.skill : slot.skill, grade = m ? m.grade : gradeOf(state, skill);
  let q;
  for (let i = 0; i < 100; i++) {
    q = generate(skill, grade, rng);
    if (!used.has(q.text) && q.text !== m?.text) break;
  }
  return q;
}
