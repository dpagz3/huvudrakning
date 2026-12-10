export function median(xs) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b), i = s.length >> 1;
  return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2;
}
const wrong = xs => xs.filter(x => !x.ok).length;

/** Ny svårighetsgrad 1–3. window är svaren på nuvarande grad, senaste sist. target i ms. */
export function nextGrade({ grade, window, target, clock }) {
  if (wrong(window.slice(-3)) >= 2) return Math.max(1, grade - 1);
  const five = window.slice(-5);
  const fast = !clock || median(five.filter(x => x.ok).map(x => x.ms)) <= target;
  return five.length === 5 && wrong(five) <= 1 && fast ? Math.min(3, grade + 1) : grade;
}
/** Tre fel på de fem senaste: dags att träna på förkunskapen. */
export const needsPrereq = recent => wrong(recent.slice(-5)) >= 3;
