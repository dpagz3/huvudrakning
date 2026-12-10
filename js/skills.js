// Färdighetsregistret. Varje färdighet byggs en gång och används av alla spår.
// make(grad, rng) ger [text, svar]. target är måltid i sekunder per grad (uppskattad).
// prereq är färdigheterna som den här bygger på.

const addsub = (g, r) => {
  const [lo, hi] = [[11, 60], [25, 250], [120, 600]][g - 1];
  let a = r.int(lo, hi), b = r.int(lo, hi);
  if (r.int(0, 1)) return [`${a} + ${b}`, a + b];
  if (a === b) a++;
  if (a < b) [a, b] = [b, a];
  return [`${a} − ${b}`, a - b];
};

const factors = (g, r) => r.shuffle([
  [r.int(2, 10), r.int(2, 10)],
  [r.int(11, 60), r.int(3, 9)],
  [r.int(12, 35), r.int(11, 19)],
][g - 1]);
const mult = (g, r) => { const [a, b] = factors(g, r); return [`${a} × ${b}`, a * b]; };

const div = (g, r) => {
  const [q, d] = [[r.int(2, 10), r.int(2, 10)], [r.int(11, 40), r.int(3, 9)], [r.int(4, 20), r.int(11, 25)]][g - 1];
  return [`${q * d} ÷ ${d}`, q];
};

const order = (g, r) => {
  const a = r.int(2, 9), b = r.int(3, 9), c = r.int(2, 9), d = r.int(2, 9), big = r.int(10, 40);
  if (g === 1) return r.pick([
    () => [`${big} + ${a} × ${b}`, big + a * b],
    () => [`${a * b + big} − ${a} × ${b}`, big],
    () => [`${big} + ${a * b} ÷ ${a}`, big + b],
  ])();
  if (g === 2) return r.pick([
    () => [`(${big} + ${c}) × ${a}`, (big + c) * a],
    () => [`${a} × (${b + c} − ${c})`, a * b],
    () => [`${a} × ${b} + ${c} × ${d}`, a * b + c * d],
  ])();
  return r.pick([
    () => [`(${a} + ${b}) × (${c + d} − ${d})`, (a + b) * c],
    () => [`${a * c + big} − ${a} × ${c} + ${b}`, big + b],
    () => [`${big} × ${a} − ${c * d} ÷ ${c}`, big * a - d],
    () => [`${a} × (${big} − ${c}) + ${b}`, a * (big - c) + b],
  ])();
};

export const SKILLS = {
  'tal.addsub': { name: 'Plus och minus', target: [6, 10, 15], prereq: [], make: addsub },
  'tal.mult': { name: 'Multiplikation', target: [4, 12, 22], prereq: ['tal.addsub'], make: mult },
  'tal.div': { name: 'Division', target: [4, 12, 20], prereq: ['tal.mult'], make: div },
  'tal.order': { name: 'Räkneordning', target: [10, 16, 24], prereq: ['tal.mult'], make: order },
};

export function generate(skill, grade, rng) {
  const [text, n] = SKILLS[skill].make(grade, rng);
  return { skill, grade, text, answer: { n, d: 1 } };
}
